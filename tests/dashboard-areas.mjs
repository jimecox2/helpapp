// Dashboard menus by product - run with: npm run test:areas
import assert from 'assert'
import { areasForProducts, areaOfPath, canOpen } from '../lib/license/dashboardAreas.js'

assert.deepEqual(areasForProducts(['ABT03']), [])
assert.deepEqual(areasForProducts(['TBT02']), ['resource'])
assert.deepEqual(areasForProducts(['CBT03']), ['resource', 'ppm'])
assert.deepEqual(areasForProducts(['ABT02', 'tbt03Demo']), ['resource'])
assert.deepEqual(areasForProducts(['ABT01', 'CBT02']), ['resource', 'ppm'])
assert.deepEqual(areasForProducts([]), [])
assert.deepEqual(areasForProducts(null), [])
assert.deepEqual(areasForProducts(null, { globalAdmin: true }), ['resource', 'ppm'])

assert.equal(areaOfPath('/dashboard/reports/what-if'), 'ppm')
assert.equal(areaOfPath('/dashboard/reports/resources/'), 'resource')
assert.equal(areaOfPath('/dashboard/reports/risks'), null)
for (const p of ['projects-by-portfolio', 'ppm-cards', 'portfolio-drilldown', 'portfolio-status']) assert.equal(areaOfPath(`/dashboard/reports/${p}`), 'ppm', p)
assert.equal(canOpen('/dashboard/reports/bubble-chart', ['resource']), false)
assert.equal(canOpen('/dashboard/reports/supply-demand', ['resource']), true)
for (const p of ['/dashboard', '/dashboard/reports', '/dashboard/facilities', '/dashboard/visualizations/burndown', '/dashboard/reports/general-tabular']) {
  assert.equal(canOpen(p, []), true, p)
}
console.log('dashboard-areas: all tests passed')
