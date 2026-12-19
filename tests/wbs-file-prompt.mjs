// create-wbs mode wpFromFile: the document drives the bars, hours and cost are copied, coverage asked (no model, no cost).
// Run: npm run test:wbs-file
import assert from 'node:assert/strict'
import { constructFilePrompt, FILE_MAX_ROWS } from '../lib/ai/prompts/wbsFromFile.js'

let failed = 0
const t = (name, fn) => { try { fn(); console.log('ok  ', name) } catch (e) { failed++; console.log('FAIL', name, '\n   ', e.message) } }

const doc = '--- Document: scope.csv ---\nWBS,Item,Hours,Cost\n1,Civil works,160,24000\n1.1,Excavation,,'
const p = constructFilePrompt(doc, {
  parentData: { tbID: 'PJ1', tbName: 'Plant upgrade', tbStart: '04-Jan-2027', tbFinish: '30-Jun-2027' },
  wbsFields: { core: { tbMDObjectivesAndScope: 'Upgrade line 2' } },
  batch: { index: 2, count: 3 },
})

t('the document is in the prompt and drives the bars', () => {
  assert.ok(p.includes('1,Civil works,160,24000'))
  assert.ok(p.includes('never create a row from it'))
  assert.ok(p.includes('- Upgrade line 2'))
})
t('hours and cost are copied to the budget fields, no Allocations', () => {
  assert.ok(p.includes('tbBudgetHours on the row that carries it'))
  assert.ok(p.includes('tbBudgetCost on the row that carries it'))
  assert.ok(p.includes('create NO Allocations'))
})
t('4-week Tasks, row cap, coverage and batch note', () => {
  assert.ok(p.includes('at most 20 work days'))
  assert.ok(p.includes(`At most ${FILE_MAX_ROWS} rows`))
  assert.ok(p.includes('"coverage": { "items": 0, "placed": 0, "notPlaced"'))
  assert.ok(p.includes('part 2 of 3'))
})
t('no batch note for a single call', () => {
  assert.ok(!constructFilePrompt(doc, { batch: { index: 1, count: 1 } }).includes('part 1 of 1'))
})
t('links only from a depends-on column or the user\'s words', () => {
  assert.ok(p.includes('PREDECESSORS'))
  assert.ok(p.includes('NEVER link rows just because of their order'))
  assert.ok(p.includes('"tbPredecessor"'))
})

if (failed) { console.log(`${failed} failed`); process.exit(1) }
console.log('all passed')
