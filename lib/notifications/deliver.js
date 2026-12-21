// lib/notifications/deliver.js — server only. Sends one person's alert on each channel their alert asks for
// (primary, secondary, and the executive text), using only the channels this server has keys for.
// Used by the publish check, the automatic run (cron), "Send now" on Project Alerts and the Administrator's test.

import { getChannelStatus, CHANNEL_LABELS } from '@/lib/notifications/channels'
import { sendSms, sendEmail, sendPush, normalizePhone } from '@/lib/notifications/providers'
import { FRONTEND_URL } from '@/config/site'
import { spendAllowance } from '@/lib/usage/server'

// Which allowance each channel uses (lib/usage, Jim 21 Dec 2026): texts cost the most, so they have their own.
const USAGE_OF = { sms: 'texts', email: 'messages', push: 'messages' }

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

const projectLabel = p => `${p?.tbName || 'Unnamed project'}${p?.tbID ? ` (${p.tbID})` : ''}`

const issuesOf = fp => (fp?.evaluation?.issues || []).map(i => String(i).replace(/^[^\w(]+/u, '').trim()).filter(Boolean)

export function alertTitle(flagged, { test } = {}) {
  const n = flagged.length
  const base = n ? `${n} project${n === 1 ? '' : 's'} need${n === 1 ? 's' : ''} attention` : 'Delivery test'
  return `${test ? '[TEST] ' : ''}Timebars alert: ${base}`
}

// Short text for SMS: at most three projects, one line each.
export function shortAlert(config, flagged, { test, url } = {}) {
  const lines = [`${alertTitle(flagged, { test })}${config?.manager_name ? ` (${config.manager_name})` : ''}`]
  if (!flagged.length) lines.push('This test shows text messages reach this phone. No projects were checked.')
  flagged.slice(0, 3).forEach((fp, i) => {
    const issue = issuesOf(fp)[0]
    lines.push(`${i + 1}. ${clip(projectLabel(fp.project), 50)}${issue ? `: ${clip(issue, 70)}` : ''}`)
  })
  if (flagged.length > 3) lines.push(`+${flagged.length - 3} more`)
  if (url) lines.push(url)
  return lines.join('\n')
}

// Longer text for email and push: every project with every issue.
export function longAlert(config, flagged, { test, url } = {}) {
  const lines = [`Hello ${config?.manager_name || ''},`.trim(), '']
  if (test) lines.push('This is a TEST alert sent by your Timebars Administrator. It ignores your thresholds and quiet hours.', '')
  if (!flagged.length) {
    lines.push('Delivery works on this channel. No projects were checked.')
  } else {
    lines.push(`${flagged.length} in-progress project${flagged.length === 1 ? '' : 's'} crossed your alert thresholds:`, '')
    flagged.forEach((fp, i) => {
      lines.push(`${i + 1}. ${projectLabel(fp.project)}`)
      issuesOf(fp).forEach(issue => lines.push(`   - ${issue}`))
    })
  }
  if (url) lines.push('', `Review: ${url}`)
  return lines.join('\n')
}

const channelsOf = config => {
  const list = []
  const add = c => { if (c && c !== 'none' && CHANNEL_LABELS[c] && !list.includes(c)) list.push(c) }
  add(config.primary_channel || 'push')
  add(config.secondary_channel)
  return list
}

/**
 * Send one person's alert. Never throws: each channel's outcome is in the result.
 * @param {object} config   the Strapi notification row (manager_name, manager_phone, primary_channel, ...)
 * @param {Array}  flagged  flaggedProjects from evaluateInProgressProjects (may be empty for a test)
 * @param {object} options  { test, url, org }  org = { customerId, email }: whose allowance the messages use
 *                          (no org = not counted; the setup page's one-channel test has none)
 * @returns {{ sent: number, results: Array<{ channel, to, status: 'sent'|'skipped'|'failed', provider?, reason? }> }}
 */
export async function deliverAlert(config, flagged = [], { test = false, url = `${FRONTEND_URL}/admin/notifications`, org = null } = {}) {
  const status = getChannelStatus()
  const results = []
  const texted = new Set()

  const attempt = async (channel, to, send) => {
    if (!status[channel]?.available) {
      results.push({ channel, to, status: 'skipped', reason: `${CHANNEL_LABELS[channel]} is not set up on this server` })
      return
    }
    if (org) {
      const use = await spendAllowance(USAGE_OF[channel], org, 1)
      if (!use.ok) {
        results.push({ channel, to, status: 'skipped', reason: use.message, limit: use.limit })
        return
      }
    }
    try {
      const r = await send()
      results.push({ channel, to, status: 'sent', provider: r.provider })
    } catch (e) {
      console.error(`notifications: ${channel} to ${config.manager_name} failed:`, e.message)
      results.push({ channel, to, status: 'failed', reason: e.message })
    }
  }

  const title = alertTitle(flagged, { test })
  for (const channel of channelsOf(config)) {
    if (channel === 'sms') {
      if (!config.manager_phone) { results.push({ channel, status: 'skipped', reason: 'No phone number on this alert' }); continue }
      texted.add(normalizePhone(config.manager_phone))
      await attempt('sms', config.manager_phone, () => sendSms(config.manager_phone, shortAlert(config, flagged, { test, url })))
    } else if (channel === 'email') {
      if (!config.manager_email) { results.push({ channel, status: 'skipped', reason: 'No email address on this alert' }); continue }
      await attempt('email', config.manager_email, () => sendEmail(config.manager_email, title, longAlert(config, flagged, { test, url })))
    } else if (channel === 'push') {
      await attempt('push', 'Pushover', () => sendPush(config.pushover_user_key, {
        title, message: longAlert(config, flagged, { test, url }), url, urlTitle: 'Review projects',
        priority: config.enable_escalation ? 1 : 0,
      }))
    }
  }

  // Executive text: projects whose Escalation Level is "Executives" also go by text to the escalation phone.
  if (config.enable_escalation && config.escalation_phone) {
    const exec = test ? flagged : flagged.filter(fp => fp.project?.tbMDEscalationLevel === 'Executives')
    const phone = normalizePhone(config.escalation_phone)
    if (!test && exec.length === 0) {
      results.push({ channel: 'sms', to: config.escalation_phone, status: 'skipped', reason: 'No project is at the Executives escalation level' })
    } else if (texted.has(phone)) {
      results.push({ channel: 'sms', to: config.escalation_phone, status: 'skipped', reason: 'Same number already texted' })
    } else {
      await attempt('sms', config.escalation_phone, () =>
        sendSms(config.escalation_phone, shortAlert(config, exec, { test, url }).replace('Timebars alert', 'Timebars EXECUTIVE alert')))
    }
  }

  return { sent: results.filter(r => r.status === 'sent').length, results }
}
