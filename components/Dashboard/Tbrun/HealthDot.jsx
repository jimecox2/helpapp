import { cn } from '@/lib/utils'

const TONES = { green: 'bg-tbGreen', yellow: 'bg-tbGold', red: 'bg-red-700' }

/** A health light with its word, so it never depends on colour alone. */
export const Tone = ({ value, children }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
    <span aria-hidden className={cn('h-3 w-3 rounded-full', TONES[String(value || '').toLowerCase()] || 'border border-gray-400 bg-white')} />
    {children ?? (value || 'Not assessed')}
  </span>
)

export const HealthDot = ({ label, value }) => (
  <span className="flex flex-col text-sm text-gray-800"><span className="text-xs text-gray-500">{label}</span><Tone value={value} /></span>
)
