/**
 * One household and everyone who comes after it. The simulation counts people
 * and does not name them, so this reads its events and works out what each of
 * them did to a few of those people. It never changes the history. Every roll
 * has its own key, so an act only changes the lives that it reaches.
 */
import { BEGINNING, BORN, DIED, LAST, LOST, MOVED, SEEN, SPARED, TRADES, VISITED, type Lines } from '../data/family.ts'
import { eventOf, fill, nameOf, type HistoryEvent, type Vars } from '../sim/world.ts'
import { HOUSES, type Kin } from './acts.ts'
import type { History, TownView } from './history.ts'

export interface Person {
  id: string
  name: string
  born: number
  /** Where they have lived, by town id, the latest last. */
  homes: { since: number; town: number }[]
  died: number | null
}

export interface FamilyLine {
  year: number
  text: string
  event: HistoryEvent | null
  /** The same in a few words, if it is worth interrupting someone for. */
  headline: string | null
}

export interface Family {
  kin: Kin
  founder: string
  /** "beekeepers" */
  trade: string
  /** The town they began in. */
  home: string
  people: Person[]
  lines: FamilyLine[]
}

/** After how many years a town has new households to pick from. */
export const GENERATION = 30
/** The family stops growing here, or nobody could keep them apart. */
const CROWD = 8

const lives = (p: Person, year: number) => p.born <= year && (p.died === null || p.died > year)
export const livingIn = (family: Family, year: number): Person[] => family.people.filter((p) => lives(p, year))
export const homeOf = (p: Person, year: number): number => p.homes.findLast((h) => h.since <= year)!.town

/** "Erik, Freya and Liv" */
export function listed(names: string[]): string {
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!
}

/** Someone's chance to die of age or bad luck within a year. */
function frailty(age: number): number {
  if (age < 2) return 0.035
  if (age < 16) return 0.004
  if (age < 45) return 0.004
  return age < 60 ? 0.018 : 0.03 + (age - 60) * 0.009
}

/** How much likelier than others someone of this age is to die in an event. */
function exposed(type: HistoryEvent['type'], age: number): number {
  if (type === 'repelled') return age >= 16 && age <= 50 ? 2 : 0
  if (type === 'plague' || type === 'famine') return age < 6 || age > 55 ? 1.3 : 0.75
  return 1
}

/** The families of a town that can be followed from this year on. */
export function householdsOf(history: History, at: { x: number; y: number }, year: number): Family[] {
  const town = history.snapshots[year - 1]!.towns.find((t) => t.x === at.x && t.y === at.y)
  if (!town || town.goneSince !== null) return []
  const since = town.founded + Math.floor((year - town.founded) / GENERATION) * GENERATION
  return Array.from({ length: HOUSES }, (_, house) => familyOf(history, { year: since, x: at.x, y: at.y, house })).filter(
    (family): family is Family => family !== null && livingIn(family, year).length > 0,
  )
}

