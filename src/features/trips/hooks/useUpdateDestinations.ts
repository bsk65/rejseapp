import { useState } from 'react'
import type { TextKey } from '../../../shared/i18n/translator'
import type { Place } from '../../../shared/types/place'
import { updateTripDestinations } from '../repository'

/** Gemmer rejsens destinationer. Alle rejsens medlemmer må. */
export function useUpdateDestinations(tripId: string) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<TextKey | null>(null)

  async function save(destinations: Place[]): Promise<boolean> {
    setPending(true)
    setError(null)
    try {
      await updateTripDestinations(tripId, destinations)
      return true
    } catch {
      setError('trips.errorDestinations')
      return false
    } finally {
      setPending(false)
    }
  }

  return { save, pending, error }
}
