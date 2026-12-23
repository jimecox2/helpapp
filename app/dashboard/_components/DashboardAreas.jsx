'use client'

// The licensed dashboard areas of the signed-in user, read once by app/dashboard/layout.jsx (rules:
// lib/license/dashboardAreas.js). DashboardAreaGate also stops a page opened by its address or a bookmark.

import { createContext, useContext } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { WWW_URL } from '@/config/site'
import { areaOfPath, canOpen, AREA_LABELS, AREA_PRODUCTS } from '@/lib/license/dashboardAreas'

const AreasContext = createContext([])

/** (href) => true when the user's licence includes that page. */
export function useCanOpen() {
  const areas = useContext(AreasContext)
  return href => canOpen(href, areas)
}

export function DashboardAreaGate({ areas, children }) {
  const pathname = usePathname()
  const area = areaOfPath(pathname)
  return (
    <AreasContext.Provider value={areas}>
      {canOpen(pathname, areas) ? children : (
        <div className="container mx-auto max-w-3xl p-6">
          <h1 className="text-3xl font-bold text-gray-900">Not part of your licence</h1>
          <p className="mt-4 text-gray-700">
            The {AREA_LABELS[area]} reports need a {AREA_PRODUCTS[area]} licence. If your company bought your seat, ask your
            Administrator.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/dashboard/reports" className="rounded-md bg-blue-700 px-4 py-2 text-white hover:bg-blue-800">All Reports</Link>
            <a href={`${WWW_URL}/sales/myorders`} className="rounded-md border border-gray-300 px-4 py-2 text-gray-800 hover:bg-gray-100">My Orders</a>
          </div>
        </div>
      )}
    </AreasContext.Provider>
  )
}
