import { describe, expect, it } from 'vitest'
import type { Segment } from '../types'
import { buildTickets, type Ticket } from './tickets'
import { ticketMinutes, ticketsForTravelTime, totalTravelTime } from './travelTime'

function ticket(details: Partial<Segment>): Ticket {
  const segment: Segment = {
    id: 'a',
    mode: 'fly',
    status: 'planlagt',
    ownerUid: 'u',
    memberUids: ['u', 'v'],
    ...details,
  }
  return buildTickets([{ segment, dayId: 'd1', dayNumber: 1, dayDate: '2026-10-03' }], 'alle')[0]
}

const flight = ticket({
  departureTime: '2026-10-03T10:00',
  departureUtcOffset: '+02:00',
  arrivalTime: '2026-10-03T11:00',
  arrivalUtcOffset: '+01:00',
})
const train = ticket({ mode: 'tog', departureTime: '08:00', arrivalTime: '09:30' })

describe('ticketMinutes', () => {
  it('uses time zones for flights', () => {
    expect(ticketMinutes(flight)).toBe(120)
  })

  it('uses local times for trains, also past midnight', () => {
    expect(ticketMinutes(train)).toBe(90)
    expect(
      ticketMinutes(ticket({ mode: 'tog', departureTime: '23:00', arrivalTime: '01:00' })),
    ).toBe(120)
  })

  it('is unknown for flights without time zones and for missing times', () => {
    const times = { departureTime: '2026-10-03T10:00', arrivalTime: '2026-10-03T11:00' }
    expect(ticketMinutes(ticket(times))).toBeUndefined()
    expect(ticketMinutes(ticket({ mode: 'bus', departureTime: '10:00' }))).toBeUndefined()
    expect(ticketMinutes(ticket({ mode: 'bus' }))).toBeUndefined()
  })
})

describe('totalTravelTime', () => {
  it('sums per mode and counts trips without a known duration', () => {
    expect(totalTravelTime([train, flight, flight, ticket({})])).toEqual({
      minutes: 330,
      byMode: [
        { mode: 'fly', minutes: 240 },
        { mode: 'tog', minutes: 90 },
      ],
      unknown: 1,
    })
  })
})

describe('ticketsForTravelTime', () => {
  const mine = ticket({ travelerUids: ['u'] })
  const theirs = ticket({ travelerUids: ['v'] })

  it('counts only your own trips', () => {
    expect(ticketsForTravelTime([mine, theirs], 'u', false)).toEqual({ tickets: [mine], own: true })
  })

  it('counts the whole trip for guests and people on no ticket', () => {
    const all = { tickets: [mine, theirs], own: false }
    expect(ticketsForTravelTime([mine, theirs], 'u', true)).toEqual(all)
    expect(ticketsForTravelTime([mine, theirs], 'x', false)).toEqual(all)
  })
})
