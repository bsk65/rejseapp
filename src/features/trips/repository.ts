import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore'
import { deleteObject, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from '../../firebase/config'
import type { TripExtension } from './logic/extendTrip'
import type { DayRemoval } from './logic/removeEndDay'
import type { Place } from '../../shared/types/place'
import type { NewTripInput, SharedCategories, Trip, TripStatus } from './types'

const tripsCollection = collection(db, 'trips')

function toTrip(docSnap: QueryDocumentSnapshot<DocumentData>): Trip {
  const data = docSnap.data()
  return {
    id: docSnap.id,
    title: data.title,
    startDate: data.startDate,
    days: data.days,
    destinations: data.destinations ?? [],
    ownerUid: data.ownerUid,
    memberUids: data.memberUids ?? [data.ownerUid],
    guestUids: data.guestUids ?? [],
    sharedCategories: data.sharedCategories ?? { photos: false, track: false },
    status: data.status,
    coverPath: data.coverPath ?? undefined,
    createdAt: data.createdAt ?? null,
  }
}

export function subscribeToTrips(
  memberUid: string,
  onChange: (trips: Trip[]) => void,
): Unsubscribe {
  // where('memberUids', 'array-contains', ...) skal med, ellers afviser
  // Firestore hele list-queryet. Se CLAUDE.md.
  const q = query(
    tripsCollection,
    where('memberUids', 'array-contains', memberUid),
    orderBy('startDate', 'desc'),
  )
  return onSnapshot(q, (snapshot) => {
    onChange(snapshot.docs.map(toTrip))
  })
}

export function subscribeToTrip(
  tripId: string,
  onChange: (trip: Trip | null) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'trips', tripId),
    (snap) => onChange(snap.exists() ? toTrip(snap) : null),
    () => onChange(null),
  )
}

export async function createTrip(ownerUid: string, input: NewTripInput): Promise<string> {
  const docRef = await addDoc(tripsCollection, {
    title: input.title,
    startDate: input.startDate,
    days: input.days,
    destinations: input.destinations,
    ownerUid,
    memberUids: [ownerUid],
    sharedCategories: { photos: false, track: false } satisfies SharedCategories,
    status: 'planlagt' satisfies TripStatus,
    createdAt: serverTimestamp(),
  })
  return docRef.id
}

export async function updateTripStatus(tripId: string, status: TripStatus): Promise<void> {
  await updateDoc(doc(db, 'trips', tripId), { status })
}

export async function updateTripDestinations(tripId: string, destinations: Place[]): Promise<void> {
  await updateDoc(doc(db, 'trips', tripId), { destinations })
}

export async function updateTripSharedCategories(
  tripId: string,
  sharedCategories: SharedCategories,
): Promise<void> {
  await updateDoc(doc(db, 'trips', tripId), { sharedCategories })
}

/** Storage lader kun uploaderen slette — en rejsefælles gamle forsidebillede efterlades. */
async function deleteCoverFile(coverPath: string): Promise<void> {
  await deleteObject(ref(storage, coverPath)).catch(() => undefined)
}

/** Gemmer et nyt forsidebillede på rejsen og sletter filen bag det forrige. */
export async function setTripCover(
  tripId: string,
  uploaderUid: string,
  image: Blob,
  previousPath: string | undefined,
): Promise<void> {
  const coverPath = `trips/${tripId}/${uploaderUid}/forside-${crypto.randomUUID()}`
  await uploadBytes(ref(storage, coverPath), image, { contentType: 'image/jpeg' })
  try {
    await updateDoc(doc(db, 'trips', tripId), { coverPath })
  } catch (err) {
    await deleteCoverFile(coverPath)
    throw err
  }
  if (previousPath) await deleteCoverFile(previousPath)
}

export async function removeTripCover(tripId: string, coverPath: string): Promise<void> {
  await updateDoc(doc(db, 'trips', tripId), { coverPath: deleteField() })
  await deleteCoverFile(coverPath)
}

