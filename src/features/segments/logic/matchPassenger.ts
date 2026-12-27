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

/**
 * Finder rejsefællen, et boardingkort tilhører, ud fra navnet i stregkoden
 * ("KLAUSEN/BJARNE MR"): både efternavnet og første fornavn skal indgå i
 * personens navn. Stregkoden staver æ/ø/å som AE/OE/AA — derfor samme
 * omskrivning på begge sider. Returnerer undefined, hvis ingen (eller flere) passer.
 */
export function matchPassenger(
  passengerName: string,
  people: { uid: string; name: string }[],
): string | undefined {
  const [surnamePart = '', givenPart = ''] = passengerName.split('/')
  const surname = words(surnamePart)
  // Nogle selskaber skriver titlen helt op ad fornavnet ("NORRILD/JENSMR").
  const given = words(givenPart).filter((w) => !TITLES.has(w))[0]
  const withoutTitle = given?.replace(/(mr|mrs|ms|miss|mstr)$/, '')
  const firstName = people.some(({ name }) => given && words(name).includes(given))
    ? given
    : withoutTitle
  if (surname.length === 0 || !firstName) return undefined

  const matches = people.filter(({ name }) => {
    const nameWords = words(name)
    return nameWords.includes(firstName) && surname.every((w) => nameWords.includes(w))
  })
  if (matches.length > 0) return matches.length === 1 ? matches[0].uid : undefined

  // Appens navn kan være kortere end passets: kun fornavnet, eller ét af efternavnene.
  const partial = people.filter(({ name }) => {
    const nameWords = words(name)
    return (
      nameWords.includes(firstName) &&
      (nameWords.length === 1 || surname.some((w) => nameWords.includes(w)))
    )
  })
  return partial.length === 1 ? partial[0].uid : undefined
}

/**
 * Hvem et scannet boardingkort tilhører. Kan navnet ikke genkendes, er det den, der
 * scanner — medmindre de allerede har et kort på flyet i et andet navn. Så er det den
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
      matchPassenger(pass.passengerName, people) === selfUid,
  )
  if (!selfHasPass) return selfUid
  const others = people.filter(({ uid }) => uid !== selfUid)
  return others.length === 1 ? others[0].uid : undefined
}
