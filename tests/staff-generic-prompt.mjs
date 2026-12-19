// staff-tasks mode "generic": the prompt lists the Tasks with their budget and the Generic roles (no model, no cost).
// Run: npm run test:staff-generic
import assert from 'node:assert/strict'
import { constructGenericPrompt } from '../lib/ai/prompts/staffGeneric.js'

let failed = 0
const t = (name, fn) => { try { fn(); console.log('ok  ', name) } catch (e) { failed++; console.log('FAIL', name, '\n   ', e.message) } }

const p = constructGenericPrompt('a BA on requirements',
  [{ tbID: 'T1', tbName: 'Build', tbMDDescription: '<p>Code it</p>', tbStart: '05-Jan-2027', tbFinish: '01-Feb-2027', tbDuration: 20, hours: 160 },
   { tbID: 'T2', tbName: 'Docs', tbStart: '05-Jan-2027', tbFinish: '11-Jan-2027', tbDuration: 5, hours: 0 }],
  [{ tbResID: 'G1', tbResPrimaryRole: 'Developer', tbResPrimarySkill: 'JavaScript' }])

t('tasks carry budget or an estimate request', () => {
  assert.ok(p.includes('- Budget hours: 160'))
  assert.ok(p.includes('- Budget hours: none - estimate them'))
  assert.ok(p.includes('- Description: Code it'))
})
t('roles and notes are listed', () => {
  assert.ok(p.includes('- tbResID: G1 | Role: Developer | Skill: JavaScript'))
  assert.ok(p.includes("USER'S NOTES (HIGHEST PRIORITY):\na BA on requirements"))
})
t('answer shape', () => { assert.ok(p.includes('"roles": ["tbResID"') && p.includes('Exactly one assignment per Task')) })

if (failed) { console.log(`${failed} failed`); process.exit(1) }
console.log('all passed')
