// app/trends/page.jsx — Trends (Project trends, Jim 16 Dec 2026): the snapshots taken after a Publish, and the Excel
// download. Who sees what: lib/trend/access.js (never two organisations at once).
import { redirect, notFound } from 'next/navigation'
import { getTrendCaller } from '@/lib/trend/access'
import { trendEnabled } from '@/lib/trend/store'
import TrendDownload from './_components/TrendDownload'
import { addonGate } from '@/components/AddonGate'

export const metadata = { title: 'Trends' }
export const dynamic = 'force-dynamic'

export default async function TrendsPage() {
  if (!trendEnabled()) notFound()
  const { session, access } = await getTrendCaller()
  if (!session) redirect('/auth/signin?callbackUrl=/trends')
  if (!access) redirect('/dashboard')
  const gate = await addonGate('trend', session)
  if (gate) return gate
  const who = access.scope === 'all'
    ? 'Pick an organisation to see its snapshots.'
    : access.customerId ? 'You see every snapshot of your organisation.' : 'You see the snapshots of the pubsets you own.'

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-extrabold text-gray-900">Trends</h1>
      <p className="text-gray-600 mt-2 mb-6">
        A snapshot is taken when you publish a pubset with Trend ticked and say Capture. A Project's history follows its Project Number. Tick the snapshots you want and
        download them as one Excel workbook: Bar history, Project history, Metadata and Snapshots, one row per bar or
        project per report date, ready for a pivot table or chart. {who}
      </p>
      <TrendDownload all={access.scope === 'all'} />
    </div>
  )
}
