// app/dashboard/layout.jsx
import { auth } from "@/auth/auth"
import { redirect } from "next/navigation"
import EnterpriseHeader from "./_components/EnterpriseHeader"
import { DashboardAreaGate } from "./_components/DashboardAreas"
import { RowReportsProvider } from "./_components/RowReports"
import { getActiveProductCodes, highestTier, isEnterpriseTier } from "@/lib/license/tier"
import { areasForProducts } from "@/lib/license/dashboardAreas"
import { isGlobalAdmin } from "@/lib/activity/globalAdmin"

export const metadata = {
  robots: { index: false, follow: false },
};

/**
 * Dashboard Layout
 * Wraps all dashboard pages with blue header navigation
 * No main sales/support navbar - this is a separate application area
 */
export default async function EnterpriseLayout({ children }) {
  const session = await auth()

  if (!session) {
    redirect("/auth/signin?callbackUrl=/dashboard")
  }

  // Enterprise edition (tier 3) shows Manage Pubsets and Manage Sources in the nav
  const codes = await getActiveProductCodes(session.user.email, session.jwt)
  const enterprise = isEnterpriseTier(codes ? highestTier(codes) : null)
  // Resource and PPM reports depend on the licensed products (lib/license/dashboardAreas.js)
  const areas = areasForProducts(codes, { globalAdmin: isGlobalAdmin(session.user.email) })

  return (
    <div className="min-h-screen bg-gray-50">
      <EnterpriseHeader user={session.user} enterprise={enterprise} areas={areas} />
      <main><DashboardAreaGate areas={areas}><RowReportsProvider>{children}</RowReportsProvider></DashboardAreaGate></main>
    </div>
  )
}
