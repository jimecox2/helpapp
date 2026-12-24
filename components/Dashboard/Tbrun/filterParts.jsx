'use client'

import { cn } from '@/lib/utils'
import { applyFilters, LEVEL_NAMES } from '@/lib/reports/reportRows'

// Filters shared by the view-only reports. A filter is { key, label, value: node => string }.

/** Row colours of tbrun's "Faint" scheme, a little stronger so the levels can be told apart. */
export const LEVEL_ROW = { 1: 'bg-[#f3ebe4]', 2: 'bg-[#e8f5ea]', 3: 'bg-[#fdf1e0]', 4: 'bg-white', 5: 'bg-[#fcf9e8]' }
const SWATCH = { 1: 'bg-[#a67c5b]', 2: 'bg-tbGreen', 3: 'bg-tbOrange', 4: 'bg-tbBlue2', 5: 'bg-tbGold' }

const field = name => node => { const v = node.row[name]; return v === null || v === undefined || v === 'na' ? '' : String(v).trim() }
const named = part => node => (node[part] ? `${node[part].row.tbName || node[part].id}` : '')
export const FILTERS = {
  pubset: { key: 'pubset', label: 'Pubset', value: node => node.group.name },
  portfolio: { key: 'portfolio', label: 'Portfolio', value: named('portfolio') },
  project: { key: 'project', label: 'Project', value: named('project') },
  type: { key: 'type', label: 'Type', value: field('tbType') },
  status: { key: 'status', label: 'Status', value: field('tbMDStatus') },
  state: { key: 'state', label: 'State', value: field('tbMDState') },
  phase: { key: 'phase', label: 'Phase', value: field('tbMDPhase') },
  pm: { key: 'pm', label: 'Project manager', value: field('tbMDPM') },
  owner: { key: 'owner', label: 'Owner', value: field('tbOwner') },
}

const CONTROL = 'h-8 rounded border border-[#6ea0f0] bg-gray-50 px-1.5 text-sm text-gray-800'
export const Select = ({ label, value, onChange, children }) => (
  <label className="flex flex-col text-xs text-gray-500">{label}
    <select value={value} onChange={e => onChange(e.target.value)} className={cn(CONTROL, 'max-w-[14rem]')}>{children}</select>
  </label>
)
export const SearchBox = ({ label, value, onChange, className = 'w-48' }) => (
  <label className="flex flex-col text-xs text-gray-500">{label}
    <input type="search" value={value} onChange={e => onChange(e.target.value)} className={cn(CONTROL, className)} />
  </label>
)

/** One picklist per filter. Each offers only what the other filters leave; one with a single choice is left out. */
export const FilterSelects = ({ filters, nodes, picked, onPick }) => filters.map(f => {
  const choices = [...new Set(applyFilters(nodes, filters, picked, f.key).map(f.value).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  if (choices.length < 2 && !picked[f.key]) return null
  return (
    <Select key={f.key} label={f.label} value={picked[f.key] || ''} onChange={v => onPick({ ...picked, [f.key]: v })}>
      <option value="">All</option>
      {choices.map(c => <option key={c} value={c}>{c}</option>)}
    </Select>
  )
})

/** Which levels show; `levels` is the array of the levels that are on. */
export const LevelSwitches = ({ choices, levels, onChange }) => (
  <fieldset className="flex flex-wrap items-center gap-3 text-sm text-gray-800">
    <legend className="sr-only">Levels</legend>
    {choices.map(l => (
      <label key={l} className="flex items-center gap-1.5">
        <input type="checkbox" checked={levels.includes(l)} onChange={e => onChange(e.target.checked ? [...levels, l] : levels.filter(x => x !== l))} />
        <span aria-hidden className={cn('h-2.5 w-2.5 rounded-sm', SWATCH[l])} />{LEVEL_NAMES[l]}
      </label>
    ))}
  </fieldset>
)
