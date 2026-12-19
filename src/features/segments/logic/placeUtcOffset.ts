import tzLookup from '@photostructure/tz-lookup'
import type { LatLng } from '../../../shared/types/place'

/** Minutter fra UTC i tidszonen på et givet tidspunkt (sommertid medregnet). */
function offsetMinutesAt(timeZone: string, utcMillis: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(utcMillis)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value)
  const local = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'))
  return Math.round((local - utcMillis) / 60_000)
}

function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+'
  const abs = Math.abs(minutes)
  const hh = String(Math.floor(abs / 60)).padStart(2, '0')
  const mm = String(abs % 60).padStart(2, '0')
  return `${sign}${hh}:${mm}`
}

/**
 * Stedets forskel til UTC (f.eks. "+03:00") på den lokale tid "YYYY-MM-DDTHH:mm",
 * fundet ud fra koordinaterne. Bruges, når flyopslaget ikke har givet tidszonen
 * (manuelt indtastet fly, eller en lufthavn valgt med stedsøgningen).
 */
export function placeUtcOffset(place: LatLng, localTime: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(localTime)) return undefined
  const asUtc = Date.parse(`${localTime}:00Z`)
  if (Number.isNaN(asUtc)) return undefined
  try {
    const timeZone = tzLookup(place.lat, place.lng)
    // Den lokale tid læses først som UTC; to gennemløb rammer rigtigt omkring sommertidsskift.
    const first = offsetMinutesAt(timeZone, asUtc)
    return formatOffset(offsetMinutesAt(timeZone, asUtc - first * 60_000))
  } catch {
    return undefined
  }
}
