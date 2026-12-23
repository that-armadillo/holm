import { EVENTS, type EventType } from '../data/events.ts'
import { eventOf, fill, nameOf, NUMBERS, type HistoryEvent, type World } from '../sim/world.ts'

export interface Entry {
  event: HistoryEvent
  text: string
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

/** What the reader has been told so far, so the telling can avoid repeating itself. */
class Memory {
  private readonly templates = new Map<string, number>()
  private readonly causes = new Map<number, number>()
  private told = 0

  /** A fresh template if there is one, else the plain one that has gone unused the longest. */
  choose(vivid: string[], plain: string[] | undefined, start: number): string {
    this.told++
    const options = plain && vivid.every((t) => this.templates.has(t)) ? plain : vivid
    const rotated = options.map((_, i) => options[(start + i) % options.length]!)
    const stalest = rotated.reduce((a, b) => ((this.templates.get(b) ?? 0) < (this.templates.get(a) ?? 0) ? b : a))
    this.templates.set(stalest, this.told)
    return stalest
  }

  /** True if this cause was named a moment ago, so its year can be left out. */
  justNamed(cause: number): boolean {
    const before = this.causes.get(cause)
    this.causes.set(cause, this.told)
    return before !== undefined && this.told - before <= 3
  }
}

const after = (gap: number, name: string) =>
  gap === 0 ? `soon after ${name}` : gap === 1 ? `the year after ${name}` : `${gap <= 12 ? NUMBERS[gap] : gap} years after ${name}`

/** What an old wrong means to someone depends on whether they were there. */
function grievance(gap: number, name: string): string {
  if (gap < 25) return `had not slept well since ${name}`
  if (gap < 70) return `had grown up on stories of ${name}`
  return `had never met anyone who remembered ${name}, and was all the angrier for it`
}

export function tellEvent(w: World, event: HistoryEvent, memory = new Memory()): string {
  const [first, second] = event.causes.map((id) => eventOf(w, id))
  const text: Record<string, string[]> = EVENTS[event.type].text
  const options = (event.key && text[event.key]) || (first ? (text[first.type] ?? text.any) : text.none)
  if (!options) throw new Error(`No words for a ${event.type} caused by ${first?.type ?? 'nothing'}`)

  const kind = event.key && text[event.key] ? event.key : first ? '' : 'none'
  const plain = text[`${kind}:plain`] ?? (event.key === kind ? undefined : text.plain)
  const template = memory.choose(options, plain, w.rng.int(0, options.length - 1, 'words', event.year, event.type))
  const mention = (cause: HistoryEvent) =>
    memory.justNamed(cause.id) ? nameOf(cause, event.vars.town, event.vars.from) : lookBack(cause, event.year, event.vars.town, event.vars.from)
  const gap = first ? event.year - first.year : 0
  const name = first && nameOf(first, event.vars.town, event.vars.from)
  const wallCause = second?.type === 'walls' ? eventOf(w, second.causes[0]!) : undefined
  return sentences(
    fill(template, {
      ...event.vars,
      ...(first && { cause: mention(first), what: name!, since: gap, after: after(gap, name!), memory: grievance(gap, name!) }),
      ...(second && { sin: mention(second) }),
      ...(wallCause && { wallcause: mention(wallCause) }),
    }),
  ).replace(/\bone (year|people)s?\b/gi, (match, noun: string) => `${match.slice(0, 3)} ${noun === 'people' ? 'person' : 'year'}`)
}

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
      const crowned = w.events.find((e) => e.type === 'ruler' && e.vars.ruler === ruler)
      if (crowned) kept.add(crowned.id)
    }
  }
  return w.events.filter((e) => kept.has(e.id))
}

const SHORTEST_CHAPTER = 40
const LONGEST_CHAPTER = 110

/** Each chapter opens on the next great event, or failing that on the deadliest small one. */
export function tell(w: World): Chapter[] {
  const memory = new Memory()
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

  let opening = nextOpening(1)
  for (const event of events) {
    if (event === opening) {
      const title = titleOf(event)!
      titles.add(title)
      chapters.at(-1)!.to = event.year - 1
      chapters.push({ title, from: event.year, to: w.year, entries: [] })
      opening = nextOpening(event.year)
    }
    chapters.at(-1)!.entries.push({ event, text: tellEvent(w, event, memory) })
  }
  return chapters
}

/** Everything that followed from an event, by the causes people gave. */
export function consequences(w: World, root: number): Set<number> {
  const found = new Set([root])
  for (const event of w.events) if (event.causes.some((c) => found.has(c))) found.add(event.id)
  return found
}

/** The longest chain of first causes that ends in a big event. */
export function longestThread(w: World): HistoryEvent[] {
  const depth: number[] = []
  for (const e of w.events) depth[e.id] = e.causes.length > 0 ? depth[e.causes[0]!]! + 1 : 1
  const ends = w.events.filter((e) => EVENTS[e.type].weight >= 2)
  const last = ends.reduce((a, b) => (depth[b.id]! >= depth[a.id]! ? b : a))
  const thread = [last]
  while (thread[0]!.causes.length > 0) thread.unshift(eventOf(w, thread[0]!.causes[0]!))
  return thread
}
