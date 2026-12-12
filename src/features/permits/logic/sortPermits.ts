import type { Permit } from '../types'

/**
 * Tilladelserne i den rækkefølge, de skal bruges: efter "gyldig fra" (uden dato
 * sidst), ellers efter navn.
 */
export function sortPermits(permits: Permit[]): Permit[] {
  return [...permits].sort((a, b) => {
    if (a.validFrom !== b.validFrom) {
      if (!a.validFrom) return 1
      if (!b.validFrom) return -1
      return a.validFrom < b.validFrom ? -1 : 1
    }
    return a.name.localeCompare(b.name)
  })
}

/** Er perioden ugyldig (til før fra)? */
export function invalidPeriod(validFrom?: string, validTo?: string): boolean {
  return !!validFrom && !!validTo && validTo < validFrom
}
