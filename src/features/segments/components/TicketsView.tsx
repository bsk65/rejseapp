import { useState } from 'react'
import { useNow } from '../../../shared/hooks/useNow'
import { useT } from '../../../shared/i18n/useT'
import type { Day } from '../../days/types'
import { ReservationCard } from '../../reservations/components/ReservationCard'
import { ReservationForm } from '../../reservations/components/ReservationForm'
import type { Reservation } from '../../reservations/types'
import { StayForm } from '../../stays/components/StayForm'
import { StayMomentCard } from '../../stays/components/StayMomentCard'
import { stayMoments } from '../../stays/logic/stayDates'
import type { Stay } from '../../stays/types'
import { usePeople } from '../../friends/hooks/usePeople'
import { useTripSegments } from '../hooks/useTripSegments'
import { isTravelling } from '../logic/travelers'
import {
  buildTicketTimeline,
  findNextItem,
  itemsForNext,
  itemTime,
  type TimelineItem,
} from '../logic/ticketTimeline'
import { buildTickets, formatCountdown, TICKET_MODES } from '../logic/tickets'
import { BoardingPassButtons } from './BoardingPassButtons'
import { BoardingPassScan } from './BoardingPassScan'
import { SegmentDetailForm } from './SegmentDetailForm'
import { TicketCard } from './TicketCard'
import { TicketFilters, type TicketFilter } from './TicketFilters'
import { TravelTimeBox } from './TravelTimeBox'
import styles from './TicketsView.module.css'

export function TicketsView({
  tripId,
  days,
  stays,
  reservations,
  userUid,
  memberUids,
}: {
  tripId: string
  days: Day[]
  stays: Stay[]
  reservations: Reservation[]
  userUid: string
  memberUids: string[]
}) {
  const { t } = useT()
  const { entries } = useTripSegments(tripId, days, userUid)
  const now = useNow()
  const { shared, guestUids } = usePeople()
  const [filter, setFilter] = useState<TicketFilter>('alle')
  const [onlyMine, setOnlyMine] = useState(false)
  // Formularen åbner lige under det punkt, man trykkede på (key fra tidslinjen).
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const close = () => setEditingKey(null)

  const allTickets = buildTickets(entries, 'alle')
  const shownEntries = onlyMine
    ? entries.filter((entry) => isTravelling(entry.segment, userUid))
    : entries
  const tickets =
    filter === 'overnatning' || filter === 'reservation' ? [] : buildTickets(shownEntries, filter)
  const moments = filter === 'alle' || filter === 'overnatning' ? stayMoments(stays) : []
  const shownReservations = filter === 'alle' || filter === 'reservation' ? reservations : []
  const items = buildTicketTimeline(tickets, moments, shownReservations)
  // "Næste" er ens egen næste afgang (eller en overnatning) — ikke en rejsefælles fly.
  // Kigger man kun med, er det rejsens næste punkt.
  const next = findNextItem(
    itemsForNext(items, userUid, guestUids.includes(userUid), (ticket, uid) =>
      isTravelling(ticket.segment, uid),
    ),
    now,
  )
  const nextTime = next && itemTime(next)
  const presentModes = TICKET_MODES.filter((mode) =>
    allTickets.some((ticket) => ticket.segment.mode === mode),
  )
  const dayNumberOf = (date: string) => days.find((day) => day.date === date)?.dayNumber

  function renderItem(item: TimelineItem) {
    const editing = editingKey === item.key
    if (item.kind === 'ticket') {
      const { ticket } = item
      return (
        <div className={styles.ticketWithPasses}>
          <TicketCard ticket={ticket} onSelect={() => setEditingKey(item.key)} />
          {/* Åben formular viser selv boardingkortene (med Fjern) — ellers stod de der to gange. */}
          {!editing && <BoardingPassButtons passes={ticket.segment.boardingPasses} />}
          {editing && (
            <SegmentDetailForm
              key={ticket.segment.id}
              tripId={tripId}
              dayId={ticket.dayId}
              dayDate={ticket.dayDate}
              segment={ticket.segment}
              onClose={close}
            />
          )}
        </div>
      )
    }
    if (item.kind === 'reservation') {
      const { reservation } = item
      return (
        <div className={styles.ticketWithPasses}>
          <ReservationCard
            reservation={reservation}
            dayNumber={dayNumberOf(reservation.date)}
            onSelect={() => setEditingKey(item.key)}
          />
          {!editing && <BoardingPassButtons passes={reservation.tickets} />}
          {editing && (
            <ReservationForm
              key={reservation.id}
              tripId={tripId}
              userUid={userUid}
              memberUids={memberUids}
              reservation={reservation}
              onClose={close}
            />
          )}
        </div>
      )
    }
    return (
      <>
        <StayMomentCard
          moment={item.moment}
          dayNumber={dayNumberOf(item.moment.date)}
          onSelect={() => setEditingKey(item.key)}
        />
        {editing && (
          <StayForm
            key={item.moment.stay.id}
            tripId={tripId}
            userUid={userUid}
            memberUids={memberUids}
            stay={item.moment.stay}
            onClose={close}
          />
        )}
      </>
    )
  }

  const scan = (
    <BoardingPassScan
      tripId={tripId}
      days={days}
      entries={entries}
      userUid={userUid}
      memberUids={memberUids}
    />
  )

  if (allTickets.length === 0 && stays.length === 0 && reservations.length === 0) {
    return (
      <div className={styles.view}>
        {scan}
        <p className={styles.empty}>{t('segments.ticketsEmpty')}</p>
      </div>
    )
  }

  return (
    <div className={styles.view}>
      {allTickets.length > 0 && (
        <TravelTimeBox
          entries={entries}
          userUid={userUid}
          isGuest={guestUids.includes(userUid)}
          shared={shared}
        />
      )}
      {scan}
      {shared && (
        <div className={styles.filters}>
          {[false, true].map((mine) => (
            <button
              key={String(mine)}
              type="button"
              className={styles.chip}
              data-active={onlyMine === mine}
              onClick={() => setOnlyMine(mine)}
            >
              {mine ? t('people.whoseMine') : t('people.whoseAll')}
            </button>
          ))}
        </div>
      )}
      <TicketFilters
        modes={presentModes}
        hasStays={stays.length > 0}
        hasReservations={reservations.length > 0}
        active={filter}
        onChange={setFilter}
      />

      {next && nextTime && (
        <section className={styles.next}>
          <p className={styles.nextLabel}>
            {t('segments.next')} · <strong>{formatCountdown(nextTime, now, t)}</strong>
          </p>
          {renderItem(next)}
        </section>
      )}

      <ul className={styles.list}>
        {items
          .filter((item) => item !== next)
          .map((item) => {
            const time = itemTime(item)
            return (
              <li
                key={item.key}
                className={styles.item}
                data-past={Boolean(time && new Date(time) < now) && editingKey !== item.key}
              >
                {renderItem(item)}
              </li>
            )
          })}
      </ul>
    </div>
  )
}
