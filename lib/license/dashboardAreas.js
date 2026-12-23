// Which Enterprise Dashboard menus a person sees, by the products they are licensed for (Jim, 23 Dec 2026):
//   Agilebars: no Resource, no PPM. Timebars: no PPM. Costbars: everything.
// Someone with several licences gets the most any of them allows. No live licence (or Strapi unreachable) = the
// menus every product has. GLOBAL_ADMIN staff see everything.
// Pure rules, tested by tests/dashboard-areas.mjs. A report not listed in AREA_PATHS is open to every product.

/** Licensed areas -> their pages. The menu, the report cards and the page gate all read this one list. */
export const AREA_PATHS = {
  resource: [
    '/dashboard/reports/resources',
    '/dashboard/reports/capacity-demand',
    '/dashboard/visualizations/cost-charts',
    '/dashboard/visualizations/usage-charts',
  ],
  ppm: [
    '/dashboard/reports/prioritization',
    '/dashboard/reports/bubble-chart',
    '/dashboard/reports/balanced-scorecard',
    '/dashboard/reports/financial-summary',
    '/dashboard/reports/strategic-alignment',
    '/dashboard/reports/what-if',
    '/dashboard/analytics/cost',
  ],
}

export const AREA_LABELS = { resource: 'Resource', ppm: 'PPM' }
export const AREA_PRODUCTS = { resource: 'Timebars or Costbars', ppm: 'Costbars' }

const PRODUCT_AREAS = { AB: [], TB: ['resource'], CB: ['resource', 'ppm'] }

/**
 * @param {string[]|null} productCodes - live orders' product codes, e.g. ['TBT03', 'ABT02'] (getActiveProductCodes)
 * @returns {string[]} the licensed areas this person may use
 */
export function areasForProducts(productCodes, { globalAdmin = false } = {}) {
  if (globalAdmin) return Object.keys(AREA_PATHS)
  const have = new Set((productCodes || []).flatMap(c => PRODUCT_AREAS[String(c || '').slice(0, 2).toUpperCase()] || []))
  return Object.keys(AREA_PATHS).filter(a => have.has(a))
}

/** The licensed area a dashboard page belongs to; null = open to every product. */
export function areaOfPath(pathname) {
  const path = String(pathname || '')
  return Object.keys(AREA_PATHS).find(a => AREA_PATHS[a].some(p => path === p || path.startsWith(`${p}/`))) || null
}

export const canOpen = (pathname, areas = []) => {
  const area = areaOfPath(pathname)
  return !area || areas.includes(area)
}
