import { describe, expect, it } from 'vitest'
import { placeUtcOffset } from './placeUtcOffset'

const copenhagen = { lat: 55.618, lng: 12.656 }
const istanbul = { lat: 41.275, lng: 28.752 }
const newYork = { lat: 40.641, lng: -73.778 }

describe('placeUtcOffset', () => {
  it('finds the time zone from the coordinates, with summer time', () => {
    expect(placeUtcOffset(copenhagen, '2026-12-27T18:05')).toBe('+01:00')
    expect(placeUtcOffset(copenhagen, '2026-07-01T12:00')).toBe('+02:00')
    expect(placeUtcOffset(istanbul, '2026-12-27T23:25')).toBe('+03:00')
    expect(placeUtcOffset(newYork, '2026-12-27T10:00')).toBe('-05:00')
  })

  it('is unknown for an unreadable time', () => {
    expect(placeUtcOffset(copenhagen, 'i morgen')).toBeUndefined()
  })
})
