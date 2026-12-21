// Pure rules of the add-on allowances (lib/usage/rules.js). npm run test:usage
import assert from 'node:assert/strict'
import { pooledAllowances, orderAllowance, standing, aiCreditsFor, editionOf, limitText, DEFAULT_LIMITS } from '../lib/usage/rules.js'

let failed = 0
const t = (name, fn) => { try { fn(); console.log('ok  ', name) } catch (e) { failed++; console.log('FAIL', name, '-', e.message) } }

const T2 = { product_code: 'TBT02' }
const T3 = { product_code: 'CBT03', limit_ai_credits: 400 }

t('edition from the product code', () => {
  assert.equal(editionOf('TBT03'), 3); assert.equal(editionOf('ABT02'), 2); assert.equal(editionOf('VTB01'), 0); assert.equal(editionOf(''), 0)
})
t('per seat: Product field wins, else the edition default; T01 has none', () => {
  assert.equal(orderAllowance({ order_type: 'personal' }, T2, 'ai'), DEFAULT_LIMITS[2].ai)
  assert.equal(orderAllowance({ order_type: 'contract', seats: 5 }, T3, 'ai'), 2000)
  assert.equal(orderAllowance({ order_type: 'contract', seats: 5 }, T3, 'texts'), 5 * DEFAULT_LIMITS[3].texts)
  assert.equal(orderAllowance({}, { product_code: 'TBT01', limit_ai_credits: 99 }, 'ai'), 0)
})
t('pooled: only orders with the add-on, seat orders left out, self-managed = unlimited', () => {
  const orders = [
    { order_type: 'contract', seats: 3, addon_ai: true, addon_alerts: false, product: T2 },
    { order_type: 'contract', seats: 2, addon_ai: true, addon_trend: true, product: { product_code: 'ABT02' } },
    { order_type: 'seat', addon_ai: true, product: T2 },
    { order_type: 'personal', addon_ai: false, addon_alerts: true, product: T3 },
  ]
  const a = pooledAllowances(orders)
  assert.equal(a.ai, 5 * 150)
  assert.equal(a.texts, 50)
  assert.equal(a.messages, 1000)
  assert.equal(a.snapshots, 2 * 100)
  assert.deepEqual(pooledAllowances([{ order_type: 'contract', checkout_session: 'self-managed' }]), { unlimited: true })
})
t('standing: warn at 80 %, AI may run 5 % over, texts stop at 100 %', () => {
  assert.equal(standing('ai', 79, 100).warn, false)
  assert.equal(standing('ai', 80, 100).warn, true)
  assert.equal(standing('ai', 104, 100, 0, 1).full, false)
  assert.equal(standing('ai', 105, 100, 0, 1).full, true)
  assert.equal(standing('texts', 49, 50, 0, 1).full, false)
  assert.equal(standing('texts', 50, 50, 0, 1).full, true)
  assert.equal(standing('texts', 50, 50, 10, 1).full, false)       // extra from staff
  assert.equal(standing('snapshots', 100, 100).left, 0)
})
t('AI credits per route', () => {
  assert.equal(aiCreditsFor('help'), 1); assert.equal(aiCreditsFor('do'), 1); assert.equal(aiCreditsFor('create-wbs'), 3); assert.equal(aiCreditsFor('generate'), 3)
})
t('messages a person sees', () => {
  assert.match(limitText('ai'), /month's ai credits/i)
  assert.match(limitText('snapshots'), /Usage page/)
})

process.exit(failed ? 1 : 0)
