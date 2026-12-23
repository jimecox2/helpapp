import { cn } from '@/lib/utils'
import { Muted } from '@/components/Dashboard/Tbrun/ReportParts'
import { Tone } from '@/components/Dashboard/Tbrun/HealthDot'
import { scoreCards } from '@/lib/reports/portfolioScorecards'

/** The PPM Analysis Score Cards of tbrun: eight balance tables, each with its KPI. */
const PortfolioScoreCards = ({ rows }) => (
  <div className="grid gap-5 border-t border-gray-300 bg-gray-50 p-4 lg:grid-cols-2">
    {scoreCards(rows).map(card => (
      <section key={card.key} className="rounded border border-gray-200 bg-white">
        <h3 className="flex items-center justify-between gap-2 border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-900">
          {card.title}{card.kpi && <span className="font-medium"><Tone value={card.kpi.tone}>{card.kpi.label}</Tone></span>}
        </h3>
        {card.empty ? <p className="p-3 text-sm text-gray-500">{card.empty}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] text-gray-800">
              <thead>
                <tr className="bg-gray-100 text-gray-700">
                  {card.columns.map((c, i) => <th key={c} className={cn('px-2 py-1.5 font-semibold', i ? 'text-right' : 'text-left')}>{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {[...card.rows, ...(card.total ? [card.total] : [])].map(r => (
                  <tr key={r[0]} className={cn('border-t border-gray-100', r === card.total && 'border-gray-300 font-semibold')}>
                    {r.map((cell, i) => <td key={card.columns[i]} className={cn('px-2 py-1', i && 'text-right')}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {card.note && <p className="px-3 py-1.5"><Muted>{card.note}</Muted></p>}
      </section>
    ))}
  </div>
)

export default PortfolioScoreCards
