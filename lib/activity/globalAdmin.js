// lib/activity/globalAdmin.js — GLOBAL_ADMIN (Jim, 3 Dec 2026): Timebars Ltd. staff, comma list of emails in
// .env.local, in either LICENSING_MODE. Empty = nobody. No other imports, so app/auth/auth.js can use it.
const lower = (s) => String(s || '').trim().toLowerCase()

export const globalAdmins = (env = process.env) => String(env.GLOBAL_ADMIN || '').split(',').map(lower).filter(Boolean)
export const isGlobalAdmin = (email, env = process.env) => !!email && globalAdmins(env).includes(lower(email))
