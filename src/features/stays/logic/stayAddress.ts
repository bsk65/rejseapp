import type { StayDetails } from '../types'

/**
 * Adressen, som den skal gemmes: enten et fundet sted eller den skrevne tekst,
 * aldrig begge. Står der tekst i feltet, er den nyere end et tidligere valgt sted.
 */
export function addressToSave(
  details: Pick<StayDetails, 'place' | 'addressText'>,
): Pick<StayDetails, 'place' | 'addressText'> {
  const addressText = details.addressText?.trim() || undefined
  return { place: addressText ? undefined : details.place, addressText }
}
