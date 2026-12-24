import { consequences, Reader, say, tell, type Entry } from '../chronicle/tell.ts'
import type { EventType } from '../data/events.ts'
import type { MythKind } from '../data/myths.ts'
import { figureOf, stanceOf, type Stance } from '../sim/faith.ts'
import { simulate } from '../sim/simulate.ts'
import type { Island } from '../sim/island.ts'
import type { HistoryEvent, Intervention, Prayer, World } from '../sim/world.ts'

export interface TownView {
  id: number
  name: string
  x: number
  y: number
  pop: number
  tribe: number
  founded: number
  walls: boolean
  wonder: string | null
  /** Who leads the town, if it broke away from its tribe. */
  freeUnder: string | null
  goneSince: number | null
}

/** What can be seen of the world at the end of one year. */
export interface Snapshot {
  year: number
  /** The land as it was. Years share one island until something moves. */
  island: Island
  /** One per place. A town built on a ruin replaces it. */
  towns: TownView[]
  tribes: {
    name: string
    ruler: string
    title: string
    capital: number
    building: boolean
    /** What they think of the god, if they think of it. */
    stance: Stance | null
    temple: { town: number; faith: 'worship' | 'fear' } | null
  }[]
  war: boolean
  /** The two towns that trade, by id. */
  pact: [number, number] | null
  drought: boolean
  /** What the god has left to spend. */
  belief: number
}

export type Line = Entry

export interface Place {
  x: number
  y: number
  name: string
  story: Line[]
}

/** One tribe's story, next to what really happened. */
export interface MythView {
  tribe: number
  kind: MythKind
  figure: string
  truth: Line
  /** The versions, from the first to the most wrong. The figure has a name from the second. */
  told: Line[]
}

export interface History {
  world: World
  /** snapshots[0] is year 1. */
  snapshots: Snapshot[]
  chapters: { title: string; from: number }[]
  lines: Line[]
  places: Place[]
  myths: MythView[]
  /** Events that people trace back to the god. */
  touched: Set<number>
  /** The years in which a war or a disaster begins. */
  moments: Set<number>
}

/** What nobody should miss while the years go by. */
const MOMENTS: ReadonlySet<EventType> = new Set<EventType>(['feud', 'eruption', 'smite', 'quake', 'surge'])
/** Hunger and sickness come often, so they only count when this share of everyone dies. */
const GREAT = 0.1

function momentsOf(w: World, snapshots: Snapshot[]): Set<number> {
  const great = (e: HistoryEvent) => {
    if (e.type !== 'plague' && e.type !== 'famine') return false
    const people = snapshots[e.year - 2]!.towns.reduce((sum, t) => sum + t.pop, 0)
    return Number(e.vars.dead) >= people * GREAT
  }
  return new Set(w.events.filter((e) => MOMENTS.has(e.type) || great(e)).map((e) => e.year))
}

/** What towns are asking for at the end of this year. */
export const askedIn = (w: World, year: number): Prayer[] => w.prayers.filter((p) => p.year <= year && (p.ended?.year ?? p.until) > year)

function snapshot(w: World): Snapshot {
  const towns = new Map<string, TownView>()
  for (const t of w.towns) {
    towns.set(`${t.x},${t.y}`, {
      id: t.id,
      name: t.name,
      x: t.x,
      y: t.y,
      pop: t.pop,
      tribe: t.tribe,
      founded: t.founded,
      walls: t.walls !== null,
      wonder: t.wonder?.name ?? null,
      freeUnder: t.free?.leader ?? null,
      goneSince: t.gone?.year ?? null,
    })
  }
  return {
    year: w.year,
    island: w.island,
    towns: [...towns.values()],
    tribes: w.tribes.map((t) => ({
      name: t.name,
      ruler: t.ruler.name,
      title: t.style.title.replace(/^an? /, ''),
      capital: t.capital,
      building: t.building !== null,
      stance: stanceOf(t),
      temple: t.temple && { town: t.temple.town, faith: t.temple.faith },
    })),
    war: w.war !== null,
    pact: w.pact && [...w.pact.towns],
    drought: w.weather.kind === 'drought',
    belief: w.belief,
  }
}

/** Events name other towns too: where settlers came from, who was quarrelled with, how far a plague spread. */
function mentions(event: HistoryEvent, town: string): boolean {
  const { from, to, foeTown, capital, places } = event.vars
  return [from, to, foeTown, capital].includes(town) || (places !== undefined && String(places).split(/, | and /).includes(town))
}

function placesOf(w: World, lines: Entry[]): Place[] {
  const places = new Map<string, Place>()
  for (const { x, y, name } of w.towns) places.set(`${x},${y}`, { x, y, name, story: [] })
  for (const place of places.values()) {
    const ids = new Set(w.towns.filter((t) => t.x === place.x && t.y === place.y).map((t) => t.id))
    // Told anew, since whoever reads only this has not seen what the chronicle just named.
    const reader = new Reader()
    place.story = lines
      .filter(({ event }) => (event.town !== null && ids.has(event.town)) || mentions(event, place.name))
      .map(({ event, template }) => ({ event, template, text: say(w, event, template, reader) }))
  }
  return [...places.values()]
}

function mythsOf(w: World, lines: Line[]): MythView[] {
  const line = (id: number) => lines.find(({ event }) => event.id === id)!
  return w.tribes.flatMap((tribe, i) =>
    tribe.myths
      .filter((myth) => myth.told.length > 0)
      .map((myth) => ({ tribe: i, kind: myth.kind, figure: figureOf(myth).name, truth: line(myth.acts[0]!), told: myth.told.map(line) })),
  )
}

/** Runs the whole history once and keeps every year, so that any year can be shown at once. */
export function createHistory(seed: string, acts: Intervention[] = []): History {
  const snapshots: Snapshot[] = []
  const world = simulate(seed, acts, undefined, (w) => snapshots.push(snapshot(w)))
  const told = tell(world)
  const lines = told.flatMap((chapter) => chapter.entries)
  return {
    world,
    snapshots,
    chapters: told.map(({ title, from }) => ({ title, from })),
    lines,
    places: placesOf(world, lines),
    myths: mythsOf(world, lines),
    touched: consequences(world, ...world.outcomes.flatMap(({ event }) => event ?? [])),
    moments: momentsOf(world, snapshots),
  }
}

/** Every name in the world, and which of the two peoples it belongs to. */
export function peoplesOf(w: World): Map<string, number> {
  const found = new Map<string, number>()
  w.tribes.forEach((tribe, i) => {
    for (const name of [tribe.name.replace(/^the /, ''), ...tribe.style.people, ...tribe.style.towns]) found.set(name, i)
  })
  return found
}
