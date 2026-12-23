'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ChevronDown,
  LayoutDashboard,
  Database,
  FileText,
  BarChart3,
  PieChart,
  Settings,
  Bell,
  FolderOpen,
  GitCompare,
  Users,
  Layers,
  Activity,
  RefreshCw,
  Eye,
  MousePointerClick,
  ShieldAlert,
  ShieldCheck,
  AlertOctagon,
  FilePenLine,
  Briefcase,
  Target,
  CircleDot,
  Scale,
  Gauge,
  DollarSign,
  Grid3X3,
  SlidersHorizontal,
  CalendarRange,
  CalendarCheck,
  Route,
} from 'lucide-react'
import { canOpen } from '@/lib/license/dashboardAreas'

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

  // Page folders whose menu has another name
  const breadcrumbLabels = { facilities: 'Task' }

  // Generate breadcrumbs from pathname
  const getBreadcrumbs = () => {
    const paths = pathname.split('/').filter(Boolean)
    const breadcrumbs = [{ label: 'Dashboard', href: '/dashboard' }]

    let currentPath = ''
    paths.slice(1).forEach(path => {
      currentPath += `/${path}`
      breadcrumbs.push({
        label: breadcrumbLabels[path] || path.charAt(0).toUpperCase() + path.slice(1).replace(/-/g, ' '),
        href: `/dashboard${currentPath}`
      })
    })

    return breadcrumbs
  }

  const breadcrumbs = getBreadcrumbs()

  // Display labels for menu categories (handles PPM capitalization)
  const menuLabels = {
    project: 'Project',
    task: 'Task',
    resource: 'Resource',
    agile: 'Agile',
    ppm: 'PPM',
    settings: 'Pubsets',
  }

  const menuItems = {
    project: [
      { label: 'All Reports', href: '/dashboard/reports', icon: BarChart3 },
      { label: 'Weekly Status', href: '/dashboard/reports/weekly-status', icon: CalendarCheck },
      { label: 'Critical Path Analysis', href: '/dashboard/reports/critical-path', icon: Route },
      { label: 'Project Status', href: '/dashboard/reports/projects', icon: FileText },
      { label: 'Portfolio Status', href: '/dashboard/reports/portfolio', icon: PieChart },
      { label: 'Variance Report', href: '/dashboard/reports/variance', icon: GitCompare },
      { label: 'Risk Register', href: '/dashboard/reports/risks', icon: ShieldAlert },
      { label: 'Issues Log', href: '/dashboard/reports/issues', icon: AlertOctagon },
      { label: 'Change Requests', href: '/dashboard/reports/change-requests', icon: FilePenLine },
      { label: 'Executive Summary', href: '/dashboard/reports/executive-summary', icon: Briefcase },
      { label: 'Project Cards', href: '/dashboard/drilldown/cards', icon: Layers },
    ],
    task: [
      { label: 'Facility Schedule', href: '/dashboard/facilities', icon: CalendarRange },
    ],
    resource: [
      { label: 'Resource Pool', href: '/dashboard/reports/resources', icon: Users },
      { label: 'Capacity vs Demand', href: '/dashboard/reports/capacity-demand', icon: Gauge },
      { label: 'Resource Cost Charts', href: '/dashboard/visualizations/cost-charts', icon: PieChart },
      { label: 'Resource Usage Charts', href: '/dashboard/visualizations/usage-charts', icon: BarChart3 },
    ],
    agile: [
      { label: 'Burndown Charts', href: '/dashboard/visualizations/burndown', icon: Activity },
    ],
    ppm: [
      { label: 'Prioritization Matrix', href: '/dashboard/reports/prioritization', icon: Target },
      { label: 'Bubble Chart', href: '/dashboard/reports/bubble-chart', icon: CircleDot },
      { label: 'Balanced Scorecard', href: '/dashboard/reports/balanced-scorecard', icon: Scale },
      { label: 'Financial Summary', href: '/dashboard/reports/financial-summary', icon: DollarSign },
      { label: 'Strategic Alignment', href: '/dashboard/reports/strategic-alignment', icon: Grid3X3 },
      { label: 'What-If Scenarios', href: '/dashboard/reports/what-if', icon: SlidersHorizontal },
    ],
    settings: [
      // Enterprise edition (tier 3) only; below it the sources page holds the connected-pubset choice
      ...(enterprise ? [{ label: 'Manage Pubsets', href: '/dashboard/pubsets', icon: FolderOpen }] : []),
      { label: 'Manage Access', href: '/dashboard/pubsets/access', icon: ShieldCheck },
      enterprise
        ? { label: 'Manage Sources', href: '/dashboard/sources', icon: Database }
        : { label: 'Connected Pubset', href: '/dashboard/sources', icon: Database },
      { label: 'Preprocess Resource Data', href: '/dashboard/settings/preprocess', icon: RefreshCw },
    ],
  }

  // Reports outside the user's licensed products are left out; a menu left empty is hidden
  const visibleMenus = Object.entries(menuItems)
    .map(([key, items]) => [key, items.filter(item => canOpen(item.href, areas))])
    .filter(([, items]) => items.length > 0)

  return (
    <>
      {/* Blue Gradient Header */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white shadow-lg">
        <div className="container mx-auto px-4">
          {/* Top Bar: title (sign-in and profile are in the Cloud nav above) */}
          <div className="flex items-center justify-between py-3">
            {/* Title */}
            <Link href="/dashboard" className="flex items-center" onClick={closeDropdowns}>
              <div>
                <h1 className="text-xl font-bold">Enterprise Project Dashboard</h1>
                <p className="text-xs text-blue-100">
                  Welcome {user?.email} - Analyze consolidated project data from multiple pubset sources
                </p>
              </div>
            </Link>

          </div>

          {/* Navigation Dropdowns */}
          <div className="flex items-center gap-1 pb-3 border-t border-blue-800 pt-3">
            {visibleMenus.map(([key, items]) => (
              <div key={key} className="relative">
                <button
                  onClick={() => toggleDropdown(key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    openDropdown === key ? 'bg-blue-800' : 'hover:bg-blue-800'
                  }`}
                >
                  <span>{menuLabels[key] || key}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openDropdown === key ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {openDropdown === key && (
                  <div className="absolute left-0 mt-2 w-56 bg-white rounded-lg shadow-xl z-50 py-2">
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
      <div className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 py-2">
          <nav className="flex items-center gap-2 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <div key={crumb.href} className="flex items-center gap-2">
                {index > 0 && <span className="text-gray-400">/</span>}
                {index === breadcrumbs.length - 1 ? (
                  <span className="text-gray-900 font-medium">{crumb.label}</span>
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
