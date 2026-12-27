import type { BoardingPassImage } from '../types'

/** Små bogstaver uden accenter, delt i ord ("Bjarne Stubkjær" → ["bjarne", "stubkjaer"]). */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z]+/)
    .filter(Boolean)
}

/** Titler, som flyselskaberne sætter efter fornavnet i stregkoden. */
const TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'mstr', 'dr', 'chd', 'inf'])

/** Kortere navne end dette må ikke genkendes som begyndelsen af et længere ("Bo" i "BODIL"). */
const MIN_PREFIX = 3

/**
 * Finder rejsefællen, et boardingkort tilhører, ud fra navnet i stregkoden
 * ("KLAUSEN/BJARNE MR"). Stregkoden staver æ/ø/å som AE/OE/AA — derfor samme
 * omskrivning på begge sider. Flyselskaber skriver ofte for-, mellemnavn og titel
 * sammen og klipper af ("KLAUSEN/BJARNESTUBKJ"), og navnet i appen kan være kortere
 * end passets. Derfor prøves det præcise først og så det løsere. Returnerer
 * undefined, hvis ingen (eller flere) passer.
 */
export function matchPassenger(
  passengerName: string,
  people: { uid: string; name: string }[],
): string | undefined {
  const [surnamePart = '', givenPart = ''] = passengerName.split('/')
  const surname = words(surnamePart)
  const given = words(givenPart).filter((w) => !TITLES.has(w))[0]
  if (surname.length === 0 || !given) return undefined

  const candidates = people.map(({ uid, name }) => ({ uid, nameWords: words(name) }))
  const exactFirst = (nameWords: string[]) => nameWords.includes(given)
  const joinedFirst = (nameWords: string[]) =>
    nameWords.some((w) => w.length >= MIN_PREFIX && given.startsWith(w))
  const fullSurname = (nameWords: string[]) => surname.every((w) => nameWords.includes(w))
  const partSurname = (nameWords: string[]) =>
    nameWords.length === 1 || surname.some((w) => nameWords.includes(w))

  for (const surnameFits of [fullSurname, partSurname]) {
    for (const firstNameFits of [exactFirst, joinedFirst]) {
      const matches = candidates.filter(
        ({ nameWords }) => firstNameFits(nameWords) && surnameFits(nameWords),
      )
      if (matches.length > 0) return matches.length === 1 ? matches[0].uid : undefined
    }
  }
  return undefined
}

/**
 * Hvem et scannet boardingkort tilhører. Kan navnet ikke genkendes, er det den, der
 * scanner — medmindre der allerede er et kort på flyet i et andet navn, som er (eller
 * må antages at være) deres. Så er det den
 * eneste anden rejsende, eller ukendt (undefined), så ens eget sæde ikke overskrives.
 */
export function passengerOf(
  passengerName: string,
  people: { uid: string; name: string }[],
  selfUid: string,
  existing: BoardingPassImage[] = [],
): string | undefined {
  const match = matchPassenger(passengerName, people)
  if (match) return match
  const selfHasPass = existing.some(
    (pass) =>
      pass.kind !== 'billet' &&
      pass.passengerName !== passengerName &&
      (matchPassenger(pass.passengerName, people) ?? selfUid) === selfUid,
  )
  if (!selfHasPass) return selfUid
  const others = people.filter(({ uid }) => uid !== selfUid)
  return others.length === 1 ? others[0].uid : undefined
}
