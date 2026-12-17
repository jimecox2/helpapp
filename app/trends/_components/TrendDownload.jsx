'use client'
// The Trends page's snapshot table and Excel download. Data: /api/trend/snapshots and /api/trend/export (the tenant
// rule is applied on the server; customer_id is only used for a global admin). Trend history follows the Project
// Number (Jim, 16 Dec 2026): pick a Project to see its snapshots from any pubset.
// Archive, Delete (recycle bin, 7 days) and Restore (Jim, 17 Dec 2026): /api/trend/archive, /api/trend/restore,
// /api/trend/recycle-bin/empty. The buttons only hide what the server would refuse; every check runs there again.
import { useCallback, useEffect, useState } from 'react'
import TrendArchiveTabs, { MoveDialog } from './TrendArchiveTabs'
import { fmtDate, when } from './format'

const input = 'rounded-md border border-gray-300 px-2 py-1.5 text-sm'

export default function TrendDownload({ all }) {
  const [orgs, setOrgs] = useState([])
  const [filters, setFilters] = useState({ customer_id: '', project: '', from: '', to: '' })
  const [data, setData] = useState({ snapshots: [], projects: [] })
  const [ticked, setTicked] = useState(new Set())
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState('snapshots')
  const [includeArchived, setIncludeArchived] = useState(false)
  const [moving, setMoving] = useState('')   // 'archive' | 'delete' while the confirm dialog is open

  const query = (f, extra = {}) => new URLSearchParams(Object.fromEntries(Object.entries({ ...f, ...extra }).filter(([, v]) => v)))

  const load = useCallback(async (f) => {
    setLoading(true); setError('')
    try {
      const res = await fetch(`/api/trend/snapshots?${query(f)}`, { cache: 'no-store' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || `The server answered ${res.status}`)
      if (body.organisations) setOrgs(body.organisations)
      setData({ snapshots: body.snapshots || [], projects: body.projects || [] })
      setTicked(new Set())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load({ customer_id: '', project: '', from: '', to: '' }) }, [load])

  const set = (k, v) => {
    const f = { ...filters, [k]: v, ...(k === 'customer_id' ? { project: '' } : {}) }
    setFilters(f)
    if (!all || f.customer_id) load(f)
    else setData({ snapshots: [], projects: [] })
  }

  const rows = data.snapshots
  const allTicked = rows.length > 0 && rows.every(r => ticked.has(r.id))
  const toggle = (id) => setTicked(t => { const n = new Set(t); n.has(id) ? n.delete(id) : n.add(id); return n })
  const toggleAll = () => setTicked(allTicked ? new Set() : new Set(rows.map(r => r.id)))

  const download = async () => {
    setDownloading(true); setError('')
    try {
      const res = await fetch(`/api/trend/export?${query(filters, { ids: [...ticked].join(','), archived: includeArchived ? '1' : '' })}`, { cache: 'no-store' })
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
  const tickedRows = rows.filter(r => ticked.has(r.id))
  const mayMove = tickedRows.length > 0 && tickedRows.every(r => r.canAct)
  const orgQuery = filters.customer_id ? `?customer_id=${encodeURIComponent(filters.customer_id)}` : ''

  const move = async (action, reason) => {
    setError(''); setNotice('')
    try {
      const res = await fetch(`/api/trend/archive${orgQuery}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [...ticked], action, reason }),
      })
      const body = await res.json().catch(() => ({}))
      if (body.error) throw new Error(body.error)
      const n = (body.done || []).length
      const where = action === 'archive' ? 'the archive' : 'the recycle bin (restorable for 7 days)'
      setNotice(`${n} snapshot${n === 1 ? '' : 's'} moved to ${where}.`)
      if ((body.refused || []).length) setError(`Not moved: ${body.refused.map(x => x.why).join('; ')}`)
    } catch (e) {
      setError(e.message)
    } finally {
      setMoving('')
      load(filters)
    }
  }

  const TABS = [['snapshots', 'Snapshots'], ['archived', 'Archive'], ['deleted', 'Recycle bin']]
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
        <label className="flex flex-col text-sm text-gray-700" title="A Project's trend history follows its Project Number, whatever pubset it was published through">Project
          <select className={input} value={filters.project} disabled={needOrg} onChange={e => set('project', e.target.value)}>
            <option value="">All Projects</option>
            {data.projects.map(p => <option key={p.number} value={p.number}>{p.number} · {p.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-sm text-gray-700">Report date from
          <input type="date" className={input} value={filters.from} disabled={needOrg} onChange={e => set('from', e.target.value)} />
        </label>
        <label className="flex flex-col text-sm text-gray-700">to
          <input type="date" className={input} value={filters.to} disabled={needOrg} onChange={e => set('to', e.target.value)} />
        </label>
        <label className="ml-auto flex items-center gap-2 text-sm text-gray-700" title="Archived snapshots are added to the workbook (Snapshots sheet: snapshot_state = archived). The recycle bin never is.">
          <input type="checkbox" checked={includeArchived} onChange={e => setIncludeArchived(e.target.checked)} data-testid="include-archived" /> Include archived
        </label>
        <button
          type="button"
          onClick={download}
          disabled={needOrg || downloading || !rows.length}
          className="rounded-md bg-tbBlue px-4 py-2 text-sm font-semibold text-white shadow hover:bg-blue-800 disabled:opacity-50"
        >
          {downloading ? 'Making the workbook…' : ticked.size ? `Download Excel (${ticked.size} ticked)` : `Download Excel (all ${rows.length})`}
        </button>
      </div>

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}

      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setNotice(''); setError('') }}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === k ? 'border-tbBlue text-tbBlue' : 'border-transparent text-gray-600 hover:text-gray-900'}`}>
            {label}
          </button>
        ))}
        {tab === 'snapshots' && (
          <div className="ml-auto flex gap-2 pb-1">
            <button type="button" disabled={!mayMove} onClick={() => setMoving('archive')} data-testid="archive-ticked"
              title={tickedRows.length && !mayMove ? 'Only the person who captured a snapshot, the pubset owner or an Administrator may archive it' : 'Move the ticked snapshots to the archive'}
              className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50">Archive</button>
            <button type="button" disabled={!mayMove} onClick={() => setMoving('delete')} data-testid="delete-ticked"
              title={tickedRows.length && !mayMove ? 'Only the person who captured a snapshot, the pubset owner or an Administrator may delete it' : 'Move the ticked snapshots to the recycle bin (restorable for 7 days)'}
              className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Delete</button>
          </div>
        )}
      </div>

      {moving && <MoveDialog action={moving} rows={tickedRows} projects={data.projects} onCancel={() => setMoving('')} onConfirm={(reason) => move(moving, reason)} />}

      {tab !== 'snapshots' && <TrendArchiveTabs state={tab} all={all} customerId={filters.customer_id} needOrg={needOrg} onChanged={() => load(filters)} />}

      {tab === 'snapshots' && <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-700">
            <tr>
              <th className="px-3 py-2"><input type="checkbox" aria-label="Tick all" checked={allTicked} onChange={toggleAll} disabled={!rows.length} /></th>
              <th className="px-3 py-2">Projects</th><th className="px-3 py-2">Pubset</th><th className="px-3 py-2">Product</th><th className="px-3 py-2">Report date</th>
              <th className="px-3 py-2">Label</th><th className="px-3 py-2 text-right">Bars</th><th className="px-3 py-2">Allocations</th>
              <th className="px-3 py-2">Captured by</th><th className="px-3 py-2">Captured</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && <tr><td colSpan={10} className="px-3 py-6 text-center text-gray-500">Loading…</td></tr>}
            {!loading && needOrg && <tr><td colSpan={10} className="px-3 py-6 text-center text-gray-500">Pick an organisation.</td></tr>}
            {!loading && !needOrg && !rows.length && <tr><td colSpan={10} className="px-3 py-6 text-center text-gray-500">No snapshots yet. Give the Project a Project Number, tick Trend on its pubset in the app's Publishing table, publish it and say Capture.</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className={ticked.has(r.id) ? 'bg-blue-50' : ''}>
                <td className="px-3 py-2"><input type="checkbox" aria-label={`Tick ${r.pubset} ${r.reportDate}`} checked={ticked.has(r.id)} onChange={() => toggle(r.id)} /></td>
                <td className="px-3 py-2 whitespace-nowrap">{(r.projects || []).join(', ')}</td><td className="px-3 py-2">{r.pubset}</td><td className="px-3 py-2">{r.product}</td>
                <td className="px-3 py-2 whitespace-nowrap">{fmtDate(r.reportDate)}</td><td className="px-3 py-2">{r.label}</td>
                <td className="px-3 py-2 text-right">{r.bars}</td><td className="px-3 py-2">{r.allocations ? 'Yes' : 'No'}</td>
                <td className="px-3 py-2">{r.capturedBy}</td><td className="px-3 py-2 whitespace-nowrap">{when(r.capturedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>}
    </div>
  )
}
