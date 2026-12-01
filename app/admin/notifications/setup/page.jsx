// /admin/notifications/setup — Notification Setup (IT), Administrators only.
// Shows which provider keys this server has (set / not set, never the values), where to put them,
// and test buttons. People's own alert settings stay on /admin/notifications.
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getNotificationCaller } from '@/lib/notifications/access'
import { getProviders, getChannelStatus, smsProvider } from '@/lib/notifications/channels'
import { getMyOrders, getNotificationsByOrder } from '@/crud/coreCrud'
import ChannelStatusBar from '../_components/ChannelStatusBar'
import SendAlertButton from '../_components/SendAlertButton'
import ChannelTest from './ChannelTest'

export const metadata = { title: 'Notification Setup' }
export const dynamic = 'force-dynamic'

const CARDS = [
  {
    id: 'pushover', title: 'Pushover', providers: ['pushover'],
    text: 'Push alerts to the Pushover phone app (a one-time app purchase per person, no carrier registration). Each person can put their own Pushover user key on their alert.',
    notes: [
      ['PUSHOVER_APP_TOKEN', 'pushover.net, scroll to Your Applications, Create an Application/API Token, open it and copy its API Token/Key (30 letters and digits). Not the user key.'],
      ['PUSHOVER_USER_KEY', 'Optional default person: Your User Key at the top of the pushover.net dashboard (30 letters and digits). Not the ...@pomail.net address, which is for email-to-push.'],
    ],
  },
  {
    id: 'brevo', title: 'Brevo', providers: ['brevoSms', 'brevoEmail'],
    text: 'Email alerts, and text messages, from the Brevo account already used for sign-up email. Texts need a paid Brevo SMS plan and, for Canada and the USA, a registered toll-free sender number (Transactional SMS, Configuration). Email works without SMS.',
    notes: [
      ['BREVO_API_KEY', 'Brevo, SMTP & API, API Keys. An API key (xkeysib-...), not the SMTP key.'],
      ['BREVO_SMS_SENDER', 'The registered sender: your toll-free number with country code, e.g. 18005550199.'],
      ['NOTIFICATION_EMAIL_FROM', 'A sender address verified in Brevo, e.g. alerts@yourcompany.com.'],
    ],
  },
  {
    id: 'twilio', title: 'Twilio (optional)', providers: ['twilio'],
    text: 'A second way to send text messages. Used only when Brevo text messages are not set up, or when SMS_PROVIDER=twilio.',
    notes: [
      ['TWILIO_ACCOUNT_SID', 'Twilio Console, Account Info.'],
      ['TWILIO_AUTH_TOKEN', 'Twilio Console, Account Info.'],
      ['TWILIO_PHONE_NUMBER', 'Your Twilio number with country code, e.g. +14165550199.'],
    ],
  },
  {
    id: 'automatic', title: 'Automatic checks', providers: ['automatic'],
    text: 'The scheduled run (send-notification.sh from cron) checks projects and sends alerts. Publishing with Auto Alert works without these.',
    notes: [
      ['NOTIFICATION_STRAPI_KEY', 'A Strapi API token (read) the scheduled run uses to read alerts and projects.'],
      ['NOTIFICATION_CRON_SECRET', 'Optional: the cron call must send it. Set the same value for send-notification.sh.'],
      ['SYSTEM_ADMIN_EMAIL', 'Optional: whose licences and projects the scheduled run reads.'],
    ],
  },
]

