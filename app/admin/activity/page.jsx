// app/admin/activity/page.jsx — Activity logs (Jim, 3 Dec 2026): who signed in, which pages, how long,
// which app functions. Administrators and Project Managers see their own organisation; GLOBAL_ADMIN every one.
import { redirect } from 'next/navigation'
import { addonGate } from '@/components/AddonGate'
import { getActivityCaller } from '@/lib/activity/access'
import { getActivityStatus } from '@/lib/activity/status'
import ActivityReports from './_components/ActivityReports'
import ClearLogs from './_components/ClearLogs'

export const metadata = { title: 'Activity' }
export const dynamic = 'force-dynamic'

const STATUS_STYLE = {
  error: 'border-red-300 bg-red-50 text-red-900',
  warning: 'border-amber-300 bg-amber-50 text-amber-900',
  ok: 'border-gray-200 bg-gray-50 text-gray-700',
}

export default async function ActivityPage() {
  const { session, access } = await getActivityCaller()
  if (!session) redirect('/auth/signin?callbackUrl=/admin/activity')
  if (!access) redirect('/dashboard')
  // Without the add-on nothing is logged for the organisation (tbactivity checks it too; Jim, 21 Dec 2026)
  const gate = await addonGate('activity', session)
  if (gate) return gate

  // Staff only: is anything being recorded at all?
  const status = access.scope === 'all' ? await getActivityStatus() : null

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-extrabold text-gray-900">Activity</h1>
      <p className="text-gray-600 mt-2 mb-6">
        Sign-ins, pages and time on page, and app functions used on the website, Timebars Cloud and the apps.
        {access.scope === 'all' ? ' You see every organisation.' : ' You see your own organisation.'} Events are kept for this month and the two months before.
      </p>
      {status && (
        <p role={status.level === 'error' ? 'alert' : undefined} className={`mb-6 rounded-md border px-4 py-3 text-sm ${STATUS_STYLE[status.level]}`}>{status.text}</p>
      )}
      <ActivityReports all={access.scope === 'all'} />
      {access.scope === 'all' && <ClearLogs />}
    </div>
  )
}
