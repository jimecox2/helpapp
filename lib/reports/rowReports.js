// The Metadata Dossier (every level) and the Charter Brief (L2 Projects) of a bar, from published data. The rules are
// tbrun's (coreFormPrintRules.js, charterLayout.js); this file only finds what they need in the dashboard data.
// Pure functions. Tests: tests/report-rows.mjs
import { charterBriefSections, dossierSections, FORM_VERSION, hasData, levelInfo } from './coreFormPrintRules.js'
import { CFV2_FIELDS } from './coreFormV2Fields.js'
import { isRiskIssueOrCr, productCode, toNumber, toTime } from './reportRows.js'
import DEFAULT_CONFIG from './coreReportDefault.js'

/** Which fields a level shows: the sheet published with the pubset, else the one the app ships with. */
export const coreReportOf = source =>
  (Array.isArray(source?.tbcorereport) && source.tbcorereport.some(r => r?.tbCRForm === FORM_VERSION) ? source.tbcorereport : DEFAULT_CONFIG)

/** Long formatted text: an editor field, or a value stored as rich text. */
export const isRich = f => Boolean(CFV2_FIELDS[f.field]?.editor) || /^[{<]/.test(String(f.value ?? '').trim()) || (f.value && typeof f.value === 'object' && !Array.isArray(f.value))

const showIn = value => {
  if (Array.isArray(value)) return value.flatMap(v => String(v).split(',')).map(v => v.trim())
  const s = String(value ?? '').trim()
  try { if (s.startsWith('[')) return showIn(JSON.parse(s)) } catch { /* a plain list */ }
  return s.split(',').map(v => v.trim())
}

// tbrun calculateMonthDuration()
const months = (start, finish) => {
  const [a, b] = [new Date(toTime(start)), new Date(toTime(finish))]
  if (Math.abs(b - a) < 31 * 86400000) return 1
  const whole = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth()
  return Math.round(whole + (b.getDate() - a.getDate()) / new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate())
}

export function dossierOf(node, config, options) {
  const { row } = node
  return {
    level: levelInfo(row.tbType),
    sections: dossierSections(config, row, row.tbType, productCode(node.group.product), options),
  }
}

/** The project's Allocations tagged "Project Charter" in Show In: the resource table of the charter. */
export function charterResources(node) {
  const below = n => n.children.flatMap(c => [c, ...below(c)])
  return below(node).map(n => n.row).filter(r => r.tbType === 'Allocation' && !isRiskIssueOrCr(r) && showIn(r.tbMDShowIn).includes('Project Charter'))
}

export function charterOf(node, config, options) {
  const { row } = node
  const resources = charterResources(node)
  const dated = hasData(row.tbStart) && hasData(row.tbFinish) && toTime(row.tbStart) !== null && toTime(row.tbFinish) !== null
  return {
    resources,
    totalHours: resources.reduce((sum, r) => sum + (toNumber(r.tbWork) || 0), 0),
    sections: charterBriefSections(config, row, {
      ...options, resourceCount: resources.length, extras: { expectedDuration: dated ? `${months(row.tbStart, row.tbFinish)} months` : '' },
    }),
  }
}
