import { useT } from '../../../shared/i18n/useT'
import { formatDayDate } from '../../../shared/utils/date'
import { usePeople } from '../../friends/hooks/usePeople'
import { BoardingPassButtons } from '../../segments/components/BoardingPassButtons'
import { travelersLabel } from '../../segments/logic/travelers'
import type { Permit } from '../types'
import styles from './PermitCard.module.css'

/** En tilladelse i fanen "Dokumenter": navn, periode, hvem den gælder for og filerne. */
export function PermitCard({ permit, onEdit }: { permit: Permit; onEdit: () => void }) {
  const { t, locale } = useT()
  const { shared, memberUids, guestUids, selfUid, nameOf } = usePeople()
  const from = permit.validFrom && formatDayDate(permit.validFrom, locale)
  const to = permit.validTo && formatDayDate(permit.validTo, locale)
  const period =
    from && to
      ? t('permits.periodBoth', { from, to })
      : from
        ? t('permits.periodFrom', { from })
        : to
          ? t('permits.periodTo', { to })
          : undefined
  const travelers = (permit.travelerUids ?? memberUids).filter((uid) => !guestUids.includes(uid))
  const who = travelersLabel(travelers, memberUids, selfUid, nameOf, {
    everyone: t('people.everyone'),
    you: t('people.you'),
  })

  return (
    <div className={styles.card}>
      <div className={styles.top}>
        <p className={styles.name}>
          <span aria-hidden="true">📜</span> {permit.name}
        </p>
        <button type="button" className={styles.edit} onClick={onEdit}>
          {t('permits.edit')}
        </button>
      </div>
      {period && <p className={styles.meta}>{period}</p>}
      {permit.reference && (
        <p className={styles.meta}>
          {t('permits.reference')}: <span className={styles.reference}>{permit.reference}</span>
        </p>
      )}
      {shared && <p className={styles.meta}>{t('permits.for', { names: who })}</p>}
      {permit.note && <p className={styles.note}>{permit.note}</p>}
      {permit.files && permit.files.length > 0 ? (
        <BoardingPassButtons
          passes={permit.files}
          ticketLabel={(name, file) => file.fileName ?? t('permits.showFile', { name })}
        />
      ) : (
        <p className={styles.noFiles}>{t('permits.noFiles')}</p>
      )}
    </div>
  )
}
