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

// Dates are the viewer's own days: a day runs from local midnight to the next local midnight.
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const localStart = (v) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d) }
const addDays = (v, n) => { const d = localStart(v); d.setDate(d.getDate() + n); return ymd(d) }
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
    case 'pages': return [...cust, ['App', (r) => APP_NAMES[r.app] || r.app], ['Page / view', (r) => r.path], ['Views', (r) => r.views],
      ['People', (r) => r.users], ['Total time', (r) => mins(r.total_ms)], ['Average time', (r) => mins(r.avg_ms)]]
    case 'functions': return [['App', (r) => APP_NAMES[r.app] || r.app], ['Function', (r) => r.fn], ['File type', (r) => r.file_type],
      ['Calls', (r) => r.calls], ['People', (r) => r.users]]
    default: return [['When', (r) => when(r.ts)], ['App', (r) => APP_NAMES[r.app] || r.app], ['Event', (r) => r.event],
      ['Email', (r) => r.email], ...cust, ['Page / view', (r) => r.path], ['Time', (r) => (r.duration_ms ? mins(r.duration_ms) : '')],
      ['Details', (r) => propsText(r.props)], ['Browser', (r) => r.ua]]
  }
}

/** The period as sent to the server: local midnight of the first day to local midnight after the last. */
function period(f) {
  const first = f.mode === 'day' ? f.day : f.from
  const last = f.mode === 'day' ? f.day : f.to
  if (!first || !last) return null
  return { from: localStart(first).toISOString(), to: localStart(addDays(last, 1)).toISOString(), fromDay: first, toDay: last }
}

export default function ActivityReports({ all }) {
  const todayYmd = ymd(new Date())
  const [report, setReport] = useState('accounts')
  const [filters, setFilters] = useState({
    mode: 'day', day: todayYmd, from: addDays(todayYmd, -6), to: todayYmd,
    app: '', event: '', email: '', path: '', customer_id: '',
  })
  const [downloading, setDownloading] = useState(false)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const def = REPORTS.find((r) => r.id === report)

  /** Query for the server: the period plus the filters that are set (never mode/day/from/to as typed). */
  const query = (f, extra = {}) => {
    const p = period(f)
    if (!p) throw new Error('Pick a day, or a From and To date')
    if (p.from >= p.to) throw new Error('From is after To')
    const { mode, day, from, to, ...rest } = f
    return new URLSearchParams({ ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v)), ...p, ...extra })
  }

  const load = useCallback(async (f = filters) => {
    setLoading(true); setError('')
    try {
      const q = query(f, { ...(def.fixed || {}), limit: '1000' })
      const res = await fetch(`/api/activity/${def.api}?${q}`, { cache: 'no-store' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || `Error ${res.status}`)
      setRows(body.rows || [])
    } catch (e) {
      setRows([]); setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [filters, def]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [report]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))
  /** Day buttons show at once. */
  const goDay = (day) => { const f = { ...filters, mode: 'day', day }; setFilters(f); load(f) }

  /** Raw events of the period (all events, with the App, Email and Customer filters) as an Excel file. */
  const download = async () => {
    setDownloading(true); setError('')
    try {
      const { event, path, ...f } = filters
      const res = await fetch(`/api/activity/export?${query(f)}`, { cache: 'no-store' })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Error ${res.status}`)
      const blob = await res.blob()
      const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || 'activity.xlsx'
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = name
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    } catch (e) {
      setError(e.message)
    } finally {
      setDownloading(false)
    }
  }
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
        <label className="text-xs text-gray-600">Show<br />
          <select className={input} value={filters.mode} onChange={set('mode')}>
            <option value="day">One day</option><option value="range">Date range</option>
          </select>
        </label>
        {filters.mode === 'day' ? (
          <div className="flex items-end gap-1">
            <button type="button" aria-label="Day before" className={`${input} bg-white hover:bg-gray-50`} onClick={() => goDay(addDays(filters.day, -1))}>&#8249;</button>
            <label className="text-xs text-gray-600">Day<br /><input type="date" className={input} value={filters.day} max={todayYmd} onChange={(e) => e.target.value && goDay(e.target.value)} /></label>
            <button type="button" aria-label="Day after" className={`${input} bg-white hover:bg-gray-50`} disabled={filters.day >= todayYmd} onClick={() => goDay(addDays(filters.day, 1))}>&#8250;</button>
            <button type="button" className={`${input} bg-white hover:bg-gray-50`} disabled={filters.day === todayYmd} onClick={() => goDay(todayYmd)}>Today</button>
          </div>
        ) : (
          <>
            <label className="text-xs text-gray-600">From<br /><input type="date" className={input} value={filters.from} max={filters.to} onChange={set('from')} /></label>
            <label className="text-xs text-gray-600">To<br /><input type="date" className={input} value={filters.to} min={filters.from} onChange={set('to')} /></label>
          </>
        )}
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
        <button type="button" onClick={download} disabled={downloading}
          title="Every event of the period shown (one day or the date range), as an Excel file"
          className="rounded-md border border-tbBlue px-4 py-1.5 text-sm text-tbBlue hover:bg-blue-50 disabled:opacity-50">
          {downloading ? 'Preparing…' : 'Download Excel'}
        </button>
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
            {!rows.length && !loading && <tr><td colSpan={cols.length} className="py-6 text-center text-gray-500">No activity in this period.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
