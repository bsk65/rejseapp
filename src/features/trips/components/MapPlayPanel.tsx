import { useT } from '../../../shared/i18n/useT'
import type { Day } from '../../days/types'
import type { Photo } from '../../photos/types'
import type { Stay } from '../../stays/types'
import { SummaryView } from '../../summary/components/SummaryView'
import type { Trip } from '../types'
import { TripMapTab } from './TripMapTab'
import { ViewToggle } from './ViewToggle'
import styles from './TripDetailPage.module.css'

/** Fanen "Kort & spor": kortet med sporing, eller afspilning af hele rejsen ("Afspil"). */
export function MapPlayPanel({
  trip,
  userUid,
  days,
  photos,
  stays,
  active,
  playing,
  onPlayingChange,
  onShowDay,
}: {
  trip: Trip
  userUid: string
  days: Day[]
  photos: Photo[]
  stays: Stay[]
  /** Er fanen åben? */
  active: boolean
  /** Vises afspilningen i stedet for kortet? */
  playing: boolean
  onPlayingChange: (playing: boolean) => void
  onShowDay: (dayId: string) => void
}) {
  const { t } = useT()

  return (
    <div className={styles.tabPanel} hidden={!active}>
      <ViewToggle
        label={t('trips.mapViewLabel')}
        options={[
          { id: 'kort', label: `🗺️ ${t('trips.viewMap')}` },
          { id: 'afspil', label: `▶ ${t('trips.tabPlay')}` },
        ]}
        active={playing ? 'afspil' : 'kort'}
        onChange={(view) => onPlayingChange(view === 'afspil')}
      />
      {/* Kortet forbliver monteret under afspilningen, så en igangværende
        GPS-sporing ikke stopper. */}
      <div className={styles.tabPanel} hidden={playing}>
        <TripMapTab
          trip={trip}
          userUid={userUid}
          days={days}
          photos={photos}
          stays={stays}
          onShowDay={onShowDay}
        />
      </div>
      {/* Afspilningen monteres kun, mens den vises — animationen skal ikke
        køre i baggrunden. */}
      {active && playing && (
        <SummaryView
          tripId={trip.id}
          userUid={userUid}
          dayCount={trip.days}
          days={days}
          photos={photos}
          stays={stays}
        />
      )}
    </div>
  )
}
