// Project alerts: which channels a server offers from its keys, and that deliverAlert() sends on the person's
// channels through the right provider. Brevo, Twilio and Pushover are stubbed (global fetch); no key needed.
//   npm run test:notifications
import assert from 'assert'

const sent = []
globalThis.fetch = async (url, init = {}) => {
  const u = String(url)
  const body = init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : init.body ? JSON.parse(init.body) : null
  sent.push({ url: u, headers: init.headers || {}, body })
  const ok = (j) => new Response(JSON.stringify(j), { status: 201, headers: { 'Content-Type': 'application/json' } })
  if (u.includes('brevo.com/v3/transactionalSMS')) return ok({ messageId: 1 })
  if (u.includes('brevo.com/v3/smtp/email')) return ok({ messageId: '<m@x>' })
  if (u.includes('api.twilio.com')) return ok({ sid: 'SM1' })
  if (u.includes('api.pushover.net')) return ok({ status: 1, request: 'r1' })
  return new Response('{}', { status: 404 })
}

const KEYS = ['BREVO_API_KEY', 'BREVO_SMS_SENDER', 'NOTIFICATION_EMAIL_FROM', 'TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN',
  'TWILIO_PHONE_NUMBER', 'PUSHOVER_APP_TOKEN', 'PUSHOVER_USER_KEY', 'SMS_PROVIDER']
const setEnv = (vals) => { KEYS.forEach(k => delete process.env[k]); Object.assign(process.env, vals) }

const { getChannelStatus, getProviders } = await import('../lib/notifications/channels.js')
const { normalizePhone } = await import('../lib/notifications/providers.js')
const { deliverAlert, shortAlert } = await import('../lib/notifications/deliver.js')

// No keys: nothing offered.
setEnv({})
assert.deepStrictEqual(Object.values(getChannelStatus()).map(c => c.available), [false, false, false])

// Twilio only.
setEnv({ TWILIO_ACCOUNT_SID: 'AC1', TWILIO_AUTH_TOKEN: 't', TWILIO_PHONE_NUMBER: '+14165550100' })
assert.strictEqual(getChannelStatus().sms.provider, 'Twilio')
assert.strictEqual(getChannelStatus().email.available, false)

// Brevo and Twilio: Brevo sends texts unless SMS_PROVIDER=twilio. Brevo also brings email.
const both = { BREVO_API_KEY: 'xkeysib-1', BREVO_SMS_SENDER: '18005550199', NOTIFICATION_EMAIL_FROM: 'alerts@x.com',
  TWILIO_ACCOUNT_SID: 'AC1', TWILIO_AUTH_TOKEN: 't', TWILIO_PHONE_NUMBER: '+14165550100', PUSHOVER_APP_TOKEN: 'p' }
setEnv(both)
assert.deepStrictEqual(getChannelStatus(), {
  sms: { available: true, provider: 'Brevo' }, email: { available: true, provider: 'Brevo' }, push: { available: true, provider: 'Pushover' },
})
setEnv({ ...both, SMS_PROVIDER: 'twilio' })
assert.strictEqual(getChannelStatus().sms.provider, 'Twilio')
// Key values never leave channels.js: only names and set / not set.
assert.ok(!JSON.stringify(getProviders()).includes('xkeysib-1'))

assert.strictEqual(normalizePhone('(416) 555-0199'), '+14165550199')
assert.strictEqual(normalizePhone('1 416 555 0199'), '+14165550199')
assert.strictEqual(normalizePhone('+44 20 7946 0958'), '+442079460958')

const flagged = [
  { project: { tbName: 'ERP Upgrade', tbID: 'P1', tbMDEscalationLevel: 'Executives' }, evaluation: { issues: ['🚨 Red health on a high-value project'] } },
  { project: { tbName: 'Website', tbID: 'P2' }, evaluation: { issues: ['Budget 30% over'] } },
]
const person = { manager_name: 'Dana', manager_phone: '416-555-0199', manager_email: 'dana@x.com', primary_channel: 'sms',
  secondary_channel: 'email', enable_escalation: true, escalation_phone: '+1 647 555 0100' }

