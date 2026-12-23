import { EVENTS, type EventType } from '../data/events.ts'
import { NAME_STYLES, TEMPERAMENTS, TRAITS, type NameStyle, type Temperament, type Trait } from '../data/names.ts'
import { around, createIsland, distance, type Island, type Tile } from './island.ts'
import { Rng, type Key } from './rng.ts'

export type Vars = Record<string, string | number>

export interface HistoryEvent {
  id: number
  year: number
  type: EventType
  /** Ids of earlier events, most important first. Empty only for weather, age and the god. */
  causes: number[]
  /** Chooses the wording, when the first cause's type is not specific enough. */
  key?: string
  town: number | null
  tribe: number | null
  vars: Vars
}

/**
 * Pressure that remembers where it came from. Rules fire when the total is
 * high, and the heaviest entry is the cause they give.
 */
export type Ledger = { event: number; weight: number }[]

export interface Ruler {
  name: string
  trait: Trait
  born: number
  since: number
}

export interface Town {
  id: number
  name: string
  x: number
  y: number
  river: boolean
  /** People the fields can feed in a normal year. */
  capacity: number
  pop: number
  /** Stored food, in person-years. */
  food: number
  tribe: number
  origin: number
  founded: number
  foundedBy: number
  walls: number | null
  wonder: { name: string; event: number; year: number } | null
  free: { leader: string; event: number; year: number } | null
  hunger: Ledger
  unrest: Ledger
  lastFamine: number
  boomUntil: number
  gone: { year: number; event: number } | null
}

export interface Tribe {
  id: number
  name: string
  style: NameStyle
  temperament: Temperament
  capital: number
  ruler: Ruler
  /** What this tribe holds against the other. */
  grudge: Ledger
  pride: Ledger
  building: { name: string; town: number; cause: number; started: number; ends: number; builder: string } | null
  lastWonder: number
  exile: { name: string; event: number; year: number; host: 'foe' | 'hills' } | null
  /** A foreign child held by this tribe. */
  captive: { name: string; event: number; year: number } | null
  /** Things this tribe did that its seers may bring up. */
  sins: number[]
}

export interface Intervention {
  year: number
  power: 'smite'
  town: string
}

export interface World {
  seed: string
  rng: Rng
  year: number
  island: Island
  tribes: [Tribe, Tribe]
  towns: Town[]
  events: HistoryEvent[]
  weather: { kind: 'drought' | 'fair'; until: number; event: number | null }
  war: { event: number; year: number; lastRaid: number; raids: number; weariness: Ledger } | null
  lastPeace: { event: number; year: number } | null
  pact: { event: number; year: number; towns: [number, number]; owed: boolean } | null
  /** The year the tribes found each other. */
  met: number | null
  lastDispute: number
  lastPlague: number
  /** Events the seers have not yet explained. */
  unexplained: number[]
  usedNames: Set<string>
}

export const total = (ledger: Ledger): number => ledger.reduce((sum, e) => sum + e.weight, 0)

export function heaviest(ledger: Ledger): number | null {
  let top: Ledger[number] | undefined
  for (const entry of ledger) if (!top || entry.weight > top.weight) top = entry
  return top?.event ?? null
}

export function add(ledger: Ledger, event: number, weight: number): void {
  if (weight > 0) ledger.push({ event, weight })
  // Good news and bad news cancel out, whichever event brought them.
  else for (const entry of ledger) entry.weight *= Math.max(0, 1 + weight / 5)
}

export function decay(ledger: Ledger, rate: number): Ledger {
  return ledger.map((e) => ({ ...e, weight: e.weight * rate })).filter((e) => e.weight > 0.05)
}

export const otherTribe = (w: World, tribe: Tribe): Tribe => w.tribes[tribe.id === 0 ? 1 : 0]
export const livingTowns = (w: World): Town[] => w.towns.filter((t) => !t.gone)
export const townsOf = (w: World, tribe: Tribe): Town[] => livingTowns(w).filter((t) => t.tribe === tribe.id && !t.free)
export const capitalOf = (w: World, tribe: Tribe): Town => w.towns[tribe.capital]!
export const tribeOf = (w: World, town: Town): Tribe => w.tribes[town.tribe]!
export const eventOf = (w: World, id: number): HistoryEvent => w.events[id]!

export const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

export function fill(template: string, vars: Vars): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = vars[name]
    if (value === undefined) throw new Error(`No value for {${name}} in "${template}"`)
    return typeof value === 'number' && value <= 12 ? NUMBERS[value]! : String(value)
  })
}

/** "the famine at Varnby", or just "the famine" for someone in Varnby. */
export function nameOf(event: HistoryEvent, ...seenFrom: (string | number | undefined)[]): string {
  const local = event.vars.town !== undefined && seenFrom.includes(event.vars.town)
  return fill(EVENTS[event.type].ref.replace(/\[(.*?)\]/g, local ? '' : '$1'), event.vars)
}

/** "Skarrow" */
const folk = (tribe: Tribe) => tribe.name.replace(/^the /, '')

/** The latest event of these types that touched the town, within some years. */
export function recent(w: World, town: Town, types: EventType[], years: number): HistoryEvent | undefined {
  return w.events.findLast((e) => e.town === town.id && types.includes(e.type) && w.year - e.year <= years)
}

export function personName(w: World, style: NameStyle, ...key: Key[]): string {
  return freshName(w, style.people, 'person', ...key)
}

export function townName(w: World, style: NameStyle, site: { x: number; y: number }): string {
  return freshName(w, style.towns, 'town', site.x, site.y)
}

