'use client'
// GLOBAL_ADMIN (Timebars Ltd. staff) on the Usage page: every organisation's counters this month, and an extra
// allowance for one organisation after it contacted us (POST /api/usage). A Stripe top-up is a later todo.
import { useEffect, useState } from 'react'

const KINDS = [['ai', 'AI credits'], ['texts', 'Texts'], ['messages', 'Emails and Pushover'], ['snapshots', 'Snapshots']]

export default function AllOrganisations() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [data, setData] = useState(null)
  const [form, setForm] = useState({ customer_id: '', kind: 'ai', extra: '', note: '' })
  const [msg, setMsg] = useState('')

  const load = () => fetch(`/api/usage?scope=all&month=${month}`, { cache: 'no-store' }).then(r => r.json()).then(setData).catch(() => setData({ error: 'Could not load.' }))
  useEffect(() => { load() }, [month]) // eslint-disable-line react-hooks/exhaustive-deps

  const give = async (e) => {
    e.preventDefault()
    const r = await fetch('/api/usage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, month }) })
    const j = await r.json()
    setMsg(j.error || `Saved: ${j.extra} extra ${j.kind} for ${j.customer_id} in ${j.month}.`)
    load()
  }

  return (
    <section className="mt-12 border-t pt-8">
      <h2 className="text-xl font-bold text-gray-900">Every organisation (Timebars Ltd. staff)</h2>
      <label className="mt-2 inline-block text-sm">Month <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="ml-1 rounded border px-2 py-1" /></label>
      {data?.error && <p className="mt-2 text-sm text-red-700">{data.error}</p>}
      {data?.rows && (
        <table className="mt-3 w-full text-sm">
          <thead><tr className="text-left text-gray-600"><th className="py-1">Customer ID</th><th>What</th><th className="text-right">Used</th><th className="text-right">Extra</th><th className="text-right">AI tokens</th></tr></thead>
          <tbody>
            {data.rows.map(r => (
              <tr key={`${r.customer_id}-${r.kind}`} className="border-t">
                <td className="py-1">{r.customer_id}</td><td>{r.kind}</td><td className="text-right">{r.used}</td><td className="text-right">{r.extra || ''}</td><td className="text-right">{r.tokens || ''}</td>
              </tr>
            ))}
            {!data.rows.length && <tr><td colSpan={5} className="py-2 text-gray-500">Nothing counted this month.</td></tr>}
          </tbody>
        </table>
      )}
      <form onSubmit={give} className="mt-6 flex flex-wrap items-end gap-2 text-sm">
        <label>Customer ID<input required value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })} className="block rounded border px-2 py-1" /></label>
        <label>Allowance<select value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value })} className="block rounded border px-2 py-1">{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Extra this month<input type="number" min="0" value={form.extra} onChange={e => setForm({ ...form, extra: e.target.value })} className="block w-28 rounded border px-2 py-1" /></label>
        <label className="grow">Note<input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} className="block w-full rounded border px-2 py-1" placeholder="e.g. asked by email, invoice 123" /></label>
        <button type="submit" className="rounded-md bg-blue-700 px-4 py-2 text-white">Give extra</button>
      </form>
      <p className="mt-1 text-xs text-gray-500">0 removes it. Snapshots extra applies to the month you pick and lapses after it.</p>
      {msg && <p className="mt-2 text-sm text-gray-700">{msg}</p>}
    </section>
  )
}