export default async function NotificationSetupPage() {
  const caller = await getNotificationCaller()
  if (!caller.session) redirect('/auth/signin?callbackUrl=/admin/notifications/setup')
  if (!caller.isAdmin) redirect('/admin/notifications')

  const providers = getProviders()
  const channels = getChannelStatus()
  const sms = smsProvider(providers)

  const people = []
  try {
    for (const order of await getMyOrders(caller.user.email, caller.jwt)) {
      for (const n of await getNotificationsByOrder(order.id, caller.jwt)) {
        people.push({ ...n, licence: order.product?.name || `Order ${order.id}` })
      }
    }
  } catch (e) {
    console.error('notification setup: could not read alerts:', e.message)
  }

  const keyState = (name) => {
    for (const p of Object.values(providers)) {
      const k = p.keys.find(x => x.name === name)
      if (k) return k.set
    }
    return false
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">Notification Setup (IT)</h1>
            <p className="text-gray-600 mt-2 max-w-3xl">
              Administrators only. Connect this server to Brevo, Twilio or Pushover, then test each one.
              Project managers choose who gets alerts and at which thresholds on{' '}
              <Link href="/admin/notifications" className="text-blue-700 underline">Project Alerts</Link>.
            </p>
          </div>
          <Link href="/admin/notifications" className="inline-flex items-center px-3 py-2 text-sm rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-100">
            ← Project Alerts
          </Link>
        </div>

        <ChannelStatusBar channels={channels} isAdmin />

        <section className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 space-y-1">
          <p className="font-semibold">Where the keys go</p>
          <p>Keys are never typed into this page. Put them on the server:</p>
          <ul className="list-disc ml-5 space-y-1">
            <li><strong>Servers:</strong> in the tbown package <code>secrets.env</code>, then run <code>./deploy-all.sh</code> (no rebuild).</li>
            <li><strong>VS Code (dev):</strong> in helpapp <code>.env.local</code>, then restart <code>npm run dev</code>.</li>
          </ul>
          <p>An empty key turns that channel off, and it disappears from the choices on Project Alerts.</p>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          {CARDS.map(card => {
            const ok = card.providers.some(p => providers[p].configured)
            const inUse = (card.id === 'brevo' && sms === 'brevo') || (card.id === 'twilio' && sms === 'twilio')
            return (
              <section key={card.id} className="rounded-lg border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-gray-900">{card.title}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ok ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                    {ok ? 'Connected' : 'Not set up'}
                  </span>
                </div>
                {inUse && <p className="mt-1 text-xs font-medium text-green-700">Sends this server&apos;s text messages.</p>}
                <p className="mt-2 text-sm text-gray-600">{card.text}</p>
                <ul className="mt-3 space-y-2">
                  {card.notes.map(([name, help]) => (
                    <li key={name} className="text-sm">
                      <span className={`mr-2 inline-block w-14 rounded text-center text-xs font-medium ${keyState(name) ? 'bg-green-100 text-green-800' : 'bg-red-50 text-red-700'}`}>
                        {keyState(name) ? 'set' : 'missing'}
                      </span>
                      <code className="text-gray-900">{name}</code>
                      <div className="ml-16 text-xs text-gray-500">{help}</div>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>

        <ChannelTest channels={channels} defaultEmail={caller.user.email} />

        <section className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-gray-900">Test a person&apos;s alert</h2>
          <p className="mt-1 text-sm text-gray-600">
            <strong>Send test</strong> sends that person&apos;s alert right now on every channel it uses, ignoring thresholds,
            quiet hours and the once-a-day limit. It uses your published projects as the sample.
          </p>
          {people.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">
              Nobody is set up yet. Add people on <Link href="/admin/notifications" className="underline">Project Alerts</Link>.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-100">
              {people.map(p => (
                <li key={p.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div className="text-sm">
                    <div className="font-medium text-gray-900">{p.manager_name} {!p.is_active && <span className="text-xs text-gray-500">(alerts off)</span>}</div>
                    <div className="text-xs text-gray-500">
                      {p.licence} · {p.primary_channel || 'push'}{p.secondary_channel && p.secondary_channel !== 'none' && p.secondary_channel !== p.primary_channel ? ` + ${p.secondary_channel}` : ''}
                      {p.enable_escalation && p.escalation_phone ? ` · executive text ${p.escalation_phone}` : ''}
                    </div>
                  </div>
                  <SendAlertButton notificationId={p.id} isAdmin showSendNow={false} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
