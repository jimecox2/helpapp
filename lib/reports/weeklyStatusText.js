/** The Weekly Status as plain text for an email (layout of weeklyStatusText in tbrunp weeklyStatusReport.js). */
export function weeklyStatusText(s) {
  const section = (title, items, line) => [title, ...(items.length ? items.map(line) : ['- none']), '']
  return [
    `Weekly Status: ${s.project.tbName} (report date ${s.reportDate})`, '',
    'EXECUTIVE SUMMARY', ...s.drafts.executiveSummary, '',
    'STATUS', ...s.drafts.statusSummary, '',
    ...section('OVERDUE', s.overdue, r => `- ${r.tbID} ${r.tbName}: ${r.why}`),
    ...section('TOP RISKS AND ISSUES', [...s.risks.slice(0, 5), ...s.issues.slice(0, 5)],
      r => `- ${r.tbSubType} ${r.tbID} ${r.tbName}${s.score(r) ? ` (score ${s.score(r)})` : ''}`),
    ...section('NEXT TWO WEEKS', s.nextTwoWeeks, r => `- ${r.tbID} ${r.tbName}: ${r.what}`),
  ].join('\n')
}
