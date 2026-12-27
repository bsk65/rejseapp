import { describe, expect, it } from 'vitest'
import { matchPassenger, passengerOf } from './matchPassenger'

const people = [
  { uid: 'me', name: 'Bjarne Stubkjær Klausen' },
  { uid: 'lars', name: 'Lars Hansen' },
  { uid: 'noname', name: 'eva.j' },
]

describe('matchPassenger', () => {
  it('matches surname and first name, ignoring the title', () => {
    expect(matchPassenger('KLAUSEN/BJARNE MR', people)).toBe('me')
    expect(matchPassenger('HANSEN/LARS', people)).toBe('lars')
  })

  it('understands æ/ø/å spelled out in the barcode', () => {
    expect(
      matchPassenger('STUBKJAER KLAUSEN/BJARNE', [{ uid: 'me', name: 'Bjarne Stubkjær Klausen' }]),
    ).toBe('me')
  })

  it('returns undefined when nobody matches', () => {
    expect(matchPassenger('JENSEN/EVA MS', people)).toBeUndefined()
    expect(matchPassenger('', people)).toBeUndefined()
  })

  it('accepts a shorter name in the app, and a title glued to the first name', () => {
    const short = [
      { uid: 'me', name: 'Bjarne' },
      { uid: 'jens', name: 'Jens Norrild' },
    ]
    expect(matchPassenger('KLAUSEN/BJARNE MR', short)).toBe('me')
    expect(matchPassenger('NORRILD HANSEN/JENSMR', short)).toBe('jens')
    expect(matchPassenger('PETERSEN/JENS', short)).toBeUndefined()
  })

  it('understands first and middle names joined and cut off (Turkish Airlines)', () => {
    const short = [
      { uid: 'me', name: 'Bjarne' },
      { uid: 'jens', name: 'Jens Norrild' },
    ]
    expect(matchPassenger('KLAUSEN/BJARNESTUBKJ', short)).toBe('me')
    expect(matchPassenger('NORRILD/JENSCHRISTIA', short)).toBe('jens')
  })

  it('prefers the exact first name over a joined one', () => {
    const similar = [
      { uid: 'a', name: 'Lars Hansen' },
      { uid: 'b', name: 'Larsine Hansen' },
    ]
    expect(matchPassenger('HANSEN/LARSINE', similar)).toBe('b')
  })

  it('returns undefined when the match is ambiguous', () => {
    expect(
      matchPassenger('HANSEN/LARS', [
        { uid: 'a', name: 'Lars Hansen' },
        { uid: 'b', name: 'Lars Peter Hansen' },
      ]),
    ).toBeUndefined()
  })
})

describe('passengerOf', () => {
  const two = [
    { uid: 'me', name: 'Bjarne' },
    { uid: 'jens', name: 'jn' },
  ]
  const mine = { storagePath: 'a', passengerName: 'KLAUSEN/BJARNE MR', ownerUid: 'me' }

  it('falls back to the one scanning', () => {
    expect(passengerOf('NORRILD/JENS', two, 'me')).toBe('me')
  })

  it('does not take over your seat when neither name is recognised', () => {
    const unknown = [
      { uid: 'me', name: 'bk' },
      { uid: 'jens', name: 'jn' },
    ]
    expect(passengerOf('KLAUSEN/BJARNE MR', unknown, 'me')).toBe('me')
    expect(passengerOf('NORRILD/JENS', unknown, 'me', [mine])).toBe('jens')
    // Mit eget kort scannet igen er stadig mit.
    expect(passengerOf('KLAUSEN/BJARNE MR', unknown, 'me', [mine])).toBe('me')
  })

  it('does not take over your seat when you already have a pass', () => {
    expect(passengerOf('NORRILD/JENS', two, 'me', [mine])).toBe('jens')
    const three = [...two, { uid: 'x', name: 'Eva' }]
    expect(passengerOf('NORRILD/JENS', three, 'me', [mine])).toBeUndefined()
  })
})
