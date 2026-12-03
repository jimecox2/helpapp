'use client'
// components/ActivityTracker.jsx — page views and visible time on page, for signed-in users only.
// Same file in tbwww and helpapp. Sends to this site's /api/ev (same origin), which adds the user.
// Never blocks the page: if a send fails the events wait in a small localStorage queue (at most 500,
// none older than 3 days) and tracking stops for this tab until the next page load.
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'

const ENDPOINT = '/api/ev'
const QUEUE_KEY = 'tbActivityQueue'
const SESSION_KEY = 'tbActivitySession'
const MAX_QUEUE = 500
const MAX_AGE_MS = 3 * 24 * 3600 * 1000
const IDLE_MS = 30 * 60 * 1000
const MIN_TIME_MS = 1000

let disabled = false

function sessionId() {
  try {
    const now = Date.now()
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    const id = s && now - s.last < IDLE_MS ? s.id : Math.random().toString(36).slice(2) + now.toString(36)
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id, last: now }))
    return id
  } catch { return null }
}

function readQueue() {
  try {
    const cut = Date.now() - MAX_AGE_MS
    return (JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') || []).filter((e) => Date.parse(e.client_ts) > cut)
  } catch { return [] }
}
function writeQueue(q) {
  try { q.length ? localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-MAX_QUEUE))) : localStorage.removeItem(QUEUE_KEY) } catch { /* full or blocked */ }
}

function send(events, { beacon = false } = {}) {
  if (!events.length) return
  if (disabled) { writeQueue([...readQueue(), ...events]); return }
  const queued = readQueue()
  const batch = [...queued, ...events].slice(-50)
  const rest = [...queued, ...events].slice(0, -50)
  const body = JSON.stringify({ events: batch })
  if (beacon && navigator.sendBeacon) {
    const ok = navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }))
    writeQueue(ok ? rest : [...rest, ...batch])
    if (!ok) disabled = true
    return
  }
  writeQueue(rest)
  fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
    .then((r) => { if (!r.ok && r.status >= 500) throw new Error(String(r.status)) })
    .catch(() => { disabled = true; writeQueue([...readQueue(), ...batch]) })
}

export default function ActivityTracker() {
  const pathname = usePathname()
  const { status } = useSession()
  const page = useRef(null)   // { path, title, visibleMs, since }

  const signedIn = status === 'authenticated'

  useEffect(() => {
    if (!signedIn) return undefined
    const flush = (beacon) => {
      const p = page.current
      if (!p) return
      const ms = p.visibleMs + (p.since ? Date.now() - p.since : 0)
      p.visibleMs = 0
      p.since = document.visibilityState === 'visible' ? Date.now() : null
      if (ms >= MIN_TIME_MS) {
        send([{ event: 'page_time', path: p.path, title: p.title, duration_ms: ms, client_ts: new Date().toISOString(), session_id: sessionId() }], { beacon })
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush(true)
      else if (page.current && !page.current.since) page.current.since = Date.now()
    }
    const onHide = () => flush(true)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onHide)
      flush(false)                       // route change or sign-out: the time on the page being left
      page.current = null
    }
  }, [signedIn, pathname])

  useEffect(() => {
    if (!signedIn || !pathname) return
    const title = typeof document !== 'undefined' ? document.title : ''
    page.current = { path: pathname, title, visibleMs: 0, since: document.visibilityState === 'visible' ? Date.now() : null }
    send([{ event: 'page_view', path: pathname, title, client_ts: new Date().toISOString(), session_id: sessionId() }])
  }, [signedIn, pathname])

  return null
}
