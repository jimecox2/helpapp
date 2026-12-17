'use client'
// The Earned Value report: the Project picker (by Project Number, any pubset; Jim 16 Dec 2026), the S curve, the summary and the table, and the Excel download.
// Data: /api/trend/snapshots (the tenant's Projects) and /api/trend/ev (the tenant rule and the licence are applied on
// the server; customer_id is only used for a global admin).
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ResponsiveContainer, ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts'
import { EV_COLUMNS, rateIndex, fmtDate, INDEX_GREEN, INDEX_RED } from '@/lib/trend/earnedValue'

const input = 'rounded-md border border-gray-300 px-2 py-1.5 text-sm'
// the Green / Yellow / Red of the other reports (components/Dashboard/Common/GreenYellowRedButtons.jsx)
const LIGHT = { Green: 'bg-green-500', Yellow: 'bg-yellow-500', Red: 'bg-red-500' }
const LIGHT_TEXT = {
  Green: `Green: ${INDEX_GREEN.toFixed(2)} or better`,
  Yellow: `Yellow: ${INDEX_RED.toFixed(2)} to ${INDEX_GREEN.toFixed(2)}, watch it`,
  Red: `Red: under ${INDEX_RED.toFixed(2)}, needs attention`,
}
const REPORT_DATE_HELP = 'Report Date: the status date of the pubset when this snapshot was captured (apStatusDate in its '
  + 'admin panel, set in the app as the Report Date). Every figure is measured as of that date, not today.'
const UNIT_LABEL = { hours: 'Hours', cost: 'Cost' }
// A snapshot taken out on the Trends page leaves a gap: the lines join the points on either side (Jim, 17 Dec 2026).
const missingNote = ({ archived = 0, deleted = 0 } = {}) => {
  const n = archived + deleted
  const where = archived && deleted ? 'the archive or the recycle bin' : archived ? 'the archive' : 'the recycle bin'
  return `${n} snapshot${n === 1 ? '' : 's'} of this Project ${n === 1 ? 'is' : 'are'} in ${where} on the Trends page, so ${n === 1 ? 'that report date is' : 'those report dates are'} not on the chart: the lines join the points on either side.`
}
const ts = (iso) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))
const isoOf = (t) => new Date(t).toISOString().slice(0, 10)
const when = (v) => {
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${fmtDate(isoOf(d.getTime() - d.getTimezoneOffset() * 60000))} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const SIGNED = new Set(['bacChange', 'finishChangeDays'])
function fmt(v, kind, unit, key) {
  if (v === null || v === undefined || v === '') return ''
  if (SIGNED.has(key)) { if (!v) return '0'; const t = fmt(Math.abs(v), kind, unit); return `${v > 0 ? '+' : '-'}${t}` }
  if (kind === 'date') return fmtDate(v)
  if (kind === 'index') return Number(v).toFixed(2)
  if (kind === 'pct') return `${Math.round(v)}%`
  if (kind === 'days') return String(Math.round(v))
  if (kind === 'amount') {
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: unit === 'cost' ? 2 : 0, maximumFractionDigits: unit === 'cost' ? 2 : 1 })
  }
  return String(v)
}

function Light({ name, value }) {
  const colour = rateIndex(value)
  if (!colour) return null
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-sm" title={`${name} ${value.toFixed(2)}. ${LIGHT_TEXT[colour]}`}>
      <span className={`inline-block h-3 w-3 rounded-full ${LIGHT[colour]}`} />{name} {value.toFixed(2)}
    </span>
  )
}

// A marker label on the chart, with a hover text (SVG <title>)
const markerLabel = (text, help, fill, dy = 12) => function MarkerLabel({ viewBox }) {
  if (!viewBox) return null
  return (
    <g style={{ cursor: 'help' }}>
      <title>{help}</title>
      <text x={viewBox.x + 4} y={dy < 0 ? viewBox.y + (viewBox.height || 0) + dy : viewBox.y + dy} fill={fill} fontSize={11} fontWeight={600}>{text}</text>
    </g>
  )
}