function freshName(w: World, parts: { starts: string[]; ends: string[] }, ...key: Key[]): string {
  let name = ''
  for (let attempt = 0; attempt < 40; attempt++) {
    name = w.rng.pick(parts.starts, ...key, 'start', attempt) + w.rng.pick(parts.ends, ...key, 'end', attempt)
    name = name.replace(/(.)\1\1/g, '$1$1')
    if (!w.usedNames.has(name)) break
  }
  w.usedNames.add(name)
  return name
}

export function newRuler(w: World, tribe: { id: number; style: NameStyle }, age: [number, number] = [19, 38]): Ruler {
  return {
    name: personName(w, tribe.style, 'ruler', tribe.id, w.year),
    trait: w.rng.pick(TRAITS, 'trait', tribe.id, w.year),
    born: w.year - w.rng.int(age[0], age[1], 'age', tribe.id, w.year),
    since: w.year,
  }
}

export interface EventInput {
  town?: Town
  tribe?: Tribe
  foe?: Tribe
  causes?: (number | null | undefined)[]
  key?: string
  vars?: Vars
}

/** Writes an event into history and applies the effects listed in its data entry. */
export function record(w: World, type: EventType, input: EventInput): HistoryEvent {
  const { town, tribe, foe } = input
  const event: HistoryEvent = {
    id: w.events.length,
    year: w.year,
    type,
    causes: [...new Set((input.causes ?? []).filter((c) => c != null))],
    town: town?.id ?? null,
    tribe: tribe?.id ?? null,
    vars: {
      ...(town && { town: town.name }),
      ...(tribe && { tribe: tribe.name, tribeFolk: folk(tribe), ruler: tribe.ruler.name }),
      ...(foe && { foe: foe.name, foeFolk: folk(foe), foeRuler: foe.ruler.name }),
      ...input.vars,
    },
  }
  if (input.key) event.key = input.key
  w.events.push(event)

  const effects = EVENTS[type].effects ?? {}
  if (effects.unrest && town) add(town.unrest, event.id, effects.unrest)
  if (effects.unrestAll && tribe) for (const t of townsOf(w, tribe)) add(t.unrest, event.id, effects.unrestAll)
  if (effects.pride && tribe) add(tribe.pride, event.id, effects.pride)
  if (effects.grudge && foe) add(foe.grudge, event.id, effects.grudge)
  if (effects.weariness && w.war) add(w.war.weariness, event.id, effects.weariness)
  return event
}

/** Kills a share of a town and returns how many died. */
export function kill(town: Town, share: number): number {
  const dead = Math.max(1, Math.round(town.pop * share))
  town.pop = Math.max(0, town.pop - dead)
  return dead
}

export function siteScore(island: Island, site: { x: number; y: number }): number {
  return around(island, site.x, site.y, 2).reduce((sum, t) => sum + t.fertile, 0)
}

export function addTown(w: World, site: Tile, tribe: { id: number }, name: string, pop: number, foundedBy: number): Town {
  const town: Town = {
    id: w.towns.length,
    name,
    x: site.x,
    y: site.y,
    river: around(w.island, site.x, site.y, 1).some((t) => t.river),
    capacity: Math.round(120 + siteScore(w.island, site) * 45),
    pop,
    food: pop,
    tribe: tribe.id,
    origin: tribe.id,
    founded: w.year,
    foundedBy,
    walls: null,
    wonder: null,
    free: null,
    hunger: [],
    unrest: [],
    lastFamine: -99,
    boomUntil: 0,
    gone: null,
  }
  w.towns.push(town)
  return town
}

export function createWorld(seed: string): World {
  const rng = new Rng(seed)
  const island = createIsland(rng)
  const styleA = rng.int(0, NAME_STYLES.length - 1, 'style', 0)
  const styleB = (styleA + rng.int(1, NAME_STYLES.length - 1, 'style', 1)) % NAME_STYLES.length
  const temperA = rng.int(0, TEMPERAMENTS.length - 1, 'temper', 0)
  const temperB = (temperA + rng.int(1, TEMPERAMENTS.length - 1, 'temper', 1)) % TEMPERAMENTS.length

  const w: World = {
    seed,
    rng,
    year: 1,
    island,
    tribes: [] as unknown as World['tribes'],
    towns: [],
    events: [],
    weather: { kind: 'fair', until: 0, event: null },
    war: null,
    lastPeace: null,
    pact: null,
    met: null,
    lastDispute: -99,
    lastPlague: -99,
    unexplained: [],
    usedNames: new Set(),
  }
  w.tribes = [makeTribe(w, 0, styleA, temperA), makeTribe(w, 1, styleB, temperB)]
  return w
}

function makeTribe(w: World, id: number, style: number, temper: number): Tribe {
  const names = NAME_STYLES[style]!
  return {
    id,
    name: w.rng.pick(names.tribes, 'tribe', id),
    style: names,
    temperament: TEMPERAMENTS[temper]!,
    capital: id,
    ruler: newRuler(w, { id, style: names }, [22, 34]),
    grudge: [],
    pride: [],
    building: null,
    lastWonder: -99,
    exile: null,
    captive: null,
    sins: [],
  }
}

/** The best shore, and the best shore well away from it. */
export function landingSites(w: World): [Tile, Tile] {
  const shores = w.island.tiles.filter((t) => t.coast)
  const best = (value: (t: Tile) => number) => shores.reduce((a, b) => (value(b) > value(a) ? b : a))
  const first = best((t) => siteScore(w.island, t) + w.rng.roll('shore', t.x, t.y) * 6)
  const second = best((t) => siteScore(w.island, t) * 0.5 + Math.min(24, distance(first, t)))
  return [first, second]
}
