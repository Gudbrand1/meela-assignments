import { useCallback, useEffect, useRef, useState } from 'react'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

/**
 * Debounced autosave with a guaranteed flush.
 *
 * `scheduleSave()` (re)starts a debounce timer; when it elapses, `save` runs once. `flush()` runs
 * any pending save immediately. We also flush when the tab is hidden and on unmount, so progress
 * typed just before the user closes or navigates away is never lost - this is the accuracy half of
 * "debounced autosave + flush".
 *
 * The latest `save` closure is kept in a ref so the debounced call always persists the newest
 * state, even though `save` is recreated on every render.
 */
export function useAutosave(save: () => Promise<void>, delayMilliseconds = 800) {
  const [status, setStatus] = useState<SaveStatus>('idle')
  const saveRef = useRef(save)
  saveRef.current = save

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasPendingSave = useRef(false)

  const run = useCallback(async () => {
    hasPendingSave.current = false
    setStatus('saving')
    try {
      await saveRef.current()
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }, [])

  const scheduleSave = useCallback(() => {
    hasPendingSave.current = true
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = setTimeout(() => {
      void run()
    }, delayMilliseconds)
  }, [run, delayMilliseconds])

  const flush = useCallback(async () => {
    if (!hasPendingSave.current) {
      return
    }
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    await run()
  }, [run])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flush()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      void flush()
    }
  }, [flush])

  return { status, scheduleSave, flush }
}
