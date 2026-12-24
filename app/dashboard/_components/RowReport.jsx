'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { reportGroups } from '@/lib/reports/reportCalendar'
import { cellText, reportTree } from '@/lib/reports/reportRows'
import { hasData } from '@/lib/reports/coreFormPrintRules'
import { charterOf, coreReportOf, dossierOf, isRich } from '@/lib/reports/rowReports'
import RichTextView from '@/components/Dashboard/Tbrun/RichTextView'
import { formatReportDate } from '@/components/Dashboard/Tbrun/ReportParts'

// The page of a Metadata Dossier or Charter Brief (tbrunp scripts/reports/coreform/), view only. It covers the
// dashboard and prints alone (body.row-report-open in app/globals.css).

const Empty = () => <span className="text-gray-400">Not entered</span>

const Fact = ({ label, wide, children }) => (
  <div className={cn('break-inside-avoid border-b border-gray-100 py-1.5', wide && 'sm:col-span-3')}>
    <dt className="text-xs text-gray-500">{label}</dt>
    <dd className="break-words text-sm text-gray-900">{children}</dd>
  </div>
)
const Section = ({ title, children }) => (
  <section className="mt-6">
    <h2 className="break-after-avoid border-b border-[#013cbb] pb-1 text-base font-semibold text-[#013cbb]">{title}</h2>
    {children}
  </section>
)

const DossierBody = ({ sections }) => sections.map(s => (
  <Section key={s.id} title={s.heading}>
    <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-3">
      {s.fields.map(f => (
        <Fact key={f.field} label={f.label} wide={f.wide || isRich(f)}>
          {!f.filled ? <Empty /> : isRich(f) ? <RichTextView value={f.value} /> : cellText(f.field, f.value)}
        </Fact>
      ))}
    </dl>
  </Section>
))

const Resources = ({ rows, total }) => (
  <div className="mt-3">
    <h3 className="text-sm font-semibold text-gray-900">Resource Requirements</h3>
    {rows.length === 0 ? <p className="text-sm text-gray-500">No Allocation is tagged &quot;Project Charter&quot; in its Show In field.</p> : (
      <table className="mt-1 w-full border-collapse text-sm">
        <thead><tr className="border-b border-gray-300 text-left">{['ID', 'Resource', 'Allocation', 'Start', 'Finish', 'Work hours'].map(h => <th key={h} className={cn('py-1 pr-3 font-semibold', h === 'Work hours' && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.tbID} className="border-b border-gray-100">
              {[r.tbID, r.tbOwner, r.tbName, r.tbStart, r.tbFinish].map((v, i) => <td key={i} className="py-1 pr-3">{v}</td>)}
              <td className="py-1 pr-3 text-right">{cellText('tbWork', r.tbWork)}</td>
            </tr>
          ))}
          <tr className="font-semibold"><td className="py-1" colSpan={5}>Total resource hours</td><td className="py-1 pr-3 text-right">{cellText('tbWork', total)}</td></tr>
        </tbody>
      </table>
    )}
  </div>
)

const CharterBody = ({ charter }) => charter.sections.map(s => (
  <Section key={s.title} title={s.number ? `${s.number}. ${s.title}` : s.title}>
    <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-3">
      {s.items.map((it, i) => it.type === 'resources'
        ? <div key="resources" className="sm:col-span-3"><Resources rows={charter.resources} total={charter.totalHours} /></div>
        : <Fact key={`${it.field}-${i}`} label={it.label} wide={it.kind === 'text'}>{!it.filled ? <Empty /> : it.kind === 'text' ? <RichTextView value={it.value} /> : cellText(it.field, it.value)}</Fact>)}
    </dl>
  </Section>
))

const RowReport = ({ source, id, kind, onKind, onClose }) => {
  const [onlyWithData, setOnlyWithData] = useState(true)
  const dialog = useRef(null)
  const node = useMemo(() => reportTree(reportGroups(source)).find(n => n.id === id), [source, id])
  const config = useMemo(() => coreReportOf(source), [source])

  useEffect(() => {
    const before = document.activeElement
    dialog.current?.focus()
    document.body.classList.add('row-report-open')
    return () => { document.body.classList.remove('row-report-open'); before?.focus?.() }
  }, [])

  if (!node) return null
  const { row, group } = node
  const isProject = row.tbType === 'Project'
  const isCharter = kind === 'charter' && isProject
  const charter = isCharter && charterOf(node, config, { onlyWithData })
  const dossier = !isCharter && dossierOf(node, config, { onlyWithData })
  const title = isCharter ? 'Charter Brief' : `${dossier.level.code} Metadata Dossier`
  const facts = [
    ['Level', isCharter ? 'L2 Project' : `${dossier.level.code} ${row.tbType}`], ['ID', node.id],
    ...(isCharter ? [['Project Manager', cellText('tbMDPM', row.tbMDPM)]] : []),
    ['Start', row.tbStart], ['Finish', row.tbFinish], ['Report date', formatReportDate(group.reportDate)], ['Pubset', group.name],
  ].filter(([, v]) => hasData(v))
  const nothing = (charter || dossier).sections.length === 0

  // Tab stays inside the page while it is open
  const onKeyDown = event => {
    if (event.key === 'Escape') return onClose()
    if (event.key !== 'Tab') return
    const stops = dialog.current.querySelectorAll('button, input, a[href]')
    const [first, last] = [stops[0], stops[stops.length - 1]]
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }

  return createPortal(
    <div ref={dialog} role="dialog" aria-modal="true" aria-label={`${title}: ${row.tbName}`} tabIndex={-1} onKeyDown={onKeyDown}
      className="row-report fixed inset-0 z-[100] overflow-auto bg-gray-100 outline-none print:static print:overflow-visible print:bg-white">
      <div className="sticky top-0 z-10 border-b border-gray-300 bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-6 py-2 text-sm">
          {isProject && ['dossier', 'charter'].map(k => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => onKind(k)}
              className={cn('rounded px-3 py-1.5', kind === k ? 'bg-tbBlue text-white' : 'border border-gray-300 text-gray-800 hover:bg-gray-100')}>
              {k === 'dossier' ? 'Metadata Dossier' : 'Charter Brief'}
            </button>
          ))}
          <label className="flex items-center gap-1.5 text-gray-800"><input type="checkbox" checked={onlyWithData} onChange={e => setOnlyWithData(e.target.checked)} />Only fields with data</label>
          <span className="ml-auto flex gap-2">
            <button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 rounded border border-gray-300 px-3 py-1.5 text-gray-800 hover:bg-gray-100"><Printer className="h-4 w-4" />Print</button>
            <button type="button" onClick={onClose} className="flex items-center gap-1.5 rounded border border-gray-300 px-3 py-1.5 text-gray-800 hover:bg-gray-100"><X className="h-4 w-4" />Close</button>
          </span>
        </div>
      </div>
      <article className="mx-auto my-6 max-w-5xl bg-white p-8 shadow print:m-0 print:max-w-none print:p-0 print:shadow-none">
        <p className="text-sm text-gray-500">{title}</p>
        <h1 className="text-2xl font-medium text-[#013cbb]">{row.tbName}</h1>
        <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-800">
          {facts.map(([label, value]) => <span key={label}><span className="text-gray-500">{label}:</span> {value}</span>)}
        </p>
        {nothing && <p className="mt-6 text-sm text-gray-600">Nothing has been entered yet. Untick Only fields with data to see every field.</p>}
        {isCharter ? <CharterBody charter={charter} /> : <DossierBody sections={dossier.sections} />}
      </article>
    </div>,
    document.body,
  )
}

export default RowReport
