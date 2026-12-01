// lib/notifications/channels.js — server only.
// Which delivery channels this server can use, read from its environment (.env.local / tbown secrets.env).
// Nothing here returns a key's value: only whether each one is set, so the result is safe to show in the UI.
//
//   Text message (sms):  Brevo (BREVO_API_KEY + BREVO_SMS_SENDER) or Twilio (TWILIO_ACCOUNT_SID,
//                        TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER). Both set: Brevo, unless SMS_PROVIDER=twilio.
//   Email (email):       Brevo (BREVO_API_KEY + NOTIFICATION_EMAIL_FROM).
//   Push (push):         Pushover (PUSHOVER_APP_TOKEN). Each person's own Pushover user key is saved on their
//                        alert; PUSHOVER_USER_KEY is the fallback for people without one.

const has = name => typeof process.env[name] === 'string' && process.env[name].trim() !== ''

const provider = (label, required, optional = []) => {
  const missing = required.filter(n => !has(n))
  return {
    label,
    configured: missing.length === 0,
    keys: [...required.map(name => ({ name, set: has(name), required: true })),
      ...optional.map(name => ({ name, set: has(name), required: false }))],
    missing,
  }
}

export function getProviders() {
  return {
    brevoSms: provider('Brevo text messages', ['BREVO_API_KEY', 'BREVO_SMS_SENDER']),
    brevoEmail: provider('Brevo email', ['BREVO_API_KEY', 'NOTIFICATION_EMAIL_FROM']),
    twilio: provider('Twilio text messages', ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER']),
    pushover: provider('Pushover push alerts', ['PUSHOVER_APP_TOKEN'], ['PUSHOVER_USER_KEY']),
    automatic: provider('Automatic checks (cron)', ['NOTIFICATION_STRAPI_KEY'],
      ['NOTIFICATION_CRON_SECRET', 'SYSTEM_ADMIN_EMAIL']),
  }
}

// Which SMS provider sends texts: SMS_PROVIDER=brevo|twilio picks one when both are set.
export function smsProvider(providers = getProviders()) {
  const wanted = (process.env.SMS_PROVIDER || '').trim().toLowerCase()
  if (wanted === 'twilio' && providers.twilio.configured) return 'twilio'
  if (wanted === 'brevo' && providers.brevoSms.configured) return 'brevo'
  if (providers.brevoSms.configured) return 'brevo'
  if (providers.twilio.configured) return 'twilio'
  return null
}

export const CHANNEL_LABELS = {
  sms: 'Text message (SMS)',
  email: 'Email',
  push: 'Push alert (Pushover app)',
}

// The channels people can pick on an alert. Safe for client components (booleans and names only).
export function getChannelStatus() {
  const p = getProviders()
  const sms = smsProvider(p)
  return {
    sms: { available: !!sms, provider: sms === 'brevo' ? 'Brevo' : sms === 'twilio' ? 'Twilio' : null },
    email: { available: p.brevoEmail.configured, provider: p.brevoEmail.configured ? 'Brevo' : null },
    push: { available: p.pushover.configured, provider: p.pushover.configured ? 'Pushover' : null },
  }
}
