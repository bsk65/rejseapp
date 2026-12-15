import { describe, expect, it } from 'vitest'
import { fitWithin } from './fitWithin'

describe('fitWithin', () => {
  it('scales the longest side down to max and keeps the proportions', () => {
    expect(fitWithin(4000, 3000, 1000)).toEqual({ width: 1000, height: 750 })
    expect(fitWithin(3000, 4000, 1000)).toEqual({ width: 750, height: 1000 })
  })

  it('never enlarges a small image', () => {
    expect(fitWithin(400, 300, 1000)).toEqual({ width: 400, height: 300 })
  })

  it('never returns a side of 0', () => {
    expect(fitWithin(10000, 2, 1000)).toEqual({ width: 1000, height: 1 })
  })
})
