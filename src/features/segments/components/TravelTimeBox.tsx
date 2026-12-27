import { useT } from '../../../shared/i18n/useT'
import { formatDuration } from '../logic/flightDuration'
import type { Ticket } from '../logic/tickets'
import { ticketsForTravelTime, totalTravelTime } from '../logic/travelTime'
import { transportModeLabel } from '../types'
import styles from './TravelTimeBox.module.css'

/** Samlet rejsetid øverst i "Billetter & tider" — uafhængig af de valgte filtre. */
export function TravelTimeBox({
  tickets,
  userUid,
  isGuest,
  shared,
}: {
  tickets: Ticket[]
  userUid: string
  isGuest: boolean
  shared: boolean
}) {
  const { t } = useT()
  if (tickets.length === 0) return null
  const counted = ticketsForTravelTime(tickets, userUid, isGuest)
  const { minutes, byMode, unknown } = totalTravelTime(counted.tickets)

  return (
    <section className={styles.box}>
      <p className={styles.label}>
        {shared && counted.own ? t('segments.travelTimeOwn') : t('segments.travelTimeTotal')}
      </p>
      <p className={styles.total}>{minutes > 0 ? formatDuration(minutes, t) : '–'}</p>
      {byMode.length > 1 && (
        <p className={styles.detail}>
          {byMode
            .map((part) => `${t(transportModeLabel[part.mode])} ${formatDuration(part.minutes, t)}`)
            .join(' · ')}
        </p>
      )}
      {unknown > 0 && (
        <p className={styles.detail}>{t('segments.travelTimeUnknown', { n: unknown })}</p>
      )}
    </section>
  )
}
