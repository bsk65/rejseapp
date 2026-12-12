import { describe, expect, it } from 'vitest'
import type { Permit } from '../types'
import { invalidPeriod, sortPermits } from './sortPermits'

const permit = (name: string, validFrom?: string): Permit => ({
  id: name,
  name,
  validFrom,
  ownerUid: 'a',
  memberUids: ['a'],
})

describe('sortPermits', () => {
  it('sorts by valid-from date, undated last, then by name', () => {
    const sorted = sortPermits([
      permit('Visum'),
      permit('Raja Ampat', '2026-12-29'),
      permit('Dykning', '2026-12-20'),
      permit('Fiskeri'),
    ])
    expect(sorted.map((p) => p.name)).toEqual(['Dykning', 'Raja Ampat', 'Fiskeri', 'Visum'])
  })
})

describe('invalidPeriod', () => {
  it('flags an end before the start only when both are set', () => {
    expect(invalidPeriod('2026-12-20', '2026-12-19')).toBe(true)
    expect(invalidPeriod('2026-12-20', '2026-12-20')).toBe(false)
    expect(invalidPeriod(undefined, '2026-12-19')).toBe(false)
  })
})
