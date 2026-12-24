'use client'

import moment from 'moment'
import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RowID } from '@/app/dashboard/_components/RowReports'

// The look of the tbrun report pages (mfm header, tbdt tables, wsr / cpa blocks in tbrunp css/tbapp.css),
// for the view-only copies in Timebars Cloud.

export const formatReportDate = d => (d ? moment(new Date(d)).format('DD-MMM-YYYY') : 'not set')

export const Muted = ({ className, ...props }) => <span className={cn('text-xs font-normal text-gray-500', className)} {...props} />

/** The title is the name in the menu (lib/reports/reportList.js); `name` is the project or bar it is about, on its own line. */
export const ReportHeader = ({ title, name, subtitle, sourceName, children }) => (
  <div className="mb-4">
    <h1 className="text-xl font-medium text-[#013cbb]">{title}</h1>
    {name && <p className="flex items-center gap-2 text-lg font-medium text-gray-900">{name}</p>}
    <p className="text-sm text-gray-500">{subtitle}</p>
    <p className="text-sm text-gray-500">Source: <span className="font-medium text-gray-700">{sourceName}</span></p>
    <div className="mt-2 flex flex-wrap items-center gap-3">{children}</div>
  </div>
)

export const ReportButton = props => (
  <button type="button" className="rounded bg-tbBlue px-3 py-1.5 text-sm text-white hover:opacity-90" {...props} />
)

/** Project picker. In a combined source each project is listed with the pubset it comes from. */
export const ProjectSelect = ({ projects, value, onChange, allLabel }) => {
  const combined = new Set(projects.map(p => p.group.id)).size > 1
  return (
    <select aria-label="Project" value={value} onChange={e => onChange(e.target.value)}
      className="h-8 max-w-md rounded border border-[#6ea0f0] bg-gray-50 px-1 text-sm text-gray-800">
      {allLabel && <option value="">{allLabel}</option>}
      {projects.map(p => (
        <option key={p.tbID} value={p.tbID}>{p.tbName} ({p.tbID}){combined ? ` - ${p.group.name}` : ''}</option>
      ))}
    </select>
  )
}

/** Said once per page when a source was saved before report dates were kept with it. */
export const AssumedDateNote = ({ groups }) => groups.some(g => g.assumed) && (
  <p className="mb-3 flex items-start gap-2 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
    <span>
      No report date is stored for {[...new Set(groups.filter(g => g.assumed).map(g => g.name))].join(', ')}, so the day this data was
      saved ({formatReportDate(groups.find(g => g.assumed).reportDate)}) is used. Save the dashboard source again to use each project&apos;s own report date.
    </span>
  </p>
)

export const SectionHeading = ({ children, note }) => (
  <h2 className="mb-1.5 mt-5 text-base font-semibold text-gray-900">{children}{note && <Muted> {note}</Muted>}</h2>
)

/**
 * An ID column gets the Dossier and Charter links of its bar.
 * @param {{ label: string, title?: string }[]} columns
 * @param {{ key: string, cells: ReactNode[], className?: string }[]} rows
 */
export const ReportTable = ({ columns, rows, empty }) => rows.length === 0
  ? <p className="mb-2.5 mt-1 text-sm text-gray-500">{empty}</p>
  : (
    <div className="max-h-[70vh] w-fit max-w-full overflow-auto rounded border border-gray-200 bg-white">
      <table className="border-collapse text-[13px]">
        <thead>
          <tr>
            {columns.map(c => (
              <th key={c.label} title={c.title} className="sticky top-0 whitespace-nowrap border-b border-gray-300 bg-gray-100 px-2 py-1.5 text-left font-semibold text-gray-700">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.key} className={cn('border-b border-gray-100 last:border-0', r.className)}>
              {r.cells.map((cell, i) => <td key={columns[i].label} className={cn('px-2 py-1 align-top text-gray-800', columns[i].label === 'ID' && 'whitespace-nowrap')}>{columns[i].label === 'ID' ? <RowID id={cell} /> : cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

/** Red when the number is below zero (float) or `bad` is true. */
export const Figure = ({ value, bad = Number(value) < 0 }) => <span className={bad ? 'font-semibold text-red-700' : undefined}>{value}</span>
