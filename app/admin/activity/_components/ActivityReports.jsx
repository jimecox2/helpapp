'use client'
// Activity report tables with filters. Data: /api/activity/<report> (tenant rule applied on the server).
import { useCallback, useEffect, useState } from 'react'

const REPORTS = [
  { id: 'accounts', label: 'Accounts', api: 'accounts', note: 'Every account, when it was made, and sign-ins in the date range.' },
  { id: 'logins', label: 'Sign-ins', api: 'events', fixed: { event: 'login' }, note: 'Each sign-in, newest first.' },
  { id: 'failed', label: 'Failed sign-ins', api: 'events', fixed: { event: 'login_failed' }, note: 'Refused sign-ins (wrong password, blocked or unconfirmed account).' },
  { id: 'pages', label: 'Pages', api: 'pages', note: 'Views, people and visible time on each page or app view.' },
  { id: 'functions', label: 'App functions', api: 'functions', note: 'How often app functions were used (load, publish, import, AI, reports ...).' },
  { id: 'timeline', label: 'Event log', api: 'events', note: 'Every event in order. Filter by email to see one person\'s timeline.' },
]
const APPS = [['', 'All apps'], ['www', 'Website'], ['cloud', 'Timebars Cloud'], ['run', 'Apps (AB/TB/CB)']]
const EVENTS = ['', 'login', 'login_failed', 'logout', 'account_created', 'page_view', 'page_time', 'fn_call', 'error']
const APP_NAMES = { www: 'Website', cloud: 'Cloud', run: 'App', sync: 'Account sync' }

const iso = (d) => d.toISOString().slice(0, 10)
const when = (v) => (v ? new Date(v).toLocaleString() : '')
const mins = (ms) => {
  const n = Number(ms) || 0
  if (n < 60000) return `${Math.round(n / 1000)} s`
  if (n < 3600000) return `${(n / 60000).toFixed(1)} min`
  return `${(n / 3600000).toFixed(1)} h`
}
const propsText = (p) => (p ? Object.entries(p).filter(([, v]) => v !== null && v !== '').map(([k, v]) => `${k}: ${v}`).join(', ') : '')

function columns(report, all) {
  const cust = all ? [['Customer', (r) => r.customer_id]] : []
  switch (report) {
    case 'accounts': return [['Email', (r) => r.email], ['Name', (r) => r.username], ...cust, ['Role', (r) => r.primary_role],
      ['Account made', (r) => when(r.created_at)], ['Last sign-in', (r) => when(r.last_login)], ['Sign-ins', (r) => r.logins]]
    case 'pages': return [['App', (r) => APP_NAMES[r.app] || r.app], ['Page / view', (r) => r.path], ['Views', (r) => r.views],
      ['People', (r) => r.users], ['Total time', (r) => mins(r.total_ms)], ['Average time', (r) => mins(r.avg_ms)]]
    case 'functions': return [['App', (r) => APP_NAMES[r.app] || r.app], ['Function', (r) => r.fn], ['File type', (r) => r.file_type],
      ['Calls', (r) => r.calls], ['People', (r) => r.users]]
    default: return [['When', (r) => when(r.ts)], ['App', (r) => APP_NAMES[r.app] || r.app], ['Event', (r) => r.event],
      ['Email', (r) => r.email], ...cust, ['Page / view', (r) => r.path], ['Time', (r) => (r.duration_ms ? mins(r.duration_ms) : '')],
      ['Details', (r) => propsText(r.props)], ['Browser', (r) => r.ua]]
  }
}

export default function ActivityReports({ all }) {
  const today = new Date()
  const [report, setReport] = useState('accounts')
  const [filters, setFilters] = useState({
    from: iso(new Date(today.getTime() - 30 * 86400000)), to: iso(new Date(today.getTime() + 86400000)),
    app: '', event: '', email: '', path: '', customer_id: '',
  })
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const def = REPORTS.find((r) => r.id === report)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    const q = new URLSearchParams({ ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), ...(def.fixed || {}), limit: '1000' })
    try {
      const res = await fetch(`/api/activity/${def.api}?${q}`, { cache: 'no-store' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || `Error ${res.status}`)
      setRows(body.rows || [])
    } catch (e) {
      setRows([]); setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [filters, def])

  useEffect(() => { load() }, [report]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))
  const input = 'rounded border border-gray-300 px-2 py-1 text-sm'
  const cols = columns(report, all)
  const showApp = report !== 'accounts'
  const showEvent = report === 'timeline'
  const showPath = ['pages', 'timeline'].includes(report)

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4" role="tablist">
        {REPORTS.map((r) => (
          <button key={r.id} role="tab" aria-selected={report === r.id} onClick={() => setReport(r.id)}
            className={`rounded-md px-3 py-1.5 text-sm border ${report === r.id ? 'bg-tbBlue text-white border-tbBlue' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>
            {r.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-gray-600 mb-3">{def.note}</p>

      <form className="flex flex-wrap items-end gap-3 mb-4 rounded-md border border-gray-200 bg-white p-3"
        onSubmit={(e) => { e.preventDefault(); load() }}>
        <label className="text-xs text-gray-600">From<br /><input type="date" className={input} value={filters.from} onChange={set('from')} /></label>
        <label className="text-xs text-gray-600">To<br /><input type="date" className={input} value={filters.to} onChange={set('to')} /></label>
        {showApp && (
          <label className="text-xs text-gray-600">App<br />
            <select className={input} value={filters.app} onChange={set('app')}>{APPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
        )}
        {showEvent && (
          <label className="text-xs text-gray-600">Event<br />
            <select className={input} value={filters.event} onChange={set('event')}>{EVENTS.map((v) => <option key={v} value={v}>{v || 'All events'}</option>)}</select>
          </label>
        )}
        {report !== 'pages' && report !== 'functions' && (
          <label className="text-xs text-gray-600">Email contains<br /><input className={input} value={filters.email} onChange={set('email')} /></label>
        )}
        {showPath && <label className="text-xs text-gray-600">Page contains<br /><input className={input} value={filters.path} onChange={set('path')} /></label>}
        {all && <label className="text-xs text-gray-600">Customer ID<br /><input className={input} placeholder="all" value={filters.customer_id} onChange={set('customer_id')} /></label>}
        <button type="submit" className="rounded-md bg-tbBlue px-4 py-1.5 text-sm text-white hover:opacity-90">Show</button>
        <span className="text-sm text-gray-500">{loading ? 'Loading…' : `${rows.length} row${rows.length === 1 ? '' : 's'}`}</span>
      </form>

      {error && <p role="alert" className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="overflow-x-auto rounded-md border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="text-left text-gray-500 border-b bg-gray-50">
            <tr>{cols.map(([h]) => <th key={h} className="py-2 px-3 whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b last:border-0">
                {cols.map(([h, f]) => <td key={h} className="py-1.5 px-3 align-top">{f(r) ?? ''}</td>)}
              </tr>
            ))}
            {!rows.length && !loading && <tr><td colSpan={cols.length} className="py-6 text-center text-gray-500">No activity in this range.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
