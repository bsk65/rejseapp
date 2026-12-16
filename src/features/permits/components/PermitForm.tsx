import { useState } from 'react'
import type { TextKey } from '../../../shared/i18n/translator'
import { useT } from '../../../shared/i18n/useT'
import { Button } from '../../../shared/ui/Button'
import { TextField } from '../../../shared/ui/TextField'
import { usePeople } from '../../friends/hooks/usePeople'
import { useReservationTickets } from '../../reservations/hooks/useReservationTickets'
import { BoardingPassButtons } from '../../segments/components/BoardingPassButtons'
import { TicketUpload } from '../../segments/components/TicketUpload'
import { TravelersPicker } from '../../segments/components/TravelersPicker'
import { withoutGuests } from '../../segments/logic/travelers'
import { useSavePermit } from '../hooks/useSavePermit'
import { invalidPeriod } from '../logic/sortPermits'
import type { Permit, PermitDetails } from '../types'
import styles from './PermitForm.module.css'

type TextFieldKey = 'reference' | 'note'

/** Kun de redigerbare felter — id/ownerUid/memberUids må ikke skrives med tilbage. */
function detailsOf(permit: Permit): PermitDetails {
  return {
    name: permit.name,
    reference: permit.reference,
    validFrom: permit.validFrom,
    validTo: permit.validTo,
    note: permit.note,
    travelerUids: permit.travelerUids ?? permit.memberUids,
  }
}

/** Opret eller ret en tilladelse med dens filer (PDF eller billeder). */
export function PermitForm({
  tripId,
  userUid,
  memberUids,
  permit,
  onClose,
}: {
  tripId: string
  userUid: string
  memberUids: string[]
  /** Findes den, rettes den — ellers oprettes en ny. */
  permit?: Permit
  onClose: () => void
}) {
  const { t } = useT()
  const { memberUids: travellingUids, guestUids, nameOf } = usePeople()
  const [details, setDetails] = useState<PermitDetails>(() =>
    permit
      ? {
          ...detailsOf(permit),
          travelerUids: withoutGuests(
            permit.travelerUids ?? permit.memberUids,
            guestUids,
            travellingUids,
          ),
        }
      : { name: '', travelerUids: travellingUids },
  )
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [validationError, setValidationError] = useState<TextKey | null>(null)
  const { create, update, remove, pending, error } = useSavePermit(tripId)
  const files = useReservationTickets(tripId, permit?.files)
  const travelers = details.travelerUids ?? memberUids

  function set<K extends keyof PermitDetails>(field: K, value: PermitDetails[K]) {
    setDetails((prev) => ({ ...prev, [field]: value }))
  }

  function textField(key: TextFieldKey, label: string) {
    return (
      <TextField
        id={`permit-${key}`}
        label={label}
        value={details[key] ?? ''}
        onChange={(e) => set(key, e.target.value || undefined)}
      />
    )
  }

  async function handleSave() {
    const name = details.name.trim()
    if (!name) return setValidationError('permits.errorName')
    if (invalidPeriod(details.validFrom, details.validTo)) {
      return setValidationError('permits.errorPeriod')
    }
    setValidationError(null)
    const toSave = { ...details, name, files: files.tickets.length ? files.tickets : undefined }
    const saved = permit
      ? await update(permit.id, toSave)
      : await create(userUid, memberUids, toSave)
    if (!saved) return
    await files.saved()
    onClose()
  }

  async function handleDelete() {
    if (!permit || !(await remove(permit.id))) return
    await files.deletedAll()
    onClose()
  }

  const shownError = validationError ?? error

  return (
    <div className={styles.form}>
      <p className={styles.title}>{permit ? t('permits.permit') : t('permits.newPermit')}</p>

      <TextField
        id="permit-name"
        label={t('permits.name')}
        placeholder={t('permits.namePlaceholder')}
        value={details.name}
        onChange={(e) => set('name', e.target.value)}
      />

      <div className={styles.pair}>
        <TextField
          id="permit-valid-from"
          label={t('permits.validFrom')}
          type="date"
          value={details.validFrom ?? ''}
          onChange={(e) => set('validFrom', e.target.value || undefined)}
        />
        <TextField
          id="permit-valid-to"
          label={t('permits.validTo')}
          type="date"
          value={details.validTo ?? ''}
          onChange={(e) => set('validTo', e.target.value || undefined)}
        />
      </div>

      <BoardingPassButtons
        passes={files.tickets}
        onRemove={files.remove}
        ticketLabel={(name, file) => file.fileName ?? t('permits.showFile', { name })}
      />
      <TicketUpload
        kind="tilladelse"
        uploading={files.uploading}
        error={files.error}
        onFiles={(chosen) => files.add(chosen, nameOf(userUid), userUid)}
      />

      {textField('reference', t('permits.reference'))}
      <TravelersPicker travelers={travelers} onChange={(next) => set('travelerUids', next)} />
      {textField('note', t('permits.note'))}

      {shownError && <p className={styles.error}>{t(shownError)}</p>}

      {confirmingDelete ? (
        <div className={styles.confirmDelete}>
          <p className={styles.confirmText}>{t('permits.deleteConfirm', { name: details.name })}</p>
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
              {t('permits.deleteYes')}
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          {permit && (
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
          <Button
            type="button"
            disabled={pending || files.uploading}
            onClick={() => void handleSave()}
          >
            {t('common.save')}
          </Button>
        </div>
      )}
    </div>
  )
}