/** Hvem der kun kigger med (se Trip.guestUids). Kun ejeren må ændre det. */
export async function updateTripGuests(tripId: string, guestUids: string[]): Promise<void> {
  await updateDoc(doc(db, 'trips', tripId), { guestUids })
}

/**
 * Opdaterer hvem der er medlem af rejsen. Cascader det nye memberUids ned på
 * alle eksisterende days/segments/stays/reservations/permits (denormaliseret adgangsfelt, se CLAUDE.md),
 * ellers ville nuværende indhold blive utilgængeligt for de tilføjede/fjernede
 * medlemmer. Client-side batch — antager rejsens samlede days+segments+stays holder
 * sig et godt stykke under Firestores grænse på 500 skrivninger pr. batch.
 */
export async function updateTripMembers(
  tripId: string,
  ownerUid: string,
  memberUids: string[],
): Promise<void> {
  const daysSnapshot = await getDocs(
    query(collection(db, 'trips', tripId, 'days'), where('memberUids', 'array-contains', ownerUid)),
  )

  const staysSnapshot = await getDocs(
    query(
      collection(db, 'trips', tripId, 'stays'),
      where('memberUids', 'array-contains', ownerUid),
    ),
  )
  const reservationsSnapshot = await getDocs(
    query(
      collection(db, 'trips', tripId, 'reservations'),
      where('memberUids', 'array-contains', ownerUid),
    ),
  )
  const permitsSnapshot = await getDocs(
    query(
      collection(db, 'trips', tripId, 'permits'),
      where('memberUids', 'array-contains', ownerUid),
    ),
  )

  const segmentsSnapshots = await Promise.all(
    daysSnapshot.docs.map((dayDoc) =>
      getDocs(
        query(collection(dayDoc.ref, 'segments'), where('memberUids', 'array-contains', ownerUid)),
      ),
    ),
  )

  const batch = writeBatch(db)
  batch.update(doc(db, 'trips', tripId), { memberUids })
  daysSnapshot.docs.forEach((dayDoc) => batch.update(dayDoc.ref, { memberUids }))
  staysSnapshot.docs.forEach((stayDoc) => batch.update(stayDoc.ref, { memberUids }))
  reservationsSnapshot.docs.forEach((resDoc) => batch.update(resDoc.ref, { memberUids }))
  permitsSnapshot.docs.forEach((permitDoc) => batch.update(permitDoc.ref, { memberUids }))
  segmentsSnapshots.forEach((snapshot) =>
    snapshot.docs.forEach((segDoc) => batch.update(segDoc.ref, { memberUids })),
  )

  await batch.commit()
}

/**
 * Forlænger rejsen (se planTripExtension): ny startdato/antal dage på rejsen,
 * nye dagnumre på eksisterende dage og de nye dage — i én skrivning, så
 * rejsefæller aldrig ser en halvt omnummereret rejse.
 */
export async function extendTrip(
  tripId: string,
  creatorUid: string,
  memberUids: string[],
  plan: TripExtension,
): Promise<void> {
  const daysCollection = collection(db, 'trips', tripId, 'days')
  const batch = writeBatch(db)
  batch.update(doc(db, 'trips', tripId), { startDate: plan.startDate, days: plan.days })
  plan.renumbered.forEach(({ id, dayNumber }) =>
    batch.update(doc(daysCollection, id), { dayNumber }),
  )
  plan.added.forEach(({ dayNumber, date }) =>
    batch.set(doc(daysCollection), { dayNumber, date, ownerUid: creatorUid, memberUids }),
  )
  await batch.commit()
}

/** Firestore tillader max 500 skrivninger pr. batch — vi holder god afstand. */
const DELETE_BATCH_SIZE = 400

/**
 * Sletter rejsens dage, segmenter, overnatninger, reservationer, tilladelser (inkl. ejerens egne
 * boardingkort- og billetfiler) og til sidst selve rejsen. Billeder og spor slettes
 * først af deres egne features (se useDeleteTrip). Rejse-dokumentet slettes
 * sidst, så en afbrudt sletning kan gentages — reglerne for billeder/spor
 * slår trippen op for at se, om man er dens ejer.
 */
