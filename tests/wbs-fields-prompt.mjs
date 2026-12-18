// create-wbs: the bar's fields reach the prompt in their groups, labelled and capped (no model, no cost).
// Run: npm run test:wbs-fields
import assert from 'node:assert/strict'
import { wbsFieldsBlock, hasWbsFields } from '../lib/ai/prompts/wbsFields.js'

let failed = 0
const t = (name, fn) => { try { fn(); console.log('ok  ', name) } catch (e) { failed++; console.log('FAIL', name, '\n   ', e.message) } }

t('groups appear with labels, in order', () => {
  const b = wbsFieldsBlock({
    core: { tbMDObjectivesAndScope: 'Three sites', tbMDImplementationApproach: 'Phased by site' },
    supporting: { tbPASVendorDependencies: 'Payroll vendor' },
    sizing: { tbBudgetHours: '1200' },
  })
  assert.ok(b.includes('- Objectives and Scope: Three sites'))
  assert.ok(b.includes('- Implementation Approach: Phased by site'))
  assert.ok(b.includes('- Vendor Dependencies: Payroll vendor'))
  assert.ok(b.includes('- Budget Hours: 1200'))
  assert.ok(b.indexOf('WHAT THE WORK IS') < b.indexOf('MORE ABOUT THE WORK') && b.indexOf('MORE ABOUT THE WORK') < b.indexOf('SIZE ('))
  assert.ok(!b.includes('THE PROJECT THIS WORK PACKAGE'))
})
t('Create the Tasks gets the Project block', () => {
  const b = wbsFieldsBlock({ core: { tbMDDescription: 'Site 1' } }, { tbName: 'Payroll move', core: { tbMDCapabilitiesNeeded: 'SAP skills' } })
  assert.ok(b.includes('THE PROJECT THIS WORK PACKAGE BELONGS TO (Payroll move)'))
  assert.ok(b.includes('- Capabilities Needed: SAP skills'))
})
t('caps long text and drops empty values', () => {
  const b = wbsFieldsBlock({ core: { tbMDDescription: 'x'.repeat(9000), tbMDObjectivesAndScope: '  ' }, supporting: { tbMDNextSteps: 'y'.repeat(5000) } })
  assert.ok(b.includes('x'.repeat(3000) + '...') && !b.includes('x'.repeat(3001)))
  assert.ok(b.includes('y'.repeat(1000) + '...') && !b.includes('y'.repeat(1001)))
  assert.ok(!b.includes('Objectives and Scope'))
})
t('nothing sent gives no block (older app)', () => {
  assert.equal(wbsFieldsBlock(undefined, undefined), '')
  assert.equal(hasWbsFields(undefined), false)
  assert.equal(hasWbsFields({ core: {}, supporting: {}, sizing: {} }), false)
  assert.equal(hasWbsFields({ sizing: { tbMDSize: 'Large' } }), true)
})

if (failed) { console.log(`${failed} failed`); process.exit(1) }
console.log('all passed')
