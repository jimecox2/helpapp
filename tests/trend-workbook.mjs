// Project trends: the Excel download's sheets (lib/trend/workbook.js) and the tenant rule (lib/trend/access.js).
// Pure: no Strapi, no Excel. Run: npm run test:trend
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildSnapshot, reportDateOf } from '@/lib/trend/transform'
import { newTrendWorkbook, addSnapshot, aboutRows, cellValue, COLUMN_SOURCES, MAX_BAR_ROWS, EXCEL_CELL_MAX } from '@/lib/trend/workbook'
import { trendScope, tenantFilter, snapshotInTenant } from '@/lib/trend/accessRules'
import { TREND_METADATA_FIELDS } from '@/lib/trend/fields'

const load = (n) => JSON.parse(readFileSync(new URL(`./fixtures/trend/${n}.json`, import.meta.url), 'utf8'))
const pubset = { id: 7, name: 'Demo portfolio', source_product: 'Timebars', owner: 'pm@example.com', Customer_id: 'TB-A' }
const NUMBERS = { A012: 'PNX001', B013: 'PNX002', B007: 'PNX003' }
const joined = load('tbmdjoined').map(r => (NUMBERS[r.tbID] ? { ...r, tbMDProjectNumber: NUMBERS[r.tbID] } : r))
const built = buildSnapshot({ tb: load('tb'), tbmdjoined: joined, reportDate: reportDateOf(load('tbadminpanel')), pubset, capturedBy: 'pm@example.com', capturedAt: '2026-12-16T12:00:00.000Z' })
const stored = (extra = {}) => ({ documentId: 'abcdefghij1234567890abcd', ...built.meta, bars: built.bars, metadata: built.metadata, projects: built.projects, ...extra })

// --- tenant rule -----------------------------------------------------------------------------------
const env = { GLOBAL_ADMIN: 'staff@timebars.example' }
assert.deepEqual(trendScope({ email: 'Staff@Timebars.example', primary_role: 'Team Member' }, env), { scope: 'all' })
assert.deepEqual(trendScope({ email: 'pm@x.y', primary_role: 'Project Manager', customer_id: 'TB-A' }, env), { customerId: 'TB-A' })
assert.deepEqual(trendScope({ email: 'boss@x.y', primary_role: 'Administrator', customer_id: 'TB-A' }, env), { customerId: 'TB-A' })
assert.deepEqual(trendScope({ email: 'Me@X.y', primary_role: 'Team Member', customer_id: 'TB-A' }, env), { owner: 'me@x.y' }, 'plain user: own pubsets')
assert.deepEqual(trendScope({ email: 'pm2@x.y', primary_role: 'Project Manager' }, env), { owner: 'pm2@x.y' }, 'no Customer ID: own pubsets')
assert.equal(trendScope(null, env), null)
assert.deepEqual(tenantFilter({ scope: 'all' }, ''), { error: 'Pick an organisation first' })
assert.deepEqual(tenantFilter({ scope: 'all' }, 'TB-B'), { customerId: 'TB-B' })
assert.deepEqual(tenantFilter({ customerId: 'TB-A' }, 'TB-B'), { customerId: 'TB-A' }, 'only a global admin may name the organisation')
assert.deepEqual(tenantFilter({ owner: 'me@x.y' }, 'TB-B'), { owner: 'me@x.y' })
assert.ok(snapshotInTenant({ customerId: 'TB-A' }, { Customer_id: 'TB-A' }))
assert.ok(!snapshotInTenant({ customerId: 'TB-A' }, { Customer_id: 'TB-B' }))
assert.ok(snapshotInTenant({ owner: 'me@x.y' }, { owner: 'Me@X.y' }))
assert.ok(!snapshotInTenant({ owner: 'me@x.y' }, { owner: 'you@x.y' }))
assert.ok(!snapshotInTenant({ error: 'x' }, { Customer_id: 'TB-A' }))

// --- the sheets ------------------------------------------------------------------------------------
const wb = newTrendWorkbook()
assert.equal(addSnapshot(wb, stored()), true)
assert.equal(addSnapshot(wb, stored({ documentId: 'abcdefghij1234567890zzzz', report_date: '2026-09-28', label: 'Month end' })), true)
assert.equal(addSnapshot(wb, stored({ documentId: 'old', field_version: 1 })), false, 'old layout left out')
assert.match(wb.skipped[0], /field version 1/)
assert.equal(addSnapshot(newTrendWorkbook(), stored({ documentId: 'v3', field_version: 3 })), false, 'version 3 had no Project Number key')
assert.equal(addSnapshot(newTrendWorkbook(), stored({ documentId: 'v9', field_version: 9 })), false, 'a newer layout is not guessed at')
const s = wb.sheets
assert.deepEqual([s.bars.name, s.projects.name, s.metadata.name, s.snapshots.name], ['Bar history', 'Project history', 'Metadata', 'Snapshots'])
assert.equal(s.bars.rows.length, built.bars.length * 2)
assert.equal(s.projects.rows.length, built.projects.length * 2)
assert.equal(s.metadata.rows.length, built.bars.length * 2)
assert.equal(s.snapshots.rows.length, 2)

