import { Figure, formatReportDate, Muted, ReportTable } from '@/components/Dashboard/Tbrun/ReportParts'
import { HealthDot } from '@/components/Dashboard/Tbrun/HealthDot'
import { cellText, formatMoney, formatNumber, toNumber } from '@/lib/reports/reportRows'

// The parts of a tbrun bar card, for the Portfolio Detail Report, Detail Cards and PPM Cards Report.

const HEALTH = ['Overall', 'Scope', 'Schedule', 'Cost', 'Hours', 'Risk', 'Issues']
export const HealthLights = ({ bar }) => (
  <div className="flex flex-wrap gap-5">{HEALTH.map(h => <HealthDot key={h} label={h} value={cellText(`tbMDHealth${h}`, bar[`tbMDHealth${h}`])} />)}</div>
)

const STATUS = [['Owner', 'tbOwner'], ['Status', 'tbMDStatus'], ['State', 'tbMDState'], ['Stage', 'tbMDStage'], ['Category', 'tbMDCategory'],
  ['Schedule status', 'tbMDHealth'], ['Priority', 'tbMDPriority'], ['Escalation', 'tbMDEscalationLevel']]
/** Label: value pairs on a line. `fields` = [label, field] pairs. */
export const Facts = ({ bar, fields = STATUS }) => (
  <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-800">
    {fields.map(([label, field]) => <span key={field}><Muted>{label}:</Muted> {cellText(field, bar[field]) || 'not set'}</span>)}
  </p>
)

const num = v => toNumber(v) || 0
const n1 = v => formatNumber(num(v))
const cur = v => formatMoney(num(v))
const date = v => (v ? formatReportDate(v) : '')

export const CostHours = ({ bar }) => {
  const baselined = Boolean(bar.blStart || bar.blFinish)
  const over = (f, p, format) => baselined && <Figure value={format(num(f) - num(p))} bad={num(f) > num(p)} />
  const planned = v => (baselined ? v : '')
  const days = v => toNumber(v) !== null && `${toNumber(v)} days`
  const rows = [
    ['Planned', date(bar.blStart), date(bar.blFinish), planned(n1(bar.blDuration)), planned(cur(bar.blCost)), planned(cur(bar.blCostRemaining)), planned(n1(bar.blWork)), planned(n1(bar.blWorkRemaining)), planned(`${n1(bar.blPercentComplete)}%`)],
    ['Forecast', date(bar.tbStart), date(bar.tbFinish), n1(bar.tbDuration), cur(bar.tbCost), cur(bar.tbCostRemaining), n1(bar.tbWork), n1(bar.tbWorkRemaining), `${n1(bar.tbPercentComplete)}%`],
    ['Actual', date(bar.tbAStart), date(bar.tbAFinish), '', cur(bar.tbACost), '', n1(bar.tbAWork), '', ''],
    ['Forecast less planned', days(bar.blStartVariance), days(bar.blFinishVariance), over(bar.tbDuration, bar.blDuration, n1),
      over(bar.tbCost, bar.blCost, cur), over(bar.tbCostRemaining, bar.blCostRemaining, cur), over(bar.tbWork, bar.blWork, n1), over(bar.tbWorkRemaining, bar.blWorkRemaining, n1), ''],
  ]
  return (
    <div>
      <ReportTable columns={['', 'Start', 'Finish', 'Work days', 'Cost', 'Cost left', 'Hours', 'Hours left', '% complete'].map(label => ({ label }))}
        rows={rows.filter((r, i) => baselined || i === 1 || i === 2).map(cells => ({ key: cells[0], cells }))} />
      <Muted>{baselined ? 'Start and finish differences are work days: a minus is later than planned.' : 'No baseline.'}</Muted>
    </div>
  )
}
