// app/trends/ev/page.jsx — Earned Value (Project trends, Jim 16 Dec 2026): one Project's S curve, schedule and cost
// variance and Earned Schedule forecast across its trend snapshots. One tenant only (lib/trend/access.js); the
// product, and so Hours or Cost, comes from the user's licence (lib/trend/earnedValue.js).
import { redirect, notFound } from 'next/navigation'
import { addonGate } from '@/components/AddonGate'
import Link from 'next/link'
import { getTrendCaller } from '@/lib/trend/access'
import { trendEnabled } from '@/lib/trend/store'
import EarnedValueReport from './_components/EarnedValueReport'

export const metadata = { title: 'Earned Value' }
export const dynamic = 'force-dynamic'

export default async function EarnedValuePage() {
  if (!trendEnabled()) notFound()
  const { session, access } = await getTrendCaller()
  if (!session) redirect('/auth/signin?callbackUrl=/trends/ev')
  if (!access) redirect('/dashboard')
  const gate = await addonGate('ev', session)
  if (gate) return gate

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-extrabold text-gray-900">Earned Value</h1>
      <p className="text-gray-600 mt-2 mb-6">
        How one Project is doing against its baseline, from its trend snapshots: one point per report date. A Project
        is found by its Project Number, whatever pubset it was published through. Planned value (PV) is the baseline spread over its work days; earned value (EV) is the baseline times %
        complete. The projected finish uses Earned Schedule. Snapshots come from the{' '}
        <Link href="/trends" className="text-tbBlue underline">Trends</Link> page&apos;s captures.
      </p>
      <EarnedValueReport all={access.scope === 'all'} />
    </div>
  )
}
