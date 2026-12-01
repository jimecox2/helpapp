// Which delivery channels this server can use (from getChannelStatus(): booleans and provider names only).
import Link from 'next/link'
import { MessageSquare, Mail, Smartphone, CheckCircle2, CircleSlash } from 'lucide-react'

const ITEMS = [
  { key: 'sms', label: 'Text message', Icon: MessageSquare },
  { key: 'email', label: 'Email', Icon: Mail },
  { key: 'push', label: 'Pushover push', Icon: Smartphone },
]

export default function ChannelStatusBar({ channels, isAdmin = false }) {
  const none = ITEMS.every(i => !channels[i.key]?.available)
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-gray-900">Ways alerts can be sent on this server</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {ITEMS.map(({ key, label, Icon }) => {
          const c = channels[key] || {}
          return (
            <span key={key}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ${c.available
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-gray-100 text-gray-500 border border-gray-200'}`}>
              <Icon className="h-4 w-4" />
              {label}
              {c.available
                ? <><CheckCircle2 className="h-4 w-4" /><span className="text-xs">via {c.provider}</span></>
                : <><CircleSlash className="h-4 w-4" /><span className="text-xs">not set up</span></>}
            </span>
          )
        })}
      </div>
      {none ? (
        <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          No way to send alerts is set up yet, so nothing can be delivered.{' '}
          {isAdmin
            ? <>Add a Brevo, Twilio or Pushover key: <Link href="/admin/notifications/setup" className="underline">Notification Setup</Link>.</>
            : 'Ask your Administrator to set up text messages or email.'}
        </p>
      ) : (
        <p className="mt-2 text-xs text-gray-500">
          Only these appear when you choose how a person is alerted.
          {isAdmin && <> Add or change them on <Link href="/admin/notifications/setup" className="underline">Notification Setup</Link>.</>}
        </p>
      )}
    </section>
  )
}