/** Null if in this history nobody lived there then. */
export function familyOf({ world: w, snapshots }: History, kin: Kin): Family | null {
  const start = snapshots[kin.year - 1]?.towns.find((t) => t.x === kin.x && t.y === kin.y)
  if (!start || start.goneSince !== null) return null
  const { style } = w.tribes[start.tribe]!
  const key = ['kin', kin.year, kin.x, kin.y, kin.house]
  const roll = (...more: (string | number)[]) => w.rng.roll(...key, ...more)
  const pick = <T,>(items: T[], ...more: (string | number)[]): T => items[Math.floor(roll(...more) * items.length)]!

  const people: Person[] = []
  const lines: FamilyLine[] = []
  const told = new Map<string, number>()
  const townOf = (id: number) => w.towns[id]!

  function tell(year: number, { plain, once = [] }: Lines, vars: Vars, event: HistoryEvent | null = null, headline: string | null = null): void {
    // Not all of the good lines at once, or the later years would have none.
    const fresh = roll('words', year, lines.length) < 0.6 ? once.filter((t) => !told.has(t)) : []
    // The one that has gone unused the longest.
    const template = (fresh.length > 0 ? fresh : plain).reduce((a, b) => ((told.get(b) ?? 0) < (told.get(a) ?? 0) ? b : a))
    told.set(template, lines.length + 1)
    const text = fill(template, { ...event?.vars, ...(event && { event: nameOf(event, vars.town) }), ...vars })
    lines.push({ year, event, headline, text: `${text[0]!.toUpperCase()}${text.slice(1)}`.replace(/\bone years\b/g, 'one year') })
  }

  function welcome(id: string, born: number, town: number): Person {
    // Children are not named after anyone the reader still remembers.
    const taken = new Set(people.slice(-14).map((p) => p.name))
    // Families in one town begin with different names, so that they can be told apart.
    const free = style.people.filter((n, i) => !taken.has(n) && (born > kin.year || i % HOUSES === kin.house))
    const name = free.reduce((a, b) => (roll('name', id, b) > roll('name', id, a) ? b : a))
    const person: Person = { id, name, born, homes: [{ since: born, town }], died: null }
    people.push(person)
    return person
  }

  const parents = ['a', 'b'].map((id) => welcome(id, kin.year - 23 - Math.floor(roll('age', id) * 9), start.id))
  const first = Array.from({ length: 2 + Math.floor(roll('children') * 2) }, (_, i) => welcome(`a${i}`, kin.year - 1 - i * 2 - Math.floor(roll('age', i) * 2), start.id))
  const trade = pick(TRADES, 'trade')
  const founder = parents[0]!.name
  tell(kin.year, BEGINNING, { town: start.name, parents: listed(parents.map((p) => p.name)), trade: trade.story, children: listed(first.map((p) => p.name)) })

  /** The living, by the town they are in. */
  const at = (town: number, year: number) => people.filter((p) => p.died === null && p.born <= year && p.homes.at(-1)!.town === town)
  const eldest = (some: Person[]) => some.reduce((a, b) => (b.born < a.born ? b : a)).name

  /** Which towns an event did its harm in, as they were the year before. */
  function struck(e: HistoryEvent): TownView[] {
    const before = snapshots[e.year - 2]!.towns.filter((t) => t.goneSince === null)
    if (e.type === 'repelled') return before.filter((t) => t.name === e.vars.from)
    const drowned = w.events.filter((o) => o.type === 'abandon' && o.causes[0] === e.id).map((o) => o.town)
    const named = e.vars.places === undefined ? [] : String(e.vars.places).split(/, | and /)
    return before.filter((t) => t.id === e.town || drowned.includes(t.id) || named.includes(t.name))
  }

  function harm(e: HistoryEvent): void {
    const towns = struck(e)
    const share = Math.min(0.9, Number(e.vars.dead ?? 0) / Math.max(1, towns.reduce((sum, t) => sum + t.pop, 0)))
    for (const town of towns) {
      const here = at(town.id, e.year)
      if (here.length === 0) continue
      const dead = here.filter((p) => roll('fate', p.id, e.type, e.year) < share * exposed(e.type, e.year - p.born))
      for (const p of dead) p.died = e.year
      const vars = { town: town.name, eldest: eldest(here) }
      if (dead.length > 0) tell(e.year, LOST[e.type]!, { ...vars, dead: listed(dead.map((p) => p.name)) }, e, `${listed(dead.map((p) => p.name))} died in ${nameOf(e)}`)
      // Whoever marched and came home does not talk about it.
      else if (e.type !== 'repelled') tell(e.year, SPARED[e.type]!, vars, e)
    }
  }

  function move(e: HistoryEvent, who: Person[], from: string, to: number, words: Lines): void {
    if (who.length === 0) return
    for (const p of who) p.homes.push({ since: e.year, town: to })
    const reason = e.causes.length > 0 ? nameOf(eventOf(w, e.causes[0]!), from) : ''
    const names = listed(who.map((p) => p.name))
    tell(e.year, words, { who: names, from, town: townOf(to).name, reason }, e, `${names} moved to ${townOf(to).name}`)
  }

  function live(e: HistoryEvent): void {
    const byName = (name: unknown) => snapshots[e.year - 1]!.towns.find((t) => t.name === name)
    switch (e.type) {
      case 'settle': {
        const from = byName(e.vars.from)
        // One of the young ones, and the children of that one.
        const goes = from && at(from.id, e.year).find((p) => e.year - p.born >= 17 && e.year - p.born <= 36 && roll('leaves', p.id, e.year) < 0.3)
        if (goes) move(e, at(from.id, e.year).filter((p) => p === goes || (p.id.startsWith(goes.id) && e.year - p.born < 17)), from.name, e.town!, MOVED.settle)
        return
      }
      case 'migrate': {
        const from = byName(e.vars.from)
        if (from && roll('leave', from.x, from.y, e.year) < 0.35) move(e, at(from.id, e.year), from.name, e.town!, MOVED.migrate)
        return
      }
      case 'abandon': {
        const to = byName(e.vars.to)
        if (to) move(e, at(e.town!, e.year), townOf(e.town!).name, to.id, MOVED.abandon)
        return
      }
    }
    if (e.type === 'repelled') {
      const here = at(e.town!, e.year)
      if (here.length > 0) tell(e.year, SPARED.repelled!, { town: townOf(e.town!).name, eldest: eldest(here) }, e)
    }
    if (LOST[e.type]) {
      harm(e)
      return
    }
    const words = e.type === 'stranger' ? VISITED[e.key!] : SEEN[e.type]
    if (!words) return
    const everywhere = e.type === 'feud' || e.type === 'peace'
    const rained = e.type === 'rain' ? struck(e).map((t) => t.id) : [e.town]
    const here = people.filter((p) => p.died === null && (everywhere || rained.includes(p.homes.at(-1)!.town)))
    // The second rain is told as the flood it becomes.
    if (here.length === 0 || (e.type === 'rain' && e.key === 'again')) return
    const oldest = here.reduce((a, b) => (b.born < a.born ? b : a))
    tell(e.year, words, { town: townOf(oldest.homes.at(-1)!.town).name, eldest: oldest.name }, e)
  }

  function age(p: Person, year: number): void {
    const years = year - p.born
    if (roll('dies', p.id, year) >= frailty(years)) return
    p.died = year
    const parent = people.find((o) => o.id === p.id.slice(0, -1))?.name ?? founder
    const words = years < 2 ? DIED.infant : years < 14 ? DIED.child : years < 48 ? DIED.young : DIED.old
    tell(year, words, { name: p.name, age: years, parent, town: townOf(p.homes.at(-1)!.town).name })
  }

  function bear(p: Person, year: number): void {
    const years = year - p.born
    const children = people.filter((o) => o.id.length === p.id.length + 1 && o.id.startsWith(p.id))
    const living = people.filter((o) => o.died === null).length
    // The first two have theirs already.
    if (p.id === 'b' || years < 20 || years > 40 || children.length >= 6 || living >= CROWD || children.some((o) => year - o.born < 2)) return
    if (roll('bears', p.id, year) >= (living < 5 ? 0.24 : 0.12)) return
    const town = p.homes.at(-1)!.town
    const child = welcome(`${p.id}${children.length}`, year, town)
    tell(year, BORN, { name: child.name, parent: p.name, town: townOf(town).name })
  }

  for (let year = kin.year + 1; year <= snapshots.length; year++) {
    for (const e of w.events) if (e.year === year) live(e)
    for (const p of people.filter((o) => o.died === null)) age(p, year)
    for (const p of people.filter((o) => o.died === null)) bear(p, year)
    if (people.every((p) => p.died !== null)) {
      tell(year, LAST, { founder }, null, `The family of ${founder} died out`)
      break
    }
  }
  return { kin, founder, trade: trade.are, home: start.name, people, lines }
}
