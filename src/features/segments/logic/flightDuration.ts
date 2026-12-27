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

/** UTC-forskel i hver ende: flyopslagets, og ellers tidszonen ud fra stedets koordinater. */
export function segmentUtcOffsets(segment: DurationInput): {
  departure?: string
  arrival?: string
} {
  const { departureTime, arrivalTime, departurePlace, arrivalPlace } = segment
  return {
    departure:
      segment.departureUtcOffset ??
      (departurePlace && departureTime ? placeUtcOffset(departurePlace, departureTime) : undefined),
    arrival:
      segment.arrivalUtcOffset ??
      (arrivalPlace && arrivalTime ? placeUtcOffset(arrivalPlace, arrivalTime) : undefined),
  }
}

/** Rejsetiden i minutter — kendes kun med tidszonen i begge ender. */
export function flightDurationMinutes(segment: DurationInput): number | undefined {
  const { departureTime, arrivalTime } = segment
  if (!departureTime || !arrivalTime) return undefined
  const { departure: departureOffset, arrival: arrivalOffset } = segmentUtcOffsets(segment)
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
