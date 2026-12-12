import { useState } from 'react'
import type { TextKey } from '../../../shared/i18n/translator'
import { createPermit, deletePermit, updatePermit } from '../repository'
import type { PermitDetails } from '../types'

/** Opret, gem og slet tilladelser — med fælles pending/fejl-tilstand til formularen. */
export function useSavePermit(tripId: string) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<TextKey | null>(null)

  async function run(action: () => Promise<void>): Promise<boolean> {
    setPending(true)
    setError(null)
    try {
      await action()
      return true
    } catch {
      setError('permits.errorSave')
      return false
    } finally {
      setPending(false)
    }
  }

  return {
    pending,
    error,
    create: (creatorUid: string, memberUids: string[], details: PermitDetails) =>
      run(() => createPermit(tripId, creatorUid, memberUids, details)),
    update: (permitId: string, details: PermitDetails) =>
      run(() => updatePermit(tripId, permitId, details)),
    remove: (permitId: string) => run(() => deletePermit(tripId, permitId)),
  }
}
