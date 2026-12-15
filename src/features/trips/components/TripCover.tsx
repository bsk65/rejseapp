import { useRef, type ChangeEvent } from 'react'
import { useT } from '../../../shared/i18n/useT'
import { useTripCover } from '../hooks/useTripCover'
import type { Trip } from '../types'
import { TripCoverImage } from './TripCoverImage'
import styles from './TripCover.module.css'

/** Forsidebilledet på rejsesiden — det samme billede vises i oversigten over rejser. */
export function TripCover({ trip, userUid }: { trip: Trip; userUid: string }) {
  const { t } = useT()
  const inputRef = useRef<HTMLInputElement>(null)
  const { choose, remove, pending, error } = useTripCover(trip, userUid)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Nulstilles, så det samme billede kan vælges igen.
    event.target.value = ''
    if (file) void choose(file)
  }

  const openPicker = () => inputRef.current?.click()

  return (
    <div className={styles.wrapper}>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={handleChange} />
      {trip.coverPath ? (
        <div className={styles.cover}>
          <TripCoverImage storagePath={trip.coverPath} size="wide" />
          <div className={styles.actions}>
            <button type="button" className={styles.action} disabled={pending} onClick={openPicker}>
              {pending ? t('trips.coverSaving') : t('trips.coverChange')}
            </button>
            <button
              type="button"
              className={styles.action}
              disabled={pending}
              onClick={() => void remove()}
            >
              {t('trips.coverRemove')}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={styles.add} disabled={pending} onClick={openPicker}>
          <span>
            <span aria-hidden="true">📷</span>{' '}
            {pending ? t('trips.coverSaving') : t('trips.coverAdd')}
          </span>
          <span className={styles.hint}>
            {t(trip.memberUids.length > 1 ? 'trips.coverHintShared' : 'trips.coverHint')}
          </span>
        </button>
      )}
      {error && <p className={styles.error}>{t(error)}</p>}
    </div>
  )
}
