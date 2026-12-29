// Copy of tbrunp scripts/reports/criticalPathEngine.js. Change both: tests/report-engines.mjs compares them (only import paths may differ).
/**
 * Critical Path Analysis - the rules (Jim, 5 Dec 2026). Pure functions, no DOM, no IndexedDB.
 *
 * Used by the Critical Path Analysis report (criticalPathReport.js) and meant for AI Do
 * later, so both give the same answer to "what is the longest path", "how much float has
 * this task" and "what is wrong with this schedule".
 *
 * HOW FLOAT IS WORKED OUT
 * Timebars bars carry their own dates (the user drags them), so this is not a CPM engine
 * that moves anything. It measures the schedule as drawn, in WORK days (weekends and
 * the Standard Holidays left out):
 *  - Links are finish-to-start: tbPredecessor holds the tbIDs of the bars that must finish first ("T05, T07").
 *  - Total float  = how many work days an activity can slip before it delays the last
 *    activity of its project (the project's forecast finish). 0 = critical.
 *  - Free float   = how many work days it can slip before it delays its own next activity.
 *  - Negative float = a link is broken today: the successor starts before this finishes.
 *  - The project's finish (Jim, 17 Dec 2026) is its Project Finish milestone: a milestone named with
 *    "finish" and "project" / "proj" or "contract" / "cont" (the latest one when several match). Without one, the Project
 *    bar's (L2) finish is used and the project carries a finishWarning.
 *  - Total float is measured against that finish; work past it has negative float.
 *  - Project float = work days between the last activity's finish and the project's finish.
 *  - Longest path = the chain of linked activities, walked back through the predecessors
 *    (of several, the one that finishes last: it sets the date) from the Project Finish milestone (or, without one, from the activity that finishes last).
 *
 * Activities are Tasks, Milestones and Gates (not Risks, Issues or Change Requests).
 *
 * SCHEDULE PROBLEMS (AI Do idea 7) and STALE DATA (idea 22) are found here too, each with
 * a proposed fix the user can apply. applyScheduleFixes() makes the changes on copies of
 * the rows and returns only the rows that changed.
 */

import moment from 'moment';
import { isWorkingDay, getWorkingDaysOptimized } from '@/lib/reports/tbdateutils';
import { addPredecessor, predecessorsOf, predecessorText } from '@/lib/reports/tbPredecessors';
import { isFinishMilestoneName } from '@/lib/trend/fields';

const DATE_FMT = 'DD-MMM-YYYY';
const ACTIVITY_TYPES = new Set(['Task', 'Milestone', 'Gate']);
const NOT_SCHEDULE = new Set(['risk', 'issue', 'cr', 'change request']);

export const PROBLEM = {
  noPredecessor: 'No predecessor',
  noSuccessor: 'No successor',
  missingPredecessor: 'Predecessor not found',
  brokenLink: 'Starts before its predecessor finishes',
  pinnedConflict: 'Pinned date before its predecessor finishes',
  noOwner: 'No owner',
  noWork: 'No work',
  outsideParent: 'Dates outside the parent',
  milestoneDuration: 'Milestone with a duration',
  pastFinish: 'Past its finish, not complete',
  missingActualStart: 'Started, no actual start',
  remainingZero: 'Remaining work 0, not complete',
  afterFinish: 'Finishes after the Project Finish milestone',
};

export const FINISH_MISSING_WARNING = 'No Project Finish milestone, so the Project finish date is used instead. '
  + 'Add a milestone named, for example, "Project Finish" or "Contract Finish".';

