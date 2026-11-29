import { describe, expect, it } from 'vitest'
import { dateOutsideTrip, dayIdForDeparture, withDate } from './segmentDay'

const days = [
  { id: 'd1', date: '2026-12-27' },
  { id: 'd2', date: '2026-12-28' },
]

describe('dayIdForDeparture', () => {
  it('flytter til dagen med afgangsdatoen', () => {
    expect(dayIdForDeparture('2026-12-28T01:40', days, 'd1')).toBe('d2')
  })
  it('bliver på samme dag, når datoen passer', () => {
    expect(dayIdForDeparture('2026-12-27T10:00', days, 'd1')).toBe('d1')
  })
  it('bliver, når der kun er et klokkeslæt eller ingen tid', () => {
    expect(dayIdForDeparture('10:00', days, 'd1')).toBe('d1')
    expect(dayIdForDeparture(undefined, days, 'd1')).toBe('d1')
  })
  it('bliver, når datoen ligger uden for rejsen', () => {
    expect(dayIdForDeparture('2027-01-15T10:00', days, 'd1')).toBe('d1')
  })
})

describe('dateOutsideTrip', () => {
  it('fanger en dato før rejsen (fx dagens dato fra vælgeren)', () => {
    expect(dateOutsideTrip('2026-11-29T11:15', days)).toBe(true)
  })
  it('accepterer datoer på rejsen og manglende dato', () => {
    expect(dateOutsideTrip('2026-12-28T11:15', days)).toBe(false)
    expect(dateOutsideTrip('11:15', days)).toBe(false)
    expect(dateOutsideTrip(undefined, days)).toBe(false)
  })
  it('tillader ankomst dagen efter sidste dag med slack', () => {
    expect(dateOutsideTrip('2026-12-29T05:50', days)).toBe(true)
    expect(dateOutsideTrip('2026-12-29T05:50', days, 1)).toBe(false)
  })
})

describe('withDate', () => {
  it('beholder klokkeslættet', () => {
    expect(withDate('2026-11-29T11:15', '2026-12-29')).toBe('2026-12-29T11:15')
  })
})
