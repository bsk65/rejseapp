import { useState } from 'react'
import { useT } from '../../../shared/i18n/useT'
import { usePeople } from '../../friends/hooks/usePeople'
import { journeyKind } from '../logic/journeyKind'
import type { TicketEntry } from '../logic/tickets'
import { buildJourneys, travellersWithTrips } from '../logic/travelTime'
import { isTravelling } from '../logic/travelers'
import { JourneyTimes } from './JourneyTimes'
import styles from './TravelTimeBox.module.css'

/**
 * Samlet rejsetid øverst i "Billetter & tider": fra første afgang til sidste ankomst for
 * ud- og hjemrejsen. På delte rejser vælger man, hvis tider der vises (først ens egne).
 * Uafhængig af filtrene længere nede.
 */
export function TravelTimeBox({ entries }: { entries: TicketEntry[] }) {
  const { t } = useT()
  const { memberUids, guestUids, selfUid, nameOf } = usePeople()
  const [chosenUid, setChosenUid] = useState<string | null>(null)
  const people = travellersWithTrips(
    entries,
    memberUids.filter((uid) => !guestUids.includes(uid)),
    selfUid,
  )
  const shownUid = chosenUid && people.includes(chosenUid) ? chosenUid : people[0]
  const { journeys, unknown } = buildJourneys(
    shownUid ? entries.filter((entry) => isTravelling(entry.segment, shownUid)) : entries,
  )

  return (
    <section className={styles.box}>
      <p className={styles.label}>{t('segments.travelTimeTotal')}</p>
      {people.length > 1 && (
        <div className={styles.people} role="group" aria-label={t('segments.travelTimeWhose')}>
          {people.map((uid) => (
            <button
              key={uid}
              type="button"
              className={styles.person}
              aria-pressed={uid === shownUid}
              onClick={() => setChosenUid(uid)}
            >
              {uid === selfUid ? t('people.you') : nameOf(uid)}
            </button>
          ))}
        </div>
      )}
      {journeys.length === 0 && <p className={styles.detail}>–</p>}
      {journeys.map((journey, index) => (
        <JourneyTimes
          key={`${journey.date}:${index}`}
          journey={journey}
          kind={journeyKind(journeys, index)}
        />
      ))}
      {unknown > 0 && (
        <p className={styles.detail}>{t('segments.travelTimeUnknown', { n: unknown })}</p>
      )}
    </section>
  )
}
