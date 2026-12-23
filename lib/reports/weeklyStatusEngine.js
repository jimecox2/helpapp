// Copy of tbrunp scripts/reports/weeklyStatusEngine.js. Change both: tests/report-engines.mjs compares them (only import paths may differ).
/**
 * Weekly Status - the rules (Jim, 5 Dec 2026). Pure functions, no DOM, no IndexedDB.
 *
 * Builds one project's weekly status from its data, with no AI call (no tokens): progress,
 * variance to baseline, overdue tasks, top risks and issues, the next two weeks, and a
 * DRAFT of the Executive Summary (tbMDExecutiveSummary) and Status Summary
 * (tbMDStatusSummary) for the user to edit and save. Used by weeklyStatusReport.js and
 * meant for AI Do, which can run it or reword the drafts.
 *
 * Input: rows from makeJoined_TB_MD_BL_And_Variances() (tbTimebars + tbMetaData + baseline,
 * with blFinishVariance etc.: a negative date variance means later than the baseline).
 * Health colours are the ones the Status automation stored (tbMDHealth*); when a colour
 * is missing, a suggested one is worked out here and marked as suggested.
 */

import moment from 'moment';

const DATE_FMT = 'DD-MMM-YYYY';
const RIC = new Set(['risk', 'issue', 'cr', 'change request']);
const CLOSED = new Set(['closed', 'rejected']);

