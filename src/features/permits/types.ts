import type { BoardingPassImage } from '../segments/types'

/**
 * En tilladelse, man skal have med på rejsen — nationalpark-, dykker-, fiske-,
 * indrejse- eller vandretilladelse … Filerne er PDF'er eller billeder, gemt som
 * billetter (samme form som på transport og reservationer).
 */
export type Permit = {
  id: string
  name: string
  /** Tilladelsens nummer/reference. */
  reference?: string
  /** YYYY-MM-DD */
  validFrom?: string
  /** YYYY-MM-DD */
  validTo?: string
  note?: string
  files?: BoardingPassImage[]
  /** Hvem tilladelsen gælder for (uid'er). Mangler = alle rejsens medlemmer. */
  travelerUids?: string[]
  /** Hvem der oprettede den — kun informativ, ikke sikkerhedsrelevant. */
  ownerUid: string
  /** Denormaliseret fra rejsens memberUids — se CLAUDE.md. */
  memberUids: string[]
}

/** Felter en bruger kan redigere i formularen. */
export type PermitDetails = Omit<Permit, 'id' | 'ownerUid' | 'memberUids'>
