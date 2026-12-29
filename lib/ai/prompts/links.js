// Predecessors in AI Create (Jim, 19 Dec 2026): a link only when a "depends on" column says so or the
// user's own words ask for it ("create the delivery task and the on site milestone and link them"),
// never from the order of the rows. The app (tbrunp scripts/ai/aiCreateLinks.js) maps the temporary
// keys to the saved tbIDs and checks the types. Shared by create-wbs, the file build and generate.

export const LINK_RULE = `PREDECESSORS (tbPredecessor, finish-to-start, one or more per row):
- Set tbPredecessor ONLY when (a) the document has a "depends on" / "predecessor" / "after" column or
  note for that item, or (b) the user's own words ask for the link ("link them", "X after Y", "the
  milestone follows the delivery task"). NEVER link rows just because of their order. Otherwise "".
- The value is the temporary key (tbID) of another row in THIS response, or the ID of an existing
  row listed above. A "depends on" column that gives WBS numbers or names: use the key of that row.
- Several predecessors: put a comma and a space between them, for example "t1, t4".
- Only a Task or a Milestone may have a predecessor, and it must be a Task or a Milestone.
- Date the successor to start on or after the finish of its predecessor, the latest one when it has several (a Milestone on that finish date).`

export const LINK_JSON = `"tbPredecessor": "temporary key of the row this one follows (several: comma between them), ONLY per the PREDECESSORS rule, else \\"\\""`
