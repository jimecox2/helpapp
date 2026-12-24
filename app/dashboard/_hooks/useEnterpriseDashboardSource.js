'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { getAllDashboardSources, preprocessDashboardSourceData } from '@/lib/crud/coreCrud'
import { resolveDashboardData } from '@/lib/crud/dashboardData'
import { useRowReportSource } from '@/app/dashboard/_components/RowReports'
import { adaptDashboardSourceData } from '@/lib/crud/enterpriseDataAdapter'

/**
 * Shared hook for enterprise pages to fetch their data: the active dashboard source, or the user's
 * connected pubset (use_connected_pubset, or no sources yet). The choice is made in
 * resolveDashboardData (lib/crud/dashboardData.js); a connected pubset has the same shape as a source.
 * Eliminates duplicated boilerplate across enterprise report pages.
 *
 * Returns both the raw dashboard source and the adapted data
 * (in the same format as fetchDataWithToken from pubsetDataFetcher.js).
 *
 * Auto-preprocesses resource data (tbrescalcs2) on first load if missing,
 * then refreshes the dashboard source with the preprocessed data.
 *
 * @param {Object} options
 * @param {boolean} options.autoPreprocess - Auto-preprocess if tbrescalcs2 is missing (default: true)
 * @returns {Object} { dashboardSource, dataOrigin ('source'|'pubset'|null), useConnectedPubset, adaptedData, session, isLoading, error, isPreprocessing }
 */
export function useEnterpriseDashboardSource({ autoPreprocess = true } = {}) {
  const { data: session, status } = useSession()

  const [dashboardSource, setDashboardSource] = useState(null)
  const [dataOrigin, setDataOrigin] = useState(null)
  const [useConnectedPubset, setUseConnectedPubset] = useState(false)
  const [customerId, setCustomerId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isPreprocessing, setIsPreprocessing] = useState(false)
  const preprocessAttempted = useRef(false)

  useEffect(() => {
    const fetchActiveDashboardSource = async () => {
      if (status !== 'authenticated') {
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setError(null)

        const resolved = await resolveDashboardData(session.user.email, session.jwt)
        setCustomerId(resolved.customerId)
        setUseConnectedPubset(resolved.useConnectedPubset)
        setDataOrigin(resolved.origin)
        const activeSource = resolved.source
        setDashboardSource(activeSource)

        // Auto-preprocess if tbrescalcs2 is missing and we haven't tried yet.
        // Sources only: a connected pubset builds it in memory and is never written to.
        if (
          autoPreprocess &&
          resolved.origin === 'source' &&
          activeSource &&
          !preprocessAttempted.current &&
          (!activeSource.tbrescalcs2 || !Array.isArray(activeSource.tbrescalcs2) || activeSource.tbrescalcs2.length === 0)
        ) {
          preprocessAttempted.current = true
          setIsPreprocessing(true)

          try {
            const result = await preprocessDashboardSourceData(activeSource, session.jwt)
            if (result.success && result.resCalcsCount > 0) {
              // Re-fetch the accessible sources to get the updated data
              const refreshedSources = await getAllDashboardSources(session.user.email, session.jwt)
              const refreshed = refreshedSources?.find(s => s.id === activeSource.id) || activeSource
              setDashboardSource(refreshed)
            }
          } catch (preprocessErr) {
            // Non-fatal - just log, the page will show "not available" message
            console.error('Auto-preprocess failed:', preprocessErr)
          } finally {
            setIsPreprocessing(false)
          }
        }
      } catch (err) {
        console.error('Error fetching active dashboard source:', err)
        setError(err.message)
      } finally {
        setIsLoading(false)
      }
    }

    fetchActiveDashboardSource()
    // Not the session object: it is replaced on every refresh, which would load everything again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session?.jwt, session?.user?.email])

  // The Dossier and Charter links of every row read the same data
  useRowReportSource(dashboardSource)

  // Adapt the data to the format expected by display components
  const adaptedData = dashboardSource ? adaptDashboardSourceData(dashboardSource) : null

  return {
    dashboardSource,
    dataOrigin,
    useConnectedPubset,
    adaptedData,
    session,
    status,
    customerId,
    isLoading: status === 'loading' || isLoading,
    isPreprocessing,
    error,
  }
}
