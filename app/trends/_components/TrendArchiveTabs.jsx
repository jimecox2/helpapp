'use client'
// The Trends page's Archive and Recycle bin tabs, and the confirm dialog for Archive / Delete (Project trends, Jim
// 17 Dec 2026; plan: tbcdn "Project Trends Delete Archive and Recycle Bin Plan.md"). Data: /api/trend/archive,
// /api/trend/restore, /api/trend/recycle-bin/empty. Every rule is checked again on the server.
import { useCallback, useEffect, useState } from 'react'
import { fmtDate, when } from './format'

const WARNING = 'Each snapshot is one point on the Project\'s Earned Value chart and one row of its history in Excel. '
  + 'Taking one out of the middle leaves a gap: the chart joins the points on either side, so the curves look smoother '
  + 'than what really happened, a re-baseline seen only in that snapshot is shown between its neighbours instead, and the '
  + 'SPI / CPI trend loses that report date. Do this only when the snapshot is wrong (for example captured with the wrong '
  + 'report date) or the Project is closed.'

/** One line per Project in the ticked snapshots: is this its latest snapshot, or one from the middle of its history? */
function placeOf(rows, projects) {
  const last = new Map((projects || []).map(p => [p.number, p]))
  const out = new Map()
  for (const r of rows) {
    for (const n of r.projects || []) {
      const p = last.get(n)
      const middle = p && String(r.reportDate) < String(p.lastReportDate)
      const had = out.get(n)
      out.set(n, { number: n, name: p?.name || '', lastReportDate: p?.lastReportDate || r.reportDate, middle: middle || had?.middle || false })
    }
  }
  return [...out.values()].sort((a, b) => a.number.localeCompare(b.number))
}

