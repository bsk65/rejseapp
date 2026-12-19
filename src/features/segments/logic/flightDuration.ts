import type { Translate } from '../../../shared/i18n/translator'
import type { Segment } from '../types'
import { placeUtcOffset } from './placeUtcOffset'

type DurationInput = Pick<
  Segment,
  | 'departureTime'
  | 'arrivalTime'
  | 'departureUtcOffset'
  | 'arrivalUtcOffset'
  | 'departurePlace'
  | 'arrivalPlace'
>

/**
 * Rejsetiden i minutter. De lokale tider alene giver ikke tidszonerne, så hver ende
 * bruger flyopslagets UTC-forskel, og ellers tidszonen ud fra stedets koordinater.
 */
export function flightDurationMinutes(segment: DurationInput): number | undefined {
  const { departureTime, arrivalTime, departurePlace, arrivalPlace } = segment
  if (!departureTime || !arrivalTime) return undefined
  const departureOffset =
    segment.departureUtcOffset ?? (departurePlace && placeUtcOffset(departurePlace, departureTime))
  const arrivalOffset =
    segment.arrivalUtcOffset ?? (arrivalPlace && placeUtcOffset(arrivalPlace, arrivalTime))
  if (!departureOffset || !arrivalOffset) return undefined
  const departs = Date.parse(`${departureTime}${departureOffset}`)
  const arrives = Date.parse(`${arrivalTime}${arrivalOffset}`)
  if (Number.isNaN(departs) || Number.isNaN(arrives) || arrives <= departs) return undefined
  return Math.round((arrives - departs) / 60_000)
}

/** 125 → "2 t 5 min", 120 → "2 t", 45 → "45 min". */
export function formatDuration(minutes: number, t: Translate): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return t('segments.durationMinutes', { m })
  if (m === 0) return t('segments.durationHours', { h })
  return t('segments.durationHoursMinutes', { h, m })
}

/**
 * "flyvetid 2 t 5 min" — eller undefined, hvis flyvetiden ikke kendes, eller
 * segmentet ikke er et fly (teksten siger "flyvetid").
 */
export function describeFlightDuration(
  segment: DurationInput & Pick<Segment, 'mode'>,
  t: Translate,
): string | undefined {
  if (segment.mode !== 'fly') return undefined
  const minutes = flightDurationMinutes(segment)
  return minutes === undefined
    ? undefined
    : t('segments.flightDuration', { duration: formatDuration(minutes, t) })
}
