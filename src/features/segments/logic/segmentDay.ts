import type { Day } from '../../days/types'

/**
 * Hvilken dag et segment hører til: dagen med samme dato som afgangen. Har
 * afgangen ingen dato, eller ligger datoen uden for rejsens dage, bliver det
 * på den dag, det ligger på nu.
 */
export function dayIdForDeparture(
  departureTime: string | undefined,
  days: Pick<Day, 'id' | 'date'>[],
  currentDayId: string,
): string {
  const date = departureTime?.match(/^\d{4}-\d{2}-\d{2}/)?.[0]
  if (!date) return currentDayId
  return days.find((day) => day.date === date)?.id ?? currentDayId
}

/**
 * Ligger datoen i et tidspunkt uden for rejsens dage? Telefonens dato/tid-vælger
 * udfylder ofte dagens dato, når man kun vælger et klokkeslæt — så havner en
 * afgang let måneder før rejsen. En ankomst må gerne være dagen efter sidste dag.
 */
export function dateOutsideTrip(
  time: string | undefined,
  days: Pick<Day, 'date'>[],
  slackAfterEnd = 0,
): boolean {
  const date = time?.match(/^\d{4}-\d{2}-\d{2}/)?.[0]
  if (!date || days.length === 0) return false
  const dates = days.map((day) => day.date).sort()
  const last = new Date(`${dates[dates.length - 1]}T00:00:00Z`)
  last.setUTCDate(last.getUTCDate() + slackAfterEnd)
  return date < dates[0] || date > last.toISOString().slice(0, 10)
}

/** Samme klokkeslæt, men på en anden dato ("2026-11-29T11:15" → "2026-12-29T11:15"). */
export function withDate(time: string, isoDate: string): string {
  const clock = time.match(/(\d{2}:\d{2})/)?.[1]
  return clock ? `${isoDate}T${clock}` : isoDate
}
