// lib/notifications/providers.js — server only. One function per delivery channel, each calling its provider's
// HTTP API directly with keys from process.env (never from the request, never sent to the browser).
// Every function resolves to { ok: true, provider, id } or throws an Error with a message fit to show an admin.

import { getProviders, smsProvider } from '@/lib/notifications/channels'

const env = name => (process.env[name] || '').trim()

async function readError(res, fallback) {
  let body = null
  try { body = await res.json() } catch { /* not JSON */ }
  const detail = body?.message || body?.errors?.join?.(', ') || body?.error || ''
  return new Error(`${fallback} (HTTP ${res.status}${detail ? `: ${detail}` : ''})`)
}

// "(416) 555-0199", "416-555-0199", "+1 416 555 0199" -> "+14165550199". Ten digits are taken as North American.
export function normalizePhone(raw) {
  const s = String(raw || '').trim()
  const digits = s.replace(/\D/g, '')
  if (!digits) return ''
  if (s.startsWith('+')) return `+${digits}`
  if (digits.length === 10) return `+1${digits}`
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`
  return `+${digits}`
}

const validPhone = p => /^\+\d{8,15}$/.test(p)
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim())

// ── Text message ────────────────────────────────────────────────────────────────

async function sendBrevoSms(to, message) {
  const res = await fetch('https://api.brevo.com/v3/transactionalSMS/send', {
    method: 'POST',
    headers: { 'api-key': env('BREVO_API_KEY'), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: env('BREVO_SMS_SENDER'),
      recipient: to.replace(/^\+/, ''),
      content: message,
      type: 'transactional',
    }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw await readError(res, 'Brevo did not send the text message')
  const body = await res.json().catch(() => ({}))
  return { ok: true, provider: 'Brevo', id: body.messageId ?? body.reference ?? null }
}

async function sendTwilioSms(to, message) {
  const sid = env('TWILIO_ACCOUNT_SID')
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${env('TWILIO_AUTH_TOKEN')}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: to, From: env('TWILIO_PHONE_NUMBER'), Body: message }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw await readError(res, 'Twilio did not send the text message')
  const body = await res.json().catch(() => ({}))
  return { ok: true, provider: 'Twilio', id: body.sid || null }
}

export async function sendSms(rawTo, message) {
  const to = normalizePhone(rawTo)
  if (!validPhone(to)) throw new Error(`"${rawTo || ''}" is not a phone number. Use the country code, e.g. +1 416 555 0199.`)
  const which = smsProvider()
  if (!which) throw new Error('Text messages are not set up on this server (no Brevo or Twilio keys).')
  // Keep alerts short. Never add STOP wording: Brevo turns a transactional SMS with a stop code into marketing.
  const text = message.length > 600 ? `${message.slice(0, 597)}...` : message
  return which === 'brevo' ? sendBrevoSms(to, text) : sendTwilioSms(to, text)
}

// ── Email ───────────────────────────────────────────────────────────────────────

export async function sendEmail(to, subject, text) {
  if (!validEmail(to)) throw new Error(`"${to || ''}" is not an email address.`)
  if (!getProviders().brevoEmail.configured) throw new Error('Email alerts are not set up on this server (no Brevo key or sender).')
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env('BREVO_API_KEY'), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: env('NOTIFICATION_EMAIL_FROM'), name: env('NOTIFICATION_EMAIL_NAME') || 'Timebars Alerts' },
      to: [{ email: String(to).trim() }],
      subject,
      textContent: text,
    }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw await readError(res, 'Brevo did not send the email')
  const body = await res.json().catch(() => ({}))
  return { ok: true, provider: 'Brevo', id: body.messageId || null }
}

// ── Push (Pushover) ─────────────────────────────────────────────────────────────

export async function sendPush(userKey, { title, message, url, urlTitle, priority = 0 }) {
  const user = String(userKey || '').trim() || env('PUSHOVER_USER_KEY')
  if (!getProviders().pushover.configured) throw new Error('Push alerts are not set up on this server (no Pushover app token).')
  if (!user) throw new Error('No Pushover user key for this person, and no PUSHOVER_USER_KEY fallback on the server.')
  const res = await fetch('https://api.pushover.net/1/messages.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      token: env('PUSHOVER_APP_TOKEN'),
      user,
      title: title || 'Timebars alert',
      message: message.length > 1024 ? `${message.slice(0, 1021)}...` : message,
      priority: String(priority),
      ...(url ? { url, url_title: urlTitle || 'Open' } : {}),
    }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw await readError(res, 'Pushover did not send the alert')
  const body = await res.json().catch(() => ({}))
  return { ok: true, provider: 'Pushover', id: body.request || null }
}
