import { ASIDES, type Aside } from '../data/asides.ts'
import { EVENTS, type EventType } from '../data/events.ts'
import type { NameStyle } from '../data/names.ts'
import { ODDITIES, TALES } from '../data/oddities.ts'
import { eventOf, fill, nameOf, NUMBERS, type HistoryEvent, type Vars, type World } from '../sim/world.ts'

export interface Entry {
  event: HistoryEvent
  text: string
  /** The wording that was chosen, so that the event can be told again elsewhere. */
  template: string
  /** A sentence that belongs after it, wherever it is told, or nothing. */
  aside: string
}

export interface Chapter {
  title: string
  from: number
  to: number
  entries: Entry[]
}

/** Capitalises sentences, since tribes and plagues are called "the something". */
const sentences = (text: string) => text.replace(/(^|[.!?] )([a-z])/g, (_, gap: string, c: string) => gap + c.toUpperCase())

const SMALL_WORDS = new Set(['of', 'the', 'at', 'in', 'over', 'on', 'to', 'by', 'from', 'and', 'between'])
const titleCase = (text: string) =>
  text.replace(/\S+/g, (word, at: number) => (at > 0 && SMALL_WORDS.has(word) ? word : word[0]!.toUpperCase() + word.slice(1)))

/** "the famine at Varnby in 212" */
export function lookBack(event: HistoryEvent, now: number, ...seenFrom: (string | number | undefined)[]): string {
  const name = nameOf(event, ...seenFrom)
  const gap = now - event.year
  if (gap === 0) return name
  return gap === 1 ? `${name} the year before` : `${name} in ${event.year === 1 ? 'the first year' : event.year}`
}

/** Which wordings have been used, so the telling can avoid repeating itself. */
class Wordings {
  private readonly used = new Map<string, number>()
  private told = 0
  /** Whether the last one chosen had been used before. */
  again = false

  /** A fresh template if there is one, else the plain one that has gone unused the longest. */
  choose(vivid: string[], plain: string[] | undefined, start: number): string {
    this.told++
    const options = plain && vivid.every((t) => this.used.has(t)) ? plain : vivid
    const rotated = options.map((_, i) => options[(start + i) % options.length]!)
    const stalest = rotated.reduce((a, b) => ((this.used.get(b) ?? 0) < (this.used.get(a) ?? 0) ? b : a))
    this.again = this.used.has(stalest)
    this.used.set(stalest, this.told)
    return stalest
  }
}

/** What one reader has just read. Every list of events that is read on its own needs its own. */
export class Reader {
  private readonly causes = new Map<number, number>()
  private lines = 0

  next(): void {
    this.lines++
  }

  /** True if this cause was named a moment ago, so its year can be left out. */
  justNamed(cause: number): boolean {
    const before = this.causes.get(cause)
    this.causes.set(cause, this.lines)
    return before !== undefined && this.lines - before <= 3
  }
}

/** Somebody of this people whom no event names around that time, so that nobody is mistaken for them. */
function someone(w: World, style: NameStyle, year: number, ...key: (string | number)[]): string {
  const known = new Set(w.events.flatMap((e) => (Math.abs(e.year - year) <= 60 ? Object.values(e.vars) : [])))
  const free = style.people.filter((name) => !known.has(name))
  const names = free.length > 1 ? free : style.people
  return names.reduce((a, b) => (w.rng.roll('someone', ...key, b) > w.rng.roll('someone', ...key, a) ? b : a))
}

/** Who spoke for the town in this prayer. The simulation does not say, since it counts people and does not name them. */
export const askerOf = (w: World, prayer: HistoryEvent): string => someone(w, w.tribes[prayer.tribe!]!.style, prayer.year, 'prayer', prayer.id)

const after = (gap: number, name: string) =>
  gap === 0 ? `soon after ${name}` : gap === 1 ? `the year after ${name}` : `${gap <= 12 ? NUMBERS[gap] : gap} years after ${name}`

