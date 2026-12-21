'use client'
// Free up trend snapshots (Usage page): the organisation's oldest snapshots, tick and move them to the recycle bin
// (/api/trend/archive, the same rules as the Trends page: who captured it, the pubset owner or an Administrator).
// The recycle bin does not count towards the allowance; it empties itself after 7 days. Archived snapshots count.
import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function FreeUpSnapshots({ standing }) {
  const [rows, setRows] = useState(null)
  const [ticked, setTicked] = useState({})
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => fetch('/api/trend/snapshots', { cache: 'no-store' })
    .then(r => r.json())
    .then(j => setRows((j.snapshots || []).slice().sort((a, b) => String(a.reportDate).localeCompare(String(b.reportDate))).slice(0, 50)))
    .catch(() => setRows([]))
  useEffect(() => { load() }, [])

  const ids = Object.keys(ticked).filter(k => ticked[k])
  const remove = async () => {
    setBusy(true)
    setNote('')
    try {
      const r = await fetch('/api/trend/archive', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids, action: 'delete', reason: 'Freed up space on the Usage page' }) })
      const j = await r.json()
      setNote(j.error || `${j.done?.length || 0} moved to the recycle bin${j.refused?.length ? `, ${j.refused.length} refused (${j.refused[0].why})` : ''}. Reload the page to see the meter.`)
      setTicked({})
      await load()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold text-gray-900">Free up snapshots</h2>
      <p className="text-gray-600 mt-1 text-sm">
        {standing.left} of {standing.limit} left. Older snapshots are listed first: tick the ones you no longer need and move them to the
        recycle bin. They stop counting at once and can be restored for 7 days. Archived snapshots still count: delete them on
        the <Link className="text-blue-700 underline" href="/trends">Trends</Link> page (Archive tab).
      </p>
      {rows === null && <p className="mt-3 text-sm text-gray-500">Loading…</p>}
      {rows?.length === 0 && <p className="mt-3 text-sm text-gray-500">No snapshots.</p>}
      {rows?.length > 0 && (
        <>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-left text-gray-600"><th className="py-1 w-8"></th><th>Report date</th><th>Pubset</th><th>Projects</th><th>Label</th><th>Captured by</th></tr></thead>
            <tbody>
              {rows.map(s => (
                <tr key={s.id} className="border-t">
                  <td className="py-1"><input type="checkbox" disabled={!s.canAct} checked={!!ticked[s.id]} onChange={e => setTicked(t => ({ ...t, [s.id]: e.target.checked }))} aria-label={`Select ${s.reportDate} ${s.pubset}`} /></td>
                  <td>{s.reportDate}</td><td>{s.pubset}</td><td>{s.projects.join(', ')}</td><td>{s.label}</td><td>{s.capturedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" disabled={!ids.length || busy} onClick={remove} className="mt-3 rounded-md bg-red-700 px-4 py-2 text-white disabled:opacity-50">
            {busy ? 'Moving…' : `Move ${ids.length || ''} to the recycle bin`}
          </button>
        </>
      )}
      {note && <p className="mt-2 text-sm text-gray-700">{note}</p>}
    </section>
  )
}
