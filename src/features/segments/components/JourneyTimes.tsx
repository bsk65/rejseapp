import { useT } from '../../../shared/i18n/useT'
import type { TextKey } from '../../../shared/i18n/translator'
import { formatDayDate } from '../../../shared/utils/date'
import { formatDuration } from '../logic/flightDuration'
import type { JourneyKind } from '../logic/journeyKind'
import type { Journey } from '../logic/travelTime'
import styles from './TravelTimeBox.module.css'

const KIND_LABEL: Record<JourneyKind, TextKey> = {
  ud: 'segments.journeyOut',
  hjem: 'segments.journeyHome',
  undervejs: 'segments.journeyBetween',
}

/** Én rejse i boksen: overskrift, samlet tid, strækning og flydelen. */
export function JourneyTimes({ journey, kind }: { journey: Journey; kind: JourneyKind }) {
  const { t, locale } = useT()
  const { from, to, date, minutes, air } = journey
  return (
    <div className={styles.journey}>
      <p className={styles.heading}>
        <span>
          <strong>{t(KIND_LABEL[kind])}</strong> · {formatDayDate(date, locale)}
        </span>
        <strong className={styles.total}>{formatDuration(minutes, t)}</strong>
      </p>
      <p className={styles.detail}>
        {from?.name ?? t('segments.fromUnknown')} → {to?.name ?? t('segments.toUnknown')}
      </p>
      {air && (
        <>
          <p className={styles.detail}>
            {t('segments.airportToAirport', { duration: formatDuration(air.minutes, t) })}
          </p>
          <p className={styles.detail}>
            {t('segments.airTime', {
              flying: formatDuration(air.flying, t),
              waiting: formatDuration(air.waiting, t),
            })}
          </p>
        </>
      )}
    </div>
  )
}
