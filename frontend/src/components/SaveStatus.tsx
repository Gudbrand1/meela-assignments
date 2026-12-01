import type { SaveStatus as SaveStatusValue } from '../hooks/useAutosave'

interface SaveStatusProps {
  status: SaveStatusValue
}

const LABELS: Record<SaveStatusValue, string> = {
  idle: 'Your progress saves automatically',
  saving: 'Saving...',
  saved: 'Progress saved',
  error: 'Couldn\'t save - we\'ll retry on your next change',
}

export function SaveStatus({ status }: SaveStatusProps) {
  return (
    <p
      className={`text-xs ${status === 'error' ? 'font-medium text-burgundy' : 'text-burgundy/60'}`}
    >
      {LABELS[status]}
    </p>
  )
}
