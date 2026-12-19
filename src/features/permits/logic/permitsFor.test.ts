import { describe, expect, it } from 'vitest'
import type { Permit } from '../types'
import { permitsFor } from './permitsFor'

function permit(id: string, travelerUids?: string[]): Permit {
  return { id, name: id, ownerUid: 'a', memberUids: ['a', 'b'], travelerUids }
}

describe('permitsFor', () => {
  const permits = [permit('kun-a', ['a']), permit('kun-b', ['b']), permit('begge')]

  it('viser alle ved "alle"', () => {
    expect(permitsFor(permits, 'alle').map((p) => p.id)).toEqual(['kun-a', 'kun-b', 'begge'])
  })

  it('viser kun personens egne og dem uden travelerUids', () => {
    expect(permitsFor(permits, 'b').map((p) => p.id)).toEqual(['kun-b', 'begge'])
  })
})