export function hasValue(v) {
  if (v === null || v === undefined) return false;
  const s = String(v).trim();
  return s !== '' && s !== 'na' && s !== 'null' && s !== 'Invalid date' && s !== 'undefined';
}

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const toDate = (v) => {
  if (!hasValue(v)) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
const fmt = (d) => (d ? moment(d).format(DATE_FMT) : '');
const isScheduleRow = (r) => !NOT_SCHEDULE.has(String(r.tbSubType || '').toLowerCase()) && !NOT_SCHEDULE.has(String(r.tbType || '').toLowerCase());
export const isActivity = (r) => ACTIVITY_TYPES.has(r.tbType) && isScheduleRow(r);

function holidaySetOf(holidays) {
  return new Set((holidays || []).filter(Boolean).map(h => {
    const d = new Date(h);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }));
}

/**
 * Work-day index: idx(d) = work days from a base date up to and including d. A weekend or
 * holiday gets the index of the work day before it. Built once for the date range in use.
 */
function makeWorkDayIndex(dates, holidaySet) {
  const valid = dates.filter(Boolean);
  const base = valid.length ? new Date(Math.min(...valid.map(d => d.getTime()))) : new Date();
  base.setDate(base.getDate() - 7);
  const cache = new Map();
  let lastDay = new Date(base);
  let lastIdx = 0;
  const key = (d) => d.getTime();
  cache.set(key(lastDay), 0);
  const idx = (d) => {
    if (!d) return null;
    const k = key(d);
    if (cache.has(k)) return cache.get(k);
    if (d < base) return 0;
    while (lastDay < d) {
      lastDay = new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate() + 1);
      if (isWorkingDay(lastDay, holidaySet)) lastIdx += 1;
      cache.set(key(lastDay), lastIdx);
    }
    return cache.get(k);
  };
  // First work day on or after d.
  const startIdx = (d) => (d ? idx(d) + (isWorkingDay(d, holidaySet) ? 0 : 1) : null);
  return { idx, startIdx };
}

/** The Project (L2) a row belongs to, by walking tbSelfKey2 up. */
function projectIdOf(row, byId) {
  let r = row;
  for (let i = 0; r && i < 8; i++) {
    if (r.tbType === 'Project') return String(r.tbID);
    r = byId.get(String(r.tbSelfKey2));
  }
  return '';
}

/**
 * Analyse every Project (or one).
 * @param {object[]} rows tbTimebars rows
 * @param {{statusDate?:string, holidays?:string[], projectID?:string}} opts
 */
