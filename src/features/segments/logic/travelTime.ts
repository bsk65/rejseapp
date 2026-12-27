import type { Place } from '../../../shared/types/place'
import { addDaysToIsoDate } from '../../../shared/utils/date'
import { distanceMeters } from '../../../shared/utils/geo'
import type { TransportMode } from '../types'
import { segmentUtcOffsets } from './flightDuration'
import { resolveDeparture, TICKET_MODES, type TicketEntry } from './tickets'
import { isTravelling } from './travelers'

/** Mere ventetid end dette betyder, at man er fremme (og næste tur er en ny rejse). */
const MAX_WAIT_MINUTES = 24 * 60
/** Går næste tur tilbage, hvor man kom fra, er man fremme allerede efter så lang tid. */
const MAX_WAIT_BEFORE_RETURN_MINUTES = 6 * 60
const SAME_AREA_METERS = 50_000

/** En sammenhængende rejse fra første afgang til sidste ankomst. */
export type Journey = {
  from?: Place
  to?: Place
  /** Lokal dato for første afgang (YYYY-MM-DD). */
  date: string
  /** Fra dør til dør, inkl. ventetid mellem turene. */
  minutes: number
}

type Leg = {
  mode: TransportMode
  from?: Place
  to?: Place
  departsAt: string
  arrivesAt: string
  departureOffset?: string
  arrivalOffset?: string
}

type TimedLeg = Leg & { start: number; end: number }

/** Ankomst som fuld dato+tid. Kun et klokkeslæt før afgangen betyder næste dag. */
function resolveArrival(departsAt: string, arrivalTime: string): string {
  if (!/^\d{2}:\d{2}$/.test(arrivalTime)) return arrivalTime
  const [date, time] = departsAt.split('T')
  return `${arrivalTime < time ? addDaysToIsoDate(date, 1) : date}T${arrivalTime}`
}

function toLeg(entry: TicketEntry): Leg | undefined {
  const { segment } = entry
  const { departsAt } = resolveDeparture(entry)
  if (!departsAt || !segment.arrivalTime) return undefined
  const arrivesAt = resolveArrival(departsAt, segment.arrivalTime)
  const offsets = segmentUtcOffsets({
    ...segment,
    departureTime: departsAt,
    arrivalTime: arrivesAt,
  })
  // Uden for fly er de to ender næsten altid i samme tidszone.
  const sameZone = segment.mode !== 'fly'
  return {
    mode: segment.mode,
    from: segment.departurePlace,
    to: segment.arrivalPlace,
    departsAt,
    arrivesAt,
    departureOffset: offsets.departure ?? (sameZone ? offsets.arrival : undefined),
    arrivalOffset: offsets.arrival ?? (sameZone ? offsets.departure : undefined),
  }
}

/** Mangler en tidszone, bruges den fra turen lige før eller efter — man er samme sted. */
function fillOffsets(legs: Leg[]): Leg[] {
  const filled = legs.map((leg) => ({ ...leg }))
  filled.forEach((leg, i) => {
    leg.departureOffset ??= filled[i - 1]?.arrivalOffset
    if (leg.mode !== 'fly') leg.arrivalOffset ??= leg.departureOffset
  })
  for (let i = filled.length - 1; i >= 0; i--) {
    const leg = filled[i]
    leg.arrivalOffset ??= filled[i + 1]?.departureOffset
    if (leg.mode !== 'fly') leg.departureOffset ??= leg.arrivalOffset
  }
  return filled
}

function withTimes(leg: Leg): TimedLeg | undefined {
  // Kendes ingen tidszoner overhovedet, er de lokale tider gode nok — undtagen for fly.
  const fallback = leg.mode === 'fly' ? undefined : '+00:00'
  const departureOffset = leg.departureOffset ?? fallback
  const arrivalOffset = leg.arrivalOffset ?? fallback
  if (!departureOffset || !arrivalOffset) return undefined
  const start = Date.parse(`${leg.departsAt}${departureOffset}`) / 60_000
  const end = Date.parse(`${leg.arrivesAt}${arrivalOffset}`) / 60_000
  return end > start ? { ...leg, start, end } : undefined
}

