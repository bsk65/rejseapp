import { useRef, type ChangeEvent } from 'react'
import type { Message } from '../../../shared/i18n/message'
import type { TextKey } from '../../../shared/i18n/translator'
import { useT } from '../../../shared/i18n/useT'
import { Button } from '../../../shared/ui/Button'
import styles from './TicketUpload.module.css'

type UploadKind = 'billet' | 'boardingkort' | 'reservation' | 'tilladelse'

const variants: Record<
  UploadKind,
  { accept: string; multiple?: boolean; label: TextKey; pending: TextKey; hint: TextKey }
> = {
  billet: {
    accept: 'image/*,application/pdf',
    label: 'segments.addTicket',
    pending: 'segments.uploadingTicket',
    hint: 'segments.addTicketHint',
  },
  boardingkort: {
    accept: 'image/*',
    label: 'segments.scanPass',
    pending: 'segments.readingPass',
    hint: 'segments.scanPassFormHint',
  },
  reservation: {
    accept: 'image/*,application/pdf',
    label: 'reservations.addTicket',
    pending: 'segments.uploadingTicket',
    hint: 'reservations.addTicketHint',
  },
  tilladelse: {
    accept: 'image/*,application/pdf',
    multiple: true,
    label: 'permits.addFile',
    pending: 'segments.uploadingTicket',
    hint: 'permits.addFileHint',
  },
}

/**
 * "Tilføj billet": PDF, foto eller skærmbillede af billetten (tog, bus, færge).
 * "Scan boardingkort" (fly): foto eller skærmbillede af boardingkortets stregkode.
 * "Tilføj billet eller bekræftelse" (reservationer) og "Tilføj filer" (dokumenter): som billetten,
 * men i dokumenter kan der vælges flere filer på én gang.
 */
export function TicketUpload({
  kind,
  uploading,
  error,
  onFiles,
}: {
  kind: UploadKind
  uploading: boolean
  error: Message | null
  /** De valgte filer — altid netop én, medmindre varianten er `multiple`. */
  onFiles: (files: File[]) => Promise<void>
}) {
  const { t } = useT()
  const inputRef = useRef<HTMLInputElement>(null)
  const variant = variants[kind]

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    if (files.length > 0) await onFiles(files)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className={styles.wrapper}>
      <input
        ref={inputRef}
        type="file"
        accept={variant.accept}
        multiple={variant.multiple}
        className={styles.hiddenInput}
        onChange={(e) => void handleChange(e)}
        disabled={uploading}
      />
      <Button
        type="button"
        variant="secondary"
        className={styles.button}
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? t(variant.pending) : t(variant.label)}
      </Button>
      <p className={styles.hint}>{t(variant.hint)}</p>
      {error && <p className={styles.error}>{t(error.key, error.params)}</p>}
    </div>
  )
}
