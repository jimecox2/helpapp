// The page a signed-in user sees instead of a feature their subscription does not include (add-ons, plan step 2,
// Jim 21 Dec 2026). Server only: the add-ons are read fresh from Strapi (lib/license/addons.js), so a purchase on
// the website counts on the next page load.
import Link from 'next/link'
import { auth } from '@/auth/auth'
import { WWW_URL } from '@/config/site'
import { sessionHasAddon, addonByKey } from '@/lib/license/addons'

/** null when the user has the add-on (show the page), else the page to show instead. */
export async function addonGate(key, session = null) {
  const s = session || await auth()
  if (!s) return null // the page sends signed-out visitors to sign in itself
  if (await sessionHasAddon(s, key)) return null
  const a = addonByKey(key)
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-extrabold text-gray-900">{a?.label} is an add-on</h1>
      <p className="text-gray-700 mt-4">
        {a?.label} ({a?.hint}) is not part of your subscription. Standard and Enterprise editions can add it when you buy
        or renew.{key === 'ev' ? ' Earned Value needs Trend Publishing too.' : ''} If your company bought your seat, ask
        your Administrator.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={`${WWW_URL}/sales/myorders`} className="rounded-md bg-blue-700 px-4 py-2 text-white hover:bg-blue-800">My Orders</a>
        <a href={`${WWW_URL}/sales/pricing`} className="rounded-md border border-gray-300 px-4 py-2 text-gray-800 hover:bg-gray-100">See prices</a>
        <Link href="/dashboard" className="rounded-md border border-gray-300 px-4 py-2 text-gray-800 hover:bg-gray-100">Dashboard</Link>
      </div>
      <p className="mt-6 text-sm text-gray-500">Bought it already? Sign out and in again to see it in the menus.</p>
    </div>
  )
}
