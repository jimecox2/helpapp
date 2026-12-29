// The rule files copied from tbrunp for the Cloud reports are still the same as there.
// Run: npm run test:reports   (needs tbrunp checked out next to this repo; skipped without it)
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const COPIES = {
  'lib/reports/weeklyStatusEngine.js': 'scripts/reports/weeklyStatusEngine.js',
  'lib/reports/criticalPathEngine.js': 'scripts/reports/criticalPathEngine.js',
  'lib/reports/tbPredecessors.js': 'scripts/tbPredecessors.js',
  'lib/reports/burndownCalcs.js': 'scripts/tbkanbanBurndownCalcs.js',
  'lib/reports/riskScoring.js': 'scripts/reports/riskScoring.js',
  'lib/reports/resourceRules.js': 'scripts/reports/resourceRules.js',
  'lib/reports/portfolioStatusRules.js': 'scripts/reports/portfolioStatusRules.js',
  'lib/reports/tbdateutils.js': 'scripts/tbdateutils.js',
  'lib/reports/columnConfig.js': 'scripts/config/columnConfig.js',
  'lib/reports/coreFormV2Fields.js': 'scripts/reports/coreFormV2Fields.js',
  'lib/reports/charterLayout.js': 'scripts/reports/coreform/charterLayout.js',
  'lib/reports/coreFormPrintRules.js': 'scripts/reports/coreform/coreFormPrintRules.js',
}
const TBRUNP = process.env.TBRUNP_DIR || '../tbrunp'
const body = text => text.replace(/^\/\/ Copy of tbrunp .*\n/, '').replace(/ from ['"][^'"]+['"];?/g, ' from X')

if (!existsSync(TBRUNP)) console.log('report-engines: skipped, no tbrunp checkout')
else {
  for (const [here, there] of Object.entries(COPIES)) {
    assert.ok(body(readFileSync(here, 'utf8')) === body(readFileSync(`${TBRUNP}/${there}`, 'utf8')), `${here} differs from tbrunp ${there}`)
  }
  // The Core Form sections and fields a Dossier shows when the data has none of its own (tbCoreReport)
  const store = JSON.parse(readFileSync(`${TBRUNP}/data/json/tbCoreReport.json`, 'utf8'))
  const sheet = (Array.isArray(store) ? store : Object.values(store)[0]).filter(r => r.tbCRForm === 'v2').map(({ id, ...r }) => r)
  assert.deepEqual((await import('../lib/reports/coreReportDefault.js')).default, sheet)
  console.log(`report-engines: ${Object.keys(COPIES).length} copies match tbrunp`)
}
