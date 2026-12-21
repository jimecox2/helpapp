// app/admin/activity/page.jsx — Activity logs (Jim, 3 Dec 2026): who signed in, which pages, how long,
// which app functions. Administrators and Project Managers see their own organisation; GLOBAL_ADMIN every one.
import { redirect } from 'next/navigation'
import { addonGate } from '@/components/AddonGate'
import { getActivityCaller } from '@/lib/activity/access'
import ActivityReports from './_components/ActivityReports'
import ClearLogs from './_components/ClearLogs'

export const metadata = { title: 'Activity' }
export const dynamic = 'force-dynamic'

export default async function ActivityPage() {
  const { session, access } = await getActivityCaller()
  if (!session) redirect('/auth/signin?callbackUrl=/admin/activity')
  if (!access) redirect('/dashboard')
  // Without the add-on nothing is logged for the organisation (tbactivity checks it too; Jim, 21 Dec 2026)
  const gate = await addonGate('activity', session)
  if (gate) return gate

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-extrabold text-gray-900">Activity</h1>
      <p className="text-gray-600 mt-2 mb-6">
        Sign-ins, pages and time on page, and app functions used on the website, Timebars Cloud and the apps.
        {access.scope === 'all' ? ' You see every organisation.' : ' You see your own organisation.'} Events are kept for this month and the two months before.
      </p>
      <ActivityReports all={access.scope === 'all'} />
      {access.scope === 'all' && <ClearLogs />}
    </div>
  )
}
