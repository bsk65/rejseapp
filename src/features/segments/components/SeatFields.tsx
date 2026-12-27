import { useT } from '../../../shared/i18n/useT'
import { TextField } from '../../../shared/ui/TextField'
import { usePeople } from '../../friends/hooks/usePeople'

/** Et sædefelt pr. rejsende — med navn, når flere er med. */
export function SeatFields({
  label,
  travelers,
  seats,
  unassigned,
  onChange,
  onUnassignedChange,
}: {
  label: string
  travelers: string[]
  seats: Record<string, string>
  /** Ældre sæde uden ejer — får sit eget felt, til det er tømt. */
  unassigned: string | undefined
  onChange: (seats: Record<string, string>) => void
  onUnassignedChange: (seat: string | undefined) => void
}) {
  const { t } = useT()
  const { selfUid, nameOf } = usePeople()
  return (
    <>
      {travelers.map((uid) => (
        <TextField
          key={uid}
          label={
            travelers.length > 1
              ? `${label} · ${uid === selfUid ? t('people.you') : nameOf(uid)}`
              : label
          }
          value={seats[uid] ?? ''}
          onChange={(e) => onChange({ ...seats, [uid]: e.target.value })}
        />
      ))}
      {unassigned && (
        <TextField
          label={t('segments.seatUnassigned', { label })}
          value={unassigned}
          onChange={(e) => onUnassignedChange(e.target.value || undefined)}
        />
      )}
    </>
  )
}
