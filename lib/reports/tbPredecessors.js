// Copy of tbrunp scripts/tbPredecessors.js. Change both: tests/report-engines.mjs compares them (only import paths may differ).
/**
 * Several predecessors for one bar (Jim, 29 Dec 2026, plan step 3.4). Pure: every reader and writer of
 * tbPredecessor uses it. Same file in helpapp lib/reports/tbPredecessors.js: change both.
 *
 * tbPredecessor holds the tbIDs of the bars that must finish first, with a comma between them: "T05, T07".
 * Links are finish-to-start. The predecessor that finishes last sets the date (aido/engineMove.js).
 *
 * @module tbPredecessors
 */
const NONE = new Set(['', 'na', 'null', 'undefined', '0']);

/** The predecessor tbIDs in a tbPredecessor value, each once, in the order written. */
export function predecessorsOf(value) {
  return [...new Set(String(value ?? '').split(/[,;]/).map(s => s.trim()).filter(s => !NONE.has(s.toLowerCase())))];
}

/** The text to save: "T05, T07". */
export const predecessorText = (ids) => predecessorsOf(ids.join(',')).join(', ');

export const hasPredecessor = (value, id) => predecessorsOf(value).includes(String(id));
export const addPredecessor = (value, id) => predecessorText([...predecessorsOf(value), String(id)]);
export const removePredecessor = (value, id) => predecessorText(predecessorsOf(value).filter(p => p !== String(id)));

/** True when `successorID` following `predecessorID` would close a circle: the predecessor already comes after it. */
export function makesLoop(rows, successorID, predecessorID) {
  const target = String(successorID);
  const byId = new Map(rows.map(r => [String(r.tbID), r]));
  const seen = new Set();
  const todo = [String(predecessorID)];
  while (todo.length) {
    const id = todo.pop();
    if (id === target) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    todo.push(...predecessorsOf(byId.get(id)?.tbPredecessor));
  }
  return false;
}
