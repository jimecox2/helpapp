'use client'

// The Metadata Dossier and Charter Brief of any bar, opened from its row or card. In tbrun these places open the edit
// forms; Timebars Cloud never changes project data, so they open the printable reports instead (Jim, 24 Dec 2026).
// The provider sits in app/dashboard/layout.jsx and learns the data from useEnterpriseDashboardSource().

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { BookOpenText, ScrollText } from 'lucide-react'

const RowReport = dynamic(() => import('./RowReport'), { ssr: false })
const RowReportsContext = createContext({ typeOf: () => null, open: () => {}, setSource: () => {} })

export function RowReportsProvider({ children }) {
  const [source, setSource] = useState(null)
  const [shown, setShown] = useState(null)
  const pathname = usePathname()
  const types = useMemo(() => new Map((source?.tbmdjoined || []).map(r => [String(r.tbID), r.tbType])), [source])
  const open = useCallback((id, kind) => setShown({ id: String(id), kind }), [])
  const value = useMemo(() => ({ typeOf: id => types.get(String(id)) || null, open, setSource }), [types, open])
  useEffect(() => setShown(null), [pathname, source])

  return (
    <RowReportsContext.Provider value={value}>
      {children}
      {shown && source && <RowReport source={source} id={shown.id} kind={shown.kind} onKind={kind => setShown({ ...shown, kind })} onClose={() => setShown(null)} />}
    </RowReportsContext.Provider>
  )
}

/** Gives the provider the data the page is showing. */
export function useRowReportSource(source) {
  const { setSource } = useContext(RowReportsContext)
  useEffect(() => { setSource(source) }, [source, setSource])
}

const LINK = 'inline-flex rounded p-0.5 text-gray-400 hover:bg-blue-50 hover:text-[#013cbb] focus-visible:text-[#013cbb] print:hidden'

/** The Dossier icon, and beside it the Charter icon on a Project. Nothing when the id is not a bar of the data. */
export function RowLinks({ id, className = '' }) {
  const { typeOf, open } = useContext(RowReportsContext)
  const type = typeOf(id)
  if (!type) return null
  const go = kind => event => { event.stopPropagation(); open(id, kind) }
  return (
    <span className={`inline-flex items-center gap-0.5 align-middle ${className}`}>
      <button type="button" className={LINK} title={`Metadata Dossier of ${id}`} aria-label={`Metadata Dossier of ${id}`} onClick={go('dossier')}><BookOpenText className="h-4 w-4" /></button>
      {type === 'Project' && (
        <button type="button" className={LINK} title={`Charter Brief of ${id}`} aria-label={`Charter Brief of ${id}`} onClick={go('charter')}><ScrollText className="h-4 w-4" /></button>
      )}
    </span>
  )
}

/** An ID with its links. */
export const RowID = ({ id }) => <span className="inline-flex items-center gap-1 whitespace-nowrap">{id}<RowLinks id={id} /></span>
