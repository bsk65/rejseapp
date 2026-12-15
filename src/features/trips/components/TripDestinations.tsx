import { useState } from 'react'
import { useT } from '../../../shared/i18n/useT'
import type { Place } from '../../../shared/types/place'
import { Button } from '../../../shared/ui/Button'
import { useUpdateDestinations } from '../hooks/useUpdateDestinations'
import type { Trip } from '../types'
import { DestinationsEditor } from './DestinationsEditor'
import styles from './TripDestinations.module.css'

/** Destinationslinjen på rejsesiden ("Rom → Malaga"), som kan rettes ved tryk. */
export function TripDestinations({ trip }: { trip: Trip }) {
  const { t } = useT()
  const [draft, setDraft] = useState<Place[] | null>(null)
  const { save, pending, error } = useUpdateDestinations(trip.id)

  async function handleSave() {
    if (draft && (await save(draft))) setDraft(null)
  }

  if (!draft) {
    return (
      <button type="button" className={styles.line} onClick={() => setDraft(trip.destinations)}>
        <span aria-hidden="true">📍</span>
        <span className={styles.names}>
          {trip.destinations.length > 0
            ? trip.destinations.map((d) => d.name).join(' → ')
            : t('trips.addDestinations')}
        </span>
        {trip.destinations.length > 0 && (
          <span className={styles.edit}>{t('trips.editDestinations')}</span>
        )}
      </button>
    )
  }

  return (
    <section className={styles.panel} aria-label={t('trips.destinations')}>
      <h2 className={styles.heading}>{t('trips.destinations')}</h2>
      <DestinationsEditor destinations={draft} onChange={setDraft} />
      {error && <p className={styles.error}>{t(error)}</p>}
      <div className={styles.actions}>
        <Button type="button" disabled={pending} onClick={() => void handleSave()}>
          {t('common.save')}
        </Button>
        <Button type="button" variant="secondary" disabled={pending} onClick={() => setDraft(null)}>
          {t('common.cancel')}
        </Button>
      </div>
    </section>
  )
}