export async function deleteTripContent(tripId: string, ownerUid: string): Promise<void> {
  const daysSnapshot = await getDocs(
    query(collection(db, 'trips', tripId, 'days'), where('memberUids', 'array-contains', ownerUid)),
  )
  const staysSnapshot = await getDocs(
    query(
      collection(db, 'trips', tripId, 'stays'),
      where('memberUids', 'array-contains', ownerUid),
    ),
  )
  const reservationsSnapshot = await getDocs(
    query(
      collection(db, 'trips', tripId, 'reservations'),
      where('memberUids', 'array-contains', ownerUid),
    ),
  )
  const permitsSnapshot = await getDocs(
    query(
      collection(db, 'trips', tripId, 'permits'),
      where('memberUids', 'array-contains', ownerUid),
    ),
  )
  const segmentsSnapshots = await Promise.all(
    daysSnapshot.docs.map((dayDoc) =>
      getDocs(
        query(collection(dayDoc.ref, 'segments'), where('memberUids', 'array-contains', ownerUid)),
      ),
    ),
  )
  const segmentDocs = segmentsSnapshots.flatMap((snapshot) => snapshot.docs)
  const refs = [
    ...segmentDocs,
    ...daysSnapshot.docs,
    ...staysSnapshot.docs,
    ...reservationsSnapshot.docs,
    ...permitsSnapshot.docs,
  ].map((d) => d.ref)

  for (let start = 0; start < refs.length; start += DELETE_BATCH_SIZE) {
    const batch = writeBatch(db)
    refs.slice(start, start + DELETE_BATCH_SIZE).forEach((docRef) => batch.delete(docRef))
    await batch.commit()
  }

  await deleteBoardingPassFiles([
    ...segmentDocs,
    ...reservationsSnapshot.docs,
    ...permitsSnapshot.docs,
  ])
  const tripRef = doc(db, 'trips', tripId)
  const coverPath = (await getDoc(tripRef)).data()?.coverPath as string | undefined
  if (coverPath) await deleteCoverFile(coverPath)
  await deleteDoc(tripRef)
}

/**
 * Segmenters boardingkort/billetter, reservationers billetter og tilladelsers filer. Storage lader
 * kun uploaderen slette — rejsefællers filer efterlades.
 */
async function deleteBoardingPassFiles(docs: QueryDocumentSnapshot<DocumentData>[]) {
  const boardingPaths = docs.flatMap((d) =>
    (
      (d.data().boardingPasses ?? d.data().tickets ?? d.data().files ?? []) as {
        storagePath: string
      }[]
    ).map((p) => p.storagePath),
  )
  await Promise.all(
    boardingPaths.map((path) => deleteObject(ref(storage, path)).catch(() => undefined)),
  )
}

/**
 * Fjerner rejsens første eller sidste dag (se planDayRemoval) med dens
 * transport. Rejsens datoer, dagnumre og sletningen skrives i én batch.
 * Billeder beholder deres dayId og vises derefter under "Billeder uden dag".
 */
export async function removeTripDay(
  tripId: string,
  memberUid: string,
  dayId: string,
  plan: DayRemoval,
): Promise<void> {
  const daysCollection = collection(db, 'trips', tripId, 'days')
  const dayRef = doc(daysCollection, dayId)
  const segmentsSnapshot = await getDocs(
    query(collection(dayRef, 'segments'), where('memberUids', 'array-contains', memberUid)),
  )

  const batch = writeBatch(db)
  segmentsSnapshot.docs.forEach((segDoc) => batch.delete(segDoc.ref))
  batch.delete(dayRef)
  batch.update(doc(db, 'trips', tripId), { startDate: plan.startDate, days: plan.days })
  plan.renumbered.forEach(({ id, dayNumber }) =>
    batch.update(doc(daysCollection, id), { dayNumber }),
  )
  await batch.commit()

  await deleteBoardingPassFiles(segmentsSnapshot.docs)
}
