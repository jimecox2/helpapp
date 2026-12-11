// AI Do charter text: the prompt carries the charter rules and sends the charter fields (no model, no cost).
// Run: npm run test:aido-charter
import assert from 'node:assert/strict'
import { buildDoSystem, buildDoUserText, MAX_DO_CHARS } from '../lib/ai/prompts/do.js'

let failed = 0
const t = (name, fn) => { try { fn(); console.log('ok  ', name) } catch (e) { failed++; console.log('FAIL', name, '\n   ', e.message) } }

const sys = buildDoSystem({ product: 'TB', statusDate: '11-Dec-2026', view: 'canvas', subject: { tbID: 'NP-001', tbName: 'Mesh', tbType: 'Project' } })

t('system prompt has the charter text rules', () => {
  for (const s of ['CHARTER TEXT', 'one setField per section', 'internal field name in brackets', 'plain text', 'AI Create Assistant', 'commentary field'])
    assert.ok(sys.includes(s), `missing: ${s}`)
})
t('the charter rules sit between FIELDS and PROGRESS', () => {
  assert.ok(sys.indexOf('FIELDS (when') < sys.indexOf('CHARTER TEXT') && sys.indexOf('CHARTER TEXT') < sys.indexOf('PROGRESS ('))
})
t('charter fields reach the model with their levels and values', () => {
  const user = buildDoUserText({
    text: 'Background Info (tbMDBackgroundInfo)\nWe serve rural schools.',
    bars: [{ tbID: 'NP-001', tbType: 'Project', tbName: 'Mesh', parent: 'L1-02' }],
    fields: [{ f: 'tbMDBackgroundInfo', l: 'Background Info', k: 'richtext', lv: 'J' },
      { f: 'tbMDSeniorLevelCommitment', l: 'Senior Level Commitment', k: 'picklist', lv: 'J', o: ['Full', 'Limited'] }],
    people: ['Allyson Soda'],
  })
  assert.ok(user.includes('tbMDBackgroundInfo | Background Info | richtext | J'))
  assert.ok(user.includes('tbMDSeniorLevelCommitment | Senior Level Commitment | picklist | J | Full / Limited'))
  assert.ok(user.includes('We serve rural schools.'))
})
t('the request is still capped at MAX_DO_CHARS', () => {
  const user = buildDoUserText({ text: 'x'.repeat(MAX_DO_CHARS + 500), bars: [], fields: [], people: [] })
  assert.equal(user.split('REQUEST:\n')[1].length, MAX_DO_CHARS)
})
if (failed) { console.log(`${failed} failed`); process.exit(1) }
