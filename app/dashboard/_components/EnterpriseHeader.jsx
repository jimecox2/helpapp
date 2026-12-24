'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BarChart3, ChevronDown, Database, FolderOpen, RefreshCw, ShieldCheck } from 'lucide-react'
import { canOpen } from '@/lib/license/dashboardAreas'
import { REPORT_MENUS, REPORTS } from '@/lib/reports/reportList'
import { reportIcon } from '@/components/Dashboard/reportIcons'

/**
 * Enterprise Header Component
 * Blue gradient header with title, dropdown navigation and breadcrumbs.
 * The profile menu and Sign Out are in the Cloud nav (components/AppNavbar.jsx), not here.
 */
const EnterpriseHeader = ({ user, enterprise = false, areas = [] }) => {
  const [openDropdown, setOpenDropdown] = useState(null)
  const pathname = usePathname()

  const toggleDropdown = (menu) => {
    setOpenDropdown(openDropdown === menu ? null : menu)
  }

  const closeDropdowns = () => {
    setOpenDropdown(null)
  }

  // Generate breadcrumbs from pathname
  const getBreadcrumbs = () => {
    const breadcrumbs = [{ label: 'Dashboard', href: '/dashboard' }]

    // A report: its menu (which has no page of its own) and its name
    const menu = REPORT_MENUS.find(m => m.reports.some(r => r.href === pathname))
    if (menu) {
      return [...breadcrumbs, { label: 'Reports', href: '/dashboard/reports' }, { label: menu.label },
        { label: REPORTS.find(r => r.href === pathname).name, href: pathname }]
    }

    let currentPath = ''
    pathname.split('/').filter(Boolean).slice(1).forEach(path => {
      currentPath += `/${path}`
      breadcrumbs.push({
        label: path.charAt(0).toUpperCase() + path.slice(1).replace(/-/g, ' '),
        href: `/dashboard${currentPath}`
      })
    })

    return breadcrumbs
  }

  const breadcrumbs = getBreadcrumbs()

  // The report menus come from lib/reports/reportList.js; All Reports heads the Project menu
  const menus = [
    ...REPORT_MENUS.map(m => ({
      key: m.key,
      label: m.label,
      items: [
        ...(m.key === 'project' ? [{ label: 'All Reports', href: '/dashboard/reports', icon: BarChart3 }] : []),
        ...m.reports.map(r => ({ label: r.name, href: r.href, icon: reportIcon(r) })),
      ],
    })),
    {
      key: 'settings',
      label: 'Pubsets',
      items: [
        // Enterprise edition (tier 3) only; below it the sources page holds the connected-pubset choice
        ...(enterprise ? [{ label: 'Manage Pubsets', href: '/dashboard/pubsets', icon: FolderOpen }] : []),
        { label: 'Manage Access', href: '/dashboard/pubsets/access', icon: ShieldCheck },
        enterprise
          ? { label: 'Manage Sources', href: '/dashboard/sources', icon: Database }
          : { label: 'Connected Pubset', href: '/dashboard/sources', icon: Database },
        { label: 'Preprocess Resource Data', href: '/dashboard/settings/preprocess', icon: RefreshCw },
      ],
    },
  ]

  // Reports outside the user's licensed products are left out; a menu left empty is hidden
  const visibleMenus = menus
    .map(menu => ({ ...menu, items: menu.items.filter(item => canOpen(item.href, areas)) }))
    .filter(menu => menu.items.length > 0)

  return (
    <>
      {/* Blue Gradient Header */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white shadow-lg print:hidden">
        <div className="container mx-auto px-4">
          {/* Top Bar: title (sign-in and profile are in the Cloud nav above) */}
          <div className="flex items-center justify-between py-3">
            {/* Title */}
            <Link href="/dashboard" className="flex items-center" onClick={closeDropdowns}>
              <div>
                <span className="block text-xl font-bold">Enterprise Project Dashboard</span>
                <p className="text-xs text-blue-100">
                  Welcome {user?.email} - Analyze consolidated project data from multiple pubset sources
                </p>
              </div>
            </Link>

          </div>

          {/* Navigation Dropdowns */}
          <div className="flex items-center gap-1 pb-3 border-t border-blue-800 pt-3">
            {visibleMenus.map(({ key, label, items }) => (
              <div key={key} className="relative">
                <button
                  onClick={() => toggleDropdown(key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    openDropdown === key ? 'bg-blue-800' : 'hover:bg-blue-800'
                  }`}
                >
                  <span>{label}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openDropdown === key ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {openDropdown === key && (
                  <div className="absolute left-0 mt-2 w-72 bg-white rounded-lg shadow-xl z-50 py-2">
                    {items.map((item) => {
                      const Icon = item.icon
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50"
                          onClick={closeDropdowns}
                        >
                          <Icon className="w-4 h-4 text-blue-600" />
                          {item.label}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Breadcrumbs */}
      <div className="bg-white border-b border-gray-200 print:hidden">
        <div className="container mx-auto px-4 py-2">
          <nav className="flex items-center gap-2 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <div key={crumb.label} className="flex items-center gap-2">
                {index > 0 && <span className="text-gray-400">/</span>}
                {index === breadcrumbs.length - 1 || !crumb.href ? (
                  <span className={index === breadcrumbs.length - 1 ? 'text-gray-900 font-medium' : 'text-gray-600'}>{crumb.label}</span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="text-blue-600 hover:text-blue-800 hover:underline"
                  >
                    {crumb.label}
                  </Link>
                )}
              </div>
            ))}
          </nav>
        </div>
      </div>

      {/* Click outside to close dropdowns */}
      {openDropdown && (
        <div
          className="fixed inset-0 z-40"
          onClick={closeDropdowns}
        />
      )}
    </>
  )
}

export default EnterpriseHeader