const num = (v) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : 0);
const has = (v) => v !== null && v !== undefined && String(v).trim() !== '' && !['na', 'null', 'undefined', 'Invalid date'].includes(String(v).trim());
const toDate = (v) => {
  if (!has(v)) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
const fmt = (d) => (d ? moment(d).format(DATE_FMT) : '');
const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const hours = (n) => `${Math.round(n).toLocaleString('en-US')} h`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const subTypeOf = (r) => String(r.tbSubType || '').toLowerCase();
export const isRic = (r) => RIC.has(subTypeOf(r)) || RIC.has(String(r.tbType || '').toLowerCase());

/** Rows under a Project (by tbSelfKey2), the Project row included. */
export function rowsOfProject(rows, projectID) {
  const byParent = new Map();
  for (const r of rows) {
    const p = String(r.tbSelfKey2 ?? '');
    if (!byParent.has(p)) byParent.set(p, []);
    byParent.get(p).push(r);
  }
  const out = [];
  const seen = new Set();
  const walk = (id) => {
    for (const r of byParent.get(id) || []) {
      if (seen.has(String(r.tbID))) continue;
      seen.add(String(r.tbID));
      out.push(r);
      walk(String(r.tbID));
    }
  };
  const project = rows.find(r => String(r.tbID) === String(projectID));
  if (project) { out.push(project); seen.add(String(project.tbID)); }
  walk(String(projectID));
  return out;
}

const worst = (...c) => (c.includes('Red') ? 'Red' : c.includes('Amber') ? 'Amber' : c.includes('Green') ? 'Green' : '');

/**
 * @param {object[]} rows joined rows (all projects is fine)
 * @param {{projectID:string, statusDate:string}} opts
 */
export function buildWeeklyStatus(rows, { projectID, statusDate }) {
  const project = rows.find(r => String(r.tbID) === String(projectID));
  if (!project) return null;
  const report = toDate(statusDate) || toDate(new Date());
  const weekAgo = new Date(report); weekAgo.setDate(weekAgo.getDate() - 7);
  const horizon = new Date(report); horizon.setDate(horizon.getDate() + 14);

  const mine = rowsOfProject(rows, projectID);
  const ric = mine.filter(isRic);
  const work = mine.filter(r => !isRic(r) && ['Task', 'Milestone', 'Gate'].includes(r.tbType));
  const pct = (r) => num(r.tbPercentComplete);
  const done = (r) => pct(r) >= 100 || has(r.tbAFinish);

  // --- progress --------------------------------------------------------------
  const progress = {
    percent: Math.round(pct(project)),
    work: num(project.tbWork), aWork: num(project.tbAWork), workRemaining: num(project.tbWorkRemaining),
    cost: num(project.tbCost), aCost: num(project.tbACost),
    start: fmt(toDate(project.tbStart)), finish: fmt(toDate(project.tbFinish)),
    tasks: work.length,
    complete: work.filter(done).length,
    inProgress: work.filter(r => !done(r) && (has(r.tbAStart) || pct(r) > 0)).length,
    finishedThisWeek: work.filter(r => {
      const f = toDate(r.tbAFinish) || (done(r) ? toDate(r.tbFinish) : null);
      return f && f > weekAgo && f <= report;
    }),
  };
  progress.notStarted = progress.tasks - progress.complete - progress.inProgress;

  // --- variance to baseline ------------------------------------------------------
  const hasBaseline = has(project.blFinish) || has(project.blStart);
  const variance = {
    hasBaseline,
    blStart: fmt(toDate(project.blStart)), blFinish: fmt(toDate(project.blFinish)),
    finishVar: hasBaseline && project.blFinishVariance !== '' ? num(project.blFinishVariance) : null,
    costVar: has(project.blCost) ? num(project.tbCost) - num(project.blCost) : null,
    blCost: num(project.blCost), blWork: num(project.blWork),
    workVar: has(project.blWork) ? num(project.tbWork) - num(project.blWork) : null,
    slipping: work.filter(r => has(r.blFinish) && r.blFinishVariance !== '' && num(r.blFinishVariance) < 0 && !done(r))
      .sort((a, b) => num(a.blFinishVariance) - num(b.blFinishVariance)).slice(0, 5),
  };

  // --- overdue -------------------------------------------------------------------
  const overdue = work.filter(r => {
    const f = toDate(r.tbFinish), s = toDate(r.tbStart);
    return (f && f < report && !done(r)) || (s && s < report && !has(r.tbAStart) && !done(r) && r.tbType !== 'Milestone');
  }).map(r => {
    const f = toDate(r.tbFinish);
    const late = f && f < report && !done(r);
    return { ...r, why: late ? `Finish ${fmt(f)} passed, ${pct(r)}% complete` : `Start ${fmt(toDate(r.tbStart))} passed, no actual start` };
  });

  // --- risks and issues ------------------------------------------------------------
  const open = ric.filter(r => !CLOSED.has(String(r.tbMDStatus || '').toLowerCase()));
  const score = (r) => num(r.tbMDScore) || num(r.tbMDProbability) * num(r.tbMDImpact);
  const bySeverity = (a, b) => score(b) - score(a) || String(a.tbName).localeCompare(String(b.tbName));
  const risks = open.filter(r => subTypeOf(r) === 'risk').sort(bySeverity);
  const issues = open.filter(r => subTypeOf(r) === 'issue').sort(bySeverity);
  const crs = open.filter(r => ['cr', 'change request'].includes(subTypeOf(r)));

  // --- next two weeks -------------------------------------------------------------
  const inWindow = (d) => d && d > report && d <= horizon;
  const nextTwoWeeks = work.filter(r => !done(r) && (inWindow(toDate(r.tbStart)) || inWindow(toDate(r.tbFinish))))
    .map(r => ({ ...r, what: r.tbType === 'Milestone' ? `Due ${fmt(toDate(r.tbStart))}` : inWindow(toDate(r.tbStart)) ? `Starts ${fmt(toDate(r.tbStart))}` : `Finishes ${fmt(toDate(r.tbFinish))}` }))
    .sort((a, b) => (toDate(a.tbStart) || 0) - (toDate(b.tbStart) || 0));

  // --- health: stored colours first, else suggested ---------------------------------
  const slip = variance.finishVar === null ? 0 : -variance.finishVar;   // work days late
  const costPct = variance.costVar !== null && variance.blCost > 0 ? variance.costVar / variance.blCost * 100 : 0;
  const suggested = {
    schedule: slip > 10 || overdue.length > 5 ? 'Red' : slip > 0 || overdue.length ? 'Amber' : 'Green',
    cost: costPct > 10 ? 'Red' : costPct > 0 ? 'Amber' : 'Green',
    risk: risks.some(r => score(r) >= 15) || issues.length > 3 ? 'Red' : risks.some(r => score(r) >= 8) || issues.length ? 'Amber' : 'Green',
  };
  const stored = { schedule: project.tbMDHealthSchedule, cost: project.tbMDHealthCost, risk: project.tbMDHealthRisk, overall: project.tbMDHealthOverall };
  // A stored colour wins (the PM or the Status automation set it), but when the numbers
  // say otherwise the draft says so, so a stale Green is not passed on unnoticed.
  const pick = (k) => (has(stored[k])
    ? { colour: stored[k], suggested: false, dataSays: String(stored[k]).toLowerCase() === suggested[k].toLowerCase() ? '' : suggested[k] }
    : { colour: suggested[k], suggested: true, dataSays: '' });
  const health = { schedule: pick('schedule'), cost: pick('cost'), risk: pick('risk') };
  const overallData = worst(suggested.schedule, suggested.cost, suggested.risk);
  health.overall = has(stored.overall)
    ? { colour: stored.overall, suggested: false, dataSays: String(stored.overall).toLowerCase() === overallData.toLowerCase() ? '' : overallData }
    : { colour: worst(health.schedule.colour, health.cost.colour, health.risk.colour), suggested: true, dataSays: '' };

  const status = { project, reportDate: fmt(report), weekAgo: fmt(weekAgo), horizon: fmt(horizon), progress, variance, overdue, risks, issues, crs, nextTwoWeeks, health, score };
  status.drafts = draftTexts(status);
  return status;
}

// --- the drafts (plain paragraphs; the report puts them in the rich text editors) ------

function draftTexts(s) {
  const { project, progress: p, variance: v, overdue, risks, issues, crs, nextTwoWeeks, health } = s;
  const name = project.tbName || project.tbID;
  const nm = (r) => String(r.tbName || r.tbID).trim().replace(/[.\s]+$/, '');

  const finishWords = v.finishVar === null ? `forecast to finish ${p.finish}`
    : v.finishVar < 0 ? `forecast to finish ${p.finish}, ${plural(-v.finishVar, 'work day')} later than the baseline (${v.blFinish})`
      : v.finishVar > 0 ? `forecast to finish ${p.finish}, ${plural(v.finishVar, 'work day')} ahead of the baseline (${v.blFinish})`
        : `on track to finish ${p.finish}, as baselined`;
  const costWords = v.costVar === null ? `Forecast cost is ${money(p.cost)}, ${money(p.aCost)} spent so far.`
    : v.costVar > 0 ? `Forecast cost is ${money(p.cost)}, ${money(v.costVar)} over the baseline of ${money(v.blCost)}; ${money(p.aCost)} spent so far.`
      : v.costVar < 0 ? `Forecast cost is ${money(p.cost)}, ${money(-v.costVar)} under the baseline of ${money(v.blCost)}; ${money(p.aCost)} spent so far.`
        : `Forecast cost is on the baseline at ${money(p.cost)}; ${money(p.aCost)} spent so far.`;

  const exec = [
    `${name} is ${p.percent}% complete and ${finishWords}. ${costWords}`,
    `${p.finishedThisWeek.length ? `${plural(p.finishedThisWeek.length, 'task')} finished this week` : 'No tasks finished this week'}; ${p.complete} of ${p.tasks} tasks are done and ${p.inProgress} in progress.`
      + (overdue.length ? ` ${plural(overdue.length, 'task')} ${overdue.length === 1 ? 'is' : 'are'} overdue.` : ' Nothing is overdue.'),
    risks.length || issues.length
      ? `${plural(risks.length, 'open risk')} and ${plural(issues.length, 'open issue')}${risks[0] ? `; the top risk is ${nm(risks[0])}` : ''}${issues[0] ? `${risks[0] ? ',' : ';'} the top issue is ${nm(issues[0])}` : ''}.`
      : 'No open risks or issues.',
    nextTwoWeeks.length
      ? `Next two weeks: ${nextTwoWeeks.slice(0, 4).map(r => `${nm(r)} (${r.what.toLowerCase()})`).join('; ')}${nextTwoWeeks.length > 4 ? `, and ${nextTwoWeeks.length - 4} more` : ''}.`
      : 'Nothing starts or finishes in the next two weeks.',
  ];

  const tag = (h) => `${h.colour || 'Not set'}${h.suggested ? ' (suggested)' : ''}${h.dataSays ? ` (the data suggests ${h.dataSays})` : ''}`;
  const schedWhy = [
    v.finishVar === null ? 'no baseline to compare' : v.finishVar < 0 ? `${plural(-v.finishVar, 'work day')} behind baseline` : v.finishVar > 0 ? `${plural(v.finishVar, 'work day')} ahead of baseline` : 'on baseline',
    overdue.length ? `${plural(overdue.length, 'task')} overdue` : 'nothing overdue',
  ].join(', ');
  const costWhy = v.costVar === null ? 'no baseline cost' : v.costVar > 0 ? `${money(v.costVar)} over baseline` : v.costVar < 0 ? `${money(-v.costVar)} under baseline` : 'on baseline';
  const riskWhy = `${plural(risks.length, 'open risk')}, ${plural(issues.length, 'open issue')}${crs.length ? `, ${plural(crs.length, 'open change request')}` : ''}`;
  const statusText = [
    `Overall: ${tag(health.overall)}.`,
    `Schedule: ${tag(health.schedule)} - ${schedWhy}.`,
    `Cost: ${tag(health.cost)} - ${costWhy}.`,
    `Risks and issues: ${tag(health.risk)} - ${riskWhy}.`,
  ];
  return { executiveSummary: exec, statusSummary: statusText };
}

/** Paragraphs -> Tiptap JSON string, the format the rich text fields are stored in. */
export function paragraphsToTiptap(paragraphs) {
  return JSON.stringify({
    type: 'doc',
    content: paragraphs.filter(Boolean).map(t => ({ type: 'paragraph', content: [{ type: 'text', text: String(t) }] })),
  });
}
