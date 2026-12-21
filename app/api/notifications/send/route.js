// app/api/notifications/send/route.js
// POST { notificationId, test } from Project Alerts (signed in, cookie session).
//   test false: checks the caller's in-progress projects against that alert's thresholds and sends only if
//               something is flagged ("Send now"). Quiet hours are not applied: a person pressed the button.
//   test true:  Administrator only. Sends the alert on every channel it uses, ignoring thresholds, quiet hours
//               and the once-a-day limit, so the Administrator can see texts and emails arrive.
import { NextResponse } from 'next/server'
import { getNotificationCaller } from '@/lib/notifications/access'
import { getNotification, fetchProjectDataFromPubset, updateNotification } from '@/crud/coreCrud'
import { evaluateInProgressProjects } from '@/lib/notifications/notificationEvaluator'
import { deliverAlert } from '@/lib/notifications/deliver'
import { FRONTEND_URL } from '@/config/site'
import { userHasAddon, addonMissingText } from '@/lib/license/addons'

export const dynamic = 'force-dynamic'

export async function POST(request) {
  const caller = await getNotificationCaller()
  if (!caller.jwt) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })
  // Notifications and Alerts add-on (Jim, 21 Dec 2026). The setup page's channel test (/api/notifications/test) is not gated.
  if (!(await userHasAddon(caller.user.email, caller.jwt, 'alerts'))) {
    return NextResponse.json({ error: addonMissingText('alerts'), addonMissing: 'alerts' }, { status: 403 })
  }

  let body = {}
  try { body = await request.json() } catch { /* empty body */ }
  const id = Number(body.notificationId)
  const test = body.test === true
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'Which alert? notificationId is missing.' }, { status: 400 })
  if (test && !caller.isAdmin) return NextResponse.json({ error: 'Only an Administrator can send a test alert.' }, { status: 403 })

  let config
  try {
    config = await getNotification(id, caller.jwt) // Strapi only returns alerts this login may read
  } catch {
    return NextResponse.json({ error: 'That alert was not found, or you cannot use it.' }, { status: 404 })
  }
  if (!test && !config.is_active) return NextResponse.json({ error: 'This alert is turned off. Turn it on first.' }, { status: 409 })

  let pjRows = []
  let projectNote = null
  try {
    pjRows = (await fetchProjectDataFromPubset(caller.user.email, caller.jwt)).pjRows || []
  } catch {
    projectNote = 'No published projects found for your login.'
  }

  const url = `${FRONTEND_URL}/admin/notifications`
  const evaluation = evaluateInProgressProjects(pjRows, [config])
  let flagged = evaluation.notifications[0]?.flaggedProjects || []

  if (test) {
    // Regardless of thresholds: use the flagged projects if any, otherwise up to three in-progress projects.
    if (flagged.length === 0) {
      flagged = pjRows.slice(0, 3).map(project => ({
        project,
        evaluation: { issues: ['Sample only, thresholds were not checked'], scenarios: [] },
      }))
    }
    const delivery = await deliverAlert(config, flagged, { test: true, url, org: { customerId: caller.user.customer_id, email: caller.user.email } })
    return NextResponse.json({ status: delivery.sent ? 'sent' : 'failed', test: true, projectCount: flagged.length, projectNote, ...delivery })
  }

  if (flagged.length === 0) {
    return NextResponse.json({ status: 'healthy', message: projectNote || 'No project crosses this alert\'s thresholds, so nothing was sent.' })
  }

  const delivery = await deliverAlert(config, flagged, { url, org: { customerId: caller.user.customer_id, email: caller.user.email } })
  if (delivery.sent > 0) {
    await updateNotification(caller.jwt, {
      data: {
        last_notification_sent: new Date().toISOString(),
        notification_count_today: (config.notification_count_today || 0) + 1,
      },
    }, config.id)
  }
  return NextResponse.json({ status: delivery.sent ? 'sent' : 'failed', projectCount: flagged.length, ...delivery })
}
