import { distanceMeters } from '../../../shared/utils/geo'
import type { Journey } from './travelTime'

export type JourneyKind = 'ud' | 'hjem' | 'undervejs'

/**
 * Første rejse er "ud". Den sidste er "hjem", når den ender tættere på udgangspunktet
 * end på udrejsens mål — turen hjem fra lufthavnen er ikke altid lagt ind.
 */
export function journeyKind(journeys: Journey[], index: number): JourneyKind {
  if (index === 0) return 'ud'
  if (index < journeys.length - 1) return 'undervejs'
  const { from: home, to: destination } = journeys[0]
  const { to } = journeys[index]
  // Uden steder er to rejser næsten altid ud og hjem.
  if (!home || !destination || !to) return journeys.length === 2 ? 'hjem' : 'undervejs'
  return distanceMeters(to, home) < distanceMeters(to, destination) ? 'hjem' : 'undervejs'
}
