import type { Permit } from '../types'

/** 'alle' eller en rejsendes uid — hvis dokumenter der vises i fanen "Dokumenter". */
export type PermitPerson = string | 'alle'

/**
 * Dokumenterne, der gælder for den valgte person. Et dokument uden
 * travelerUids gælder for alle rejsens medlemmer.
 */
export function permitsFor(permits: Permit[], person: PermitPerson): Permit[] {
  if (person === 'alle') return permits
  return permits.filter((permit) => (permit.travelerUids ?? permit.memberUids).includes(person))
}