export function MoveDialog({ action, rows, projects, onCancel, onConfirm }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const places = placeOf(rows, projects)
  const anyMiddle = places.some(p => p.middle)
  const verb = action === 'archive' ? 'Archive' : 'Delete'
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" data-testid="move-dialog">
      <div className="w-full max-w-2xl space-y-3 rounded-lg bg-white p-5 shadow-xl">
        <h2 className="text-lg font-bold text-gray-900">{verb} {rows.length} snapshot{rows.length === 1 ? '' : 's'}?</h2>
        <div className={`rounded-md px-3 py-2 text-sm ${anyMiddle ? 'bg-amber-50 text-amber-900' : 'bg-gray-50 text-gray-700'}`}>
          <p className="font-semibold">{anyMiddle ? 'This Project may still be running.' : 'Check before you go on.'}</p>
          <p className="mt-1">{WARNING}</p>
          <p className="mt-1">
            {action === 'archive'
              ? 'An archived snapshot can be restored at any time (Archive tab).'
              : 'A deleted snapshot goes to the recycle bin and can be restored for 7 days.'}
          </p>
        </div>
        {places.length > 0 && (
          <table className="min-w-full text-sm">
            <thead className="text-left text-gray-600"><tr><th className="py-1 pr-3">Project</th><th className="py-1 pr-3">Latest snapshot</th><th className="py-1">What you take out</th></tr></thead>
            <tbody>
              {places.map(p => (
                <tr key={p.number}>
                  <td className="py-1 pr-3">{p.number}{p.name ? ` · ${p.name}` : ''}</td>
                  <td className="py-1 pr-3 whitespace-nowrap">{fmtDate(p.lastReportDate)}</td>
                  <td className={`py-1 ${p.middle ? 'text-amber-800 font-semibold' : 'text-gray-700'}`}>{p.middle ? 'A point from the middle of its history: leaves a gap' : 'Its latest point: the chart ends one report date earlier'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <label className="flex flex-col text-sm text-gray-700">Reason (optional)
          <input className="rounded-md border border-gray-300 px-2 py-1.5 text-sm" maxLength={200} value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. captured with the wrong report date" />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={busy} className="rounded-md border border-gray-300 px-4 py-2 text-sm">Cancel</button>
          <button type="button" disabled={busy} data-testid="move-confirm"
            onClick={async () => { setBusy(true); await onConfirm(reason) }}
            className={`rounded-md px-4 py-2 text-sm font-semibold text-white ${action === 'archive' ? 'bg-tbBlue hover:bg-blue-800' : 'bg-red-600 hover:bg-red-700'} disabled:opacity-50`}>
            {busy ? 'Moving…' : verb}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function TrendArchiveTabs({ state, all, customerId, needOrg, onChanged }) {
  const [rows, setRows] = useState([])
  const [ticked, setTicked] = useState(new Set())
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [emptyAsk, setEmptyAsk] = useState(null)   // { count, everywhere } while the Empty recycle bin question is open
  const org = customerId ? `customer_id=${encodeURIComponent(customerId)}` : ''

  const load = useCallback(async () => {
    if (needOrg) { setRows([]); return }
    setLoading(true); setError('')
    try {
      const res = await fetch(`/api/trend/archive?state=${state}${org ? `&${org}` : ''}`, { cache: 'no-store' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || `The server answered ${res.status}`)
      setRows(body.rows || [])
      setTicked(new Set())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [state, org, needOrg])

  useEffect(() => { setNotice(''); load() }, [load])

  const restorable = rows.filter(r => r.canAct && r.canRestore)
  const pickedRows = rows.filter(r => ticked.has(r.id))
  const toggle = (id) => setTicked(t => { const n = new Set(t); n.has(id) ? n.delete(id) : n.add(id); return n })
  const allTicked = restorable.length > 0 && restorable.every(r => ticked.has(r.id))

  const restore = async () => {
    setBusy(true); setError(''); setNotice('')
    try {
      const res = await fetch(`/api/trend/restore${org ? `?${org}` : ''}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [...ticked] }),
      })
      const body = await res.json().catch(() => ({}))
      if (body.error) throw new Error(body.error)
      const n = (body.done || []).length
      setNotice(`${n} snapshot${n === 1 ? '' : 's'} restored to the Snapshots tab.`)
      if ((body.refused || []).length) setError(`Not restored: ${body.refused.map(x => x.why).join('; ')}`)
      onChanged?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
      load()
    }
  }

  const empty = async (dryRun, everywhere = false) => {
    setBusy(true); setError(''); setNotice('')
    try {
      const res = await fetch(`/api/trend/recycle-bin/empty${org ? `?${org}` : ''}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dryRun, everywhere }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || `The server answered ${res.status}`)
      if (dryRun) setEmptyAsk({ count: body.count, everywhere })
      else { setEmptyAsk(null); setNotice(`${body.removed} snapshot${body.removed === 1 ? '' : 's'} removed for good.`); load() }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const deleted = state === 'deleted'
  const cols = deleted ? 11 : 10
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-gray-600">
          {deleted
            ? 'Deleted snapshots stay here for 7 days and can be restored. After that, Empty recycle bin removes them for good. They are never in the Excel download or the Earned Value report.'
            : 'Archived snapshots are kept until someone restores them. They are left out of the Earned Value report, and of the Excel download unless you tick Include archived.'}
        </p>
        <div className="ml-auto flex gap-2">
          <button type="button" disabled={busy || !pickedRows.length} onClick={restore} data-testid="restore-ticked"
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50">Restore{pickedRows.length ? ` (${pickedRows.length})` : ''}</button>
          {deleted && (
            <button type="button" disabled={busy || needOrg} onClick={() => empty(true)} data-testid="empty-bin"
              className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Empty recycle bin</button>
          )}
          {deleted && all && (
            <button type="button" disabled={busy} onClick={() => empty(true, true)}
              title="Every organisation: only snapshots deleted more than 7 days ago"
              className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Empty for every organisation</button>
          )}
        </div>
      </div>

      {emptyAsk && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" data-testid="empty-ask">
          {emptyAsk.count
            ? <>Remove {emptyAsk.count} snapshot{emptyAsk.count === 1 ? '' : 's'} deleted more than 7 days ago{emptyAsk.everywhere ? ', in every organisation,' : ''} for good? This cannot be undone.{' '}
              <button type="button" className="ml-2 rounded bg-red-600 px-3 py-1 font-semibold text-white" disabled={busy} onClick={() => empty(false, emptyAsk.everywhere)} data-testid="empty-confirm">Remove for good</button>{' '}
              <button type="button" className="ml-1 rounded border border-red-300 px-3 py-1" onClick={() => setEmptyAsk(null)}>Cancel</button></>
            : <>Nothing to remove: only snapshots deleted more than 7 days ago go, and none are that old. <button type="button" className="ml-2 underline" onClick={() => setEmptyAsk(null)}>OK</button></>}
        </div>
      )}
      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-700">
            <tr>
              <th className="px-3 py-2"><input type="checkbox" aria-label="Tick all" checked={allTicked} disabled={!restorable.length}
                onChange={() => setTicked(allTicked ? new Set() : new Set(restorable.map(r => r.id)))} /></th>
              <th className="px-3 py-2">Projects</th><th className="px-3 py-2">Pubset</th><th className="px-3 py-2">Report date</th>
              <th className="px-3 py-2">Label</th><th className="px-3 py-2 text-right">Bars</th><th className="px-3 py-2">Captured by</th>
              <th className="px-3 py-2">{deleted ? 'Deleted' : 'Archived'}</th><th className="px-3 py-2">By</th><th className="px-3 py-2">Reason</th>
              {deleted && <th className="px-3 py-2">Restore until</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && <tr><td colSpan={cols} className="px-3 py-6 text-center text-gray-500">Loading…</td></tr>}
            {!loading && needOrg && <tr><td colSpan={cols} className="px-3 py-6 text-center text-gray-500">Pick an organisation.</td></tr>}
            {!loading && !needOrg && !rows.length && <tr><td colSpan={cols} className="px-3 py-6 text-center text-gray-500">{deleted ? 'The recycle bin is empty.' : 'Nothing is archived.'}</td></tr>}
            {!loading && rows.map(r => {
              const can = r.canAct && r.canRestore
              return (
                <tr key={r.id} className={ticked.has(r.id) ? 'bg-blue-50' : ''}>
                  <td className="px-3 py-2"><input type="checkbox" aria-label={`Tick ${r.pubset} ${r.reportDate}`} checked={ticked.has(r.id)} disabled={!can}
                    title={!r.canAct ? 'Only the person who captured it, the pubset owner or an Administrator may restore it' : !r.canRestore ? 'Deleted more than 7 days ago' : ''}
                    onChange={() => toggle(r.id)} /></td>
                  <td className="px-3 py-2 whitespace-nowrap">{(r.projects || []).join(', ')}</td><td className="px-3 py-2">{r.pubset}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{fmtDate(r.reportDate)}</td><td className="px-3 py-2">{r.label}</td>
                  <td className="px-3 py-2 text-right">{r.bars}</td><td className="px-3 py-2">{r.capturedBy}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{when(r.movedAt)}</td><td className="px-3 py-2">{r.movedBy}</td><td className="px-3 py-2">{r.reason}</td>
                  {deleted && <td className="px-3 py-2 whitespace-nowrap">{r.canRestore ? when(r.restoreUntil) : <span className="text-gray-500">Can no longer be restored</span>}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
