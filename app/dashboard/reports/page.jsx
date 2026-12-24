// app/dashboard/reports/page.jsx
'use client'

import Link from 'next/link'
import { ArrowRight, BarChart3 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useCanOpen } from '@/app/dashboard/_components/DashboardAreas'
import { reportIcon } from '@/components/Dashboard/reportIcons'
import { REPORT_MENUS } from '@/lib/reports/reportList'

/** All Reports: a card per report, in the order of the menus (lib/reports/reportList.js). */

const COLORS = {
  ppm: { icon: 'text-purple-700', bg: 'bg-purple-50', border: 'border-purple-200 hover:border-purple-400', dot: 'bg-purple-600' },
  project: { icon: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200 hover:border-blue-400', dot: 'bg-blue-600' },
  task: { icon: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200 hover:border-amber-400', dot: 'bg-amber-600' },
  resource: { icon: 'text-teal-700', bg: 'bg-teal-50', border: 'border-teal-200 hover:border-teal-400', dot: 'bg-teal-600' },
  agile: { icon: 'text-cyan-700', bg: 'bg-cyan-50', border: 'border-cyan-200 hover:border-cyan-400', dot: 'bg-cyan-600' },
}

const ReportCard = ({ report, colors }) => {
  const Icon = reportIcon(report)
  return (
    <Link href={report.href} className={cn('group flex flex-col rounded-lg border bg-white p-5 transition-shadow hover:shadow-lg', colors.border)}>
      <span className="mb-2 flex items-center gap-3">
        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', colors.bg)}><Icon className={cn('h-5 w-5', colors.icon)} /></span>
        <span className="text-lg font-semibold leading-snug text-gray-900">{report.name}</span>
      </span>
      <span className="text-sm text-gray-600">{report.description}</span>
      <ul className="mt-3 space-y-1.5">
        {report.features.map(f => (
          <li key={f} className="flex items-center gap-2 text-sm text-gray-600"><span className={cn('h-1.5 w-1.5 rounded-full', colors.dot)} />{f}</li>
        ))}
      </ul>
      <span className={cn('mt-auto flex items-center gap-1 pt-4 text-sm font-medium group-hover:underline', colors.icon)}>View Report <ArrowRight className="h-4 w-4" /></span>
    </Link>
  )
}

const EnterpriseReportsPage = () => {
  const canOpen = useCanOpen()

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-3">
          <BarChart3 className="w-10 h-10 text-blue-600" />
          <h1 className="text-4xl font-bold text-gray-900">All Reports</h1>
        </div>
        <p className="text-lg text-gray-600">
          Access comprehensive reports from your active dashboard source
        </p>
        <p className="text-sm text-gray-500 mt-2">
          All reports use the currently active dashboard source. Change the active source from the{' '}
          <Link href="/dashboard" className="text-blue-600 hover:underline font-medium">
            Enterprise Dashboard
          </Link>
          {' '}or{' '}
          <Link href="/dashboard/sources" className="text-blue-600 hover:underline font-medium">
            Manage Sources
          </Link>
          {' '}page.
        </p>
      </div>

      {REPORT_MENUS.map(menu => ({ ...menu, reports: menu.reports.filter(r => canOpen(r.href)) })).filter(m => m.reports.length > 0).map(menu => (
        <section key={menu.key}>
          <h2 className="mt-10 text-2xl font-semibold text-gray-800">{menu.label}</h2>
          <p className="mb-4 text-sm text-gray-500">{menu.subtitle}</p>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {menu.reports.map(r => <ReportCard key={r.href} report={r} colors={COLORS[menu.key]} />)}
          </div>
        </section>
      ))}

      {/* Info Box */}
      <Card className="mt-8 border-gray-200 bg-gray-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <BarChart3 className="w-5 h-5 text-gray-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">About these reports</h3>
              <p className="text-sm text-gray-600 mb-3">
                Enterprise reports provide organization-wide insights by consolidating data from multiple
                project pubsets into unified dashboard sources. All reports automatically use the currently
                active dashboard source for your organization.
              </p>
              <p className="text-sm text-gray-600">
                <strong>Need help?</strong> Visit the{' '}
                <Link href="/help/ask" className="text-blue-600 hover:underline">
                  Help Assistant
                </Link>
                {' '}to learn more about dashboard sources and enterprise reporting.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default EnterpriseReportsPage
