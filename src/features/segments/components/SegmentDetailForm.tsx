import { useState } from 'react'
import { priceForSave } from '../../../shared/api/exchangeRates'
import type { TextKey } from '../../../shared/i18n/translator'
import { useT } from '../../../shared/i18n/useT'
import { useDays } from '../../days/hooks/useDays'
import { usePeople } from '../../friends/hooks/usePeople'
import { Button } from '../../../shared/ui/Button'
import { PlaceField } from '../../../shared/ui/PlaceField'
import { PriceField } from '../../../shared/ui/PriceField'
import { PriceForChoice } from '../../../shared/ui/PriceForChoice'
import { TextField } from '../../../shared/ui/TextField'
import { useDeleteSegment } from '../hooks/useDeleteSegment'
import { useBoardingPasses } from '../hooks/useBoardingPasses'
import { BoardingPassButtons } from './BoardingPassButtons'
import { FlightLookupButton } from './FlightLookupButton'
import { SeatFields } from './SeatFields'
import { PriceCoversPicker } from './PriceCoversPicker'
import { TicketUpload } from './TicketUpload'
import { TravelersPicker } from './TravelersPicker'
import { dateOutsideTrip, dayIdForDeparture, withDate } from '../logic/segmentDay'
import { formatDayDate } from '../../../shared/utils/date'
import { seatsForSave, seatsOf } from '../logic/seats'
import { travelersOf, withoutGuests } from '../logic/travelers'
import { useUpdateSegment } from '../hooks/useUpdateSegment'
import { withAirlineCode } from '../logic/airlineCodes'
import { describeFlightDuration } from '../logic/flightDuration'
import { transportModeLabel, type Segment, type SegmentDetails, type SegmentStatus } from '../types'
import styles from './SegmentDetailForm.module.css'

const carrierLabel: Partial<Record<Segment['mode'], TextKey>> = {
  fly: 'segments.carrierAirline',
  tog: 'segments.carrierOperator',
}

const numberLabel: Partial<Record<Segment['mode'], TextKey>> = {
  fly: 'segments.numberFlight',
  tog: 'segments.numberTrain',
}

