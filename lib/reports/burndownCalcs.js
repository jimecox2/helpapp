// Copy of tbrunp scripts/tbkanbanBurndownCalcs.js. Change both: tests/report-engines.mjs compares them (only import paths may differ).
/*
 * Agilebars burndown calculations — PURE MODULE
 *
 * No IndexedDB, no jQuery, no DOM, no Chart.js. Takes the sprint's Project row
 * and its Task rows, returns the labels and the burndown curve.
 *
 * WHAT WAS WRONG WITH THE OLD PIPELINE
 * ------------------------------------
 * 1. The curve needs N+1 points — one "nothing burned yet" reading plus one per
 *    period — and the old code built exactly that in the data array but handed
 *    Chart.js only N labels. Chart.js silently dropped the surplus, so the point
 *    that reaches zero was never drawn and the whole curve read one period late.
 *    That is why the sprint had to be padded a week at each end to look right.
 *
 * 2. The weekly buckets did not sum to tbWork. The day loop ran one day too far
 *    (`i <= calDays` where calDays was already inclusive), and hours were
 *    flushed only on Fridays, so any task not ending on a Friday left its last
 *    partial week in the accumulator, unwritten. Measured on the real algorithm:
 *    a Mon->Thu task turned 32h into 40h; a Mon->next-Mon task turned 48h into
 *    40h with 16h lost. Only Mon->Fri was correct.
 *
 * 3. Week keys were built with moment().year(Y).week(W).day("Monday") off a
 *    year counter that was never incremented, so any task crossing New Year
 *    flushed into the wrong year.
 *
 * All three are gone: the curve is derived here in one pass, and the buckets
 * are asserted to sum to the sprint's work before anything is drawn.
 *
 * THE AXIS (confirmed with the product owner)
 * -------------------------------------------
 * One Project bar is one sprint, and the axis spans THAT BAR — the user sets
 * the sprint's start and finish, so a sprint starting on a Tuesday gets a chart
 * starting on that Tuesday. Labels are the working days of the sprint plus one
 * trailing day, and each point is the work REMAINING AT THE START of its
 * labelled day. So point 0 sits on the sprint start carrying the full total,
 * and the final point is 0 on the day after the last working day — the curve
 * lands on zero without the user padding anything.
 *
 * Copyright © 2018 Timebars Ltd.  All rights reserved.
 */

import { getWorkingDaysOptimized, addWorkingDays, isWorkingDay, toLocalDate } from "@/lib/reports/tbdateutils";

export const GRAIN = Object.freeze({ DAY: "day", WEEK: "week" });

const DAY_MS = 86400000;

function startOfDay(value) {
    const date = toLocalDate(value);
    if (isNaN(date.getTime())) return null;
    date.setHours(0, 0, 0, 0);
    return date;
}

function isoKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function holidaySetFrom(cbHolidays) {
    return new Set(String(cbHolidays || "").split(",").filter(Boolean).map((dateStr) => {
        const date = toLocalDate(dateStr);
        return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    }));
}

/*
 * Every working day from start to finish inclusive, as Date objects.
 * Guard-railed at 5 years so a bad date pair cannot spin forever.
 */
export function workingDaysBetween(start, finish, cbHolidays) {
    const from = startOfDay(start);
    const to = startOfDay(finish);
    if (!from || !to || to < from) return [];

    const holidaySet = holidaySetFrom(cbHolidays);
    const days = [];
    const cursor = new Date(from);
    let guard = 0;
    while (cursor <= to && guard < 1830) {
        if (isWorkingDay(cursor, holidaySet)) days.push(new Date(cursor));
        cursor.setDate(cursor.getDate() + 1);
        guard = guard + 1;
    }
    return days;
}

/*
 * The axis periods for a sprint.
 *
 * Daily  — one period per working day of the sprint.
 * Weekly — consecutive 7-calendar-day chunks measured FROM THE SPRINT START,
 *          not from a Monday, so a Tuesday sprint gets Tue-start weeks. This
 *          also removes the moment().year().week() key arithmetic that used to
 *          misfile any task crossing a year boundary.
 *
 * @returns {{key:string, start:Date, end:Date}[]}
 */
