// License expiry rule (end of the expires_on day, then GRACE_DAYS of grace).
import assert from 'assert'
import { GRACE_DAYS, parseExpiresOn, licenseStatus, isPastExpiry, isExpiredPastGrace, formatLicenseDate, licenseExpiryMessage } from '../lib/license/expiry.js'

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h)

assert.strictEqual(GRACE_DAYS, 7)
assert.strictEqual(formatLicenseDate(parseExpiresOn('08-Jul-2024')), '08-Jul-2024')
assert.strictEqual(formatLicenseDate(parseExpiresOn('27 March 2025')), '27-Mar-2025')
assert.strictEqual(formatLicenseDate(parseExpiresOn('2025-03-27')), '27-Mar-2025')
assert.strictEqual(formatLicenseDate(parseExpiresOn('2025-03-27T00:00:00.000Z')), '27-Mar-2025')
// Formats from Excel sync, Strapi edits and old orders (Jim, 6 Dec 2026). Read by hand, not by
// new Date(text), so Safari and Firefox read them the same as Chrome.
for (const text of ['3Dec2026', '03Dec2026', '3 Dec 2026', '03 Dec 2026', '3-Dec-2026', '03-Dec-2026',
  '3.Dec.2026', '3/Dec/2026', '03DEC2026', '3-dec-26', '3 December 2026', '3-December-2026', 'Dec 3, 2026',
  'December 3 2026', '2026-12-03', '2026-12-3']) {
  assert.strictEqual(formatLicenseDate(parseExpiresOn(text)), '03-Dec-2026', text)
}
assert.strictEqual(formatLicenseDate(parseExpiresOn('29 November 2027')), '29-Nov-2027')
assert.strictEqual(formatLicenseDate(parseExpiresOn('8 Sept 2026')), '08-Sep-2026')
assert.strictEqual(parseExpiresOn('31-Feb-2026'), null) // no rolling into March
assert.strictEqual(parseExpiresOn('03/12/2026'), null)  // March or December: never guessed
assert.strictEqual(parseExpiresOn('3 Ma 2026'), null)   // too short to name a month
assert.strictEqual(parseExpiresOn(''), null)
assert.strictEqual(parseExpiresOn('soon'), null)
assert.strictEqual(parseExpiresOn(null), null)

// Last day: still active, even late at night.
assert.strictEqual(licenseStatus('10-Nov-2026', at(2026, 11, 10, 23)).state, 'active')
assert.strictEqual(licenseStatus('10-Nov-2026', at(2026, 11, 10, 0)).daysLeft, 0)
assert.strictEqual(licenseStatus('10-Nov-2026', at(2026, 11, 1)).daysLeft, 9)
// Next day: grace, 7 days left.
const g1 = licenseStatus('10-Nov-2026', at(2026, 11, 11, 0))
assert.strictEqual(g1.state, 'grace')
assert.strictEqual(g1.graceDaysLeft, 7)
assert.strictEqual(formatLicenseDate(g1.graceEndsOn), '17-Nov-2026')
// Last grace day.
const g7 = licenseStatus('10-Nov-2026', at(2026, 11, 17, 23))
assert.strictEqual(g7.state, 'grace')
assert.strictEqual(g7.graceDaysLeft, 1)
// After grace.
assert.strictEqual(licenseStatus('10-Nov-2026', at(2026, 11, 18, 0)).state, 'expired')
assert.strictEqual(licenseStatus('08-Jul-2024', at(2026, 11, 5)).state, 'expired')
assert.strictEqual(licenseStatus('', at(2026, 11, 5)).state, 'unknown')
// Month and year ends.
assert.strictEqual(formatLicenseDate(licenseStatus('28-Dec-2026', at(2026, 12, 29)).graceEndsOn), '04-Jan-2027')

assert.strictEqual(isPastExpiry('10-Nov-2026', at(2026, 11, 10)), false)
assert.strictEqual(isPastExpiry('10-Nov-2026', at(2026, 11, 11)), true)
assert.strictEqual(isExpiredPastGrace('10-Nov-2026', at(2026, 11, 17)), false)
assert.strictEqual(isExpiredPastGrace('10-Nov-2026', at(2026, 11, 18)), true)
assert.strictEqual(isExpiredPastGrace('', at(2026, 11, 18)), false)

assert.strictEqual(licenseExpiryMessage('Timebars', '10-Nov-2026', at(2026, 11, 9)), '')
assert.match(licenseExpiryMessage('Timebars', '10-Nov-2026', at(2026, 11, 16)), /expired on 10-Nov-2026\. Publishing to the Cloud stops in 2 days \(17-Nov-2026\)/)
assert.match(licenseExpiryMessage('Timebars', '10-Nov-2026', at(2026, 11, 17)), /stops in 1 day /)
assert.match(licenseExpiryMessage('Costbars', '08-Jul-2024', at(2026, 11, 5)), /^Costbars license expired on 08-Jul-2024\. Publishing to the Cloud is stopped\./)

console.log('licenseExpiry: all tests passed')
