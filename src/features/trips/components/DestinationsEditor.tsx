import { useT } from '../../../shared/i18n/useT'
import type { Place } from '../../../shared/types/place'
import { PlaceSearchInput } from '../../../shared/ui/PlaceSearchInput'
import { placeLabel } from '../../../shared/utils/placeLabel'
import { moveItem } from '../logic/moveItem'
import styles from './DestinationsEditor.module.css'

/** Destinationer i rækkefølge: tilføj, flyt op/ned og fjern. Gemmer ikke selv. */
export function DestinationsEditor({
  destinations,
  onChange,
}: {
  destinations: Place[]
  onChange: (destinations: Place[]) => void
}) {
  const { t } = useT()

  function add(place: Place) {
    if (!destinations.some((d) => d.placeId === place.placeId)) onChange([...destinations, place])
  }

  return (
    <div className={styles.wrapper}>
      {destinations.length > 0 && (
        <ol className={styles.list}>
          {destinations.map((place, index) => (
            <li key={place.placeId} className={styles.item}>
              <span className={styles.name}>
                {index + 1}. {placeLabel(place)}
              </span>
              {destinations.length > 1 && (
                <>
                  <button
                    type="button"
                    className={styles.iconButton}
                    disabled={index === 0}
                    onClick={() => onChange(moveItem(destinations, index, -1))}
                    aria-label={t('trips.moveDestinationUp', { name: place.name })}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={styles.iconButton}
                    disabled={index === destinations.length - 1}
                    onClick={() => onChange(moveItem(destinations, index, 1))}
                    aria-label={t('trips.moveDestinationDown', { name: place.name })}
                  >
                    ↓
                  </button>
                </>
              )}
              <button
                type="button"
                className={styles.iconButton}
                onClick={() => onChange(destinations.filter((d) => d.placeId !== place.placeId))}
                aria-label={t('trips.removeDestination', { name: place.name })}
              >
                ×
              </button>
            </li>
          ))}
        </ol>
      )}
      <PlaceSearchInput
        label={t(destinations.length > 0 ? 'trips.addNextDestination' : 'trips.addDestination')}
        onSelect={add}
      />
    </div>
  )
}
