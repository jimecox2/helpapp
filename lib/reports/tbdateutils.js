// Copy of tbrunp scripts/tbdateutils.js. Change both: tests/report-engines.mjs compares them (only import paths may differ).
// Date and working-day utilities (moved out of tbdatabase.js in the async refactor)
import moment from "moment";

// A stored date as a local Date. new Date("2026-10-30") is midnight UTC, which is 29 October in Canada and
// the US, so a plain YYYY-MM-DD is read as that calendar day. Everything else is read as before.
export function toLocalDate(value) {
  const plain = typeof value === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!plain) return new Date(value);
  const [year, month, day] = plain.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : new Date(NaN); // 2026-02-31 is no date
}

export function getMonday(date) {
  const dayINeed = 1; // for Monday
  const momentDate = moment(date);
  const curday = momentDate.isoWeekday();

  // if we haven't yet passed the day of the week that I need:
  if (curday <= dayINeed) {
    // then just give me this week's instance of that day
    return momentDate.isoWeekday(dayINeed).toDate();
  } else {
    // otherwise, give me next week's instance of that day
    return momentDate.add(1, 'weeks').isoWeekday(dayINeed).toDate();
  }
}

// Dates for an empty canvas (Jim, 22 Dec 2026): report date = today, timescale starts two weeks earlier.
// Rounded back to a Monday, because the timescale moves any other day forward to the next Monday.
export function getCleanCanvasDates(today = new Date()) {
  return {
    apStatusDate: moment(today).format("DD-MMM-YYYY"),
    apTS_Start: moment(today).subtract(14, "days").isoWeekday(1).format("DD-MMM-YYYY")
  };
}

// Saturday or Sunday -> the next Monday; any other day is unchanged. Takes and returns "DD-MMM-YYYY".
export function weekendToMonday(date) {
  const d = moment(date, "DD-MMM-YYYY");
  return (d.isoWeekday() > 5 ? d.add(8 - d.isoWeekday(), "days") : d).format("DD-MMM-YYYY");
}

export function getWeekNumber(d) {
  // Copy date so don't modify original
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  // Set to nearest Thursday: current date + 4 - current day number
  // Make Sunday's day number 7
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  // Get first day of year
  let yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  // Calculate full weeks to nearest Thursday
  let weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  // Return array of year and week number
  return [d.getUTCFullYear(), weekNo];
}

export function getDSTInsensitiveDaysDifference(startDate, endDate) {
  // Clone the dates and set to midnight in local time
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);

  // Convert both to UTC date components to eliminate timezone effects
  const startUTC = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUTC = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());

  // Calculate difference in days
  return Math.floor((endUTC - startUTC) / (24 * 3600 * 1000));
}

// How many days wide a bar is drawn: the start and the finish day both count, so a bar that starts and
// finishes on the same day is one day wide (Jim, 29 Dec 2026).
export function barCalendarDays(startDate, finishDate) {
  return Math.max(getDSTInsensitiveDaysDifference(startDate, finishDate) || 0, 0) + 1;
}

/*
 * The inverse of getWorkingDaysOptimized(): given a date and a count of working
 * days, return the date that many working days later.
 *
 * The two are exact inverses, which is what makes them safe to use as a pair:
 *   getWorkingDaysOptimized(d, addWorkingDays(d, n)) === n + 1
 * (both endpoints are inclusive in getWorkingDaysOptimized, hence the + 1).
 *
 * n = 0 returns the same day, moved forward to the next working day if the
 * date given lands on a weekend or holiday. Negative n is not supported —
 * nothing in the scheduling engines needs to walk backwards.
 *
 * Written because the Kanban engine hand-rolled this three separate times as
 * "add calendar days, then nudge off the weekend", which is not the same thing:
 * adding 4 calendar days to a Thursday and nudging lands on Monday, whereas 4
 * working days later is Wednesday.
 */
export function isWorkingDay(date, holidaySet) {
  const day = date.getDay();
  if (day === 0 || day === 6) return false;
  if (!holidaySet) return true;
  return !holidaySet.has(`${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`);
}

export function addWorkingDays(startDate, workingDays, cbHolidays) {
  const holidaySet = new Set(String(cbHolidays || "").split(',').filter(Boolean).map(dateStr => {
    const date = new Date(dateStr);
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  }));

  const current = new Date(startDate);
  if (isNaN(current.getTime())) return new Date(startDate);

  // Land on a working day first, so n = 0 is always a valid working day.
  while (!isWorkingDay(current, holidaySet)) {
    current.setDate(current.getDate() + 1);
  }

  let remaining = Math.max(Math.round(Number(workingDays) || 0), 0);
  while (remaining > 0) {
    current.setDate(current.getDate() + 1);
    if (isWorkingDay(current, holidaySet)) remaining = remaining - 1;
  }
  return current;
}

export function getWorkingDaysOptimized(startDate, endDate, cbHolidays) {
  'use strict'
  cbHolidays = String(cbHolidays)
  // Convert the string of holidays into a set of strings in the format "YYYY-MM-DD"
  const holidaySet = new Set(cbHolidays.split(',').map(dateStr => {
    let date = new Date(dateStr);
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  }));

  // Helper function to check if a date is a holiday
  function isHoliday(date) {
    return holidaySet.has(`${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`);
  }
  startDate = new Date(startDate);
  endDate = new Date(endDate);
  let result = 0;
  let weekDay = "";
  let currentDate = startDate;
  while (currentDate <= endDate) {
    weekDay = currentDate.getDay();
    // Check if the current day is not a weekend and not a holiday
    if (weekDay !== 0 && weekDay !== 6 && !isHoliday(currentDate)) {
      result++;
    }
    currentDate.setDate(currentDate.getDate() + 1);
  };
  return result;
}