export function analyzeSchedule(rows, opts = {}) {
  const holidaySet = holidaySetOf(opts.holidays);
  const byId = new Map(rows.map(r => [String(r.tbID), r]));
  const children = new Map();
  for (const r of rows) {
    const p = String(r.tbSelfKey2 ?? '');
    if (!p) continue;
    if (!children.has(p)) children.set(p, []);
    children.get(p).push(r);
  }
  const successors = new Map();
  for (const r of rows) {
    for (const p of predecessorsOf(r.tbPredecessor)) {
      if (!successors.has(p)) successors.set(p, []);
      successors.get(p).push(r);
    }
  }

  const statusDate = toDate(opts.statusDate);
  const allDates = [];
  for (const r of rows) allDates.push(toDate(r.tbStart), toDate(r.tbFinish));
  if (statusDate) allDates.push(statusDate);
  const { idx, startIdx } = makeWorkDayIndex(allDates, holidaySet);

  // --- activities with their work-day positions --------------------------------
  const acts = new Map();
  for (const r of rows) {
    if (!isActivity(r)) continue;
    const projectID = projectIdOf(r, byId);
    if (!projectID) continue;
    if (opts.projectID && projectID !== String(opts.projectID)) continue;
    const start = toDate(r.tbStart);
    const finish = toDate(r.tbFinish);
    if (!start || !finish) continue;
    const milestone = r.tbType === 'Milestone';
    // A milestone is a point in time: its date is its start (where the diamond is drawn).
    const s = milestone ? idx(start) : startIdx(start);
    const f = milestone ? idx(start) : Math.max(idx(finish), s - 1);
    acts.set(String(r.tbID), {
      tbID: String(r.tbID), tbName: r.tbName || '', tbType: r.tbType, projectID,
      parentID: String(r.tbSelfKey2 ?? ''), predecessors: predecessorsOf(r.tbPredecessor), predecessor: predecessorText(predecessorsOf(r.tbPredecessor)),
      tbStart: fmt(start), tbFinish: fmt(milestone ? start : finish), tbOwner: r.tbOwner || '',
      s, f, milestone, duration: milestone ? 0 : f - s + 1,
      // A pin (constraint) holds the bar on its date: the engine does not move it with its
      // predecessor, so an overlap here is a fixed-date problem, not stale data (Jim, 19 Dec 2026).
      pinned: String(r.tbConstraintType || '') === 'Pinned',
    });
  }

  // Work days between a predecessor's finish and a successor's start (0 = back to back).
  const lagOf = (p, a) => (a.s - p.f - (p.milestone ? 0 : 1));

  // --- per project: forecast finish --------------------------------------------
  const projects = new Map();
  for (const a of acts.values()) {
    if (!projects.has(a.projectID)) {
      const pr = byId.get(a.projectID);
      projects.set(a.projectID, {
        tbID: a.projectID, tbName: pr?.tbName || a.projectID, tbStart: fmt(toDate(pr?.tbStart)),
        tbFinish: fmt(toDate(pr?.tbFinish)), barFinishIdx: pr ? idx(toDate(pr.tbFinish)) : null,
        endIdx: -Infinity, activities: [],
      });
    }
    const p = projects.get(a.projectID);
    p.activities.push(a);
    p.endIdx = Math.max(p.endIdx, a.f);
  }

  // --- per project: its finish (the Project Finish milestone, else the Project bar) -----
  for (const p of projects.values()) {
    const ms = p.activities.filter(a => a.milestone && isFinishMilestoneName(a.tbName)).sort((x, y) => y.f - x.f)[0];
    p.finishMilestone = ms ? { tbID: ms.tbID, tbName: ms.tbName, date: ms.tbStart } : null;
    p.finishSource = ms ? 'milestone' : 'project';
    p.finishWarning = ms ? '' : FINISH_MISSING_WARNING;
    p.targetIdx = ms ? ms.f : (p.barFinishIdx ?? p.endIdx);
    p.projectFinish = ms ? ms.tbStart : (p.tbFinish || '');
  }

  // --- backward pass: late finish, total float, free float ----------------------
  const lf = new Map();
  const visiting = new Set();
  const lateFinish = (a) => {
    if (lf.has(a.tbID)) return lf.get(a.tbID);
    if (visiting.has(a.tbID)) return projects.get(a.projectID).targetIdx; // loop in the links: stop here
    visiting.add(a.tbID);
    let best = projects.get(a.projectID).targetIdx;
    for (const sRow of successors.get(a.tbID) || []) {
      const sAct = acts.get(String(sRow.tbID));
      if (!sAct) continue;
      const lsOfSucc = lateFinish(sAct) - (sAct.f - sAct.s);
      best = Math.min(best, lsOfSucc - (a.milestone ? 0 : 1));
    }
    visiting.delete(a.tbID);
    lf.set(a.tbID, best);
    return best;
  };
  for (const a of acts.values()) {
    a.totalFloat = lateFinish(a) - a.f;
    const succ = (successors.get(a.tbID) || []).map(r => acts.get(String(r.tbID))).filter(Boolean);
    a.successors = succ.map(s => s.tbID);
    a.freeFloat = succ.length ? Math.min(...succ.map(s => lagOf(a, s))) : projects.get(a.projectID).targetIdx - a.f;
  }
  // Critical: no float left (or the least float, when the finish is later than all the work).
  for (const p of projects.values()) {
    const least = Math.max(0, Math.min(...p.activities.map(a => a.totalFloat)));
    for (const a of p.activities) a.critical = a.totalFloat <= least;
  }

  // --- longest path per project -------------------------------------------------
  for (const p of projects.values()) {
    const chainFrom = (a) => {
      const chain = [];
      const seen = new Set();
      let cur = a;
      while (cur && !seen.has(cur.tbID)) {
        seen.add(cur.tbID);
        chain.unshift(cur);
        // The predecessor that finishes last drives the date; stays inside the project.
        cur = cur.predecessors.map(id => acts.get(id)).filter(x => x && x.projectID === p.tbID && !seen.has(x.tbID))
          .sort((x, y) => y.f - x.f || x.s - y.s)[0];
      }
      return chain;
    };
    let best = [];
    const ends = p.finishMilestone ? p.activities.filter(x => x.tbID === p.finishMilestone.tbID) : p.activities.filter(x => x.f === p.endIdx);
    for (const a of ends) {
      const chain = chainFrom(a);
      const len = (c) => (c.length ? c[c.length - 1].f - c[0].s + 1 : 0);
      if (len(chain) > len(best) || (len(chain) === len(best) && chain.length > best.length)) best = chain;
    }
    p.longestPath = best.map(a => a.tbID);
    p.longestPathWorkDays = best.length ? best[best.length - 1].f - best[0].s + 1 : 0;
    p.pathFinish = best.length ? best[best.length - 1].tbFinish : '';
    // when the work ends (its last activity), whatever the path
    p.forecastFinish = p.activities.filter(a => a.f === p.endIdx).map(a => a.tbFinish)[0] || p.pathFinish;
    p.projectFloat = p.targetIdx === null || p.targetIdx === undefined ? null : p.targetIdx - p.endIdx;
    p.criticalCount = p.activities.filter(a => a.critical).length;
    p.activities.sort((a, b) => a.s - b.s || a.f - b.f);
  }

  const problems = findScheduleProblems({ rows, byId, children, successors, acts, projects, lagOf, opts });
  const stale = findStaleData({ rows, byId, children, statusDate, opts });
  for (const p of projects.values()) {
    const ids = new Set(p.activities.map(a => a.tbID));
    p.problemCount = problems.filter(x => ids.has(x.tbID) || x.projectID === p.tbID).length;
    p.staleCount = stale.filter(x => x.projectID === p.tbID).length;
  }

  return {
    statusDate: fmt(statusDate),
    projects: [...projects.values()].sort((a, b) => a.tbName.localeCompare(b.tbName)),
    activities: [...acts.values()],
    problems,
    stale,
  };
}