/** What an old wrong means to someone depends on whether they were there. */
function grievance(gap: number, name: string): string {
  if (gap < 25) return `had not slept well since ${name}`
  if (gap < 70) return `had grown up on stories of ${name}`
  return `had never met anyone who remembered ${name}, and was all the angrier for it`
}

function chooseWords(w: World, event: HistoryEvent, wordings: Wordings): string {
  const first = event.causes.length > 0 ? eventOf(w, event.causes[0]!) : undefined
  const text: Record<string, string[]> = EVENTS[event.type].text
  const options = (event.key && text[event.key]) || (first ? (text[first.type] ?? text.any) : text.none)
  if (!options) throw new Error(`No words for a ${event.type} caused by ${first?.type ?? 'nothing'}`)

  const kind = event.key && text[event.key] ? event.key : first ? '' : 'none'
  const plain = text[`${kind}:plain`] ?? (event.key === kind ? undefined : text.plain)
  return wordings.choose(options, plain, w.rng.int(0, options.length - 1, 'words', event.year, event.type))
}

/** Fills in a wording for someone who has read what `reader` has. */
export function say(w: World, event: HistoryEvent, template: string, reader: Reader): string {
  reader.next()
  const [first, second] = event.causes.map((id) => eventOf(w, id))
  const uses = (slot: string) => template.includes(`{${slot}}`)
  // Only for what the wording really says, or the reader would count as told.
  const mention = (cause: HistoryEvent) =>
    reader.justNamed(cause.id) ? nameOf(cause, event.vars.town, event.vars.from) : lookBack(cause, event.year, event.vars.town, event.vars.from)
  const gap = first ? event.year - first.year : 0
  const name = first && nameOf(first, event.vars.town, event.vars.from)
  const prayer = event.type === 'prayer' ? event : first?.type === 'prayer' ? first : undefined
  const wallCause = second?.type === 'walls' ? eventOf(w, second.causes[0]!) : undefined
  return sentences(
    fill(template, {
      ...event.vars,
      ...(prayer && uses('asker') && { asker: askerOf(w, prayer) }),
      ...(first && uses('cause') && { cause: mention(first) }),
      ...(first && { what: name!, since: gap, after: after(gap, name!), memory: grievance(gap, name!) }),
      ...(second && uses('sin') && { sin: mention(second) }),
      ...(wallCause && uses('wallcause') && { wallcause: mention(wallCause) }),
    }),
  ).replace(/\bone (year|people)s?\b/gi, (match, noun: string) => `${match.slice(0, 3)} ${noun === 'people' ? 'person' : 'year'}`)
}

/** One event on its own, for someone who has read nothing else. */
export const tellEvent = (w: World, event: HistoryEvent): string => say(w, event, chooseWords(w, event, new Wordings()), new Reader())

/** Events a ruler decides. Their reader needs to have met the ruler. */
const DECISIONS: ReadonlySet<EventType> = new Set<EventType>(['feud', 'peace', 'depose', 'debt'])

/** Background events stay only if something worth telling came of them. */
export function worthTelling(w: World): HistoryEvent[] {
  const kept = new Set<number>()
  // Readers met the first leaders at the landing, so they hear how those ended.
  const founders = new Set(w.tribes.map((t) => w.events.find((e) => e.type === 'ruler' && e.tribe === t.id)?.id))
  for (const event of w.events.toReversed()) {
    const struckDown = event.type === 'ruler' && event.causes.length > 0
    if (EVENTS[event.type].weight < 2 && !kept.has(event.id) && !struckDown && !founders.has(event.id)) continue
    kept.add(event.id)
    for (const cause of event.causes) kept.add(cause)
    if (DECISIONS.has(event.type)) {
      const ruler = event.vars.old ?? event.vars.ruler
      const crowned = w.events.findLast((e) => e.type === 'ruler' && e.vars.ruler === ruler && e.id <= event.id)
      if (crowned) kept.add(crowned.id)
    }
  }
  return w.events.filter((e) => kept.has(e.id))
}

const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']

