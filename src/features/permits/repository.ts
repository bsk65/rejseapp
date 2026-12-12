import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
  type FieldValue,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import type { Permit, PermitDetails } from './types'

function permitsCollection(tripId: string) {
  return collection(db, 'trips', tripId, 'permits')
}

function toPermit(docSnap: QueryDocumentSnapshot<DocumentData>): Permit {
  const data = docSnap.data()
  return {
    id: docSnap.id,
    name: data.name ?? '',
    reference: data.reference ?? undefined,
    validFrom: data.validFrom ?? undefined,
    validTo: data.validTo ?? undefined,
    note: data.note ?? undefined,
    files: data.files ?? undefined,
    travelerUids: data.travelerUids ?? undefined,
    ownerUid: data.ownerUid,
    memberUids: data.memberUids ?? [data.ownerUid],
  }
}

/**
 * Rejsens tilladelser. Kun where-filteret (som reglen kræver, se CLAUDE.md) —
 * sorteringen sker i appen, så der ikke skal et samlet index til.
 */
export function subscribeToPermits(
  tripId: string,
  memberUid: string,
  onChange: (permits: Permit[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(permitsCollection(tripId), where('memberUids', 'array-contains', memberUid))
  return onSnapshot(q, (snapshot) => onChange(snapshot.docs.map(toPermit)), onError)
}

/** Nye dokumenter: tomme felter udelades (Firestore afviser undefined). */
function withoutEmpty(details: PermitDetails): Partial<PermitDetails> {
  return Object.fromEntries(
    Object.entries(details).filter(([, value]) => value !== undefined),
  ) as Partial<PermitDetails>
}

/** Opdateringer: et felt, der er tømt i formularen, slettes også i Firestore. */
function toPatch(details: PermitDetails): Record<string, unknown | FieldValue> {
  return Object.fromEntries(
    Object.entries(details).map(([key, value]) => [
      key,
      value === undefined ? deleteField() : value,
    ]),
  )
}

export async function createPermit(
  tripId: string,
  creatorUid: string,
  memberUids: string[],
  details: PermitDetails,
): Promise<void> {
  await addDoc(permitsCollection(tripId), {
    ...withoutEmpty(details),
    ownerUid: creatorUid,
    memberUids,
    createdAt: serverTimestamp(),
  })
}

export async function updatePermit(
  tripId: string,
  permitId: string,
  details: PermitDetails,
): Promise<void> {
  await updateDoc(doc(permitsCollection(tripId), permitId), toPatch(details))
}

export async function deletePermit(tripId: string, permitId: string): Promise<void> {
  await deleteDoc(doc(permitsCollection(tripId), permitId))
}
