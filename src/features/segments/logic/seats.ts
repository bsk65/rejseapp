import type { Segment } from '../types'
import { matchPassenger } from './matchPassenger'
import { travelersOf } from './travelers'

type SeatSource = Pick<Segment, 'seat' | 'seats' | 'boardingPasses' | 'travelerUids' | 'ownerUid'>

export type Seats = {
  byUid: Record<string, string>
  /** Ældre sæde, som ikke kan knyttes til en bestemt rejsende. */
  unassigned?: string
}

/**
 * Sæderne pr. rejsende. Før havde et segment kun ét sæde (`seat`): det hører til den
 * eneste rejsende, og ellers til det sidst scannede boardingkort, som det kom fra.
 */
export function seatsOf(segment: SeatSource, people: { uid: string; name: string }[]): Seats {
  if (segment.seats) return { byUid: segment.seats, unassigned: segment.seat }
  if (!segment.seat) return { byUid: {} }
  const travelers = travelersOf(segment)
  const lastScan = segment.boardingPasses?.filter((pass) => pass.kind !== 'billet').at(-1)
  const uid =
    travelers.length === 1
      ? travelers[0]
      : lastScan && matchPassenger(lastScan.passengerName, people)
  return uid ? { byUid: { [uid]: segment.seat } } : { byUid: {}, unassigned: segment.seat }
}

/** Kun sæder for dem, der er med, og uden tomme felter — undefined, hvis ingen er tilbage. */
export function seatsForSave(
  seats: Record<string, string> | undefined,
  travelers: string[],
): Record<string, string> | undefined {
  const kept = Object.entries(seats ?? {})
    .map(([uid, seat]) => [uid, seat.trim()])
    .filter(([uid, seat]) => seat && travelers.includes(uid))
  return kept.length > 0 ? Object.fromEntries(kept) : undefined
}

/**
 * Teksten på billetkortet: "14A" når kun én rejser (eller kun ens egne vises),
 * ellers "14A (Dig), 14B (Jens)".
 */
export function seatsLabel(
  { byUid, unassigned }: Seats,
  travelers: string[],
  nameOf: (uid: string) => string,
  onlyUid?: string,
): string | undefined {
  const shown = onlyUid ? travelers.filter((uid) => uid === onlyUid) : travelers
  const withNames = !onlyUid && travelers.length > 1
  const parts = shown
    .filter((uid) => byUid[uid])
    .map((uid) => (withNames ? `${byUid[uid]} (${nameOf(uid)})` : byUid[uid]))
  if (unassigned) parts.push(unassigned)
  return parts.length > 0 ? parts.join(', ') : undefined
}