export function buildPeriods(projectStart, projectFinish, grain, cbHolidays) {
    const from = startOfDay(projectStart);
    const to = startOfDay(projectFinish);
    if (!from || !to || to < from) return [];

    if (grain === GRAIN.WEEK) {
        const periods = [];
        const cursor = new Date(from);
        let guard = 0;
        while (cursor <= to && guard < 260) {
            const end = new Date(cursor.getTime() + 6 * DAY_MS);
            periods.push({ key: isoKey(cursor), start: new Date(cursor), end: end > to ? new Date(to) : end });
            cursor.setTime(cursor.getTime() + 7 * DAY_MS);
            guard = guard + 1;
        }
        return periods;
    }

    return workingDaysBetween(from, to, cbHolidays).map((day) => ({
        key: isoKey(day),
        start: new Date(day),
        end: new Date(day)
    }));
}

/*
 * The label that closes the axis: the point where remaining work reaches zero.
 * Daily  — the next working day after the sprint finish.
 * Weekly — the start of the week after the last one.
 */
function trailingLabel(periods, grain, cbHolidays) {
    if (periods.length === 0) return null;
    const last = periods[periods.length - 1];
    if (grain === GRAIN.WEEK) {
        return isoKey(new Date(last.start.getTime() + 7 * DAY_MS));
    }
    return isoKey(addWorkingDays(last.end, 1, cbHolidays));
}

/*
 * Spread one task's work evenly across its own working days.
 * Returns a Map of isoKey -> hours. The sum is always exactly tbWork.
 */
function distributeTaskHours(taskRow, cbHolidays) {
    const hours = Number(taskRow.tbWork);
    const perDay = new Map();
    if (!Number.isFinite(hours) || hours === 0) return perDay;

    const days = workingDaysBetween(taskRow.tbStart, taskRow.tbFinish, cbHolidays);
    if (days.length === 0) return perDay;

    const hoursPerDay = hours / days.length;
    for (const day of days) {
        const key = isoKey(day);
        perDay.set(key, (perDay.get(key) || 0) + hoursPerDay);
    }
    return perDay;
}

/*
 * Build the burndown curve for one sprint.
 *
 * Work falling outside the sprint bar is CLAMPED onto the first or last period
 * rather than dropped, so the curve always starts at the sprint's true total
 * and always reaches exactly zero. The tasks responsible are returned in
 * `outside` so the caller can tell the user their bars sit outside the sprint —
 * previously those weeks were quietly appended to the end of the axis, out of
 * chronological order, which is the other half of the misaligned-axis symptom.
 *
 * @returns {{
 *   labels: string[],        // N+1
 *   remaining: number[],     // N+1, remaining at the START of each label
 *   periodHours: number[],   // N, work burned within each period
 *   totalHours: number,
 *   outside: {tbID:string, tbName:string, hours:number}[],
 *   grain: string
 * }}
 */