export function SegmentDetailForm({
  tripId,
  dayId,
  dayDate,
  segment,
  onClose,
}: {
  tripId: string
  dayId: string
  /** Dagens dato (YYYY-MM-DD) — bruges til flyopslag, hvis afgangsdato mangler. */
  dayDate: string
  segment: Segment
  onClose: () => void
}) {
  const { t, locale } = useT()
  const modeName = t(transportModeLabel[segment.mode])
  const { selfUid, guestUids, nameOf } = usePeople()
  const people = segment.memberUids
    .filter((uid) => !guestUids.includes(uid))
    .map((uid) => ({ uid, name: nameOf(uid) }))
  const [savedSeats] = useState(() => seatsOf(segment, people))
  const [details, setDetails] = useState<SegmentDetails>({
    status: segment.status,
    carrier: segment.carrier,
    number: segment.number,
    departurePlace: segment.departurePlace,
    departureTime: segment.departureTime,
    terminal: segment.terminal,
    arrivalPlace: segment.arrivalPlace,
    arrivalTime: segment.arrivalTime,
    departureUtcOffset: segment.departureUtcOffset,
    arrivalUtcOffset: segment.arrivalUtcOffset,
    seat: savedSeats.unassigned,
    seats: savedSeats.byUid,
    bookingRef: segment.bookingRef,
    freeText: segment.freeText,
    price: segment.price,
    priceCovers: segment.priceCovers,
    priceFor: segment.priceFor,
    // Dem, der kun kigger med, er aldrig med — heller ikke på en ældre billet.
    travelerUids: withoutGuests(travelersOf(segment), guestUids, [segment.ownerUid]),
  })
  const { saveSegment, saveAndMoveSegment, pending } = useUpdateSegment()
  const { removeSegment, pending: deleting } = useDeleteSegment()
  const { days } = useDays(tripId, selfUid)
  const {
    passes,
    remove: removePass,
    addTicket,
    scanBoardingPass,
    uploading,
    error: uploadError,
  } = useBoardingPasses(tripId, dayId, segment)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [priceInvalid, setPriceInvalid] = useState(false)

  async function handleDelete() {
    await removeSegment(tripId, dayId, segment.id, passes)
    onClose()
  }

  const showsCarrier = segment.mode !== 'bil' && segment.mode !== 'gang'
  const showsTerminal = segment.mode === 'fly'
  const showsSeat = segment.mode === 'tog' || segment.mode === 'fly'
  // Fly får et scannet boardingkort (og kan få en billet, se nedenfor); tog, bus og færge en billet.
  const showsTicketUpload =
    segment.mode === 'fly' ||
    segment.mode === 'tog' ||
    segment.mode === 'bus' ||
    segment.mode === 'færge'
  // Dato til flyopslag: afgangsdatoen, hvis den er udfyldt, ellers dagens dato.
  const lookupDate = details.departureTime?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? dayDate

  function set<K extends keyof SegmentDetails>(field: K, value: SegmentDetails[K]) {
    setDetails((prev) => ({ ...prev, [field]: value }))
  }

  async function handleTicketFile(file: File) {
    if (segment.mode !== 'fly') return addTicket(file, nameOf(selfUid), selfUid)
    const saved = await scanBoardingPass(file, {
      flightNumber: withAirlineCode(details.number, details.carrier),
      travelers: details.travelerUids ?? travelersOf(segment),
      seats: details.seats,
      people,
      selfUid,
    })
    if (saved) setDetails((prev) => ({ ...prev, ...saved }))
  }

  // Telefonens dato/tid-vælger udfylder ofte dagens dato — advar, når datoen ligger uden for rejsen.
  const departureDate = details.departureTime?.match(/^\d{4}-\d{2}-\d{2}/)?.[0]
  const departureOutside = dateOutsideTrip(details.departureTime, days)
  const arrivalOutside = dateOutsideTrip(details.arrivalTime, days, 1)
  const arrivalSuggestion = !departureOutside && departureDate ? departureDate : dayDate

  function dateWarning(field: 'departureTime' | 'arrivalTime', suggestion: string) {
    return (
      <div className={styles.dateWarning}>
        <p className={styles.dateWarningText}>{t('segments.dateOutsideTrip')}</p>
        <Button
          type="button"
          variant="secondary"
          className={styles.outlinedButton}
          onClick={() => set(field, withDate(details[field] ?? '', suggestion))}
        >
          {t('segments.useDate', { date: formatDayDate(suggestion, locale) })}
        </Button>
      </div>
    )
  }

  // Flyvetiden ud fra flyopslagets tidszoner — opdateres, hvis tiderne rettes.
  const flightDuration = describeFlightDuration({ ...details, mode: segment.mode }, t)

  const travelers = details.travelerUids ?? travelersOf(segment)
  const travelerCount = travelers.length
  // Flere rejsende: man skal tage stilling til, om prisen er samlet eller pr. person.
  const asksPriceFor = !!details.price && travelerCount > 1

  async function handleSave() {
    if (priceInvalid || (asksPriceFor && !details.priceFor)) return
    // Et fly-nummer uden selskabskode ("1762") gemmes med koden foran ("AF1762").
    const number =
      segment.mode === 'fly' ? withAirlineCode(details.number, details.carrier) : details.number
    const price = await priceForSave(details.price, segment.price)
    // Uden pris dækker segmentet heller ikke andre.
    const priceCovers = price && details.priceCovers?.length ? details.priceCovers : undefined
    const priceFor = price && travelerCount > 1 ? details.priceFor : undefined
    const seats = seatsForSave(details.seats, travelers)
    const patch = { ...details, number, price, priceCovers, priceFor, seats }
    // Er afgangsdatoen ændret til en anden af rejsens dage, flyttes segmentet dertil.
    const targetDayId = dayIdForDeparture(details.departureTime, days, dayId)
    if (targetDayId === dayId) await saveSegment(tripId, dayId, segment.id, patch)
    else await saveAndMoveSegment(tripId, dayId, targetDayId, segment, patch)
    onClose()
  }

  return (
    <div className={styles.form}>
      <p className={styles.title}>{t('segments.detailsTitle', { mode: modeName })}</p>

      <BoardingPassButtons passes={passes} onRemove={removePass} />
      {showsTicketUpload && (
        <TicketUpload
          kind={segment.mode === 'fly' ? 'boardingkort' : 'billet'}
          uploading={uploading}
          error={uploadError}
          onFiles={([file]) => handleTicketFile(file)}
        />
      )}
      {/* Fly kan også have en almindelig billet (PDF eller billede) ved siden af boardingkortet. */}
      {segment.mode === 'fly' && (
        <TicketUpload
          kind="billet"
          uploading={uploading}
          error={null}
          onFiles={([file]) => addTicket(file, nameOf(selfUid), selfUid)}
        />
      )}

      <TravelersPicker
        travelers={details.travelerUids ?? travelersOf(segment)}
        onChange={(travelers) => set('travelerUids', travelers)}
      />

      {showsCarrier && (
        <TextField
          label={t(carrierLabel[segment.mode] ?? 'segments.carrierCompany')}
          value={details.carrier ?? ''}
          onChange={(e) => set('carrier', e.target.value || undefined)}
        />
      )}
      {showsCarrier && (
        <TextField
          label={t(numberLabel[segment.mode] ?? 'segments.number')}
          value={details.number ?? ''}
          onChange={(e) => set('number', e.target.value || undefined)}
        />
      )}
      {segment.mode === 'fly' && (
        <FlightLookupButton
          flightNumber={withAirlineCode(details.number, details.carrier)}
          date={lookupDate}
          onFound={(found) => setDetails((prev) => ({ ...prev, ...found }))}
        />
      )}

      <PlaceField
        label={t('days.from')}
        place={details.departurePlace}
        onSelect={(place) =>
          // En anden lufthavn har måske en anden tidszone — flyvetiden kendes så ikke længere.
          setDetails((prev) => ({ ...prev, departurePlace: place, departureUtcOffset: undefined }))
        }
      />
      <TextField
        label={t('segments.departureTime')}
        type="datetime-local"
        value={details.departureTime ?? ''}
        onChange={(e) => set('departureTime', e.target.value || undefined)}
      />
      {departureOutside && dateWarning('departureTime', dayDate)}
      {showsTerminal && (
        <TextField
          label={t('segments.terminal')}
          value={details.terminal ?? ''}
          onChange={(e) => set('terminal', e.target.value || undefined)}
        />
      )}

      <PlaceField
        label={t('days.to')}
        place={details.arrivalPlace}
        onSelect={(place) =>
          setDetails((prev) => ({ ...prev, arrivalPlace: place, arrivalUtcOffset: undefined }))
        }
      />
      <TextField
        label={t('segments.arrivalTime')}
        type="datetime-local"
        value={details.arrivalTime ?? ''}
        onChange={(e) => set('arrivalTime', e.target.value || undefined)}
      />
      {arrivalOutside && dateWarning('arrivalTime', arrivalSuggestion)}
      {flightDuration && <p className={styles.duration}>{flightDuration}</p>}
      {showsSeat && (
        <SeatFields
          label={segment.mode === 'fly' ? t('segments.seatFly') : t('segments.seatTrain')}
          travelers={travelers}
          seats={details.seats ?? {}}
          unassigned={details.seat}
          onChange={(seats) => set('seats', seats)}
          onUnassignedChange={(seat) => set('seat', seat)}
        />
      )}

      {showsCarrier && (
        <TextField
          label={t('segments.bookingRef')}
          value={details.bookingRef ?? ''}
          onChange={(e) => set('bookingRef', e.target.value || undefined)}
        />
      )}

      <PriceField
        id="segment-price"
        price={details.price}
        onChange={(price) => set('price', price)}
        onInvalidChange={setPriceInvalid}
      />
      {asksPriceFor && (
        <PriceForChoice
          travelerCount={travelerCount}
          value={details.priceFor}
          onChange={(priceFor) => set('priceFor', priceFor)}
        />
      )}
      {details.price && (
        <PriceCoversPicker
          tripId={tripId}
          days={days}
          selfUid={selfUid}
          segmentId={segment.id}
          covered={details.priceCovers ?? []}
          onChange={(covered) => set('priceCovers', covered)}
        />
      )}

      <TextField
        label={t('segments.note')}
        value={details.freeText ?? ''}
        onChange={(e) => set('freeText', e.target.value || undefined)}
      />

      <label className={styles.statusRow}>
        <input
          type="checkbox"
          checked={details.status === 'bekræftet'}
          onChange={(e) =>
            set('status', (e.target.checked ? 'bekræftet' : 'planlagt') satisfies SegmentStatus)
          }
        />
        {t('segments.confirmedBooking')}
      </label>

      {confirmingDelete ? (
        <div className={styles.confirmDelete}>
          <p className={styles.confirmText}>
            {t('segments.deleteConfirm', { mode: modeName.toLowerCase() })}
          </p>
          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={() => setConfirmingDelete(false)}>
              {t('common.undo')}
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              {t('segments.deleteYes')}
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          <Button
            type="button"
            variant="danger"
            className={styles.deleteButton}
            onClick={() => setConfirmingDelete(true)}
          >
            {t('common.delete')}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="button" disabled={pending} onClick={() => void handleSave()}>
            {t('common.save')}
          </Button>
        </div>
      )}
    </div>
  )
}