// --- schedule problems (AI Do idea 7) --------------------------------------------

function findScheduleProblems({ rows, byId, children, successors, acts, projects, lagOf, opts }) {
  const out = [];
  const add = (row, problem, detail, fix = null, projectID = '') =>
    out.push({ tbID: String(row.tbID), tbName: row.tbName || '', tbType: row.tbType, problem, detail, fix, projectID: projectID || acts.get(String(row.tbID))?.projectID || '' });

  // Would linking a to come after b make a loop? (b already comes after a)
  const comesAfter = (b, a) => {
    const seen = new Set();
    const todo = [b];
    while (todo.length) {
      const id = todo.pop();
      if (id === a) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      todo.push(...(acts.get(id)?.predecessors || []));
    }
    return false;
  };

  for (const p of projects.values()) {
    const firstS = Math.min(...p.activities.map(a => a.s));
    for (const a of p.activities) {
      const row = byId.get(a.tbID);

      // Links
      const missing = a.predecessors.filter(id => !byId.has(id));
      if (missing.length) {
        add(row, PROBLEM.missingPredecessor, `Points to ${missing.join(', ')}, which is not in the schedule.`,
          { kind: 'set', tbID: a.tbID, field: 'tbPredecessor', value: predecessorText(a.predecessors.filter(id => byId.has(id))), label: missing.length > 1 ? 'Clear these links' : 'Clear the link' });
      } else if (!a.predecessors.length && a.s > firstS) {
        const cand = p.activities
          .filter(b => b.tbID !== a.tbID && b.f < a.s + (b.milestone ? 1 : 0) && !comesAfter(b.tbID, a.tbID))
          .sort((x, y) => (y.parentID === a.parentID) - (x.parentID === a.parentID) || y.f - x.f)[0];
        add(row, PROBLEM.noPredecessor, 'Nothing has to finish before it starts, so it is not on any path.',
          cand ? { kind: 'set', tbID: a.tbID, field: 'tbPredecessor', value: cand.tbID, link: true, label: `Link after ${cand.tbID} ${cand.tbName}` } : null);
      }
      for (const pa of a.predecessors.map(id => acts.get(id)).filter(Boolean)) {
        const lag = lagOf(pa, a);
        if (lag < 0 && a.pinned) {
          // The pin is the user's fixed date: the engine will not move it, so the schedule has to change.
          add(row, PROBLEM.pinnedConflict, `Pinned on ${a.tbStart}, but ${pa.tbID} ${pa.tbName} finishes ${pa.tbFinish}: ${-lag} work day${lag === -1 ? '' : 's'} short. Bring the predecessor in, or move or unpin this date.`);
        } else if (lag < 0) {
          add(row, PROBLEM.brokenLink, `Starts ${-lag} work day${lag === -1 ? '' : 's'} before ${pa.tbID} ${pa.tbName} finishes (${pa.tbFinish}). Move it, or change the link.`);
        }
      }
      if (!(successors.get(a.tbID) || []).length && a.f < p.endIdx && a.tbID !== p.finishMilestone?.tbID) {
        const cand = p.activities
          .filter(b => b.tbID !== a.tbID && !b.predecessors.length && b.s > a.f && !comesAfter(a.tbID, b.tbID))
          .sort((x, y) => (y.parentID === a.parentID) - (x.parentID === a.parentID) || x.s - y.s)[0];
        add(row, PROBLEM.noSuccessor, 'Nothing waits for it, so a slip here never shows on the project finish.',
          cand ? { kind: 'set', tbID: cand.tbID, field: 'tbPredecessor', value: a.tbID, link: true, label: `Link ${cand.tbID} ${cand.tbName} after it` } : null);
      }

      // Past the Project Finish milestone: nothing should finish after it
      if (p.finishMilestone && a.tbID !== p.finishMilestone.tbID && a.f > p.targetIdx) {
        add(row, PROBLEM.afterFinish, `Finishes ${a.tbFinish}, after ${p.finishMilestone.tbName} (${p.finishMilestone.date}). Move it before the milestone, or move the milestone out.`);
      }

      // Owner
      if (!hasValue(row.tbOwner)) {
        const alloc = (children.get(a.tbID) || []).find(c => c.tbType === 'Allocation' && hasValue(c.tbOwner));
        const parent = byId.get(a.parentID);
        const name = alloc ? alloc.tbOwner : (hasValue(parent?.tbOwner) ? parent.tbOwner : '');
        add(row, PROBLEM.noOwner, 'Nobody is named as owner.',
          name ? { kind: 'set', tbID: a.tbID, field: 'tbOwner', value: name, label: `Set owner to ${name} (${alloc ? 'its allocation' : `owner of ${parent.tbName || parent.tbID}`})` } : null);
      }

      // Work
      if (a.tbType === 'Task') {
        const allocWork = (children.get(a.tbID) || []).filter(c => c.tbType === 'Allocation').reduce((t, c) => t + num(c.tbWork), 0);
        if (num(row.tbWork) === 0 && allocWork === 0) {
          add(row, PROBLEM.noWork, 'No hours planned. Enter them on the Cost/Hours form, or allocate a resource.', null);
        }
      }

      // Milestone with a duration
      if (a.milestone) {
        const st = toDate(row.tbStart);
        const fi = toDate(row.tbFinish);
        if (st && fi && st.getTime() !== fi.getTime()) {
          add(row, PROBLEM.milestoneDuration, `Runs ${row.tbStart} to ${row.tbFinish}. A milestone is one date.`,
            { kind: 'milestone', tbID: a.tbID, label: `Make it one date: ${fmt(st)} (where its diamond is)` });
        }
      }
    }
  }

  // Dates outside the parent: Sub-Projects, activities and Allocations.
  const stretch = new Map();
  for (const r of rows) {
    if (!['Sub-Project', 'Task', 'Milestone', 'Gate', 'Allocation'].includes(r.tbType) || !isScheduleRow(r)) continue;
    const projectID = projectIdOf(r, byId);
    if (opts.projectID && projectID !== String(opts.projectID)) continue;
    const parent = byId.get(String(r.tbSelfKey2 ?? ''));
    if (!parent) continue;
    const ps = toDate(parent.tbStart), pf = toDate(parent.tbFinish), cs = toDate(r.tbStart);
    const cf = r.tbType === 'Milestone' ? cs : toDate(r.tbFinish);
    if (!ps || !pf || !cs || !cf) continue;
    if (cs >= ps && cf <= pf) continue;
    const st = stretch.get(String(parent.tbID)) || { start: ps, finish: pf };
    st.start = cs < st.start ? cs : st.start;
    st.finish = cf > st.finish ? cf : st.finish;
    stretch.set(String(parent.tbID), st);
    const where = cs < ps ? `starts ${fmt(cs)}, before its parent starts (${fmt(ps)})` : `finishes ${fmt(cf)}, after its parent finishes (${fmt(pf)})`;
    out.push({
      tbID: String(r.tbID), tbName: r.tbName || '', tbType: r.tbType, problem: PROBLEM.outsideParent,
      detail: `It ${where}: ${parent.tbID} ${parent.tbName || ''}.`, projectID,
      fix: { kind: 'stretch', tbID: String(parent.tbID), label: `Stretch ${parent.tbID} ${parent.tbName || ''} to cover it` },
    });
  }
  for (const p of out) if (p.fix?.kind === 'stretch') {
    const st = stretch.get(p.fix.tbID);
    p.fix.start = fmt(st.start);
    p.fix.finish = fmt(st.finish);
    p.fix.label += ` (${p.fix.start} to ${p.fix.finish})`;
  }
  return out;
}

