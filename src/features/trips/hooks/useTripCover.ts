import { useState } from 'react'
import type { TextKey } from '../../../shared/i18n/translator'
import { toCoverJpeg } from '../coverImage'
import { removeTripCover, setTripCover } from '../repository'
import type { Trip } from '../types'

/** Vælger, skifter og fjerner rejsens forsidebillede. Alle rejsens medlemmer må. */
export function useTripCover(trip: Trip, userUid: string) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<TextKey | null>(null)

  async function run(action: () => Promise<void>, errorKey: TextKey) {
    setPending(true)
    setError(null)
    try {
      await action()
    } catch {
      setError(errorKey)
    } finally {
      setPending(false)
    }
  }

  return {
    pending,
    error,
    choose: (file: File) =>
      run(
        async () => setTripCover(trip.id, userUid, await toCoverJpeg(file), trip.coverPath),
        'trips.errorCover',
      ),
    remove: () =>
      run(async () => {
        if (trip.coverPath) await removeTripCover(trip.id, trip.coverPath)
      }, 'trips.errorCoverRemove'),
  }
}
