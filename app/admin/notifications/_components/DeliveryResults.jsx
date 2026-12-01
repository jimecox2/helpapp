// One line per channel from deliverAlert(): sent, skipped or failed, and why.
'use client'

const NAMES = { sms: 'Text', email: 'Email', push: 'Pushover' }
const STYLE = { sent: 'text-green-700', skipped: 'text-gray-500', failed: 'text-red-600' }

export default function DeliveryResults({ results }) {
  if (!results?.length) return null
  return (
    <ul className="mt-1 space-y-0.5 text-xs">
      {results.map((r, i) => (
        <li key={i} className={STYLE[r.status] || ''}>
          {NAMES[r.channel] || r.channel}{r.to ? ` to ${r.to}` : ''}: {r.status}
          {r.provider ? ` (${r.provider})` : ''}{r.reason ? `, ${r.reason}` : ''}
        </li>
      ))}
    </ul>
  )
}
