import type { TextKey } from '../../shared/i18n/translator'
import type { Place } from '../../shared/types/place'
import type { Price, PriceFor } from '../../shared/types/price'

/** Et gemt billede af et boardingkort. Hver passager har sit eget (rejsefæller på samme fly). */
export type BoardingPassImage = {
  storagePath: string
  /** Som det står i stregkoden, f.eks. "KLAUSEN/BJARNE MR". */
  passengerName: string
  /** Hvem der gemte det (kun ejeren kan slette selve filen i Storage). */
  ownerUid: string
  /** 'billet' = uploadet billet (tog, bus, færge); mangler = scannet boardingkort. */
  kind?: 'billet'
  /** Filtypen, f.eks. "application/pdf" — mangler på ældre boardingkort (altid billeder). */
  contentType?: string
  /** Filens oprindelige navn, f.eks. "Forsikring.pdf" — mangler på ældre filer. */
  fileName?: string
}

export type TransportMode = 'fly' | 'tog' | 'bil' | 'bus' | 'færge' | 'gang'
export type SegmentStatus = 'planlagt' | 'bekræftet'

export type Segment = {
  id: string
  mode: TransportMode
  status: SegmentStatus
  carrier?: string
  number?: string
  departurePlace?: Place
  departureTime?: string
  terminal?: string
  arrivalPlace?: Place
  arrivalTime?: string
  /**
   * Forskel til UTC i afgangs-/ankomstlufthavnen (f.eks. "+02:00"), fra flyopslaget.
   * Bruges kun til at regne flyvetiden ud, se logic/flightDuration.ts.
   */
  departureUtcOffset?: string
  arrivalUtcOffset?: string
  /** Ældre felt: ét fælles sæde. Nye sæder ligger i `seats` — læs altid med seatsOf. */
  seat?: string
  /** Sæde pr. rejsende (uid → "14A"). */
  seats?: Record<string, string>
  bookingRef?: string
  freeText?: string
  /** Hvad billetten kostede (i alt). */
  price?: Price
  /**
   * Andre transport-segmenter (id'er), som prisen også dækker — f.eks. en
   * samlet billet for alle flyvninger ud og hjem. De tælles så ikke som "uden pris".
   */
  priceCovers?: string[]
  /**
   * Er prisen for alle rejsende tilsammen ('alle') eller pr. person ('person', ganges
   * med antal rejsende i oversigten)? Mangler = samlet (én rejsende, ældre priser).
   */
  priceFor?: PriceFor
  boardingPasses?: BoardingPassImage[]
  /**
   * Hvem der rejser med (rejsefællers uid'er). Mangler den, er det den, der
   * oprettede segmentet — se travelersOf i logic/travelers.ts.
   */
  travelerUids?: string[]
  /** Hvem der oprettede segmentet — kun informativ, ikke sikkerhedsrelevant. */
  ownerUid: string
  /** Denormaliseret fra rejsens memberUids — se CLAUDE.md. */
  memberUids: string[]
}

/** Felter en bruger kan redigere via detalje-formularen — ikke id/mode/ownerUid/memberUids. */
export type SegmentDetails = Omit<Segment, 'id' | 'mode' | 'ownerUid' | 'memberUids'>

/** Tekst-nøgle for transportformens navn — oversættes med t(). */
export const transportModeLabel: Record<TransportMode, TextKey> = {
  fly: 'segments.modeFly',
  tog: 'segments.modeTog',
  bil: 'segments.modeBil',
  bus: 'segments.modeBus',
  færge: 'segments.modeFaerge',
  gang: 'segments.modeGang',
}