/** Hører turen til samme rejse som de foregående, eller var man fremme? */
function continues(journey: TimedLeg[], end: number, next: TimedLeg): boolean {
  const wait = next.start - end
  if (wait > MAX_WAIT_MINUTES) return false
  if (wait < MAX_WAIT_BEFORE_RETURN_MINUTES) return true
  const { to } = next
  const goesBack =
    to && journey.some((leg) => leg.from && distanceMeters(leg.from, to) < SAME_AREA_METERS)
  return !goesBack
}

/**
 * Deler transporten op i sammenhængende rejser (typisk ud og hjem) og måler hver
 * fra første afgang til sidste ankomst. `unknown` er antal ture, der mangler tider
 * (gåture undtaget). Rejser kun i bil eller til fods er ikke med.
 */
export function buildJourneys(entries: TicketEntry[]): { journeys: Journey[]; unknown: number } {
  const legs = entries
    .map(toLeg)
    .filter((leg): leg is Leg => leg !== undefined)
    .sort((a, b) => (a.departsAt < b.departsAt ? -1 : a.departsAt > b.departsAt ? 1 : 0))
  const timed = fillOffsets(legs)
    .map(withTimes)
    .filter((leg): leg is TimedLeg => leg !== undefined)
    .sort((a, b) => a.start - b.start)

  const groups: { legs: TimedLeg[]; end: number; last: TimedLeg }[] = []
  for (const leg of timed) {
    const current = groups.at(-1)
    if (current && continues(current.legs, current.end, leg)) {
      current.legs.push(leg)
      if (leg.end >= current.end) {
        current.end = leg.end
        current.last = leg
      }
    } else {
      groups.push({ legs: [leg], end: leg.end, last: leg })
    }
  }

  const journeys = groups
    .filter((group) => group.legs.some((leg) => TICKET_MODES.includes(leg.mode)))
    .map(({ legs: [first], end, last }) => ({
      from: first.from,
      to: last.to,
      date: first.departsAt.slice(0, 10),
      minutes: Math.round(end - first.start),
    }))
  const counted = entries.filter((entry) => entry.segment.mode !== 'gang').length
  const known = timed.filter((leg) => leg.mode !== 'gang').length
  return { journeys, unknown: counted - known }
}

export type TravelGroup = {
  /** Dem, der har præcis denne rejsetid. Tom = ingen af deltagerne står på en tur. */
  uids: string[]
  journeys: Journey[]
  unknown: number
}

/**
 * Rejsetiden pr. deltager, hvor dem med samme tider og steder er samlet i én gruppe.
 * Ens egen gruppe står først. Deltagere uden ture er ikke med; står ingen på en tur,
 * vises alle ture samlet.
 */
export function travelTimeGroups(
  entries: TicketEntry[],
  travellerUids: string[],
  selfUid: string,
): TravelGroup[] {
  const groups = new Map<string, TravelGroup>()
  const ordered = [...travellerUids].sort((a, b) => Number(b === selfUid) - Number(a === selfUid))
  for (const uid of ordered) {
    const own = entries.filter((entry) => isTravelling(entry.segment, uid))
    if (own.length === 0) continue
    const result = buildJourneys(own)
    if (result.journeys.length === 0 && result.unknown === 0) continue
    const key = JSON.stringify([
      result.unknown,
      result.journeys.map((j) => [j.date, j.minutes, j.from?.name, j.to?.name]),
    ])
    const group = groups.get(key)
    if (group) group.uids.push(uid)
    else groups.set(key, { uids: [uid], ...result })
  }
  return groups.size > 0 ? [...groups.values()] : [{ uids: [], ...buildJourneys(entries) }]
}
