import { describe, expect, it } from 'vitest'
import type { Place } from '../../../shared/types/place'
import { journeyKind } from './journeyKind'
import type { Journey } from './travelTime'

const place = (name: string, lat: number, lng: number): Place => ({ name, lat, lng, placeId: name })
const odense = place('Odense', 55.4, 10.39)
const billund = place('Billund', 55.74, 9.15)
const jakarta = place('Jakarta', -6.13, 106.66)
const sorong = place('Sorong', -0.89, 131.29)
const journey = (from?: Place, to?: Place): Journey => ({
  from,
  to,
  date: '2026-12-28',
  minutes: 60,
})
const kinds = (journeys: Journey[]) => journeys.map((_, i) => journeyKind(journeys, i))

describe('journeyKind', () => {
  it('labels out, along the way and home, also when home ends at the airport', () => {
    expect(
      kinds([journey(odense, jakarta), journey(jakarta, sorong), journey(sorong, billund)]),
    ).toEqual(['ud', 'undervejs', 'hjem'])
  })

  it('does not call the last journey home when it goes further on', () => {
    expect(kinds([journey(odense, jakarta), journey(jakarta, sorong)])).toEqual(['ud', 'undervejs'])
  })

  it('assumes out and home for two journeys without places', () => {
    expect(kinds([journey(), journey()])).toEqual(['ud', 'hjem'])
  })
})
