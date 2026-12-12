import { describe, expect, it } from 'vitest'
import type { Place } from '../../../shared/types/place'
import type { Day } from '../../days/types'
import type { TicketEntry } from '../../segments/logic/tickets'
import type { Segment, TransportMode } from '../../segments/types'
import type { Stay } from '../../stays/types'
import type { GapInput } from './gapInput'
import { whereaboutsOn } from './whereabouts'

const place = (name: string, area?: string): Place => ({
  name,
  area,
  lat: 0,
  lng: 0,
  placeId: name,
})
const billund = place('Billund')
const jakarta = place('Jakarta', 'Jakarta, Indonesien')
const sorong = place('Sorong', 'Sorong, Indonesien')

const days: Day[] = [1, 2, 3, 4].map((n) => ({
  id: `d${n}`,
  dayNumber: n,
  date: `2026-12-${String(19 + n).padStart(2, '0')}`,
  ownerUid: 'a',
  memberUids: ['a'],
}))

function leg(day: number, from: Place, to: Place, mode: TransportMode = 'fly'): TicketEntry {
  const segment: Segment = {
    id: `s${day}${from.name}`,
    mode,
    status: 'bekræftet',
    departurePlace: from,
    arrivalPlace: to,
    ownerUid: 'a',
    memberUids: ['a'],
  }
  return { segment, dayId: `d${day}`, dayNumber: day, dayDate: days[day - 1].date }
}

const lodge = {
  id: 'lodge',
  name: 'Dive Lodge',
  checkInDate: '2026-12-22',
  checkOutDate: '2026-12-24',
  ownerUid: 'a',
  memberUids: ['a'],
} as Stay

const input: GapInput = {
  days,
  entries: [leg(1, billund, jakarta), leg(2, jakarta, sorong), leg(3, sorong, sorong, 'gang')],
  stays: [lodge],
  reservations: [],
}

describe('whereaboutsOn', () => {
  it('shows a travel day with the route', () => {
    expect(whereaboutsOn(input, days[1], 'a')).toEqual({
      travelling: true,
      mode: 'fly',
      route: 'Jakarta → Sorong',
    })
  })

  it('does not count a walk as travelling; uses last arrival + tonight’s stay', () => {
    expect(whereaboutsOn(input, days[2], 'a')).toEqual({
      travelling: false,
      place: 'Sorong, Indonesien',
      stayName: 'Dive Lodge',
    })
  })

  it('uses last night’s stay on check-out day', () => {
    expect(whereaboutsOn(input, days[3], 'a')).toMatchObject({ stayName: 'Dive Lodge' })
  })

  it('returns nothing when nothing is known', () => {
    expect(whereaboutsOn({ ...input, entries: [], stays: [] }, days[2], 'a')).toBeUndefined()
  })
})