export function buildBurndownSeries(taskRows, options) {
    const { projectStart, projectFinish, grain = GRAIN.DAY, holidays = [] } = options || {};

    const periods = buildPeriods(projectStart, projectFinish, grain, holidays);
    if (periods.length === 0) {
        return { labels: [], remaining: [], periodHours: [], totalHours: 0, outside: [], grain };
    }

    // isoKey -> period index, for daily. Weekly resolves by offset instead.
    const dayIndex = new Map();
    if (grain === GRAIN.DAY) {
        periods.forEach((period, index) => dayIndex.set(period.key, index));
    }
    const axisStart = periods[0].start;
    const axisEnd = periods[periods.length - 1].end;

    const periodIndexFor = (dayDate) => {
        if (dayDate < axisStart) return 0;
        if (dayDate > axisEnd) return periods.length - 1;
        if (grain === GRAIN.WEEK) {
            const offset = Math.floor((dayDate - axisStart) / DAY_MS / 7);
            return Math.min(Math.max(offset, 0), periods.length - 1);
        }
        const hit = dayIndex.get(isoKey(dayDate));
        if (hit !== undefined) return hit;
        // A weekend or holiday inside the sprint: fold it into the period that
        // follows it, so no hours are lost.
        for (let i = 0; i < periods.length; i++) {
            if (periods[i].start >= dayDate) return i;
        }
        return periods.length - 1;
    };

    const periodHours = new Array(periods.length).fill(0);
    const outside = [];
    let totalHours = 0;

    for (const task of taskRows) {
        const perDay = distributeTaskHours(task, holidays);
        if (perDay.size === 0) continue;

        let taskOutside = 0;
        for (const [key, hours] of perDay) {
            const dayDate = startOfDay(key);
            if (dayDate < axisStart || dayDate > axisEnd) taskOutside += hours;
            periodHours[periodIndexFor(dayDate)] += hours;
            totalHours += hours;
        }
        if (taskOutside > 0.01) {
            outside.push({
                tbID: task.tbID,
                tbName: task.tbName,
                hours: parseFloat(taskOutside.toFixed(1))
            });
        }
    }

    // N+1 labels: every period, plus the one where the curve lands on zero.
    const labels = periods.map((period) => period.key);
    const closing = trailingLabel(periods, grain, holidays);
    if (closing) labels.push(closing);

    // Remaining at the START of each labelled period.
    const remaining = [];
    let left = totalHours;
    remaining.push(parseFloat(left.toFixed(1)));
    for (const hours of periodHours) {
        left = Math.max(left - hours, 0);
        remaining.push(parseFloat(left.toFixed(1)));
    }

    return {
        labels,
        remaining,
        periodHours: periodHours.map((hours) => parseFloat(hours.toFixed(2))),
        totalHours: parseFloat(totalHours.toFixed(1)),
        outside,
        grain
    };
}

/*
 * Invariant guard. The buckets must account for every hour in the sprint and
 * the two arrays handed to Chart.js must be the same length — the two failures
 * that produced the original misaligned chart. Cheap enough to run every draw.
 */
export function validateBurndownSeries(series) {
    const problems = [];
    if (series.labels.length !== series.remaining.length) {
        problems.push(`labels (${series.labels.length}) and points (${series.remaining.length}) differ - the curve will be clipped`);
    }
    const bucketed = series.periodHours.reduce((sum, hours) => sum + hours, 0);
    if (Math.abs(bucketed - series.totalHours) > 0.5) {
        problems.push(`buckets sum to ${bucketed.toFixed(1)}h but the sprint holds ${series.totalHours}h`);
    }
    const last = series.remaining[series.remaining.length - 1];
    if (series.totalHours > 0 && last > 0.5) {
        problems.push(`curve ends at ${last}h instead of 0`);
    }
    if (problems.length) {
        console.log("%cburndown series invariants failed: " + problems.join("; "), "color: red;");
    }
    return problems;
}

/*
 * The Task rows a burndown counts.
 *   Agilebars sprint (L2 Project): the Tasks directly under it.
 *   Timebars (L3 Sub-Project run as a sprint): every Task under it at any
 *   depth. A Task's tbWork already includes its Allocations, so the walk stops
 *   at a Task and nothing is counted twice.
 */
export function tasksToBurnDown(projRow, allRows) {
  const rootID = String(projRow.tbID);
  if (projRow.tbType !== "Sub-Project") {
    return allRows.filter((row) => row.tbType === "Task" && String(row.tbSelfKey2) === rootID);
  }
  const childrenOf = new Map();
  for (const row of allRows) {
    const parent = String(row.tbSelfKey2 ?? "");
    if (!childrenOf.has(parent)) childrenOf.set(parent, []);
    childrenOf.get(parent).push(row);
  }
  const tasks = [];
  const seen = new Set([rootID]);
  const queue = [rootID];
  while (queue.length > 0) {
    for (const child of childrenOf.get(queue.shift()) || []) {
      const id = String(child.tbID);
      if (seen.has(id)) continue;   // guard against a parent loop in bad data
      seen.add(id);
      if (child.tbType === "Task") tasks.push(child);
      else queue.push(id);
    }
  }
  return tasks;
}
