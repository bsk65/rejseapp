import { useT } from '../../../shared/i18n/useT'
import { formatDayDate } from '../../../shared/utils/date'
import { formatDuration } from '../logic/flightDuration'
import type { TicketEntry } from '../logic/tickets'
import { buildJourneys, entriesForTravelTime } from '../logic/travelTime'
import styles from './TravelTimeBox.module.css'

/**
 * Samlet rejsetid øverst i "Billetter & tider": fra første afgang til sidste ankomst,
 * én linje pr. rejse (typisk ud og hjem). Uafhængig af de valgte filtre.
 */
export function TravelTimeBox({
  entries,
  userUid,
  isGuest,
  shared,
}: {
  entries: TicketEntry[]
  userUid: string
  isGuest: boolean
  shared: boolean
}) {
  const { t, locale } = useT()
  const counted = entriesForTravelTime(entries, userUid, isGuest)
  const { journeys, unknown } = buildJourneys(counted.entries)

  return (
    <section className={styles.box}>
      <p className={styles.label}>
        {shared && counted.own ? t('segments.travelTimeOwn') : t('segments.travelTimeTotal')}
      </p>
      {journeys.length === 0 && <p className={styles.total}>–</p>}
      {journeys.map((journey) => (
        <div key={`${journey.date}:${journey.from?.placeId}:${journey.to?.placeId}`}>
          <p className={styles.total}>{formatDuration(journey.minutes, t)}</p>
          <p className={styles.detail}>
            {journey.from?.name ?? t('segments.fromUnknown')} →{' '}
            {journey.to?.name ?? t('segments.toUnknown')} · {formatDayDate(journey.date, locale)}
          </p>
        </div>
      ))}
      {unknown > 0 && (
        <p className={styles.detail}>{t('segments.travelTimeUnknown', { n: unknown })}</p>
      )}
    </section>
  )
}