/** What there is to say about an event because of what came before it, the most telling first. */
function asidesFor(w: World, event: HistoryEvent): { fits: Aside[]; vars: Vars } {
  const { type, town } = event
  const everywhere = type === 'feud' || type === 'ruler'
  const before = w.events.filter((e) => e.id < event.id && e.type === type && (everywhere ? type === 'feud' || e.tribe === event.tribe : e.town === town))
  const peace = type === 'feud' ? w.events.findLast((e) => e.id < event.id && e.type === 'peace') : undefined
  const last = peace ?? before.at(-1)
  const count = before.length + 1
  const since = last ? event.year - last.year : 0
  const age = town === null ? 0 : event.year - w.towns[town]!.founded
  const reign = Number(event.vars.reign ?? NaN)
  const fits: [Aside, boolean][] = [
    ['raidSoon', type === 'raid' && count > 1 && since > 1 && since <= 5],
    ['raidAgain', type === 'raid' && count >= 3],
    ['raidFirst', type === 'raid' && count === 1 && age >= 40],
    ['famineAgain', type === 'famine' && count >= 3],
    ['famineFirst', type === 'famine' && count === 1 && age >= 60],
    ['plagueAgain', type === 'plague' && count >= 3],
    ['floodAgain', type === 'flood' && count >= 3],
    ['warSoon', peace !== undefined && since > 1 && since <= 6],
    ['warLate', peace !== undefined && since >= 40],
    ['warAgain', type === 'feud' && count >= 3],
    ['rulerLong', type === 'ruler' && reign >= 40],
    ['rulerShort', type === 'ruler' && reign <= 4],
    ['settleMany', type === 'settle' && before.length === 0 && w.events.filter((e) => e.type === 'settle' && e.tribe === event.tribe && e.id <= event.id).length === 6],
    ['repelledAgain', type === 'repelled' && count >= 3],
    ['disputeAgain', type === 'dispute' && count >= 3],
  ]
  return {
    fits: fits.flatMap(([aside, fit]) => (fit ? aside : [])),
    // Floods are counted out loud, the others are put in order.
    vars: { ...event.vars, since, age, nth: type === 'flood' ? count : (NTH[count] ?? `${count}th`) },
  }
}

/** Years without news are quiet from this many on. */
const QUIET = 8
/** Parts of one tale are at least this far apart. */
const LATER = 20

/** Small things to fill the quiet years, as if they were events. They are not in the world, and nothing can come of them. */
function oddities(w: World, events: HistoryEvent[]): Entry[] {
  const shuffled = <T,>(items: T[], what: string) => items.toSorted((a, b) => w.rng.roll(what, items.indexOf(a)) - w.rng.roll(what, items.indexOf(b)))
  // Every third one is the beginning of a tale.
  const tales = shuffled(TALES, 'tale')
  const queue = shuffled(ODDITIES, 'oddity').flatMap((one, i) => (i % 3 === 1 && tales.length > 0 ? [tales.pop()!, [one]] : [[one]]))
  const going: { parts: typeof ODDITIES; year: number; town: number; who: string; other: string }[] = []
  const found: Entry[] = []

  const years = [...events.map((e) => e.year), w.year]
  for (const [i, from] of years.entries()) {
    const gap = (years[i + 1] ?? from) - from
    if (gap < QUIET) continue
    const year = from + (gap >> 1)
    const towns = w.towns.filter((t) => t.founded < from && (!t.gone || t.gone.year > year))
    let one = going.find((g) => g.parts.length > 0 && year - g.year >= LATER && towns.some((t) => t.id === g.town))
    if (!one) {
      const parts = queue.shift()
      if (!parts || towns.length === 0) continue
      const town = towns.reduce((a, b) => (w.rng.roll('odd town', year, b.id) > w.rng.roll('odd town', year, a.id) ? b : a))
      const { style } = w.tribes[town.origin]!
      const who = someone(w, style, year, 'who', year)
      const other = someone(w, { ...style, people: style.people.filter((name) => name !== who) }, year, 'other', year)
      one = { parts: [...parts], year, town: town.id, who, other }
      going.push(one)
    }
    const { odd, text: template } = one.parts.shift()!
    const town = w.towns[one.town]!
    const event: HistoryEvent = {
      id: -1 - found.length,
      year,
      type: 'oddity',
      causes: [],
      town: town.id,
      tribe: town.origin,
      vars: { town: town.name, who: one.who, other: one.other, since: year - one.year, odd },
    }
    one.year = year
    found.push({ event, template, aside: '', text: say(w, event, template, new Reader()) })
  }
  return found
}

