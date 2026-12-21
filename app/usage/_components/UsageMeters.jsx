// Meters for one organisation, and who used what this month (Usage page). Server component, no state.

const bar = (m) => (m.full || m.percent >= 100 ? 'bg-red-600' : m.warn ? 'bg-amber-500' : 'bg-green-600')

function Meter({ m }) {
  if (m.unlimited) {
    return <div className="rounded-lg border p-4"><div className="font-semibold">{m.label}</div><div className="text-sm text-gray-600 mt-1">No limit</div></div>
  }
  if (!m.allowance) {
    return <div className="rounded-lg border p-4 opacity-70"><div className="font-semibold">{m.label}</div><div className="text-sm text-gray-600 mt-1">Not in your subscription</div></div>
  }
  return (
    <div className="rounded-lg border p-4">
      <div className="flex items-baseline justify-between gap-2">
        <div className="font-semibold">{m.label}</div>
        <div className="text-sm text-gray-700">{m.known ? `${m.used} of ${m.limit}` : 'not known right now'}</div>
      </div>
      <div className="mt-2 h-3 w-full rounded bg-gray-200" aria-hidden="true">
        <div className={`h-3 rounded ${bar(m)}`} style={{ width: `${Math.min(100, m.percent || 0)}%` }} />
      </div>
      <div className="mt-1 text-xs text-gray-500">
        {m.monthly ? 'This month' : 'Kept now (live and archived)'}{m.extra ? `, includes ${m.extra} extra` : ''}
        {m.full ? ' - used up' : m.warn ? ` - ${m.percent}% used` : ''}
      </div>
    </div>
  )
}

const KIND_LABEL = { ai: 'AI credits', texts: 'Texts', messages: 'Emails and Pushover' }

export default function UsageMeters({ summary, showPeople }) {
  return (
    <section>
      <div className="grid gap-4 sm:grid-cols-2">
        {summary.meters.map(m => <Meter key={m.key} m={m} />)}
      </div>
      {!summary.countersOn && (
        <p className="mt-3 text-sm text-gray-500">Usage counting is not set up on this server (ACTIVITY_URL), so nothing is limited.</p>
      )}
      <p className="mt-3 text-sm text-gray-500">
        An AI question or a quick change uses 1 credit; a job that writes a lot (a WBS, a whole project, a portfolio review) uses 3.
      </p>
      {showPeople && summary.people.length > 0 && (
        <div className="mt-6">
          <h2 className="text-xl font-bold text-gray-900">Who used what this month</h2>
          <table className="mt-2 w-full text-sm">
            <thead><tr className="text-left text-gray-600"><th className="py-1">Person</th><th>What</th><th className="text-right">Used</th></tr></thead>
            <tbody>
              {summary.people.map(p => (
                <tr key={`${p.kind}-${p.email}`} className="border-t">
                  <td className="py-1">{p.email || 'Scheduled alerts'}</td><td>{KIND_LABEL[p.kind] || p.kind}</td><td className="text-right">{p.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
