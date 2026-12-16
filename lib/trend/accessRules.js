// lib/trend/accessRules.js — the pure tenant rules of Project trends (lib/trend/access.js has the rule in words).
// No imports of auth or fetch, so tests can load it.
import { isAdminRole, isProjectManagerRole } from '@/lib/auth/roles'
import { isGlobalAdmin } from '@/lib/activity/globalAdmin'

const lower = (s) => String(s || '').trim().toLowerCase()

/** Pure rule: a Strapi user -> { scope: 'all' } | { customerId } | { owner } | null. */
export function trendScope(user, env = process.env) {
  if (!user?.email) return null
  if (isGlobalAdmin(user.email, env)) return { scope: 'all' }
  if ((isAdminRole(user.primary_role) || isProjectManagerRole(user.primary_role)) && user.customer_id) {
    return { customerId: String(user.customer_id) }
  }
  return { owner: lower(user.email) }
}

/**
 * Pure: the one tenant filter for a request. A global admin names the organisation (customer_id); everyone else
 * gets their own. -> { customerId } | { owner } | { error }.
 */
export function tenantFilter(access, chosenCustomerId) {
  if (!access) return { error: 'Sign in first' }
  if (access.scope === 'all') {
    const id = String(chosenCustomerId || '').trim().slice(0, 40)
    return id ? { customerId: id } : { error: 'Pick an organisation first' }
  }
  return access.customerId ? { customerId: access.customerId } : { owner: access.owner }
}

/** Pure: may this tenant filter see this snapshot (its small fields)? */
export function snapshotInTenant(filter, snap) {
  if (!filter || filter.error || !snap) return false
  if (filter.customerId) return String(snap.Customer_id || '') === filter.customerId
  return lower(snap.owner) === filter.owner
}
