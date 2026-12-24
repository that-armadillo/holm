/** What a world comes to, for the book that closes it. No drawing in it. */
import { longestThread } from '../chronicle/tell.ts'
import { EMPTY, FAMILY, FREE, OPENING, PEOPLE, REMEMBERS, TEMPLE, THREAD } from '../data/book.ts'
import { fill, nameOf, NUMBERS, type HistoryEvent, type World } from '../sim/world.ts'
import { listed, livingIn, type Family } from './family.ts'
import type { History, MythView, Snapshot } from './history.ts'

export interface Book {
  opening: string
  /** One paragraph for each tribe, and one for whoever is left over. */
  peoples: string[]
  /** With where it really happened, on the map. Stories about the same thing follow each other. */
  myths: (MythView & { at: { x: number; y: number } })[]
  /** The longest chain that the god began, or the longest there is if the god did nothing. A gap has no year. */
  thread: { about: string; links: { year: number | null; text: string }[] } | null
  family: { title: string; text: string } | null
}

/** How many links of a long chain are shown at each end. */
const ENDS = 4

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1)
const counted = (n: number, one: string, more: string) => `${NUMBERS[n] ?? n} ${n === 1 ? one : more}`
const byNumber = (words: { one: string; more: string }, names: string[]) => (names.length === 1 ? words.one : words.more)

function peoplesIn({ towns, tribes }: Snapshot, touched: boolean): string[] {
  const living = towns.filter((t) => t.goneSince === null)
  const nameOfTown = (id: number) => towns.find((t) => t.id === id)!.name
  const paragraphs = tribes.map((tribe, i) => {
    const own = living.filter((t) => t.tribe === i && !t.freeUnder)
    const parts = [
      fill(PEOPLE, {
        tribe: capital(tribe.name),
        towns: counted(own.length, 'town', 'towns'),
        people: own.reduce((sum, t) => sum + t.pop, 0),
        ruler: `${capital(tribe.title)} ${tribe.ruler}`,
        capital: nameOfTown(tribe.capital),
      }),
      tribe.stance || touched ? REMEMBERS[tribe.stance ?? 'none'] : '',
      tribe.temple ? fill(TEMPLE[tribe.temple.faith], { town: nameOfTown(tribe.temple.town) }) : '',
    ]
    return parts.filter(Boolean).join(' ')
  })
  const free = living.filter((t) => t.freeUnder).map((t) => t.name)
  const empty = towns.filter((t) => t.goneSince !== null).map((t) => t.name)
  const others = [
    free.length > 0 ? fill(byNumber(FREE, free), { towns: listed(free) }) : '',
    empty.length > 0 ? fill(byNumber(EMPTY, empty), { towns: listed(empty) }) : '',
  ]
  return [...paragraphs, others.filter(Boolean).join(' ')].filter(Boolean)
}

/** Lightning can miss what it was aimed at. Everything else happens where the god pointed. */
function placeOf(w: World, event: HistoryEvent): { x: number; y: number } {
  const act = event.type === 'smite' ? undefined : w.outcomes.find((o) => o.event === event.id)?.act
  return w.burnt.find((b) => b.event === event.id) ?? act ?? w.towns[event.town!]!
}

function threadOf(w: World, deeds: number[]): Book['thread'] {
  const thread = longestThread(w, deeds.length > 0 ? new Set(deeds) : undefined)
  // One thing on its own is not a chain.
  if (thread.length < 2) return null
  const links: { year: number | null; text: string }[] = thread.map((event) => ({ year: event.year, text: capital(nameOf(event)) }))
  // Not for a gap that would save only a line or two.
  const skipped = links.length - ENDS * 2
  if (skipped > 2) links.splice(ENDS, skipped, { year: null, text: fill(THREAD.skipped, { count: skipped }) })
  return { about: deeds.length > 0 ? THREAD.yours : THREAD.theirs, links }
}

function familyIn(family: Family, year: number): Book['family'] {
  const living = livingIn(family, year)
  const lastYear = Math.max(...family.people.map((p) => p.died ?? 0))
  const names = (living.length > 0 ? living : family.people.filter((p) => p.died === lastYear)).map((p) => p.name)
  const all = fill(FAMILY.all, { trade: capital(family.trade), home: family.home, since: String(family.kin.year), count: family.people.length })
  const end = living.length > 0 ? fill(byNumber(FAMILY.left, names), { names: listed(names) }) : fill(FAMILY.gone, { names: listed(names), year: String(lastYear) })
  return { title: `The family of ${family.founder}`, text: `${all} ${end}` }
}

export function bookOf(history: History, family: Family | null): Book {
  const { world: w, snapshots, myths } = history
  const now = snapshots.at(-1)!
  const deeds = w.outcomes.flatMap(({ event }) => event ?? [])
  const opening = deeds.length === 0 ? OPENING.alone : myths.length === 0 ? OPENING.untold : myths.length === 1 ? OPENING.toldOnce : OPENING.told
  return {
    opening: fill(opening, {
      years: now.year,
      deeds: counted(deeds.length, 'thing', 'things'),
      stories: counted(myths.length, 'story', 'stories'),
    }),
    peoples: peoplesIn(now, deeds.length > 0),
    myths: myths.map((myth) => ({ ...myth, at: placeOf(w, myth.truth.event) })).toSorted((a, b) => a.truth.event.id - b.truth.event.id),
    thread: threadOf(w, deeds),
    family: family && familyIn(family, now.year),
  }
}
