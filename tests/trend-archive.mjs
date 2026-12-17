// Project trends: archive, recycle bin and the report date rule (lib/trend/archiveRules.js, lib/trend/archive.js)
// against a small fake trend Strapi 5. No network. Run:  npm run test:trend
import assert from 'node:assert/strict'
import http from 'node:http'
import {
  canActOn, canRestore, canEmpty, restoreUntil, restoreConflict, toArchiveData, toSnapshotData, reportDateProblems,
  reportDateMessage, SNAPSHOT_FIELDS, RESTORE_DAYS,
} from '@/lib/trend/archiveRules'
import { listArchive, archiveSnapshot, restoreArchive, removeArchive, getArchive } from '@/lib/trend/archive'

const DAY = 24 * 60 * 60 * 1000
const snap = { documentId: 'snap000000001', pubset_id: 7, owner: 'Owner@example.com', Customer_id: 'TB-A', captured_by: 'cap@example.com',
  report_date: '2026-10-05', label: '', bars: [{ tb_id: 'A1' }], metadata: [], projects: [], project_numbers: '|PNX001|',
  project_list: [{ number: 'PNX001', name: 'Upgrade' }], field_version: 5, id: 12, createdAt: 'x' }

// --- who may act -----------------------------------------------------------------------------------
assert.equal(canActOn({ email: 'g@x.com' }, { scope: 'all' }, snap), true, 'global admin')
assert.equal(canActOn({ email: 'CAP@example.com' }, { customerId: 'TB-A' }, snap), true, 'who captured it')
assert.equal(canActOn({ email: 'owner@example.com' }, { owner: 'owner@example.com' }, snap), true, 'pubset owner')
assert.equal(canActOn({ email: 'adm@x.com', primary_role: 'Administrator', customer_id: 'TB-A' }, { customerId: 'TB-A' }, snap), true, 'company Administrator')
assert.equal(canActOn({ email: 'adm@x.com', primary_role: 'Administrator', customer_id: 'TB-B' }, { customerId: 'TB-B' }, snap), false, 'another company')
assert.equal(canActOn({ email: 'pm@x.com', primary_role: 'Project Manager', customer_id: 'TB-A' }, { customerId: 'TB-A' }, snap), false, 'a Project Manager only reads')
assert.equal(canActOn(null, { scope: 'all' }, snap), false)

// --- restore and empty -----------------------------------------------------------------------------
const now = Date.parse('2026-12-17T12:00:00Z')
const deleted = (daysAgo) => ({ state: 'deleted', moved_at: new Date(now - daysAgo * DAY).toISOString() })
assert.equal(restoreUntil({ state: 'archived', moved_at: '2026-12-01T00:00:00Z' }), '')
assert.equal(restoreUntil({ state: 'deleted', moved_at: '2026-12-10T08:00:00.000Z' }), '2026-12-17T08:00:00.000Z')
assert.equal(canRestore({ state: 'archived', moved_at: '2020-01-01' }, now), true, 'archived: any time')
assert.equal(canRestore(deleted(6.9), now), true)
assert.equal(canRestore(deleted(RESTORE_DAYS + 0.1), now), false)
assert.equal(canEmpty(deleted(6.9), now), false, 'Empty recycle bin keeps the last 7 days')
assert.equal(canEmpty(deleted(8), now), true)
assert.equal(canEmpty({ state: 'archived', moved_at: '2020-01-01' }, now), false, 'never the archive')
assert.equal(canEmpty({ state: 'deleted' }, now), true, 'no date counts as old')

assert.ok(restoreConflict(snap, [{ pubset_id: 7, report_date: '2026-10-05', label: null }]))
assert.equal(restoreConflict(snap, [{ pubset_id: 7, report_date: '2026-10-05', label: 'Month end' }]), null, 'a labelled one is another snapshot')
assert.equal(restoreConflict(snap, [{ pubset_id: 8, report_date: '2026-10-05', label: '' }]), null)

// --- copies --------------------------------------------------------------------------------------------
const a = toArchiveData(snap, { state: 'deleted', by: 'CAP@example.com', reason: ' wrong date '.repeat(30), now: new Date(now) })
assert.equal(a.state, 'deleted')
assert.equal(a.moved_by, 'cap@example.com')
assert.equal(a.original_id, 'snap000000001')
assert.equal(a.reason.length, 200)
assert.equal(a.id, undefined, 'Strapi ids are not copied')
assert.deepEqual(a.bars, snap.bars)
assert.throws(() => toArchiveData(snap, { state: 'gone', by: 'x' }))
const back = toSnapshotData({ ...a, documentId: 'arch', id: 3 })
assert.deepEqual(Object.keys(back).sort(), SNAPSHOT_FIELDS.filter(f => snap[f] !== undefined).sort())

