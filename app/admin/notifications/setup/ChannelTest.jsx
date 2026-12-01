// "Send a test message" on Notification Setup: one channel, one address, a short sample text.
'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const OPTIONS = [
  { value: 'sms', label: 'Text message', placeholder: '+1 416 555 0199' },
  { value: 'email', label: 'Email', placeholder: 'you@company.com' },
  { value: 'push', label: 'Pushover', placeholder: 'Pushover user key (empty = server default)' },
]

export default function ChannelTest({ channels, defaultEmail = '' }) {
  const available = OPTIONS.filter(o => channels[o.value]?.available)
  const [channel, setChannel] = useState(available[0]?.value || '')
  const [to, setTo] = useState(available[0]?.value === 'email' ? defaultEmail : '')
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState(null)

  if (available.length === 0) return null
  const option = OPTIONS.find(o => o.value === channel)

  const send = async () => {
    setBusy(true)
    setOutcome(null)
    try {
      const res = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, to }),
      })
      const body = await res.json().catch(() => ({}))
      setOutcome(res.ok && body.ok ? { ok: `Sent through ${body.provider}. Check that it arrived.` } : { error: body.error || `Failed (HTTP ${res.status})` })
    } catch (e) {
      setOutcome({ error: e.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-gray-900">Send a test message</h2>
      <p className="mt-1 text-sm text-gray-600">Checks the keys work by sending one short test message.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="flex rounded-md border border-gray-300 overflow-hidden">
          {available.map(o => (
            <button key={o.value} type="button"
              className={`px-3 py-2 text-sm ${channel === o.value ? 'bg-gray-800 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
              onClick={() => { setChannel(o.value); setTo(o.value === 'email' ? defaultEmail : ''); setOutcome(null) }}>
              {o.label}
            </button>
          ))}
        </div>
        <Input className="max-w-xs" value={to} onChange={e => setTo(e.target.value)} placeholder={option?.placeholder} />
        <Button onClick={send} disabled={busy || (channel !== 'push' && !to.trim())}>{busy ? 'Sending…' : 'Send test'}</Button>
      </div>
      {outcome?.ok && <p className="mt-2 text-sm text-green-700">{outcome.ok}</p>}
      {outcome?.error && <p className="mt-2 text-sm text-red-600">{outcome.error}</p>}
    </section>
  )
}
