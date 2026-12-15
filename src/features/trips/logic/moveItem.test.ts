import { describe, expect, it } from 'vitest'
import { moveItem } from './moveItem'

describe('moveItem', () => {
  it('swaps with the neighbour above or below', () => {
    expect(moveItem(['Malaga', 'Rom', 'Paris'], 1, -1)).toEqual(['Rom', 'Malaga', 'Paris'])
    expect(moveItem(['Malaga', 'Rom', 'Paris'], 1, 1)).toEqual(['Malaga', 'Paris', 'Rom'])
  })

  it('does nothing at the ends', () => {
    expect(moveItem(['Rom', 'Malaga'], 0, -1)).toEqual(['Rom', 'Malaga'])
    expect(moveItem(['Rom', 'Malaga'], 1, 1)).toEqual(['Rom', 'Malaga'])
  })
})
