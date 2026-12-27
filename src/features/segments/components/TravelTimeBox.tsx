import { useT } from '../../../shared/i18n/useT'
import { formatDayDate } from '../../../shared/utils/date'
import { usePeople } from '../../friends/hooks/usePeople'
import { formatDuration } from '../logic/flightDuration'
import type { TicketEntry } from '../logic/tickets'
import { travelTimeGroups } from '../logic/travelTime'
import { travelersLabel } from '../logic/travelers'
import styles from './TravelTimeBox.module.css'

/**
 * Samlet rejsetid øverst i "Billetter & tider": fra første afgang til sidste ankomst,
 * én linje pr. rejse (typisk ud og hjem). Har deltagerne forskellige rejsetider, vises
 * de hver for sig med navn. Uafhængig af de valgte filtre.
 */
export function TravelTimeBox({ entries }: { entries: TicketEntry[] }) {
  const { t, locale } = useT()
  const { shared, memberUids, guestUids, selfUid, nameOf } = usePeople()
  const travellers = memberUids.filter((uid) => !guestUids.includes(uid))
  const groups = travelTimeGroups(entries, travellers, selfUid)
  const sameForAll = groups.length === 1 && groups[0].uids.length === travellers.length

  return (
    <section className={styles.box}>
      <p className={styles.label}>{t('segments.travelTimeTotal')}</p>
      {groups.map(({ uids, journeys, unknown }) => (
        <div key={uids.join(',')} className={styles.group}>
          {shared && !sameForAll && uids.length > 0 && (
            <p className={styles.who}>
              {travelersLabel(uids, travellers, selfUid, nameOf, {
                everyone: t('people.everyone'),
                you: t('people.you'),
              })}
            </p>
          )}
          {journeys.length === 0 && <p className={styles.total}>–</p>}
          {journeys.map((journey) => (
            <div key={`${journey.date}:${journey.from?.placeId}:${journey.to?.placeId}`}>
              <p className={styles.total}>{formatDuration(journey.minutes, t)}</p>
              <p className={styles.detail}>
                {journey.from?.name ?? t('segments.fromUnknown')} →{' '}
                {journey.to?.name ?? t('segments.toUnknown')} ·{' '}
                {formatDayDate(journey.date, locale)}
              </p>
            </div>
          ))}
          {unknown > 0 && (
            <p className={styles.detail}>{t('segments.travelTimeUnknown', { n: unknown })}</p>
          )}
        </div>
      ))}
    </section>
  )
}
