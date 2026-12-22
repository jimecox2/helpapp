// app/usage/page.jsx — Usage (plan step 4, Jim 21 Dec 2026): how much of the organisation's allowances is used this
// month (AI credits, texts, emails and Pushover messages) and how many trend snapshots it keeps, who used what
// (Administrator / Project Manager), and a place to free up snapshots — like emptying a full mailbox.
// GLOBAL_ADMIN also sees every organisation and can give one extra allowance after it contacted us.
import { redirect } from 'next/navigation'
import { getActivityCaller } from '@/lib/activity/access'
import { isGlobalAdmin } from '@/lib/activity/globalAdmin'
import { isAdminRole, isProjectManagerRole } from '@/lib/auth/roles'
import { orgUsageSummary } from '@/lib/usage/server'
import { trendEnabled } from '@/lib/trend/store'
import { WWW_URL } from '@/config/site'
import UsageMeters from './_components/UsageMeters'
import FreeUpSnapshots from './_components/FreeUpSnapshots'
import AllOrganisations from './_components/AllOrganisations'

export const metadata = { title: 'Usage' }
export const dynamic = 'force-dynamic'

export default async function UsagePage() {
  const { session, user } = await getActivityCaller()
  if (!session) redirect('/auth/signin?callbackUrl=/usage')
  const global = isGlobalAdmin(user?.email)
  const manager = global || isAdminRole(user?.primary_role) || isProjectManagerRole(user?.primary_role)
  const summary = user?.customer_id ? await orgUsageSummary({ customerId: user.customer_id, email: user.email }) : null
  if (summary && !manager) summary.people = []
  const snapshots = summary?.meters.find(m => m.key === 'snapshots')

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-extrabold text-gray-900">Usage</h1>
      <p className="text-gray-600 mt-2 mb-6">
        Your organisation&apos;s allowances come with its add-ons, per seat, shared by everyone in it. AI credits, texts and
        messages start again on the 1st of each month. Snapshots are kept until you delete them. Need more AI credits, texts or
        messages? <a className="text-blue-700 underline" href={`${WWW_URL}/sales/topup`}>Buy more</a> (your
        organisation&apos;s Administrator).
      </p>

      {!summary && <p className="text-gray-700">Your account has no Customer ID yet. Sign in to the website once to get one.</p>}
      {summary && <UsageMeters summary={summary} showPeople={manager} />}

      {summary && trendEnabled() && snapshots?.allowance > 0 && (
        <FreeUpSnapshots standing={snapshots} />
      )}

      {global && <AllOrganisations />}
    </div>
  )
}
