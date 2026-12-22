import { describe, expect, it } from 'vitest'
import { addressToSave } from './stayAddress'

const place = { name: 'Rom', lat: 41.9, lng: 12.5, placeId: 'nominatim:1' }

describe('addressToSave', () => {
  it('keeps a typed address that was not found', () => {
    expect(addressToSave({ addressText: ' Jl. Pantai 7 ' })).toEqual({
      place: undefined,
      addressText: 'Jl. Pantai 7',
    })
  })

  it('lets typed text replace an earlier place', () => {
    expect(addressToSave({ place, addressText: 'Jl. Pantai 7' }).place).toBeUndefined()
  })

  it('keeps the place when the text is blank', () => {
    expect(addressToSave({ place, addressText: '  ' })).toEqual({ place, addressText: undefined })
  })
})
