import type { Day } from '../../days/types'
import type { Permit } from '../../permits/types'
import type { Reservation } from '../../reservations/types'
import { useOfflinePasses } from '../hooks/useOfflinePasses'
import { useTripSegments } from '../hooks/useTripSegments'

/** Usynlig: holder rejsens boardingkort/billetter (også reservationers og tilladelsers) klar til offline brug. */
export function OfflinePasses({
  tripId,
  days,
  userUid,
  reservations,
  permits,
}: {
  tripId: string
  days: Day[]
  userUid: string
  reservations: Reservation[]
  permits: Permit[]
}) {
  const { entries } = useTripSegments(tripId, days, userUid)
  useOfflinePasses([
    ...entries.flatMap((entry) => entry.segment.boardingPasses ?? []),
    ...reservations.flatMap((reservation) => reservation.tickets ?? []),
    ...permits.flatMap((permit) => permit.files ?? []),
  ])
  return null
}
