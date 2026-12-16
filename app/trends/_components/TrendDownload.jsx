'use client'
// The Trends page's snapshot table and Excel download. Data: /api/trend/snapshots and /api/trend/export (the tenant
// rule is applied on the server; customer_id is only used for a global admin).
import { useCallback, useEffect, useMemo, useState } from 'react'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// 'YYYY-MM-DD' -> '28-Sep-2026', the date format the apps use
const fmtDate = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''))
  return m ? `${m[3]}-${MONTHS[Number(m[2]) - 1]}-${m[1]}` : ''
}
const when = (v) => {
  if (!v) return ''
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}-${MONTHS[d.getMonth()]}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const input = 'rounded-md border border-gray-300 px-2 py-1.5 text-sm'

export default function TrendDownload({ all }) {
  const [orgs, setOrgs] = useState([])
  const [filters, setFilters] = useState({ customer_id: '', pubset: '', from: '', to: '' })
  const [data, setData] = useState({ snapshots: [], pubsets: [] })
  const [ticked, setTicked] = useState(new Set())
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')

  const query = (f, extra = {}) => new URLSearchParams(Object.fromEntries(Object.entries({ ...f, ...extra }).filter(([, v]) => v)))

  const load = useCallback(async (f) => {
    setLoading(true); setError('')
    try {
      const res = await fetch(`/api/trend/snapshots?${query(f)}`, { cache: 'no-store' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || `The server answered ${res.status}`)
      if (body.organisations) setOrgs(body.organisations)
      setData({ snapshots: body.snapshots || [], pubsets: body.pubsets || [] })
      setTicked(new Set())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load({ customer_id: '', pubset: '', from: '', to: '' }) }, [load])

  const set = (k, v) => {
    const f = { ...filters, [k]: v, ...(k === 'customer_id' ? { pubset: '' } : {}) }
    setFilters(f)
    if (!all || f.customer_id) load(f)
    else setData({ snapshots: [], pubsets: [] })
  }

  const rows = data.snapshots
  const allTicked = rows.length > 0 && rows.every(r => ticked.has(r.id))
  const toggle = (id) => setTicked(t => { const n = new Set(t); n.has(id) ? n.delete(id) : n.add(id); return n })
  const toggleAll = () => setTicked(allTicked ? new Set() : new Set(rows.map(r => r.id)))
  const oldShape = useMemo(() => rows.filter(r => !(Number(r.version) >= 2)).length, [rows])

  const download = async () => {
    setDownloading(true); setError('')
    try {
      const res = await fetch(`/api/trend/export?${query(filters, { ids: [...ticked].join(',') })}`, { cache: 'no-store' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `The server answered ${res.status}`)
      }
      const blob = await res.blob()
      const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || 'Timebars_Trends.xlsx'
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e.message)
    } finally {
      setDownloading(false)
    }
  }

  const needOrg = all && !filters.customer_id
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        {all && (
          <label className="flex flex-col text-sm text-gray-700">Organisation
            <select className={input} value={filters.customer_id} onChange={e => set('customer_id', e.target.value)}>
              <option value="">Pick one…</option>
              {orgs.map(o => <option key={o.customerId} value={o.customerId}>{o.customerId || '(no Customer ID)'} ({o.snapshots})</option>)}
            </select>
          </label>
        )}
        <label className="flex flex-col text-sm text-gray-700">Pubset
          <select className={input} value={filters.pubset} disabled={needOrg} onChange={e => set('pubset', e.target.value)}>
            <option value="">All pubsets</option>
            {data.pubsets.map(p => <option key={p.id} value={p.id}>{p.name || `Pubset ${p.id}`}{p.product ? ` (${p.product})` : ''}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-sm text-gray-700">Report date from
          <input type="date" className={input} value={filters.from} disabled={needOrg} onChange={e => set('from', e.target.value)} />
        </label>
        <label className="flex flex-col text-sm text-gray-700">to
          <input type="date" className={input} value={filters.to} disabled={needOrg} onChange={e => set('to', e.target.value)} />
        </label>
        <button
          type="button"
          onClick={download}
          disabled={needOrg || downloading || !rows.length}
          className="ml-auto rounded-md bg-tbBlue px-4 py-2 text-sm font-semibold text-white shadow hover:bg-blue-800 disabled:opacity-50"
        >
          {downloading ? 'Making the workbook…' : ticked.size ? `Download Excel (${ticked.size} ticked)` : `Download Excel (all ${rows.length})`}
        </button>
      </div>

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {oldShape > 0 && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {oldShape} snapshot{oldShape > 1 ? 's were' : ' was'} taken with an older layout and will be left out of the workbook. Capture again after the next publish.
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-700">
            <tr>
              <th className="px-3 py-2"><input type="checkbox" aria-label="Tick all" checked={allTicked} onChange={toggleAll} disabled={!rows.length} /></th>
              <th className="px-3 py-2">Pubset</th><th className="px-3 py-2">Product</th><th className="px-3 py-2">Report date</th>
              <th className="px-3 py-2">Label</th><th className="px-3 py-2 text-right">Bars</th><th className="px-3 py-2">Allocations</th>
              <th className="px-3 py-2">Captured by</th><th className="px-3 py-2">Captured</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && <tr><td colSpan={9} className="px-3 py-6 text-center text-gray-500">Loading…</td></tr>}
            {!loading && needOrg && <tr><td colSpan={9} className="px-3 py-6 text-center text-gray-500">Pick an organisation.</td></tr>}
            {!loading && !needOrg && !rows.length && <tr><td colSpan={9} className="px-3 py-6 text-center text-gray-500">No snapshots yet. Tick Trend on a pubset in the app's Publishing table, publish it and say Capture.</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className={ticked.has(r.id) ? 'bg-blue-50' : ''}>
                <td className="px-3 py-2"><input type="checkbox" aria-label={`Tick ${r.pubset} ${r.reportDate}`} checked={ticked.has(r.id)} onChange={() => toggle(r.id)} /></td>
                <td className="px-3 py-2">{r.pubset}</td><td className="px-3 py-2">{r.product}</td>
                <td className="px-3 py-2 whitespace-nowrap">{fmtDate(r.reportDate)}</td><td className="px-3 py-2">{r.label}</td>
                <td className="px-3 py-2 text-right">{r.bars}</td><td className="px-3 py-2">{r.allocations ? 'Yes' : 'No'}</td>
                <td className="px-3 py-2">{r.capturedBy}</td><td className="px-3 py-2 whitespace-nowrap">{when(r.capturedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
