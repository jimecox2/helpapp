'use client'
// Global Admin only (Jim, 3 Dec 2026): clear activity logs of one organisation or of all, e.g. before and after
// user acceptance testing. The server checks GLOBAL_ADMIN again (/api/activity/clear). Cannot be undone.
import { useState } from 'react'

export default function ClearLogs() {
  const [customerId, setCustomerId] = useState('')
  const [confirm, setConfirm] = useState(null)      // { label, word, body }
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)              // { ok, text }

  const ask = (body, label, word) => { setConfirm({ body, label, word }); setTyped(''); setMsg(null) }

  const run = async () => {
    setBusy(true)
    try {
      const res = await fetch('/api/activity/clear', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(confirm.body),
      })
      const out = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(out.error || `Error ${res.status}`)
      setMsg({ ok: true, text: `Cleared ${out.deleted} event${out.deleted === 1 ? '' : 's'} (${out.customerId || 'all organisations'}). Press Show to refresh the table.` })
      setConfirm(null)
    } catch (e) {
      setMsg({ ok: false, text: e.message })
    } finally {
      setBusy(false)
    }
  }

  const input = 'rounded border border-gray-300 px-2 py-1 text-sm'
  const id = customerId.trim()
  return (
    <section className="mt-10 rounded-md border border-red-200 bg-red-50/40 p-4">
      <h2 className="text-lg font-bold text-gray-900">Clear logs</h2>
      <p className="text-sm text-gray-600 mt-1 mb-3">
        Global Admin only. Deletes sign-ins, pages, functions and other events for good, for example before and after
        user acceptance testing. The account list stays (it comes from the user accounts). Download Excel first if you need a copy.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-gray-600">Customer ID<br />
          <input className={input} placeholder="TB-…" value={customerId} onChange={(e) => setCustomerId(e.target.value)} />
        </label>
        <button type="button" disabled={!id || busy} onClick={() => ask({ customerId: id }, `every event of ${id}`, id)}
          className="rounded-md border border-red-600 px-4 py-1.5 text-sm text-red-700 hover:bg-red-100 disabled:opacity-40">
          Clear this customer&apos;s logs
        </button>
        <button type="button" disabled={busy} onClick={() => ask({ all: true }, 'every event of every organisation', 'ALL')}
          className="rounded-md bg-red-600 px-4 py-1.5 text-sm text-white hover:bg-red-700 disabled:opacity-40">
          Clear all logs
        </button>
      </div>

      {confirm && (
        <div role="alertdialog" aria-label="Confirm clear" className="mt-4 rounded border border-red-300 bg-white p-3">
          <p className="text-sm text-gray-800">This deletes {confirm.label}. It cannot be undone. Type <b>{confirm.word}</b> to confirm.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input className={input} value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Confirmation" autoFocus />
            <button type="button" disabled={typed.trim() !== confirm.word || busy} onClick={run}
              className="rounded-md bg-red-600 px-4 py-1.5 text-sm text-white hover:bg-red-700 disabled:opacity-40">
              {busy ? 'Clearing…' : 'Delete'}
            </button>
            <button type="button" onClick={() => setConfirm(null)} className="rounded-md border border-gray-300 px-4 py-1.5 text-sm">Cancel</button>
          </div>
        </div>
      )}
      {msg && <p role="status" className={`mt-3 text-sm ${msg.ok ? 'text-green-800' : 'text-red-800'}`}>{msg.text}</p>}
    </section>
  )
}
