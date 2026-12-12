import { addDaysToIsoDate } from '../../../shared/utils/date'
import type { Day } from '../../days/types'
import { routeLabel } from '../../days/logic/daySummary'
import { isTravelling } from '../../segments/logic/travelers'
import type { TransportMode } from '../../segments/types'
import { personLegsOnDay, stayForNight, type GapInput } from './gapInput'

/**
 * Hvor er man på en dag i "Mangler"? Enten en rejsedag (med rute) eller et sted
 * (by + overnatning), så en linje som "Dag 9 · Ingen aktivitet" kan placeres.
 */
export type Whereabouts =
  | { travelling: true; mode: TransportMode; route?: string }
  | { travelling: false; place?: string; stayName?: string }

/**
 * Dagens rejse eller opholdssted for personen `uid`. Gåture tæller ikke som
 * rejse. Uden transport bruges overnatningen (i nat, ellers i går nat), og
 * ellers stedet personen sidst ankom til før dagen.
 */
export function whereaboutsOn(input: GapInput, day: Day, uid: string): Whereabouts | undefined {
  const legs = personLegsOnDay(input.entries, day.id, uid).filter(
    (entry) => entry.segment.mode !== 'gang',
  )
  if (legs.length > 0) {
    const first = legs[0].segment
    const last = legs[legs.length - 1].segment
    return {
      travelling: true,
      mode: first.mode,
      route: routeLabel(first.departurePlace ?? day.fromPlace, last.arrivalPlace ?? day.toPlace),
    }
  }

  const stay =
    stayForNight(input.stays, day.date, uid) ??
    stayForNight(input.stays, addDaysToIsoDate(day.date, -1), uid)
  const place =
    stay?.place?.area ??
    lastArrivalBefore(input, day, uid) ??
    routeLabel(day.fromPlace, day.toPlace)
  if (!place && !stay) return undefined
  return { travelling: false, place, stayName: stay?.name }
}

/** Navnet på det sted, personen sidst ankom til på en tidligere dag. */
function lastArrivalBefore(input: GapInput, day: Day, uid: string): string | undefined {
  const earlier = input.entries.filter(
    (entry) =>
      entry.dayNumber < day.dayNumber &&
      entry.segment.arrivalPlace &&
      isTravelling(entry.segment, uid),
  )
  const latestDay = Math.max(...earlier.map((entry) => entry.dayNumber))
  const onLatest = earlier.filter((entry) => entry.dayNumber === latestDay)
  if (onLatest.length === 0) return undefined
  const lastDay = input.days.find((d) => d.dayNumber === latestDay)
  const ordered = lastDay ? personLegsOnDay(onLatest, lastDay.id, uid) : onLatest
  const final = ordered[ordered.length - 1]?.segment.arrivalPlace
  return final?.area ?? final?.name
}
