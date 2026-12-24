/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',

  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com', pathname: '**' },   // Google avatars
      { protocol: 'https', hostname: 'avatars.githubusercontent.com', pathname: '**' }, // GitHub avatars
      { protocol: 'https', hostname: 'be2.timebars.com', pathname: '**' },
      { protocol: 'https', hostname: 'be2.timebars.app', pathname: '**' },
    ],
  },

  // The AI Generator (moved into the app's AI Create Assistant) and Ask by Guide (parked) are gone:
  // their old addresses open Ask AI.
  // The Personal Dashboard was removed; its reports are in the Enterprise Dashboard.
  async redirects() {
    return [
      { source: '/personaldashboard', destination: '/dashboard', permanent: true },
      { source: '/personaldashboard/:path*', destination: '/dashboard', permanent: true },
      // The two analytics pages were never built and are off the menu (Jim, 23 Dec 2026)
      { source: '/dashboard/analytics/:path*', destination: '/dashboard/reports', permanent: false },
      // Replaced by Supply and Demand, the tbrun grids (Jim, 23 Dec 2026)
      { source: '/dashboard/reports/capacity-demand', destination: '/dashboard/reports/supply-demand', permanent: false },
      { source: '/dashboard/visualizations/usage-charts', destination: '/dashboard/reports/supply-demand', permanent: false },
      // Now the score cards of the Portfolio Detail Report
      { source: '/dashboard/reports/balanced-scorecard', destination: '/dashboard/reports/portfolio-detail', permanent: false },
      // Replaced by the tbrun reports of the same kind (Jim, 24 Dec 2026)
      { source: '/dashboard/reports/projects', destination: '/dashboard/reports/general-tabular', permanent: false },
      { source: '/dashboard/reports/portfolio', destination: '/dashboard/reports/general-tabular', permanent: false },
      { source: '/dashboard/reports/variance', destination: '/dashboard/reports/baseline-variance', permanent: false },
      { source: '/dashboard/reports/executive-summary', destination: '/dashboard', permanent: false },
      { source: '/dashboard/drilldown/:path*', destination: '/dashboard/reports/detail-cards', permanent: false },
      { source: '/dashboard/visualizations', destination: '/dashboard/reports', permanent: false },
      { source: '/tbgenerator', destination: '/help/ask', permanent: true },
      { source: '/aitemp', destination: '/help/ask', permanent: true },
      // Ask AI (Common_06) and AI Do (Common_14_AI_Do_Guide) became one AI Guide (20 Dec 2026).
      { source: '/help/common-06-how-to-use-ask-ai', destination: '/help/common-14-ai-guide#part-2-ai-create', permanent: true },
      { source: '/help/common-14-ai-do-guide', destination: '/help/common-14-ai-guide#part-1-ai-do', permanent: true },
      // Users & Roles was /admin/dashboardusers on www; www forwards /admin/* here with the same path
      { source: '/admin/dashboardusers', destination: '/admin/users', permanent: true },
    ]
  },

  experimental: {
    // Consolidated dashboard sources are posted to a server action with all their rows.
    serverActions: { bodySizeLimit: '25mb' },
  },
}

export default nextConfig
