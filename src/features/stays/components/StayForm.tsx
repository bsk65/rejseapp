import { useState } from 'react'
import { priceForSave } from '../../../shared/api/exchangeRates'
import type { TextKey } from '../../../shared/i18n/translator'
import { useT } from '../../../shared/i18n/useT'
import { Button } from '../../../shared/ui/Button'
import { PlaceField } from '../../../shared/ui/PlaceField'
import { PriceField } from '../../../shared/ui/PriceField'
import { PriceForChoice } from '../../../shared/ui/PriceForChoice'
import { usePeople } from '../../friends/hooks/usePeople'
import { TravelersPicker } from '../../segments/components/TravelersPicker'
import { withoutGuests } from '../../segments/logic/travelers'
import { TextField } from '../../../shared/ui/TextField'
import type { Place } from '../../../shared/types/place'
import { useSaveStay } from '../hooks/useSaveStay'
import { addressToSave } from '../logic/stayAddress'
import { validateStayDates } from '../logic/stayDates'
import type { Stay, StayDetails } from '../types'
import { StayConfirmationPaste } from './StayConfirmationPaste'
import styles from './StayForm.module.css'

type TextFieldKey = 'name' | 'bookingRef' | 'accessCode' | 'wifi' | 'hostPhone' | 'note'

/** Kun de redigerbare felter — id/ownerUid/memberUids må ikke skrives med tilbage. */
function detailsOf(stay: Stay): StayDetails {
  return {
    name: stay.name,
    place: stay.place,
    addressText: stay.addressText,
    checkInDate: stay.checkInDate,
    checkInTime: stay.checkInTime,
    checkOutDate: stay.checkOutDate,
    checkOutTime: stay.checkOutTime,
    bookingRef: stay.bookingRef,
    accessCode: stay.accessCode,
    wifi: stay.wifi,
    hostPhone: stay.hostPhone,
    note: stay.note,
    price: stay.price,
    priceFor: stay.priceFor,
    // Ældre uden "hvem er med" gælder alle på rejsen.
    travelerUids: stay.travelerUids ?? stay.memberUids,
  }
}

/**
 * Opret eller ret en overnatning. `setAsDayTo`: tilbyd (ved oprettelse) at
 * sætte adressen som indtjekningsdagens "Til".
 */
