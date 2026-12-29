// "Project from a document": a Project naming the real Portfolio (not in the rows) must be kept,
// not dropped as an orphan while its children survive (Jim, 19 Dec 2026).
import assert from 'node:assert/strict'
import { register } from 'node:module'
// lib/tbGenerator.js imports JSON without an import attribute (Next allows it): add one for node.
register(`data:text/javascript,${encodeURIComponent("export async function load(url, ctx, next) { if (url.endsWith('.json')) return next(url, { ...ctx, importAttributes: { type: 'json' } }); return next(url, ctx) }")}`)
const { normalizeGeneratedData } = await import('../lib/tbGenerator.js')

const raw = {
  tbTimebars: [
    { tbID: 'PJ1', tbName: 'New Plant', tbType: 'Project', tbSelfKey2: '10-1000' },
    { tbID: 'SP1', tbName: 'Civil', tbType: 'Sub-Project', tbSelfKey2: 'PJ1' },
    { tbID: 'T1', tbName: 'Excavate', tbType: 'Task', tbSelfKey2: 'SP1' },
    { tbID: 'X1', tbName: 'Lost', tbType: 'Task', tbSelfKey2: 'NOPE' },
  ],
  tbMetaData: [],
}
const { data, notes } = normalizeGeneratedData(raw)
const byName = Object.fromEntries(data.tbTimebars.map(b => [b.tbName, b]))
assert.ok(byName['New Plant'], 'Project kept')
const pf = data.tbTimebars.find(b => b.tbType === 'Portfolio')
assert.equal(byName['New Plant'].tbSelfKey2, pf.tbID)
assert.equal(byName.Civil.tbSelfKey2, byName['New Plant'].tbID)
assert.ok(!byName.Lost, 'a Task with an unknown parent is still dropped')
assert.ok(notes.some(n => /Attached 1 Project/.test(n)))

// A Project with no parent at all is attached too.
const r2 = normalizeGeneratedData({ tbTimebars: [{ tbID: 'P', tbName: 'Solo', tbType: 'Project', tbSelfKey2: '' }] })
assert.equal(r2.data.tbTimebars.find(b => b.tbType === 'Project').tbSelfKey2, r2.data.tbTimebars[0].tbID)
console.log('generate-project-root: 2 checks passed')

// Links follow the renumbered ids; a link to nothing is dropped (Jim, 19 Dec 2026).
{
  const { data } = normalizeGeneratedData({ tbTimebars: [
    { tbID: 'PJ1', tbName: 'P', tbType: 'Project', tbSelfKey2: '' },
    { tbID: 'd', tbName: 'Delivery', tbType: 'Task', tbSelfKey2: 'PJ1' },
    { tbID: 'm', tbName: 'On site', tbType: 'Milestone', tbSelfKey2: 'PJ1', tbPredecessor: 'd' },
    { tbID: 'x', tbName: 'Other', tbType: 'Task', tbSelfKey2: 'PJ1', tbPredecessor: 'ghost' },
    { tbID: 'y', tbName: 'Close', tbType: 'Task', tbSelfKey2: 'PJ1', tbPredecessor: 'd, ghost, m' },
  ] })
  const by = Object.fromEntries(data.tbTimebars.map(b => [b.tbName, b]))
  assert.equal(by['On site'].tbPredecessor, by.Delivery.tbID)
  assert.equal(by.Other.tbPredecessor, '')
  assert.equal(by.Close.tbPredecessor, `${by.Delivery.tbID}, ${by['On site'].tbID}`)
  console.log('generate-project-root: links remapped')
}
