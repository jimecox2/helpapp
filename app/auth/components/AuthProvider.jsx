

//app/auth/components/AuthProvider.jsx
'use client'

import { SessionProvider } from "next-auth/react"
import ActivityTracker from "@/components/ActivityTracker"

export function AuthProvider({ children }) {
  return (
    <SessionProvider>
      <ActivityTracker />
      {children}
    </SessionProvider>
  )
}