// Brevo: text to the person, email to the person, executive text with only the Executives project.
setEnv(both)
sent.length = 0
let r = await deliverAlert(person, flagged, { url: 'https://cloud.x/admin/notifications' })
assert.strictEqual(r.sent, 3, JSON.stringify(r.results))
const [sms1, mail, sms2] = sent
assert.ok(sms1.url.endsWith('/v3/transactionalSMS/send'))
assert.strictEqual(sms1.headers['api-key'], 'xkeysib-1')
assert.deepStrictEqual([sms1.body.sender, sms1.body.recipient, sms1.body.type], ['18005550199', '14165550199', 'transactional'])
assert.ok(sms1.body.content.includes('2 projects need attention') && sms1.body.content.includes('ERP Upgrade (P1): Red health'))
assert.ok(!/stop/i.test(sms1.body.content), 'no STOP wording in transactional texts')
assert.ok(mail.url.endsWith('/v3/smtp/email'))
assert.deepStrictEqual(mail.body.to, [{ email: 'dana@x.com' }])
assert.ok(mail.body.textContent.includes('Budget 30% over'))
assert.strictEqual(sms2.body.recipient, '16475550100')
assert.ok(sms2.body.content.includes('EXECUTIVE') && sms2.body.content.includes('ERP Upgrade') && !sms2.body.content.includes('Website'))

// Twilio sends the texts when chosen.
setEnv({ ...both, SMS_PROVIDER: 'twilio' })
sent.length = 0
r = await deliverAlert({ ...person, secondary_channel: null, enable_escalation: false }, flagged)
assert.strictEqual(r.sent, 1)
assert.ok(sent[0].url.includes('api.twilio.com') && sent[0].body.To === '+14165550199' && sent[0].body.From === '+14165550100')

// No second channel is stored as the primary again (Strapi requires one): it is sent once.
sent.length = 0
r = await deliverAlert({ ...person, primary_channel: 'sms', secondary_channel: 'sms', enable_escalation: false }, flagged)
assert.strictEqual(r.sent, 1)
assert.strictEqual(sent.length, 1)

// A channel the server has no keys for is skipped, not failed.
setEnv({ PUSHOVER_APP_TOKEN: 'p', PUSHOVER_USER_KEY: 'u-default' })
sent.length = 0
r = await deliverAlert(person, flagged)
assert.deepStrictEqual(r.results.map(x => x.status), ['skipped', 'skipped', 'skipped'])
assert.strictEqual(sent.length, 0)

// Pushover uses the person's own key, else the default.
sent.length = 0
r = await deliverAlert({ manager_name: 'Lee', primary_channel: 'push', pushover_user_key: 'u-lee' }, flagged)
assert.strictEqual(r.sent, 1)
assert.strictEqual(sent[0].body.user, 'u-lee')
sent.length = 0
await deliverAlert({ manager_name: 'Lee', primary_channel: 'push' }, flagged)
assert.strictEqual(sent[0].body.user, 'u-default')

// Without Executives projects there is no executive text; a test sends it anyway.
setEnv(both)
sent.length = 0
const notExec = flagged.slice(1)
r = await deliverAlert({ ...person, secondary_channel: null }, notExec)
assert.strictEqual(r.sent, 1)
assert.strictEqual(r.results[1].status, 'skipped')
sent.length = 0
r = await deliverAlert({ ...person, secondary_channel: null }, notExec, { test: true })
assert.strictEqual(r.sent, 2)
assert.ok(sent.every(s => s.body.content.startsWith('[TEST]')))

// Bad phone fails that channel only.
r = await deliverAlert({ ...person, manager_phone: 'abc', enable_escalation: false }, flagged)
assert.deepStrictEqual(r.results.map(x => x.status), ['failed', 'sent'])

// A test with no projects still says something useful.
assert.ok(shortAlert({ manager_name: 'Dana' }, [], { test: true }).includes('reach this phone'))

console.log('notifications: all checks passed')
