import { useEffect, useRef, useState } from 'react'
import type { Message } from '../../../shared/i18n/message'
import { deleteStorageFile, uploadBoardingPassImage } from '../../segments/repository'
import type { BoardingPassImage } from '../../segments/types'

/**
 * Billetter/bekræftelser i reservationsformularen. Filen lægges i Storage med
 * det samme, men listen gemmes først med reservationen (Gem) — så det også
 * virker på en ny reservation, der ikke har et id endnu. Uploadet, men ikke
 * gemt → filen slettes igen, når formularen lukkes. Fjernet → filen slettes
 * først, når der er gemt (ellers kunne Annuller ikke fortryde).
 */
export function useReservationTickets(tripId: string, initial: BoardingPassImage[] | undefined) {
  const [tickets, setTickets] = useState<BoardingPassImage[]>(initial ?? [])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<Message | null>(null)
  const unsaved = useRef<string[]>([])
  const removed = useRef<string[]>([])
  const closed = useRef(false)

  useEffect(() => {
    closed.current = false
    return () => {
      closed.current = true
      unsaved.current.forEach((path) => void deleteStorageFile(path))
      unsaved.current = []
    }
  }, [])

  async function addOne(file: File, passengerName: string, ownerUid: string): Promise<boolean> {
    try {
      const storagePath = await uploadBoardingPassImage(tripId, ownerUid, file, 'billet')
      // Formularen blev lukket undervejs: filen hører ikke til noget.
      if (closed.current) {
        await deleteStorageFile(storagePath)
        return true
      }
      unsaved.current.push(storagePath)
      setTickets((prev) => [
        ...prev,
        {
          storagePath,
          passengerName,
          ownerUid,
          kind: 'billet',
          contentType: file.type || 'image/jpeg',
          fileName: file.name,
        },
      ])
      return true
    } catch {
      return false
    }
  }

  /** Lægger filerne op én ad gangen; fejler en af dem, fortsættes der med resten. */
  async function add(files: File[], passengerName: string, ownerUid: string): Promise<void> {
    setUploading(true)
    setError(null)
    const failed: string[] = []
    for (const file of files) {
      if (closed.current) return
      if (!(await addOne(file, passengerName, ownerUid))) failed.push(file.name)
    }
    if (failed.length > 0) {
      setError(
        files.length === 1
          ? { key: 'segments.ticketNotSaved' }
          : { key: 'segments.filesNotSaved', params: { names: failed.join(', ') } },
      )
    }
    setUploading(false)
  }

  async function remove(ticket: BoardingPassImage): Promise<void> {
    setTickets((prev) => prev.filter((t) => t.storagePath !== ticket.storagePath))
    if (unsaved.current.includes(ticket.storagePath)) {
      unsaved.current = unsaved.current.filter((path) => path !== ticket.storagePath)
      await deleteStorageFile(ticket.storagePath)
    } else {
      removed.current.push(ticket.storagePath)
    }
  }

  /** Reservationen er gemt med listen: nye filer beholdes, fjernede slettes. */
  async function saved(): Promise<void> {
    unsaved.current = []
    await Promise.all(removed.current.map((path) => deleteStorageFile(path)))
    removed.current = []
  }

  /** Reservationen er slettet: alle dens filer slettes også. */
  async function deletedAll(): Promise<void> {
    const paths = [...tickets.map((t) => t.storagePath), ...removed.current]
    unsaved.current = []
    removed.current = []
    await Promise.all(paths.map((path) => deleteStorageFile(path)))
  }

  return { tickets, uploading, error, add, remove, saved, deletedAll }
}
