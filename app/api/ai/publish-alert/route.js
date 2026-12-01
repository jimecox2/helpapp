// /api/ai/publish-alert: the Timebars app (tbrunp scripts/tbAutoAlert.js) calls it at /ai/publish-alert after a
// Publish of a pubset with Auto Alert ticked, through the same /ai/ proxy as the AI routes (no CORS, no new proxy).
// Body { pubsetId }, Authorization: Bearer <the user's Strapi login>. Same handler as /api/notifications/on-publish.
export { POST } from '@/app/api/notifications/on-publish/route'

export const dynamic = 'force-dynamic'
