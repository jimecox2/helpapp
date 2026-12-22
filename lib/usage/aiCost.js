// lib/usage/aiCost.js — pure. What the AI calls of a month cost, from tbactivity's rows (GET /usage/ai-calls) and the
// list prices in lib/ai/prices.js. An estimate: the provider's bill is what counts.
import { costOf } from '../ai/prices.js'

const add = (into, r, cost) => {
  into.calls += r.calls
  into.input += r.input
  into.output += r.output
  into.largest = Math.max(into.largest, r.largest || 0)
  if (cost === null) into.unpriced = true
  else into.cost += cost
}

/** rows: [{ customer_id, route, model, calls, input, output, largest }] -> { byFeature, byCustomer, total }, dearest first. */
export function aiCostSummary(rows) {
  const empty = name => ({ name, calls: 0, input: 0, output: 0, largest: 0, cost: 0, unpriced: false })
  const total = empty('Total')
  const maps = { byFeature: new Map(), byCustomer: new Map() }
  for (const r of rows || []) {
    const cost = costOf(r.model, { input: r.input, output: r.output })
    add(total, r, cost)
    for (const [map, name] of [[maps.byFeature, `${r.route} (${r.model})`], [maps.byCustomer, r.customer_id]]) {
      if (!map.has(name)) map.set(name, empty(name))
      add(map.get(name), r, cost)
    }
  }
  const list = m => [...m.values()].sort((a, b) => b.cost - a.cost || b.calls - a.calls)
  return { byFeature: list(maps.byFeature), byCustomer: list(maps.byCustomer), total }
}