// --- report date rule ------------------------------------------------------------------------------------
const latest = [{ number: 'PNX001', lastReportDate: '2026-10-05', pubset: 'Old plan' }, { number: 'PNX002', lastReportDate: '2026-09-01' }]
const list = [{ number: 'pnx001', name: 'Upgrade' }, { number: 'PNX002', name: 'Mint' }, { number: 'PNX003', name: 'New' }]
assert.deepEqual(reportDateProblems(list, '2026-10-05', latest), [], 'the same date is allowed')
assert.deepEqual(reportDateProblems(list, '2026-09-21', latest), [{ number: 'PNX001', name: 'Upgrade', lastReportDate: '2026-10-05', pubset: 'Old plan' }])
assert.equal(reportDateMessage([{ number: 'PNX001', lastReportDate: '2027-01-17', pubset: 'Old plan' }], '2027-01-10'),
  'Report date 10-Jan-2027 is before the last snapshot of PNX001 (17-Jan-2027, pubset "Old plan"). A trend only moves forward: each snapshot is a '
  + 'point in time, and an earlier one would break the Earned Value line and the history. Set the report date to 17-Jan-2027 '
  + 'or later, publish, and capture again. If that snapshot was wrong, delete it on the Trends page first.')

// --- store calls against a fake Strapi 5 -------------------------------------------------------------------
const store = { 'trend-snapshots': [{ ...snap }], 'trend-archives': [] }
let next = 1
let failDelete = false
const server = await new Promise(res => {
  const s = http.createServer(async (req, r) => {
    const send = (code, body) => { r.statusCode = code; r.setHeader('Content-Type', 'application/json'); r.end(body === undefined ? '' : JSON.stringify(body)) }
    if (req.headers.authorization !== 'Bearer trend-token') return send(401, { error: { message: 'bad token' } })
    const url = new URL(req.url, 'http://x')
    const [, , coll, id] = url.pathname.split('/')
    const rows = store[coll]
    if (!rows) return send(404, { error: { message: 'Not Found' } })
    let body = ''
    for await (const c of req) body += c
    if (req.method === 'GET' && id) { const row = rows.find(x => x.documentId === id); return row ? send(200, { data: row }) : send(404, { error: { message: 'Not Found' } }) }
    if (req.method === 'GET') {
      const cid = url.searchParams.get('filters[Customer_id][$eq]')
      const state = url.searchParams.get('filters[state][$eq]')
      const got = rows.filter(x => (!cid || x.Customer_id === cid) && (!state || x.state === state))
      return send(200, { data: got, meta: { pagination: { page: 1, pageCount: 1 } } })
    }
    if (req.method === 'POST') { const row = { documentId: `new${String(next++).padStart(10, '0')}`, ...JSON.parse(body).data }; rows.push(row); return send(201, { data: row }) }
    if (req.method === 'DELETE') {
      if (failDelete && coll === 'trend-snapshots') return send(500, { error: { message: 'boom' } })
      const i = rows.findIndex(x => x.documentId === id)
      if (i < 0) return send(404, { error: { message: 'Not Found' } })
      rows.splice(i, 1)
      return send(204)
    }
    send(405, {})
  }).listen(0, '127.0.0.1', () => res(s))
})
const cfg = { url: `http://127.0.0.1:${server.address().port}/api`, token: 'trend-token' }
try {
  // the delete of the original fails: the copy is taken back, nothing moved
  failDelete = true
  await assert.rejects(archiveSnapshot(cfg, snap, { state: 'archived', by: 'cap@example.com' }), /Nothing was moved/)
  assert.equal(store['trend-archives'].length, 0)
  assert.equal(store['trend-snapshots'].length, 1)
  failDelete = false

  const archId = await archiveSnapshot(cfg, snap, { state: 'deleted', by: 'cap@example.com', reason: 'wrong date' })
  assert.equal(store['trend-snapshots'].length, 0)
  assert.equal(store['trend-archives'].length, 1)
  const listed = await listArchive(cfg, { customerId: 'TB-A' }, { state: 'deleted' })
  assert.equal(listed.length, 1)
  assert.equal((await listArchive(cfg, { customerId: 'TB-A' }, { state: 'archived' })).length, 0)
  assert.equal((await listArchive(cfg, { customerId: 'TB-B' }, { state: 'deleted' })).length, 0, 'tenant filter')
  const row = await getArchive(cfg, archId)
  assert.equal(row.reason, 'wrong date')

  await restoreArchive(cfg, row)
  assert.equal(store['trend-archives'].length, 0)
  assert.equal(store['trend-snapshots'].length, 1)
  assert.deepEqual(store['trend-snapshots'][0].bars, snap.bars)
  assert.equal(store['trend-snapshots'][0].state, undefined, 'archive fields are not copied back')

  const id2 = await archiveSnapshot(cfg, store['trend-snapshots'][0], { state: 'deleted', by: 'x@x.com' })
  await removeArchive(cfg, id2)
  assert.equal(store['trend-archives'].length, 0)
  console.log('trend archive: all tests passed')
} finally {
  server.close()
}
