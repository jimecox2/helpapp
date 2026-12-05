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
      { source: '/tbgenerator', destination: '/help/ask', permanent: true },
      { source: '/aitemp', destination: '/help/ask', permanent: true },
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