// --- stale data against the report date (AI Do idea 22) --------------------------

function findStaleData({ rows, byId, children, statusDate, opts }) {
  if (!statusDate) return [];
  const out = [];
  for (const r of rows) {
    if (!['Task', 'Milestone', 'Gate', 'Allocation'].includes(r.tbType) || !isScheduleRow(r)) continue;
    // A Task with allocations gets its numbers from them: look at the allocations instead.
    if ((children.get(String(r.tbID)) || []).length) continue;
    const projectID = projectIdOf(r, byId);
    if (opts.projectID && projectID !== String(opts.projectID)) continue;
    const start = toDate(r.tbStart), finish = toDate(r.tbFinish);
    if (!start || !finish) continue;
    const pct = num(r.tbPercentComplete);
    const base = { tbID: String(r.tbID), tbName: r.tbName || '', tbType: r.tbType, projectID };
    // The report date means the evening of that day: a bar that finishes on it should be complete.
    if (finish <= statusDate && pct < 100) {
      out.push({ ...base, problem: PROBLEM.pastFinish, detail: `Finish ${fmt(finish)} is on or before the report date ${fmt(statusDate)}, ${pct}% complete. If it is really not done, drag its finish out instead.`,
        fix: { kind: 'complete', tbID: base.tbID, label: 'Mark complete: actuals = plan, 100%' } });
      continue;
    }
    if (start <= statusDate && !hasValue(r.tbAStart)) {
      out.push({ ...base, problem: PROBLEM.missingActualStart, detail: `Planned to start ${fmt(start)}, on or before the report date, but has no actual start.`,
        fix: { kind: 'set', tbID: base.tbID, field: 'tbAStart', value: fmt(start), label: `Set actual start to ${fmt(start)}` } });
    }
    if (num(r.tbWork) > 0 && num(r.tbWorkRemaining) === 0 && pct < 100) {
      const left = Math.max(num(r.tbWork) - num(r.tbAWork), 0);
      out.push({ ...base, problem: PROBLEM.remainingZero, detail: `Work ${num(r.tbWork)} h, actual ${num(r.tbAWork)} h, remaining 0, ${pct}% complete.`,
        fix: { kind: 'remaining', tbID: base.tbID, label: left > 0 ? `Set remaining work to ${Math.round(left * 10) / 10} h` : 'Set to 100% (all work is done)' } });
    }
  }
  return out;
}