/** The hover text of a baseline change flag. */
function changeText(c, unit) {
  const u = unit === 'cost' ? '' : ' h'
  const amt = (v) => (v === null || v === undefined ? '?' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 }))
  const lines = [
    c.date ? `Baseline changed ${fmtDate(c.date)}` : `Baseline changed between ${fmtDate(c.between?.[0])} and ${fmtDate(c.between?.[1])}`,
    c.by ? `Set by ${c.by}` : '',
    c.note ? `Note: ${c.note}` : '',
    c.notCaptured ? `Set between two captures (from the baseline history): BAC ${amt(c.bacAfter)}${u}, finish ${fmtDate(c.finishAfter)}`
      : `BAC ${amt(c.bacBefore)}${u} -> ${amt(c.bacAfter)}${u}; finish ${fmtDate(c.finishBefore)} -> ${fmtDate(c.finishAfter)} (${c.finishChangeDays > 0 ? '+' : ''}${c.finishChangeDays} work days)`,
    'Points before it are measured against the old baseline, points after it against the new one.',
  ]
  return lines.filter(Boolean).join('\n')
}

export default function EarnedValueReport({ all }) {
  const [orgs, setOrgs] = useState([])
  const [customerId, setCustomerId] = useState('')
  const [projects, setProjects] = useState([])
  const [project, setProject] = useState('')
  const [unit, setUnit] = useState('')
  const [showEarlier, setShowEarlier] = useState(true)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')

  const query = (o) => new URLSearchParams(Object.fromEntries(Object.entries(o).filter(([, v]) => v)))

  const loadProjects = useCallback(async (cid) => {
    setError('')
    try {
      const res = await fetch(`/api/trend/snapshots?${query({ customer_id: cid })}`, { cache: 'no-store' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || `The server answered ${res.status}`)
      if (body.organisations) setOrgs(body.organisations)
      setProjects(body.projects || [])
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => { loadProjects('') }, [loadProjects])

  const loadReport = useCallback(async (cid, proj) => {
    if (!proj) { setData(null); return }
    setLoading(true); setError('')
    try {
      const res = await fetch(`/api/trend/ev?${query({ customer_id: cid, project: proj })}`, { cache: 'no-store' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || `The server answered ${res.status}`)
      setData(body)
      setProject(body.project?.number || '')
      setUnit(u => (body.units.includes(u) ? u : body.units[0]))
    } catch (e) {
      setData(null)
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const pickOrg = (cid) => { setCustomerId(cid); setProject(''); setData(null); setProjects([]); if (cid) loadProjects(cid) }
  const pickProject = (proj) => { setProject(proj); loadReport(customerId, proj) }

  const rep = data && unit ? data.series[unit] : null
  const latest = rep?.latest || null
  const fromMs = rep?.finishSource === 'milestone' && !!rep?.finishMilestone

  const chart = useMemo(() => {
    if (!rep || rep.noBaseline) return null
    const points = new Map()
    const at = (d) => { if (!points.has(d)) points.set(d, { t: ts(d) }); return points.get(d) }
    for (const p of rep.curve) at(p.date).pv = p.pv
    rep.earlierCurves.forEach((c, i) => { for (const p of c.points) at(p.date)[`pv${i}`] = p.pv })
    for (const r of rep.rows) if (!r.noBaseline) { const p = at(r.reportDate); p.ev = r.ev; p.ac = r.ac }
    // BAC as steps: the baseline in effect from each report date on, held to the end of the chart
    for (const b of rep.bacSteps) at(b.date).bac = b.bac
    const flags = rep.changes.map(c => ({ ...c, at: c.date || c.between?.[1] })).filter(c => c.at)
    const marks = [latest?.reportDate, latest?.baselineFinish, latest?.projectedFinish, latest?.forecastFinish, ...flags.map(f => f.at)].filter(Boolean).map(ts)
    const end = Math.max(...marks, ...[...points.values()].map(p => p.t))
    const endIso = isoOf(end)
    if (rep.bacSteps.length) at(endIso).bac = rep.bacSteps[rep.bacSteps.length - 1].bac
    const rows = [...points.values()].sort((a, b) => a.t - b.t)
    const min = Math.min(rows[0].t, ...marks)
    const max = Math.max(rows[rows.length - 1].t, ...marks)
    // ticks: the report dates and every marker, so the finish dates past the curve get a date too
    const ticks = [...new Set([...rows.filter(p => p.ev !== undefined).map(p => p.t), rows[0].t, ...marks])].sort((a, b) => a - b)
    return { rows, domain: [min, max], ticks, flags }
  }, [rep, latest])

  const download = async () => {
    setDownloading(true); setError('')
    try {
      const res = await fetch(`/api/trend/ev?${query({ customer_id: customerId, project, unit, format: 'xlsx' })}`, { cache: 'no-store' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `The server answered ${res.status}`)
      }
      const blob = await res.blob()
      const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || 'Timebars_EV.xlsx'
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e.message)
    } finally {
      setDownloading(false)
    }
  }

  const needOrg = all && !customerId
  const amount = (v) => fmt(v, 'amount', unit)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        {all && (
          <label className="flex flex-col text-sm text-gray-700">Organisation
            <select className={input} value={customerId} onChange={e => pickOrg(e.target.value)}>
              <option value="">Pick one…</option>
              {orgs.map(o => <option key={o.customerId} value={o.customerId}>{o.customerId || '(no Customer ID)'} ({o.snapshots})</option>)}
            </select>
          </label>
        )}
        <label className="flex flex-col text-sm text-gray-700" title="A Project's trend history follows its Project Number, whatever pubset it was published through">Project
          <select className={input} value={project} disabled={needOrg} onChange={e => pickProject(e.target.value)}>
            <option value="">Pick a Project…</option>
            {projects.map(p => <option key={p.number} value={p.number}>{p.number} · {p.name}</option>)}
          </select>
        </label>
        {data && data.units.length > 1 && (
          <div className="flex flex-col text-sm text-gray-700">Measure in
            <div className="mt-0.5 inline-flex overflow-hidden rounded-md border border-gray-300">
              {data.units.map(u => (
                <button key={u} type="button" onClick={() => setUnit(u)}
                  className={`px-3 py-1.5 text-sm ${unit === u ? 'bg-tbBlue text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}>
                  {UNIT_LABEL[u]}
                </button>
              ))}
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={download}
          disabled={!rep || rep.noBaseline || downloading}
          className="ml-auto rounded-md bg-tbBlue px-4 py-2 text-sm font-semibold text-white shadow hover:bg-blue-800 disabled:opacity-50"
        >
          {downloading ? 'Making the workbook…' : 'Download Excel'}
        </button>
      </div>

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {!loading && needOrg && <p className="text-sm text-gray-500">Pick an organisation.</p>}
      {!loading && !needOrg && !project && !error && (
        <p className="text-sm text-gray-500">
          {projects.length ? 'Pick a Project.' : "No snapshots yet. Give the Project a Project Number, tick Trend on its pubset in the app's Publishing table, publish it and say Capture."}
        </p>
      )}

      {data && rep && !loading && (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
            <span><strong className="text-gray-900">{data.project?.number} · {data.project?.name}</strong>{data.pubsets?.length ? ` (published through ${data.pubsets.join(', ')})` : ''}</span>
            <span>{data.product}, {UNIT_LABEL[unit].toLowerCase()}</span>
            <span>{data.snapshots} snapshot{data.snapshots === 1 ? '' : 's'}</span>
            {latest && <span title={REPORT_DATE_HELP} className="cursor-help underline decoration-dotted">Report Date {fmtDate(latest.reportDate)}</span>}
            <span className="ml-auto">Run on {when(data.runAt)}</span>
          </div>

          {rep.noBaseline ? (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              This Project has no baseline in its snapshots. Take a baseline (BL01) in the app, publish and capture again to see Earned Value.
            </p>
          ) : (
            <>
              {rep.finishWarning && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert" data-testid="ev-finish-warning">
                  {rep.finishWarning}
                </p>
              )}
              <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <p className="text-gray-900">{rep.summary}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Light name="SPI" value={latest.spi} />
                  <Light name="SPI(t)" value={latest.spit} />
                  <Light name="CPI" value={latest.cpi} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
                  <div><dt className="text-gray-500">BAC</dt><dd>{amount(latest.bac)}</dd></div>
                  <div><dt className="text-gray-500">EV / PV</dt><dd>{amount(latest.ev)} / {amount(latest.pv)}</dd></div>
                  <div><dt className="text-gray-500">Schedule variance</dt><dd>{amount(latest.sv)}{latest.svt !== null ? `, ${Math.round(latest.svt)} work days` : ''}</dd></div>
                  <div><dt className="text-gray-500">EAC</dt><dd>{amount(latest.eac)}</dd></div>
                  <div><dt className="text-gray-500">{fromMs ? 'Finish milestone, baseline' : 'Baseline finish'}</dt><dd>{fmtDate(latest.baselineFinish)}</dd></div>
                  <div><dt className="text-gray-500">Projected finish (ES)</dt><dd>{fmtDate(latest.projectedFinish) || '—'}</dd></div>
                  <div><dt className="text-gray-500">{fromMs ? 'Finish milestone, forecast' : 'App forecast finish'}</dt><dd>{fmtDate(latest.forecastFinish) || '—'}</dd></div>
                  <div><dt className="text-gray-500">% planned / earned</dt><dd>{fmt(latest.pctPlanned, 'pct')} / {fmt(latest.pctEarned, 'pct')}</dd></div>
                </dl>
              </div>

              {rep.earlierCurves.length > 0 && (
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={showEarlier} onChange={e => setShowEarlier(e.target.checked)} />
                  Show earlier baselines ({rep.earlierCurves.length}) as dashed grey PV curves
                </label>
              )}
              <div className="h-[420px] rounded-lg border border-gray-200 bg-white p-4 shadow-sm" data-testid="ev-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chart.rows} margin={{ top: 20, right: 90, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="t" type="number" scale="time" domain={chart.domain} ticks={chart.ticks} interval="preserveStartEnd" tickFormatter={t => fmtDate(isoOf(t))} fontSize={12} />
                    <YAxis fontSize={12} tickFormatter={v => Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 })} />
                    <Tooltip labelFormatter={t => fmtDate(isoOf(t))} formatter={(v, n) => [amount(v), n]} />
                    <Legend />
                    <Line name="PV (planned)" dataKey="pv" stroke="#2519cc" strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
                    <Line name="EV (earned)" dataKey="ev" stroke="#4fb258" strokeWidth={2} connectNulls isAnimationActive={false} />
                    <Line name={unit === 'cost' ? 'AC (actual cost)' : 'AC (actual hours)'} dataKey="ac" stroke="#ffa726" strokeWidth={2} connectNulls isAnimationActive={false} />
                    {showEarlier && rep.earlierCurves.map((c, i) => (
                      <Line key={`e${i}`} name={i === 0 ? 'PV, earlier baseline' : `PV, earlier baseline ${i + 1}`} dataKey={`pv${i}`} stroke="#9ca3af"
                        strokeDasharray="6 4" strokeWidth={1.5} dot={false} connectNulls isAnimationActive={false} legendType="plainline" />
                    ))}
                    <Line name="BAC" dataKey="bac" type="stepAfter" stroke="#6b7280" strokeDasharray="4 4" strokeWidth={1.5} dot={false} connectNulls isAnimationActive={false} legendType="plainline" />
                    {chart.flags.map((f, i) => (
                      <ReferenceLine key={`f${i}`} x={ts(f.at)} stroke="#d97706" strokeWidth={1.5}
                        label={markerLabel('⚑ Re-baselined', changeText(f, unit), '#b45309', -8)} />
                    ))}
                    <ReferenceLine x={ts(latest.reportDate)} stroke="#111827" strokeWidth={2} label={markerLabel('Report Date', REPORT_DATE_HELP, '#111827', 26)} />
                    <ReferenceLine x={ts(latest.baselineFinish)} stroke="#2519cc" strokeDasharray="4 4" label={markerLabel(fromMs ? 'Finish milestone (baseline)' : 'Baseline finish', fromMs ? `"${rep.finishMilestone.name}" in the baseline: the planned finish, where PV reaches BAC` : "The Project's baseline finish (no baselined Project Finish milestone)", '#2519cc', fromMs ? 112 : 12)} />
                    {latest.projectedFinish && <ReferenceLine x={ts(latest.projectedFinish)} stroke="#ef4444" strokeDasharray="4 4" label={markerLabel('Projected (ES)', 'Earned Schedule forecast: baseline start + planned duration / SPI(t)', '#ef4444')} />}
                    {latest.forecastFinish && <ReferenceLine x={ts(latest.forecastFinish)} stroke="#5C4033" strokeDasharray="2 4" label={markerLabel(fromMs ? 'Finish milestone (now)' : 'App forecast', fromMs ? `"${rep.finishMilestone.name}": its current date in the app` : "The Project bar's own forecast finish in the app", '#5C4033', fromMs ? 112 : 12)} />}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              {latest.straightLine && (
                <p className="text-sm text-gray-600">The bars below this Project have no baseline, so the PV curve is a straight line from the Project&apos;s baseline start to its finish.</p>
              )}
              {rep.history.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
                  <table className="min-w-full text-sm">
                    <caption className="px-3 pt-2 text-left font-semibold text-gray-900">Baseline history (from the latest snapshot)</caption>
                    <thead className="bg-gray-50 text-left text-gray-700">
                      <tr><th className="px-3 py-2">Baseline</th><th className="px-3 py-2">Set on</th><th className="px-3 py-2">Set by</th>
                        <th className="px-3 py-2">Note</th><th className="px-3 py-2">Baseline finish</th><th className="px-3 py-2 text-right">BAC</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {rep.history.map(h => (
                        <tr key={h.slot}>
                          <td className="px-3 py-2 whitespace-nowrap">{h.slot === 1 ? 'In effect (BL01)' : `Earlier (BL${String(h.slot).padStart(2, '0')})`}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{fmtDate(h.taken_on)}</td><td className="px-3 py-2">{h.taken_by}</td>
                          <td className="px-3 py-2">{h.note}</td><td className="px-3 py-2 whitespace-nowrap">{fmtDate(h.finish)}</td>
                          <td className="px-3 py-2 text-right">{amount(h.bac)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-700">
                <tr>
                  {EV_COLUMNS.map(([key, heading, kind, help]) => (
                    <th key={key} title={key === 'reportDate' ? REPORT_DATE_HELP : help}
                      className={`cursor-help whitespace-nowrap px-3 py-2 ${kind === 'text' || kind === 'date' ? '' : 'text-right'}`}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[...rep.rows].reverse().map(r => (
                  <tr key={r.snapshotId || r.reportDate}>
                    {EV_COLUMNS.map(([key, , kind]) => {
                      const colour = kind === 'index' && key !== 'tcpi' ? rateIndex(r[key]) : null
                      return (
                        <td key={key} className={`whitespace-nowrap px-3 py-2 ${kind === 'text' || kind === 'date' ? '' : 'text-right'} ${colour ? `${LIGHT[colour]} text-white font-semibold` : ''}`}
                          title={colour ? LIGHT_TEXT[colour] : undefined}>
                          {key === 'label' && r.noBaseline ? `${r.label ? `${r.label} - ` : ''}no baseline` : fmt(r[key], kind, unit, key)}
                          {key === 'reportDate' && r.rebaselined ? <span className="ml-1 cursor-help text-xs text-amber-700" title={`The baseline changed since the previous report date${r.baselineNote ? `: ${r.baselineNote}` : ''}. This row and the ones after it are measured against the new baseline.`}>⚑ re-baselined</span> : null}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {rep.unbaselined.length > 0 && (
            <p className="text-sm text-gray-600">
              Bars below the Project with no baseline (e.g. added after the baseline was taken; they do not shape the PV curve): {rep.unbaselined.map(b => b.name).join(', ')}.
            </p>
          )}
          {(data.missing?.archived || 0) + (data.missing?.deleted || 0) > 0 && (
            <p className="text-sm text-gray-600" data-testid="ev-missing-note">
              {missingNote(data.missing)}
            </p>
          )}
          <p className="text-xs text-gray-500">
            BAC, EV and AC come from the Project row as rolled up in the app (EV = BAC x the Project&apos;s % complete); the
            bars below the Project only shape the PV curve, scaled to end at BAC on the Project Finish milestone&apos;s baseline date. Each report date is measured against the
            baseline in effect on that date. Work days are Monday to Friday. Actual hours and cost are calculated by the
            scheduling engine from the report date, not booked from timesheets, so CPI compares the forecast with the baseline. Colours: Green {INDEX_GREEN.toFixed(2)} and over, Yellow {INDEX_RED.toFixed(2)} to {INDEX_GREEN.toFixed(2)}, Red under {INDEX_RED.toFixed(2)}.
            {data.older ? ` ${data.older} older snapshots are left out (limit 200).` : ''}
          </p>
        </>
      )}
    </div>
  )
}
