// Buttons on each person's alert:
//   "Send now"  (everyone): checks your published projects against this alert's thresholds, sends if any cross them.
//   "Send test" (Administrator): sends on every channel of this alert regardless of thresholds and quiet hours.
'use client'
import { useState } from 'react'
import { Send, FlaskConical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import DeliveryResults from './DeliveryResults'

export default function SendAlertButton({ notificationId, active = true, isAdmin = false, showSendNow = true }) {
  const [busy, setBusy] = useState(null)
  const [outcome, setOutcome] = useState(null)

  const send = async (test) => {
    setBusy(test ? 'test' : 'now')
    setOutcome(null)
    try {
      const res = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId, test }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) setOutcome({ error: body.error || `Failed (HTTP ${res.status})` })
      else if (body.status === 'healthy') setOutcome({ note: body.message })
      else setOutcome({ note: body.sent ? `Sent on ${body.sent} channel${body.sent === 1 ? '' : 's'}.` : 'Nothing was delivered.', results: body.results })
    } catch (e) {
      setOutcome({ error: e.message })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-col items-end max-w-[18rem]">
      <div className="flex gap-2">
        {showSendNow && <Button size="sm" variant="outline" className="text-xs px-2 py-1 text-gray-700" disabled={!!busy || !active}
          title={active ? 'Check your published projects against these thresholds now and send if any cross them' : 'This alert is turned off'}
          onClick={() => send(false)}>
          <Send className="w-3 h-3 mr-1" />{busy === 'now' ? 'Checking…' : 'Send now'}
        </Button>}
        {isAdmin && (
          <Button size="sm" variant="outline" className="text-xs px-2 py-1 text-purple-700 border-purple-300" disabled={!!busy}
            title="Administrator: send this alert now on every channel it uses, ignoring thresholds and quiet hours"
            onClick={() => send(true)}>
            <FlaskConical className="w-3 h-3 mr-1" />{busy === 'test' ? 'Sending…' : 'Send test'}
          </Button>
        )}
      </div>
      {outcome?.error && <p className="mt-1 text-xs text-red-600 text-right">{outcome.error}</p>}
      {outcome?.note && <p className="mt-1 text-xs text-gray-700 text-right">{outcome.note}</p>}
      <DeliveryResults results={outcome?.results} />
    </div>
  )
}
