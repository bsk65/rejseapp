import { addDaysToIsoDate } from '../../../shared/utils/date'
import type { TransportMode } from '../types'
import { flightDurationMinutes } from './flightDuration'
import { TICKET_MODES, type Ticket } from './tickets'
import { isTravelling } from './travelers'

export type TravelTime = {
  minutes: number
  /** Tid pr. transportform, i samme rækkefølge som filtrene. */
  byMode: { mode: TransportMode; minutes: number }[]
  /** Antal ture, hvis varighed ikke kendes (de er ikke talt med). */
  unknown: number
}

/** Ankomst som fuld dato+tid. Kun et klokkeslæt før afgangen betyder næste dag. */
function resolveArrival(departsAt: string, arrivalTime: string | undefined): string | undefined {
  if (!arrivalTime || !/^\d{2}:\d{2}$/.test(arrivalTime)) return arrivalTime
  const [date, time] = departsAt.split('T')
  return `${arrivalTime < time ? addDaysToIsoDate(date, 1) : date}T${arrivalTime}`
}

/**
 * Turens varighed i minutter. Uden kendte tidszoner bruges de lokale tider for tog,
 * bus og færge; for fly ville det kunne give flere timers fejl, så de er ukendte.
 */
export function ticketMinutes({ segment, departsAt }: Ticket): number | undefined {
  if (!departsAt) return undefined
  const arrivalTime = resolveArrival(departsAt, segment.arrivalTime)
  const exact = flightDurationMinutes({ ...segment, departureTime: departsAt, arrivalTime })
  if (exact !== undefined || segment.mode === 'fly' || !arrivalTime) return exact
  const minutes = Math.round((Date.parse(`${arrivalTime}Z`) - Date.parse(`${departsAt}Z`)) / 60_000)
  return minutes > 0 ? minutes : undefined
}

/** Samlet tid undervejs i transportmidlerne — ventetid mellem turene er ikke med. */
export function totalTravelTime(tickets: Ticket[]): TravelTime {
  const perMode = new Map<TransportMode, number>()
  let minutes = 0
  let unknown = 0
  for (const ticket of tickets) {
    const duration = ticketMinutes(ticket)
    if (duration === undefined) {
      unknown++
      continue
    }
    minutes += duration
    const { mode } = ticket.segment
    perMode.set(mode, (perMode.get(mode) ?? 0) + duration)
  }
  const byMode = TICKET_MODES.flatMap((mode) => {
    const sum = perMode.get(mode)
    return sum === undefined ? [] : [{ mode, minutes: sum }]
  })
  return { minutes, byMode, unknown }
}

/**
 * Ens egne ture, så rejsefællers fly samme dag ikke tælles oveni. Kigger man kun
 * med, eller står man ikke på nogen billet, er det hele rejsens (som "Næste").
 */
export function ticketsForTravelTime(tickets: Ticket[], uid: string, isGuest: boolean) {
  const own = isGuest ? [] : tickets.filter((ticket) => isTravelling(ticket.segment, uid))
  return own.length > 0 ? { tickets: own, own: true } : { tickets, own: false }
}