const SHORTEST_CHAPTER = 40
const LONGEST_CHAPTER = 110

/** Each chapter opens on the next great event, or failing that on the deadliest small one. */
export function tell(w: World): Chapter[] {
  const wordings = new Wordings()
  const reader = new Reader()
  const events = worthTelling(w)
  const titles = new Set(['The Landing'])
  const chapters: Chapter[] = [{ title: 'The Landing', from: 1, to: w.year, entries: [] }]
  const titleOf = (event: HistoryEvent) => {
    const template = EVENTS[event.type].chapter
    return template && titleCase(fill(template, event.vars))
  }
  const nextOpening = (from: number): HistoryEvent | undefined => {
    const open = events.filter((e) => {
      const title = titleOf(e)
      return title && !titles.has(title) && e.year >= from + SHORTEST_CHAPTER && e.year <= w.year - 20
    })
    const soon = open.filter((e) => e.year <= from + LONGEST_CHAPTER)
    const deadliest = soon.toSorted((a, b) => Number(b.vars.dead ?? 0) - Number(a.vars.dead ?? 0))[0]
    return soon.find((e) => EVENTS[e.type].weight === 3) ?? deadliest ?? open[0]
  }

  const asides = new Set<string>()
  /** After a wording that has been used before, or now and then. */
  const asideTo = (event: HistoryEvent, text: string, again: boolean): string => {
    if (text.length > 190 || (!again && w.rng.roll('aside', event.year, event.type) > 0.35)) return ''
    const { fits, vars } = asidesFor(w, event)
    const words = fits.flatMap((aside) => ASIDES[aside] as string[]).find((each) => !asides.has(each))
    if (!words) return ''
    asides.add(words)
    return ` ${sentences(fill(words, vars))}`
  }

  const quiet = oddities(w, events)
  let opening = nextOpening(1)
  for (const event of events) {
    while (quiet.length > 0 && quiet[0]!.event.year < event.year) chapters.at(-1)!.entries.push(quiet.shift()!)
    if (event === opening) {
      const title = titleOf(event)!
      titles.add(title)
      chapters.at(-1)!.to = event.year - 1
      chapters.push({ title, from: event.year, to: w.year, entries: [] })
      opening = nextOpening(event.year)
    }
    const template = chooseWords(w, event, wordings)
    const text = say(w, event, template, reader)
    const aside = asideTo(event, text, wordings.again)
    chapters.at(-1)!.entries.push({ event, template, aside, text: text + aside })
  }
  chapters.at(-1)!.entries.push(...quiet)
  return chapters
}

/** These events and everything that followed from them, by the causes people gave. */
export function consequences(w: World, ...roots: number[]): Set<number> {
  const found = new Set(roots)
  for (const event of w.events) if (event.causes.some((c) => found.has(c))) found.add(event.id)
  return found
}

/** The longest chain of first causes that ends in a big event. With `from`, only a chain that one of these began, if there is one. */
export function longestThread(w: World, from?: Set<number>): HistoryEvent[] {
  /** 0 for what is not in such a chain. */
  const depth: number[] = []
  for (const e of w.events) {
    if (e.causes.length === 0) depth[e.id] = !from || from.has(e.id) ? 1 : 0
    else depth[e.id] = depth[e.causes[0]!]! && depth[e.causes[0]!]! + 1
  }
  const ends = w.events.filter((e) => EVENTS[e.type].weight >= 2 && depth[e.id]! > 0)
  if (ends.length === 0) return []
  const last = ends.reduce((a, b) => (depth[b.id]! >= depth[a.id]! ? b : a))
  const thread = [last]
  while (thread[0]!.causes.length > 0) thread.unshift(eventOf(w, thread[0]!.causes[0]!))
  return thread
}
