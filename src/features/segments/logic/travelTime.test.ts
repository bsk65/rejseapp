import { describe, expect, it } from 'vitest'
import type { Place } from '../../../shared/types/place'
import type { Segment, TransportMode } from '../types'
import type { TicketEntry } from './tickets'
import { buildJourneys, travellersWithTrips } from './travelTime'

const place = (name: string, lat: number, lng: number): Place => ({ name, lat, lng, placeId: name })
const odense = place('Odense', 55.4, 10.39)
const billund = place('Billund', 55.74, 9.15)
const istanbul = place('Istanbul', 41.26, 28.74)
const jakarta = place('Jakarta', -6.13, 106.66)
const bandung = place('Bandung', -6.91, 107.6)

function leg(
  mode: TransportMode,
  departureTime?: string,
  arrivalTime?: string,
  departurePlace?: Place,
  arrivalPlace?: Place,
  more: Partial<Segment> = {},
): TicketEntry {
  const segment: Segment = {
    id: 'a',
    mode,
    status: 'planlagt',
    ownerUid: 'u',
    memberUids: ['u', 'v'],
    departureTime,
    arrivalTime,
    departurePlace,
    arrivalPlace,
    ...more,
  }
  return { segment, dayId: 'd1', dayNumber: 1, dayDate: '2026-12-28' }
}

const car = leg('bil', '2026-12-28T10:00', '2026-12-28T11:00', odense, billund)
const flight1 = leg('fly', '2026-12-28T13:00', '2026-12-28T18:20', billund, istanbul)
const flight2 = leg('fly', '2026-12-28T21:40', '2026-12-29T13:55', istanbul, jakarta)
const train = leg('tog', '2026-12-29T16:00', '2026-12-29T19:00', jakarta, bandung)
const minutesOf = (entries: TicketEntry[]) => buildJourneys(entries).journeys.map((j) => j.minutes)

describe('buildJourneys', () => {
  it('measures from leaving home to the last arrival, waiting time and time zones included', () => {
    // 10:00 (+01:00) → 13:55 næste dag (+07:00) = 21 t 55 min.
    const { journeys, unknown } = buildJourneys([flight2, car, flight1])
    expect(journeys).toMatchObject([
      { from: odense, to: jakarta, date: '2026-12-28', minutes: 1315 },
    ])
    expect(unknown).toBe(0)
  })

  it('grows when a train is added afterwards', () => {
    // 19:00 (+07:00) er 5 t 5 min senere.
    const { journeys } = buildJourneys([car, flight1, flight2, train])
    expect(journeys.map((j) => [j.to?.name, j.minutes])).toEqual([['Bandung', 1315 + 305]])
  })

  it('still adds a train the next morning', () => {
    const later = leg('tog', '2026-12-30T08:00', '2026-12-30T11:00', jakarta, bandung)
    expect(minutesOf([flight2, later])).toHaveLength(1)
  })

  it('keeps the way home as its own journey', () => {
    const home = leg('fly', '2027-01-10T10:00', '2027-01-10T17:00', jakarta, istanbul)
    expect(minutesOf([car, flight1, flight2, home])).toEqual([1315, 660])
  })

  it('splits out and back also when only staying one night', () => {
    const out = leg('fly', '2026-12-28T18:00', '2026-12-28T23:20', billund, istanbul)
    const back = leg('fly', '2026-12-29T15:00', '2026-12-29T16:30', istanbul, billund)
    expect(minutesOf([out, back])).toEqual([200, 210])
  })

  it('borrows the time zone from the neighbouring trip', () => {
    const noPlaces = leg('tog', '2026-12-29T16:00', '2026-12-29T19:00')
    expect(minutesOf([car, flight1, flight2, noPlaces])).toEqual([1315 + 305])
    expect(minutesOf([leg('tog', '2026-12-28T10:00', '2026-12-28T11:00'), flight1])).toEqual([380])
  })

  it('handles clock times only, also past midnight', () => {
    expect(minutesOf([leg('tog', '23:00', '01:00')])).toEqual([120])
  })

  it('counts trips without usable times, but not walks', () => {
    const { journeys, unknown } = buildJourneys([
      leg('fly', '2026-12-28T10:00', '2026-12-28T12:00'),
      leg('bus', '10:00'),
      leg('gang'),
    ])
    expect(journeys).toEqual([])
    expect(unknown).toBe(2)
  })
})

describe('the flight part of a journey', () => {
  it('goes from the first airport to the last, split into flying and waiting', () => {
    // Billund 13:00 → Jakarta 13:55 næste dag; 200 min. mellem flyene i Istanbul.
    expect(buildJourneys([car, flight1, flight2, train]).journeys[0].air).toEqual({
      from: billund,
      to: jakarta,
      minutes: 1135,
      flying: 200 + 735,
      waiting: 200,
    })
  })

  it('does not count a train between two flights as waiting', () => {
    const between = leg('tog', '2026-12-28T19:00', '2026-12-28T20:00', istanbul, istanbul)
    expect(buildJourneys([flight1, between, flight2]).journeys[0].air?.waiting).toBe(140)
  })

  it('is missing without flights', () => {
    expect(buildJourneys([train]).journeys[0].air).toBeUndefined()
  })
})

describe('travellersWithTrips', () => {
  const by = (...travelerUids: string[]) =>
    leg('fly', undefined, undefined, undefined, undefined, { travelerUids })

  it('lists participants with trips, yourself first', () => {
    expect(travellersWithTrips([by('v'), by('u')], ['v', 'u', 'x'], 'u')).toEqual(['u', 'v'])
    expect(travellersWithTrips([by('v')], ['u', 'v'], 'u')).toEqual(['v'])
  })
})
