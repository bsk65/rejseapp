import { useEffect, useMemo, useState } from 'react'
import type { TextKey } from '../../../shared/i18n/translator'
import { sortPermits } from '../logic/sortPermits'
import { subscribeToPermits } from '../repository'
import type { Permit } from '../types'

export function usePermits(tripId: string | undefined, memberUid: string | undefined) {
  const [permits, setPermits] = useState<Permit[]>([])
  const [error, setError] = useState<TextKey | null>(null)

  useEffect(() => {
    if (!tripId || !memberUid) return
    return subscribeToPermits(
      tripId,
      memberUid,
      (next) => {
        setPermits(next)
        setError(null)
      },
      (err) => {
        console.error('Kunne ikke hente tilladelser', err)
        setError('permits.errorLoad')
      },
    )
  }, [tripId, memberUid])

  const sorted = useMemo(() => sortPermits(permits), [permits])

  if (!tripId || !memberUid) {
    return { permits: [], error: null }
  }

  return { permits: sorted, error }
}
