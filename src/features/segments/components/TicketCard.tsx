import { useT } from '../../../shared/i18n/useT'
import { clockTime, formatDayDate } from '../../../shared/utils/date'
import { dayColorIndex } from '../../../shared/utils/dayColors'
import { describeFlightDuration } from '../logic/flightDuration'
import { usePeople } from '../../friends/hooks/usePeople'
import { seatsLabel, seatsOf } from '../logic/seats'
import { travelersOf } from '../logic/travelers'
import type { Ticket } from '../logic/tickets'
import { transportModeLabel } from '../types'
import { TransportModeIcon } from './TransportModeIcon'
import { TravelersTag } from './TravelersTag'
import styles from './TicketCard.module.css'

export function TicketCard({
  ticket,
  seatsFor,
  onSelect,
}: {
  ticket: Ticket
  /** Vis kun denne persons sæde ("Kun mine") — ellers alles med navn. */
  seatsFor?: string
  onSelect: () => void
}) {
  const { t, locale } = useT()
  const { memberUids, guestUids, selfUid, nameOf } = usePeople()
  const { segment } = ticket
  const travelers = travelersOf(segment)
    .filter((uid) => !guestUids.includes(uid))
    .sort((a, b) => Number(b === selfUid) - Number(a === selfUid))
  const seats = seatsLabel(
    seatsOf(
      segment,
      memberUids.map((uid) => ({ uid, name: nameOf(uid) })),
    ),
    travelers,
    (uid) => (uid === selfUid ? t('people.you') : nameOf(uid)),
    seatsFor,
  )
  const title = [segment.carrier, segment.number].filter(Boolean).join(' ')
  const arrival = clockTime(segment.arrivalTime)
  const duration = describeFlightDuration(segment, t)
  const extras = [
    segment.terminal && t('segments.terminalN', { terminal: segment.terminal }),
    seats && t('segments.seatN', { seat: seats }),
  ].filter(Boolean)

  return (
    <button
      type="button"
      className={styles.card}
      data-day-color={dayColorIndex(ticket.dayNumber)}
      onClick={onSelect}
    >
      <div className={styles.top}>
        <span className={styles.time}>{ticket.time ?? '--:--'}</span>
        <span className={styles.mode}>
          <TransportModeIcon mode={segment.mode} />
          {title || t(transportModeLabel[segment.mode])}
        </span>
      </div>

      <p className={styles.route}>
        {segment.departurePlace?.name ?? t('segments.fromUnknown')} →{' '}
        {segment.arrivalPlace?.name ?? t('segments.toUnknown')}
        {arrival && (
          <span className={styles.muted}> · {t('segments.arrivesAt', { time: arrival })}</span>
        )}
        {duration && <span className={styles.muted}> · {duration}</span>}
      </p>

      <p className={styles.meta}>
        <span className={styles.day}>{t('days.dayN', { n: ticket.dayNumber })}</span> ·{' '}
        {formatDayDate(ticket.date, locale)}
        {extras.length > 0 && ` · ${extras.join(' · ')}`}
      </p>

      <TravelersTag segment={segment} />
      <div className={styles.bottom}>
        {segment.bookingRef ? (
          <span className={styles.booking}>{segment.bookingRef}</span>
        ) : (
          <span className={styles.muted}>{t('segments.noBookingRef')}</span>
        )}
        <span className={styles.status} data-confirmed={segment.status === 'bekræftet'}>
          {segment.status === 'bekræftet' ? t('segments.confirmed') : t('segments.notConfirmed')}
        </span>
      </div>
    </button>
  )
}
