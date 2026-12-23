// The rule files copied from tbrunp for the Cloud reports are still the same as there.
// Run: npm run test:reports   (needs tbrunp checked out next to this repo; skipped without it)
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const COPIES = {
  'lib/reports/weeklyStatusEngine.js': 'scripts/reports/weeklyStatusEngine.js',
  'lib/reports/criticalPathEngine.js': 'scripts/reports/criticalPathEngine.js',
  'lib/reports/burndownCalcs.js': 'scripts/tbkanbanBurndownCalcs.js',
  'lib/reports/riskScoring.js': 'scripts/reports/riskScoring.js',
  'lib/reports/resourceRules.js': 'scripts/reports/resourceRules.js',
  'lib/reports/portfolioStatusRules.js': 'scripts/reports/portfolioStatusRules.js',
  'lib/reports/tbdateutils.js': 'scripts/tbdateutils.js',
}
const TBRUNP = process.env.TBRUNP_DIR || '../tbrunp'
const body = text => text.replace(/^\/\/ Copy of tbrunp .*\n/, '').replace(/ from ['"][^'"]+['"];?/g, ' from X')

if (!existsSync(TBRUNP)) console.log('report-engines: skipped, no tbrunp checkout')
else {
  for (const [here, there] of Object.entries(COPIES)) {
    assert.ok(body(readFileSync(here, 'utf8')) === body(readFileSync(`${TBRUNP}/${there}`, 'utf8')), `${here} differs from tbrunp ${there}`)
  }
  console.log(`report-engines: ${Object.keys(COPIES).length} copies match tbrunp`)
}