// --- fixes ------------------------------------------------------------------------

/**
 * Apply fixes to the rows. Returns copies of the rows that changed (for one batch write).
 * Two fixes on the same field: the first wins, the second is skipped.
 * @returns {{changed:object[], applied:number, skipped:number}}
 */
export function applyScheduleFixes(rows, fixes, holidays = []) {
  const byId = new Map(rows.map(r => [String(r.tbID), r]));
  const changed = new Map();
  const touched = new Set();
  const edit = (id) => {
    if (!changed.has(id)) changed.set(id, { ...byId.get(id) });
    return changed.get(id);
  };
  const days = (a, b) => getWorkingDaysOptimized(new Date(a), new Date(b), (holidays || []).join(','));
  let applied = 0, skipped = 0;

  for (const fix of fixes) {
    if (!fix || !byId.has(String(fix.tbID))) { skipped++; continue; }
    const id = String(fix.tbID);
    if (fix.link) {                     // several fixes may each add a predecessor to one bar
      const r = edit(id);
      r.tbPredecessor = addPredecessor(r.tbPredecessor, fix.value);
      applied++;
      continue;
    }
    const field = fix.kind === 'set' ? `${id}:${fix.field}` : `${id}:${fix.kind}`;
    if (touched.has(field)) { if (fix.kind === 'stretch') applied++; else skipped++; continue; }
    touched.add(field);
    const r = edit(id);

    if (fix.kind === 'set') {
      r[fix.field] = fix.value;
    } else if (fix.kind === 'milestone') {
      r.tbFinish = r.tbStart;
      r.tbDuration = 0;
      r.tbRemainingDuration = 0;
    } else if (fix.kind === 'stretch') {
      const s = toDate(fix.start), f = toDate(fix.finish);
      const cs = toDate(r.tbStart), cf = toDate(r.tbFinish);
      const ns = cs && s < cs ? s : cs, nf = cf && f > cf ? f : cf;
      r.tbStart = fmt(ns);
      r.tbFinish = fmt(nf);
      r.tbDuration = days(ns, nf);
      // the Project Finish milestone follows the Project bar, unless it is pinned (Jim, 29 Dec 2026)
      if (r.tbType === 'Project' && cf && nf > cf) {
        const under = (b) => { for (let i = 0; b && i < 20; i++) { b = byId.get(String(b.tbSelfKey2 ?? '')); if (b && String(b.tbID) === id) return true; } return false; };
        const ms = rows.find(b => b.tbType === 'Milestone' && b.tbConstraintType !== 'Pinned' && isFinishMilestoneName(b.tbName)
          && toDate(b.tbStart)?.getTime() === cf.getTime() && under(b));
        if (ms) Object.assign(edit(String(ms.tbID)), { tbStart: fmt(nf), tbFinish: fmt(nf) });
      }
    } else if (fix.kind === 'complete') {
      if (!hasValue(r.tbAStart)) r.tbAStart = r.tbStart;
      r.tbAFinish = r.tbFinish;
      r.tbPercentComplete = 100;
      r.tbAWork = num(r.tbWork);
      r.tbWorkRemaining = 0;
      r.tbACost = num(r.tbCost);
      r.tbCostRemaining = 0;
      r.tbRemainingDuration = 0;
    } else if (fix.kind === 'remaining') {
      const work = num(r.tbWork), aWork = Math.min(num(r.tbAWork), work);
      r.tbWorkRemaining = Math.round((work - aWork) * 10) / 10;
      r.tbPercentComplete = work > 0 ? Math.round(aWork / work * 1000) / 10 : num(r.tbPercentComplete);
    } else {
      skipped++;
      continue;
    }
    applied++;
  }

  // Keep only rows whose values really changed.
  const out = [...changed.values()].filter(r => {
    const o = byId.get(String(r.tbID));
    return Object.keys(r).some(k => r[k] !== o[k]);
  });
  return { changed: out, applied, skipped };
}

/** Float values to save on the activities (tbFloat / tbFreeFloat, in work days). */
export function floatUpdates(rows, analysis) {
  const byId = new Map(rows.map(r => [String(r.tbID), r]));
  const out = [];
  for (const a of analysis.activities) {
    const r = byId.get(a.tbID);
    if (!r) continue;
    if (num(r.tbFloat) !== a.totalFloat || num(r.tbFreeFloat) !== a.freeFloat || r.tbFloat === null || r.tbFreeFloat === null) {
      out.push({ ...r, tbFloat: a.totalFloat, tbFreeFloat: a.freeFloat });
    }
  }
  return out;
}
