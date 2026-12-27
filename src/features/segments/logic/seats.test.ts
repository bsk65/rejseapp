import { describe, expect, it } from 'vitest'
import { seatsForSave, seatsLabel, seatsOf } from './seats'

const people = [
  { uid: 'me', name: 'Bjarne' },
  { uid: 'jens', name: 'Jens Norrild' },
]
const nameOf = (uid: string) => (uid === 'me' ? 'Dig' : 'Jens')
const scan = (passengerName: string) => ({
  storagePath: passengerName,
  passengerName,
  ownerUid: 'me',
})
const both = { ownerUid: 'me', travelerUids: ['me', 'jens'] }

describe('seatsOf', () => {
  it('uses the seat of each traveller', () => {
    const seats = { me: '14A', jens: '14B' }
    expect(seatsOf({ ...both, seats }, people)).toEqual({ byUid: seats, unassigned: undefined })
  })

  it('gives an older single seat to the only traveller', () => {
    expect(seatsOf({ ownerUid: 'me', seat: '14A' }, people).byUid).toEqual({ me: '14A' })
  })

  it('gives an older single seat to the last scanned boarding pass', () => {
    const boardingPasses = [scan('KLAUSEN/BJARNE MR'), scan('NORRILD/JENS MR')]
    expect(seatsOf({ ...both, seat: '14B', boardingPasses }, people).byUid).toEqual({ jens: '14B' })
  })

  it('keeps an older seat that cannot be placed', () => {
    expect(seatsOf({ ...both, seat: '14A+14B' }, people)).toEqual({
      byUid: {},
      unassigned: '14A+14B',
    })
  })
})

describe('seatsForSave', () => {
  it('drops empty seats and people who are no longer travelling', () => {
    expect(seatsForSave({ me: ' 14A ', jens: '14B', x: '' }, ['me', 'x'])).toEqual({ me: '14A' })
    expect(seatsForSave({ me: ' ' }, ['me'])).toBeUndefined()
  })
})

describe('seatsLabel', () => {
  const seats = { byUid: { me: '14A', jens: '14B' } }

  it('shows both with names, or only your own', () => {
    expect(seatsLabel(seats, ['me', 'jens'], nameOf)).toBe('14A (Dig), 14B (Jens)')
    expect(seatsLabel(seats, ['me', 'jens'], nameOf, 'me')).toBe('14A')
  })

  it('needs no name for a single traveller, and is empty without seats', () => {
    expect(seatsLabel(seats, ['me'], nameOf)).toBe('14A')
    expect(seatsLabel({ byUid: { jens: '14B' } }, ['me', 'jens'], nameOf, 'me')).toBeUndefined()
  })
})