// every column of the rows is in the sheet, and every sheet column has a source in the About glossary
for (const sh of [s.bars, s.projects, s.metadata, s.snapshots]) {
  const cols = new Set(sh.columns)
  assert.equal(cols.size, sh.columns.length, `${sh.name}: a column twice`)
  for (const c of sh.columns) assert.ok(COLUMN_SOURCES[c], `${sh.name}: ${c} has no source`)
}
for (const b of built.bars) for (const k of Object.keys(b)) assert.ok(s.bars.columns.includes(k), `bar column ${k} not in Bar history`)
for (const p of built.projects) for (const k of Object.keys(p).filter(k => k !== 'baselines')) assert.ok(s.projects.columns.includes(k), `project column ${k} not in Project history`)
for (const [, c] of TREND_METADATA_FIELDS) assert.ok(s.metadata.columns.includes(c))
assert.deepEqual(s.bars.columns.slice(0, 4), ['report_date', 'project_number', 'label', 'pubset_name'])

assert.equal(s.snapshots.rows[0].projects.split(', ').sort().join(), 'PNX001,PNX002,PNX003')
assert.deepEqual(s.bars.columns.slice(-3), ['snapshot_key', 'bar_key', 'pubset_key'])

const row = s.bars.rows.find(r => r.tb_id === '3773' && r.label === 'Month end')
assert.equal(row.report_date, '2026-09-28')
assert.equal(row.pubset_name, 'Demo portfolio')
assert.equal(row.bar_key, '7:3773')
assert.equal(row.snapshot_key, 'abcdefghij1234567890zzzz')
const meta = s.metadata.rows.find(r => r.tb_id === '3773')
assert.equal(meta.bar_name, 'AWS Architecture Proposal', 'metadata rows carry the bar name')
assert.equal(s.snapshots.rows[1].pubset_owner, 'pm@example.com')

// one Project only: its rows, from the snapshot of a pubset that holds three
const one = newTrendWorkbook()
assert.equal(addSnapshot(one, stored(), { project: 'PNX001' }), true)
assert.ok(one.sheets.bars.rows.length > 0 && one.sheets.bars.rows.every(r => r.project_number === 'PNX001'))
assert.deepEqual(one.sheets.projects.rows.map(r => r.project_number), ['PNX001'])
assert.equal(one.sheets.metadata.rows.length, one.sheets.bars.rows.length)
assert.ok(one.sheets.metadata.rows.every(r => r.project_number === 'PNX001'))
assert.ok(aboutRows(one, { project: 'PNX001' }).some(r => r[0] === 'Project' && r[1] === 'PNX001'))

// cells: dates become Excel dates, long text is cut
assert.deepEqual(cellValue('report_date', '2026-09-21'), new Date('2026-09-21T00:00:00Z'))
assert.equal(cellValue('forecast_finish', null), null)
assert.equal(cellValue('captured_at', '2026-12-16T12:00:00.000Z').toISOString(), '2026-12-16T12:00:00.000Z')
assert.equal(cellValue('cost', 12.5), 12.5)
assert.ok(cellValue('status_summary', 'x'.repeat(40000)).length <= EXCEL_CELL_MAX)

// About: picked, left out, glossary
const about = aboutRows(wb, { madeBy: 'pm@example.com', madeAt: 'now', tenant: 'TB-A' })
assert.ok(about.some(r => r[0] === 'Snapshots' && r[1] === 2))
assert.ok(about.some(r => r[1] && /field version 1/.test(r[1])))
assert.ok(about.some(r => r[0] === 'health_schedule_status' && r[1] === 'tbMDHealth'))
assert.ok(about.some(r => r[0] === 'project_manager' && r[1] === 'tbMDPM'))

// the row limit
const big = newTrendWorkbook()
const many = Array.from({ length: MAX_BAR_ROWS }, (_, i) => ({ tb_id: String(i) }))
assert.equal(addSnapshot(big, stored({ bars: many, metadata: [], projects: [] })), true)
assert.equal(addSnapshot(big, stored({ bars: [{ tb_id: 'x' }] })), false)
assert.equal(big.cut, true)

console.log('trend workbook: all tests passed')