export function StayForm({
  tripId,
  userUid,
  memberUids,
  stay,
  initialCheckIn,
  initialCheckOut,
  setAsDayTo,
  onClose,
}: {
  tripId: string
  userUid: string
  memberUids: string[]
  /** Findes den, rettes den — ellers oprettes en ny. */
  stay?: Stay
  initialCheckIn?: string
  initialCheckOut?: string
  setAsDayTo?: (place: Place) => Promise<void>
  onClose: () => void
}) {
  const { t } = useT()
  // Som udgangspunkt alle, der rejser med — dem, der kun kigger med, er aldrig med.
  const { memberUids: travellingUids, guestUids } = usePeople()
  const [details, setDetails] = useState<StayDetails>(() =>
    stay
      ? {
          ...detailsOf(stay),
          travelerUids: withoutGuests(
            stay.travelerUids ?? stay.memberUids,
            guestUids,
            travellingUids,
          ),
        }
      : {
          ...{ name: '', checkInDate: initialCheckIn ?? '', checkOutDate: initialCheckOut ?? '' },
          travelerUids: travellingUids,
        },
  )
  const [useAsDayTo, setUseAsDayTo] = useState(true)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [priceInvalid, setPriceInvalid] = useState(false)
  const travelers = details.travelerUids ?? memberUids
  // Flere med: man skal tage stilling til, om prisen er samlet eller pr. person.
  const asksPriceFor = !!details.price && travelers.length > 1
  // Kursopslaget tager et øjeblik — Gem må ikke kunne trykkes to gange imens.
  const [converting, setConverting] = useState(false)
  const [showPaste, setShowPaste] = useState(false)
  const [validationError, setValidationError] = useState<TextKey | null>(null)
  const { create, update, remove, pending, error } = useSaveStay(tripId)

  function set<K extends keyof StayDetails>(field: K, value: StayDetails[K]) {
    setDetails((prev) => ({ ...prev, [field]: value }))
  }

  function textField(key: TextFieldKey, label: string, type = 'text') {
    return (
      <TextField
        id={`stay-${key}`}
        label={label}
        type={type}
        value={details[key] ?? ''}
        onChange={(e) => set(key, e.target.value || undefined)}
      />
    )
  }

  async function handleSave() {
    const address = addressToSave(details)
    const name = details.name.trim() || address.place?.name || address.addressText || ''
    const dateError = validateStayDates(details.checkInDate, details.checkOutDate)
    if (!name) return setValidationError('stays.errorName')
    if (dateError) return setValidationError(dateError)
    if (priceInvalid) return setValidationError('costs.amountInvalid')
    if (asksPriceFor && !details.priceFor) return setValidationError('costs.priceForRequired')
    setValidationError(null)

    setConverting(true)
    const price = await priceForSave(details.price, stay?.price)
    setConverting(false)
    const priceFor = price && travelers.length > 1 ? details.priceFor : undefined
    const toSave = { ...details, ...address, name, price, priceFor }
    const saved = stay ? await update(stay.id, toSave) : await create(userUid, memberUids, toSave)
    if (!saved) return
    if (!stay && setAsDayTo && useAsDayTo && address.place) await setAsDayTo(address.place)
    onClose()
  }

  const shownError = validationError ?? error

  async function handleDelete() {
    if (stay && (await remove(stay.id))) onClose()
  }

  return (
    <div className={styles.form}>
      <div className={styles.titleRow}>
        <p className={styles.title}>{stay ? t('stays.stay') : t('stays.newStay')}</p>
        <button
          type="button"
          className={styles.pasteToggle}
          onClick={() => setShowPaste((prev) => !prev)}
        >
          {showPaste ? t('stays.pasteHide') : t('stays.pasteShow')}
        </button>
      </div>
      {showPaste && (
        <StayConfirmationPaste
          referenceDate={
            details.checkInDate || initialCheckIn || new Date().toISOString().slice(0, 10)
          }
          onFill={(filled) => setDetails((prev) => ({ ...prev, ...filled }))}
        />
      )}

      <TextField
        id="stay-name"
        label={t('stays.name')}
        value={details.name}
        onChange={(e) => set('name', e.target.value)}
      />
      <PlaceField
        label={t('stays.address')}
        place={details.place}
        onSelect={(place) => set('place', place)}
        freeText={{
          value: details.addressText ?? '',
          onChange: (text) => set('addressText', text || undefined),
        }}
      />
      {!stay && setAsDayTo && addressToSave(details).place && (
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={useAsDayTo}
            onChange={(e) => setUseAsDayTo(e.target.checked)}
          />
          {t('stays.useAsDayTo')}
        </label>
      )}

      <div className={styles.pair}>
        <TextField
          id="stay-checkin-date"
          label={t('stays.checkIn')}
          type="date"
          value={details.checkInDate}
          onChange={(e) => set('checkInDate', e.target.value)}
        />
        <TextField
          id="stay-checkin-time"
          label={t('stays.checkInFrom')}
          type="time"
          value={details.checkInTime ?? ''}
          onChange={(e) => set('checkInTime', e.target.value || undefined)}
        />
      </div>
      <div className={styles.pair}>
        <TextField
          id="stay-checkout-date"
          label={t('stays.checkOut')}
          type="date"
          value={details.checkOutDate}
          onChange={(e) => set('checkOutDate', e.target.value)}
        />
        <TextField
          id="stay-checkout-time"
          label={t('stays.checkOutBy')}
          type="time"
          value={details.checkOutTime ?? ''}
          onChange={(e) => set('checkOutTime', e.target.value || undefined)}
        />
      </div>

      {textField('bookingRef', t('stays.bookingRef'))}
      <TravelersPicker travelers={travelers} onChange={(next) => set('travelerUids', next)} />
      <PriceField
        id="stay-price"
        price={details.price}
        onChange={(price) => set('price', price)}
        onInvalidChange={setPriceInvalid}
      />
      {asksPriceFor && (
        <PriceForChoice
          travelerCount={travelers.length}
          value={details.priceFor}
          onChange={(priceFor) => set('priceFor', priceFor)}
        />
      )}
      {textField('accessCode', t('stays.accessCode'))}
      {textField('wifi', t('stays.wifi'))}
      {textField('hostPhone', t('stays.hostPhone'), 'tel')}
      {textField('note', t('stays.note'))}

      {shownError && <p className={styles.error}>{t(shownError)}</p>}

      {confirmingDelete ? (
        <div className={styles.confirmDelete}>
          <p className={styles.confirmText}>{t('stays.deleteConfirm', { name: details.name })}</p>
          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={() => setConfirmingDelete(false)}>
              {t('common.undo')}
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={pending}
              onClick={() => void handleDelete()}
            >
              {t('stays.deleteYes')}
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          {stay && (
            <Button
              type="button"
              variant="danger"
              className={styles.deleteButton}
              onClick={() => setConfirmingDelete(true)}
            >
              {t('common.delete')}
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="button" disabled={pending || converting} onClick={() => void handleSave()}>
            {t('common.save')}
          </Button>
        </div>
      )}
    </div>
  )
}
