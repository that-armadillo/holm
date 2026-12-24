import { NAME_STYLES } from '../data/names.ts'
import { POWERS, type Power } from '../data/powers.ts'
import { PRAYERS } from '../data/prayers.ts'
import { askerOf } from '../chronicle/tell.ts'
import { HEIGHT, tileAt, WIDTH } from '../sim/island.ts'
import { RULES, YEARS } from '../sim/simulate.ts'
import { fill, nameOf, NUMBERS, type Intervention, type Prayer } from '../sim/world.ts'
import { readActs, readCode, writeActs, writeCode } from './acts.ts'
import { bookOf } from './book.ts'
import { ART_H, ART_W, inside } from './bottle.ts'
import { clamp, MAX_ZOOM, project, unproject, WHOLE, zoomAt, type Camera } from './camera.ts'
import { Painter, CLOSE_FROM, SKETCH_H, SKETCH_W } from './draw.ts'
import { familyOf, GENERATION, homeOf, householdsOf, listed, livingIn, type Family, type FamilyLine } from './family.ts'
import { askedIn, createHistory, namesOf, type Line, type MythView, type Place, type Snapshot } from './history.ts'
import { leadsTo, loadShelf, shelve, storeShelf } from './shelf.ts'
import { FINE, ROOFS } from './sprites.ts'
import { BORDER, POWER_WEAVES } from './motifs.ts'
import { TAPESTRY_W, weaveMyth } from './tapestry.ts'
import { centre, tileOf } from './terrain.ts'
import { draw, plain, weaveYears, woven, wovenUpTo, YEARS_TALL, type YearCloth } from './weave.ts'

/** How many headlines go by under the powers. */
const PASSING = 1
/** For how many years the map names a town after something happened there. */
const NEWS = 3
/** How old a headline can be, in years. */
const STALE = 15
/** A year with news in it goes by this much more slowly, unless they go by fast. */
const NEWSY = 0.45
/** The middle one of the speeds, in years a second. */
const STEADY = 4
/** How fast the years go by while something big happens, in years a second, and for how many years. */
const EASED = 1.25
const HELD = 2

function find<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector)
  if (!found) throw new Error(`Nothing matches ${selector}`)
  return found
}

function make(tag: string, className = '', text = ''): HTMLElement {
  const element = document.createElement(tag)
  element.className = className
  element.textContent = text
  return element
}

const plainButton = (text: string, onClick: () => void): HTMLButtonElement => {
  const button = make('button', '', text) as HTMLButtonElement
  button.type = 'button'
  button.addEventListener('click', onClick)
  return button
}

const asked = readCode(location.search)
const seed = asked?.seed ?? 'holm'
/** In the order they were done, which need not be the order of their years. */
let acts = asked?.acts ?? readActs(new URLSearchParams(location.search).get('acts'))
let history = createHistory(seed, acts)
/** Which family is followed, and what became of it. Null if they never lived in this history. */
let kin = asked?.kin
let family: Family | null = kin ? familyOf(history, kin) : null
const painter = new Painter(history)
const screen = find<HTMLCanvasElement>('#bottle canvas')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
/** One column: the map on the first screen, what there is to read under it. */
const narrow = matchMedia('(max-width: 820px)')

const bottle = find('#bottle')
const scrub = find<HTMLInputElement>('#scrub')
const playButton = find('#play')
const zoomIn = find<HTMLButtonElement>('#in')
const zoomOut = find<HTMLButtonElement>('#out')
const story = find('#story')

let year = 1
/** The furthest year seen. What comes after it is nobody's business yet. */
let reached = 1
let playing = false
let dragging = false
let open: Place | null = null
/** The place that has a ring around it on the map. */
let marked: Place | null = null
/** The power that the next pick on the island will use. */
let aiming: Power | null = null
/** Moves water, fire and people, also while the years stand still. */
let seconds = 0
let camera = WHOLE
let goal = WHOLE

const snapshotOf = (y: number): Snapshot => history.snapshots[y - 1]!
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1)

/* Things that stay the same for the whole history */

const names = namesOf(history.world)
const NAMES = new RegExp(`\\b(${[...names.keys()].join('|')})\\b`)

/** Every name wears the colour of its people. Towns also look like their signs on the map, so that nobody takes them for a person. */
function coloured(text: string): (Node | string)[] {
  // Splitting by a group keeps what matched, at the odd places.
  return text.split(NAMES).map((part, i) => {
    if (i % 2 === 0) return part
    const { people, town } = names.get(part)!
    return make('span', `people${people}${town ? ' town' : ''}`, part)
  })
}

function entry({ year, event, text }: { year?: number; event: Line['event'] | null; text: string }): HTMLElement {
  const touched = event !== null && history.touched.has(event.id)
  const item = make('li', touched ? 'touched' : '')
  const words = make('span')
  words.append(...coloured(text))
  if (touched) words.append(make('i', 'unseen', ' (your doing)'))
  item.append(make('b', '', String(year ?? event!.year)), words)
  return item
}

const warning = find('#warning')
if (asked && asked.rules !== RULES) {
  const [age, advice] = asked.rules < RULES ? ['an older', ''] : ['a newer', ' Reloading the page may help.']
  warning.textContent = `This world comes from ${age} version of Holm. The same things are done to it, but its history may go another way here.${advice}`
  warning.hidden = false
}

find<HTMLInputElement>('#seed').value = seed
find('#name').textContent = seed
find<HTMLInputElement>('#rules').value = String(RULES)
document.title = `Holm, grown from ${seed}`
scrub.max = String(YEARS)

/* Things that change when the god does something */

let lately: { line: Line; item: HTMLElement }[] = []
let headings: { from: number; item: HTMLElement }[] = []
/** The years in which there is something to read. */
let newsy = new Set<number>()
let buttons: { place: Place; button: HTMLButtonElement; plea: HTMLElement }[] = []
/** The timeline. It is woven once, and then shown as far as the years have been seen. */
let years: YearCloth
const cloth = find<HTMLCanvasElement>('#cloth')

function showHistory(): void {
  lately = history.lines.map((line) => ({ line, item: entry(line) }))
  newsy = new Set(history.lines.map(({ event }) => event.year))
  headings = history.chapters.map(({ title, from }) => ({ from, item: make('li', 'heading', title) }))
  // The latest first, each chapter under its title.
  const chapters = headings.map(({ from, item }, i) => {
    const to = headings[i + 1]?.from ?? Infinity
    return [item, ...lately.filter(({ line }) => line.event.year >= from && line.event.year < to).map((each) => each.item).toReversed()]
  })
  find('#news ol').replaceChildren(...chapters.toReversed().flat())

  buttons = history.places.map((place) => {
    const button = make('button', 'place') as HTMLButtonElement
    button.type = 'button'
    const tag = make('span', 'tag', place.name)
    const plea = make('small')
    tag.append(plea)
    button.append(tag)
    button.addEventListener('click', (e) => {
      // From close by a finger can be more exact than a whole town.
      if (aiming && e.detail > 0 && camera.zoom >= CLOSE_FROM) return
      e.stopPropagation()
      if (aiming) act(place)
      else openStory(place)
    })
    return { place, button, plea }
  })
  find('#places').replaceChildren(...buttons.map(({ button }) => button))

  weave()
}

/** As many stitches as fit beside each other, each of them whole pixels wide. */
function weave(): void {
  const stitch = cloth.clientHeight / YEARS_TALL
  years = weaveYears(history, Math.max(60, Math.round(cloth.clientWidth / stitch)))
  showYears()
}

/** Nothing on the timeline tells what is still to come, not even how long a war will last. */
function showYears(): void {
  draw(cloth, wovenUpTo(years, reached), Math.ceil((cloth.clientHeight / YEARS_TALL) * devicePixelRatio), '#41445a')
}

/* The god */

function say(text: string): void {
  find('#word').replaceChildren(...coloured(text))
}

function powerButton(power: Power): HTMLButtonElement {
  const { name, cost } = POWERS[power]
  const button = plainButton('', () => aim(aiming === power ? null : power))
  button.append(woven(POWER_WEAVES[power].map((row) => [...row]), 9), make('span', '', name), ' ', make('small', '', String(cost)))
  button.setAttribute('aria-label', `${name}, costs ${cost} belief`)
  return button
}
const powers = (Object.keys(POWERS) as Power[]).map((power) => ({ power, button: powerButton(power) }))
find('#powers').append(...powers.map(({ button }) => button))

function aim(power: Power | null): void {
  aiming = power
  if (power) playing = false
  bottle.classList.toggle('aiming', power !== null)
  putAway()
  const waiting = power ? askedIn(history.world, year).filter((p) => PRAYERS[p.kind].by.includes(power)) : []
  const wishes = waiting.map((p) => ` ${history.world.towns[p.town]!.name} asks ${PRAYERS[p.kind].ask}: the gold rings show where.`)
  say(power ? POWERS[power].aim + wishes.join('') : '')
  render()
}

/**
 * Grows the island again with these acts. Everything before `from` stays as it was, and what comes after has not been
 * seen yet. Gives back what to say if that undid something else.
 */
function rewrite(next: Intervention[], from: number): string {
  const { outcomes } = history.world
  const had = new Set(outcomes.filter((o) => o.event !== null).map((o) => o.act))
  acts = next
  history = createHistory(seed, acts)
  family = kin ? familyOf(history, kin) : null
  reached = Math.max(year, Math.min(reached, from - 1))
  painter.follow(history)
  painter.prepare()
  const lost = history.world.outcomes.find((o) => o.event === null && had.has(o.act))
  const undone = lost ? `Your ${lost.act.power} in ${lost.act.year} no longer happens: ${lost.refused === 'belief' ? 'too little belief by then' : 'nothing is there now'}.` : ''

  window.history.replaceState(null, '', `?${onScreen()}`)
  showHistory()
  fillFamily()
  note('')
  showWorlds()
  const again = (place: Place | null) => (place && history.places.find((p) => p.x === place.x && p.y === place.y)) ?? null
  const same = again(open)
  marked = again(marked)
  open = null
  putAway()
  if (same) fillStory(same)
  render()
  return undone
}

/** The year on show is over, so an act belongs to the next one. */
function act(at: { x: number; y: number }): void {
  const power = aiming!
  const done: Intervention = { power, year: year + 1, x: at.x, y: at.y }
  const outcome = createHistory(seed, [...acts, done]).world.outcomes.find((o) => o.act === done)!
  if (outcome.event === null) {
    say(outcome.refused === 'belief' ? 'Too few people believe in you for that.' : POWERS[power].nothing)
    return
  }
  aim(null)
  year++
  owed = 0
  const undone = rewrite([...acts, done], year)
  const answered = history.world.events.filter((e) => e.type === 'answer' && e.causes[1] === outcome.event).map((e) => String(e.vars.town))
  const thanks = answered.length > 0 ? `You answered ${listed(answered)}.` : ''
  // The years go on from the next one, so whatever else this year stops for has to be told now.
  const others = stopsBox.checked ? (history.stops.get(year) ?? []).filter(({ event }) => event.id !== outcome.event) : []
  showCards([{ line: lineOf(outcome.event), hint: [thanks, undone].filter(Boolean).join(' ') }, ...others.map((line) => ({ line }))])
}

find('#undo').addEventListener('click', () => {
  const last = acts.at(-1)
  if (!last) return
  aim(null)
  say(rewrite(acts.slice(0, -1), last.year) || `Your ${last.power} in ${last.year} never happened.`)
})

/* What the years stop for */

/** One thing to read in peace, while the map shows where it is. */
interface Card {
  line: Line
  hint?: string
}

const card = find('#card')
/** The first one is on show. */
let cards: Card[] = []

const lineOf = (event: number): Line => history.lines.find((line) => line.event.id === event)!
const prayerIn = ({ line }: Card): Prayer | undefined => history.world.prayers.find((p) => p.event === line.event.id)
const wishOf = (p: Prayer) => `${askerOf(history.world, history.world.events[p.event]!)} of ${history.world.towns[p.town]!.name} asks ${PRAYERS[p.kind].ask}`

function showCards(next: Card[]): void {
  if (aiming) aim(null)
  playing = false
  cards = next
  say('')
  fillCard()
}

/** Without going on. */
function putAway(): void {
  cards = []
  card.hidden = true
}

function fillCard(): void {
  const { line, hint } = cards[0]!
  const { event, text } = line
  const prayer = prayerIn(cards[0]!)
  const town = history.world.towns.find((t) => t.id === event.town)
  find('#card-title').replaceChildren(make('b', '', `${event.year} `), ...coloured(prayer ? wishOf(prayer) : capital(nameOf(event))))
  find('#card-text').replaceChildren(...coloured(text))
  find('#card-hint').replaceChildren(...coloured(hint ?? (prayer ? howTo(prayer) : '')))
  find('#go-on').textContent = cards.length > 1 ? `Next (${cards.length - 1} more)` : 'Go on'
  const { belief } = snapshotOf(year)
  const answers = prayer && isOpenPrayer(prayer) ? PRAYERS[prayer.kind].by : []
  if (answers.length > 0 && cards.length === 1) find('#go-on').textContent = 'Let them wait'
  find('#card-story').hidden = answers.length > 0
  find('#card-powers').replaceChildren(
    ...answers.map((power) => {
      const button = powerButton(power)
      button.disabled = belief < POWERS[power].cost
      return button
    }),
  )
  card.hidden = false
  mark((town && history.places.find((p) => p.x === town.x && p.y === town.y)) ?? null)
  render()
  if (narrow.matches && bottle.getBoundingClientRect().top < 0) toMap()
  find('#go-on').focus({ preventScroll: true })
}

const isOpenPrayer = (p: Prayer) => askedIn(history.world, year).includes(p)

/** How a prayer can be answered, and whether there is belief enough for it. */
function howTo(p: Prayer): string {
  const { how, by } = PRAYERS[p.kind]
  const { belief } = snapshotOf(year)
  if (!isOpenPrayer(p)) return ''
  const words = fill(how, { town: history.world.towns[p.town]!.name, foe: history.world.tribes[p.tribe === 0 ? 1 : 0].name, until: String(p.until) })
  const cheapest = by.reduce((a, b) => (POWERS[b].cost < POWERS[a].cost ? b : a))
  return belief >= POWERS[cheapest].cost ? words : `${words} ${POWERS[cheapest].name} costs ${POWERS[cheapest].cost} belief, and you have ${Math.floor(belief)}.`
}

/** The towns where a prayer can be answered. */
function wantedBy(p: Prayer, now: Snapshot): number[] {
  if (p.kind !== 'revenge') return [p.town]
  return now.towns.filter((t) => t.tribe !== p.tribe && t.goneSince === null && !t.freeUnder).map((t) => t.id)
}

/** Puts a ring around a place, and brings it into view if the island is seen from close by. */
function mark(place: Place | null): void {
  marked = place
  if (place && goal.zoom > 1) moveTo({ ...centre(place), zoom: goal.zoom })
}

function toMap(): void {
  scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' })
}

function goOn(): void {
  if (cards.length > 1) {
    cards = cards.slice(1)
    fillCard()
  } else if (year === YEARS) {
    putAway()
    render()
    openBook()
  } else setPlaying(true)
}

find('#go-on').addEventListener('click', goOn)
find('#put-away').addEventListener('click', () => {
  putAway()
  render()
  playButton.focus({ preventScroll: true })
})
find('#card-story').addEventListener('click', () => {
  const { line } = cards[0]!
  putAway()
  readAt(line)
})
for (const button of document.querySelectorAll('.to-map')) button.addEventListener('click', toMap)

const STOPS_KEY = 'holm.stops'
const stopsBox = find<HTMLInputElement>('#stops')
try {
  stopsBox.checked = localStorage.getItem(STOPS_KEY) !== 'no'
} catch {
  // Then it stops, as it does for everyone who has not said otherwise.
}
stopsBox.addEventListener('change', () => {
  try {
    localStorage.setItem(STOPS_KEY, stopsBox.checked ? 'yes' : 'no')
  } catch {
    // It still counts until the page is closed.
  }
})

/* What people make of the god */

const VIEW_OF_GOD = { worship: 'worship you', fear: 'fear you', defiance: 'defy you' }

let reading: 'lately' | 'myths' | 'family' | 'worlds' = 'lately'
/** What the myths panel shows, so it is only rebuilt when a story changes. */
let mythsShown = ''

/** Beside the bottle they share one scrolling column, so each gets its own place back. */
const scrolled = { lately: 0, myths: 0, family: 0, worlds: 0 }

function read(which: typeof reading): void {
  const column = find('#lately')
  scrolled[reading] = column.scrollTop
  reading = which
  render()
  column.scrollTop = scrolled[which]
}
find('#see-lately').addEventListener('click', () => read('lately'))
find('#see-myths').addEventListener('click', () => read('myths'))
find('#see-family').addEventListener('click', () => read('family'))
find('#see-worlds').addEventListener('click', () => read('worlds'))

/** Opens the whole history at one thing that happened. */
function readAt(line: Line): void {
  playing = false
  open = null
  read('lately')
  for (const each of lately) each.item.classList.toggle('here', each.line === line)
  lately.find((each) => each.line === line)?.item.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' })
}

// A town is a way to its story, wherever it is named.
for (const text of [find('#reading'), card]) {
  text.addEventListener('click', (e) => {
    const name = (e.target as Element).closest('.town')
    if (!name || name.closest('button')) return
    const place = history.places.findLast((p) => p.name === name.textContent)
    if (place) openStory(place)
  })
}

/** What a tribe wove about a story, the time it told this version. */
function tapestry(kind: MythView['kind'], figure: string, version: number, tribe: number): HTMLCanvasElement {
  // Fine enough for the widest it is shown, on a sharp screen.
  const picture = woven(weaveMyth(kind, figure, version, tribe), Math.ceil((420 * devicePixelRatio) / TAPESTRY_W))
  picture.className = 'tapestry'
  picture.role = 'img'
  picture.ariaLabel = ['Tapestry of what happened, with nobody in it yet', `Tapestry of ${figure}`, `Tapestry of ${figure}, the wrong way round, with a ruler beside`, `Tapestry with a hole where ${figure} was`][version]!
  return picture
}

/** The newest version of a story, beside what really happened. */
function mythCard({ tribe, kind, figure, truth, told }: MythView): HTMLElement {
  const card = make('article', 'myth')
  const now = told.at(-1)!
  const title = told.length > 1 ? figure : String(now.event.vars.story)
  const who = make('p', 'about')
  who.append('Told by ', ...coloured(history.world.tribes[tribe]!.name), ` in ${now.event.year}`)
  const words = make('p')
  words.append(...coloured(now.text))
  const really = make('p', 'truth')
  really.append(make('b', '', `What happened in ${truth.event.year}`), ...coloured(truth.text))
  card.append(make('h3', '', capital(title)), who, tapestry(kind, figure, told.length - 1, tribe), words, really)
  return card
}

function showMyths(): void {
  const known = history.myths.flatMap((myth) => {
    const told = myth.told.filter(({ event }) => event.year <= year)
    return told.length > 0 ? [{ ...myth, told }] : []
  })
  find('#see-myths').textContent = known.length > 0 ? `Myths ${known.length}` : 'Myths'
  const seen = known.map(({ tribe, truth, told }) => [tribe, truth.event.id, told.at(-1)!.event.id].join('.')).join(' ')
  const key = `${writeActs(acts)} ${seen}`
  if (reading !== 'myths' || mythsShown === key) return
  mythsShown = key

  if (known.length === 0) {
    const none = history.world.outcomes.some((o) => o.event !== null && o.act.year <= year)
      ? 'Those who saw it are still alive, so nobody has made a story of it yet. Give them a generation.'
      : 'Nobody tells stories about you yet. Use one of your powers, and let the years pass.'
    find('#myths').replaceChildren(make('p', 'about', none))
    return
  }
  const opened = new Set([...document.querySelectorAll<HTMLElement>('#myths details[open]')].map((d) => d.dataset.myth))
  // The one that changed last comes first.
  known.sort((a, b) => b.told.at(-1)!.event.year - a.told.at(-1)!.event.year)
  find('#myths').replaceChildren(
    ...known.map((myth) => {
      const { tribe, kind, figure, told } = myth
      const card = mythCard(myth)
      if (told.length > 1) {
        const older = make('details') as HTMLDetailsElement
        older.dataset.myth = `${tribe} ${figure}`
        older.open = opened.has(older.dataset.myth)
        const list = make('ol')
        list.append(
          ...told.slice(0, -1).map((line, version) => {
            const item = entry(line)
            item.lastElementChild!.prepend(tapestry(kind, figure, version, tribe))
            return item
          }),
        )
        older.append(make('summary', '', 'How they told it before'), list)
        card.append(older)
      }
      return card
    }),
  )
}

/* The family that is followed */

let familyItems: { line: FamilyLine; item: HTMLElement }[] = []

/** Follows this household from now on, or nobody. */
function follow(next: Family | null): void {
  family = next
  kin = next?.kin
  window.history.replaceState(null, '', `?${onScreen()}`)
  fillFamily()
  showWorlds()
}

function fillFamily(): void {
  familyItems = (family?.lines ?? []).map((line) => ({ line, item: entry(line) }))
  find('#family ol').replaceChildren(...familyItems.map(({ item }) => item).toReversed())
}

function showFamily(now: Snapshot): void {
  const living = family ? livingIn(family, year) : []
  painter.homes = new Set(living.map((p) => homeOf(p, year)))
  find('#see-family').textContent = living.length > 0 && year >= kin!.year ? `Family ${living.length}` : 'Family'
  if (reading !== 'family') return

  find('#part').hidden = !kin
  find('#family h3').textContent = family ? `The family of ${family.founder}` : ''
  find('#family .about').replaceChildren(...coloured(aboutFamily(living.length)))
  for (const { line, item } of familyItems) item.hidden = line.year > year
  find('#family ul').replaceChildren(
    ...(family && year >= family.kin.year ? living : [])
      .toSorted((a, b) => a.born - b.born)
      .map((p) => {
        const item = make('li')
        const age = year - p.born
        item.append(...coloured(p.name), make('small', '', `${age === 0 ? 'born this year' : `${age} years old`.replace(/^1 years/, '1 year')}, in ${now.towns.find((t) => t.id === homeOf(p, year))!.name}`))
        return item
      }),
  )
}

function aboutFamily(living: number): string {
  if (!kin) return 'Pick a town, and then one of its families, to follow them and their children through the years.'
  if (!family) return 'In this history, the family that you followed never lived.'
  if (year < kin.year) return `Their story begins in ${kin.year}, in ${family.home}.`
  const who = `${capital(family.trade)} from ${family.home}, since ${kin.year}.`
  return living > 0 ? `${who} A blue flag flies where they live.` : `${who} Nobody is left of them.`
}

find('#part').addEventListener('click', () => {
  follow(null)
  render()
  find('#see-family').focus({ preventScroll: true })
})

let homesShown = ''
let homesOf: { key: string; families: Family[] } = { key: '', families: [] }

/** The families that can be followed from the town that is open. */
function showHouseholds(place: Place, now: Snapshot): void {
  const town = now.towns.find((t) => t.x === place.x && t.y === place.y)
  const lived = town && town.goneSince === null
  // They only change when a new generation moves in, so they are not worked out every year.
  const key = lived ? `${writeActs(acts)} ${place.x} ${place.y} ${Math.floor((year - town.founded) / GENERATION)} ${town.founded}` : ''
  if (homesOf.key !== key) homesOf = { key, families: lived ? householdsOf(history, place, year) : [] }
  const homes = homesOf.families.map((home) => ({ home, living: livingIn(home, year) })).filter(({ living }) => living.length > 0)
  find('#households').hidden = homes.length === 0
  const chosen = kin && writeCode({ seed, rules: RULES, acts: [], kin })
  const isChosen = (home: Family) => writeCode({ seed, rules: RULES, acts: [], kin: home.kin }) === chosen
  const names = homes.map(({ home, living }) => {
    const eldest = living.reduce((a, b) => (b.born < a.born ? b : a)).name
    const others = living.length - 1
    return { home, text: `${eldest}${others > 0 ? ` and ${others} ${others === 1 ? 'other' : 'others'}` : ''}, ${home.trade}` }
  })
  const shown = `${key} ${chosen} ${names.map(({ text }) => text).join()}`
  if (homesShown === shown) return
  homesShown = shown
  find('#households div').replaceChildren(
    ...names.map(({ home, text }) => {
      const button = plainButton('', () => {
        follow(home)
        reading = 'family'
        closeStory()
        find('#see-family').focus({ preventScroll: true })
      })
      button.append(...coloured(text))
      button.setAttribute('aria-pressed', String(isChosen(home)))
      return button
    }),
  )
}

/* The book that closes a world */

const book = find<HTMLDialogElement>('#book')
const readBook = find('#read-book')

function openBook(): void {
  const { opening, peoples, myths, thread, family: kinsfolk } = bookOf(history, family)
  const paragraph = (text: string, className = '') => {
    const p = make('p', className)
    p.append(...coloured(text))
    return p
  }
  const section = (title: string, ...parts: Node[]) => {
    const all = make('section')
    all.append(make('h3', '', title), ...parts)
    return all
  }
  const pages = [paragraph(opening), section('Who is left', ...peoples.map((text) => paragraph(text)))]
  if (myths.length > 0) {
    const cards = myths.map((myth, i) => {
      const card = mythCard(myth)
      const truth = card.querySelector('.truth')!
      // Two tribes, two stories, and then what really happened, once.
      if (myths[i + 1]?.truth.event === myth.truth.event) {
        truth.remove()
        return card
      }
      const { year, vars } = myth.truth.event
      const picture = make('canvas') as HTMLCanvasElement
      // Twice as fine as it is drawn, so that its pixels look even when the browser shrinks it.
      picture.width = SKETCH_W * FINE * 2
      picture.height = SKETCH_H * FINE * 2
      picture.role = 'img'
      picture.ariaLabel = `${vars.town} in ${year}`
      painter.sketch(picture, snapshotOf(year), myth.at)
      truth.before(picture)
      return card
    })
    pages.push(section('What they say you did', ...cards))
    // The painter was busy with other years.
    paint()
  }
  if (thread) {
    const list = make('ol')
    list.append(...thread.links.map(({ year, text }) => (year === null ? make('li', 'skipped', text) : entry({ year, event: null, text }))))
    pages.push(section('The longest thread', paragraph(thread.about, 'about'), list))
  }
  if (kinsfolk) pages.push(section(kinsfolk.title, paragraph(kinsfolk.text)))

  find('#book-title').textContent = `The book of ${seed}`
  find('#pages').replaceChildren(...pages)
  book.showModal()
  book.scrollTop = 0
}

readBook.addEventListener('click', openBook)
find('#book .close').addEventListener('click', () => book.close())

// Safari does not know `closedby` yet.
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e: PointerEvent) => {
    const { left, right, top, bottom } = book.getBoundingClientRect()
    return e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom
  }
  let pressed = false
  book.addEventListener('pointerdown', (e) => (pressed = outside(e)))
  // Selecting text can end outside the book. That is no reason to close it.
  book.addEventListener('pointerup', (e) => {
    if (pressed && outside(e)) book.close()
  })
}

/* Sharing and saving */

/** What is on screen was grown by the rules of this page, whichever rules it came from. */
const onScreen = () => writeCode({ seed, rules: RULES, acts, ...(kin && { kin }) })
const isOpen = (code: string) => {
  const [saved, here] = [readCode(code)!, readCode(onScreen())!]
  return leadsTo(saved, here) && leadsTo(here, saved)
}

const save = find<HTMLButtonElement>('#save')
const link = find<HTMLInputElement>('#link')
/** The world just taken off the shelf, and where it stood, until something else happens to the shelf. */
let removed: { code: string; at: number } | null = null
/** The saved world that was picked while the open one is not saved. */
let wanted: string | null = null

function note(text: string): void {
  find('#note').textContent = text
  link.hidden = true
}


/** Shows the shelf as it now is, which another tab may have changed. */
function showWorlds(): void {
  const shelf = loadShelf()
  save.disabled = shelf.includes(onScreen())
  save.textContent = save.disabled ? 'Saved' : 'Save'
  const rows = shelf.map(savedWorld)
  if (removed) rows.splice(removed.at, 0, removedWorld(removed.code))
  find('#worlds ul').replaceChildren(...rows)
  find('#none').hidden = rows.length > 0
}

function savedWorld(code: string, at: number): HTMLElement {
  const world = readCode(code)!
  const last = world.acts.at(-1)
  const row = make('li')
  const go = make('a', '', world.seed) as HTMLAnchorElement
  go.href = `?${code}`
  if (isOpen(code)) go.setAttribute('aria-current', 'true')
  const latest = last && `${last.power} in ${last.year}`
  const facts = [
    isOpen(code) && 'open now',
    !latest ? 'left alone' : world.acts.length === 1 ? latest : `${world.acts.length} acts, the last was ${latest}`,
    world.rules !== RULES && `from ${world.rules < RULES ? 'an older' : 'a newer'} version`,
  ]
  go.append(make('small', '', capital(facts.filter(Boolean).join(', '))))
  go.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    if (isOpen(code)) {
      e.preventDefault()
      note('That is the world you have open.')
    } else if (acts.length > 0 && !loadShelf().some(isOpen)) {
      // Opening another world would leave this one behind.
      e.preventDefault()
      wanted = wanted === code ? null : code
      note('')
      showWorlds()
      find<HTMLElement>(wanted ? '#worlds .ask button' : `#worlds li:nth-child(${at + 1}) a`).focus()
    }
  })
  const remove = plainButton('Remove', () => {
    const now = loadShelf()
    if (!storeShelf(now.filter((other) => other !== code))) return note('This browser does not let the shelf change.')
    removed = { code, at: now.indexOf(code) }
    wanted = null
    note('')
    showWorlds()
    find<HTMLElement>('#worlds .removed button').focus()
  })
  remove.setAttribute('aria-label', `Remove ${world.seed}`)
  row.append(go, remove)

  if (wanted === code) {
    const ask = make('div', 'ask')
    const open = () => location.assign(`?${code}`)
    ask.append(
      make('p', '', 'The world you have open is not saved.'),
      plainButton('Save it first', () => {
        if (saveWorld(code)) open()
      }),
      plainButton('Open anyway', open),
    )
    row.append(ask)
  }
  return row
}

function removedWorld(code: string): HTMLElement {
  const row = make('li', 'removed')
  row.append(
    make('p', '', `${readCode(code)!.seed} is removed.`),
    plainButton('Put back', () => {
      const { at } = removed!
      const shelf = loadShelf().filter((other) => other !== code)
      if (!storeShelf(shelf.toSpliced(at, 0, code))) return note('This browser does not let the shelf change.')
      removed = null
      showWorlds()
      find<HTMLElement>(`#worlds li:nth-child(${at + 1}) button`).focus()
    }),
  )
  return row
}

/** `keep` is a saved world that must not make way for this one. */
function saveWorld(keep?: string): boolean {
  const kept = storeShelf(shelve(loadShelf(), onScreen(), keep))
  if (kept) removed = wanted = null
  note(kept ? '' : 'This browser would not save it. Share it instead, and keep the link.')
  showWorlds()
  return kept
}
save.addEventListener('click', () => saveWorld())

find('#send').addEventListener('click', async () => {
  const url = `${location.origin}${location.pathname}?${onScreen()}`
  if (matchMedia('(pointer: coarse)').matches && 'share' in navigator) {
    try {
      return await navigator.share({ title: document.title, url })
    } catch (error) {
      if ((error as Error).name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    note('The link is copied.')
  } catch {
    note('Copy this link:')
    link.hidden = false
    link.value = url
    link.select()
  }
})

// Another tab can change the shelf, and so can the page that Back returns from.
for (const when of ['storage', 'pageshow']) addEventListener(when, showWorlds)

/* The story of one place */

let storyItems: { line: Line; item: HTMLElement }[] = []

function fillStory(place: Place): void {
  open = place
  storyItems = place.story.map((line) => ({ line, item: entry(line) }))
  find('#story h2').textContent = place.name
  find('#story ol').replaceChildren(...storyItems.map(({ item }) => item))
}

/** How far down the page the story was opened from, if that was not the map. */
let cameFrom: number | null = null

function openStory(place: Place): void {
  // Down in the history, closing the story leads back to the same line.
  if (!open) cameFrom = narrow.matches && find('#reading').getBoundingClientRect().top < 0 ? scrollY : null
  playing = playing && !narrow.matches
  putAway()
  fillStory(place)
  render()
  story.scrollTop = 0
  find('#story h2').focus({ preventScroll: true })
  if (narrow.matches) find('#reading').scrollIntoView({ behavior: calm.matches || cameFrom !== null ? 'auto' : 'smooth' })
}

function closeStory(): void {
  if (!open) return
  const button = buttons.find(({ place }) => place === open)?.button
  const hadFocus = story.contains(document.activeElement)
  open = null
  render()
  if (hadFocus && !button?.hidden) button?.focus({ preventScroll: true })
  // On a phone the story took the place of what was read before, or was opened from the map.
  const reading = find('#reading')
  if (cameFrom !== null) scrollTo(0, cameFrom)
  else if (reading.getBoundingClientRect().top < 0) reading.scrollIntoView()
}

/** What a town wants from the god, and what it has learned to expect. */
function pleas(town: { id: number }): string {
  const { prayers } = history.world
  const asked = askedIn(history.world, year).find((p) => p.town === town.id)
  const past = prayers.filter((p) => p.town === town.id && p.ended && p.ended.year <= year && p.ended.how !== 'dropped')
  const heard = past.filter((p) => p.ended!.how === 'heard').length
  const count = (n: number) => NUMBERS[n] ?? n
  const memory =
    past.length === 0 ? '' : past.length === 1 ? ` You ${heard ? 'answered' : 'did not answer'} its only prayer so far.` : ` You have answered ${count(heard)} of its ${count(past.length)} prayers.`
  return memory + (asked ? ` It asks ${PRAYERS[asked.kind].ask}, until ${asked.until}.` : '')
}

function about(place: Place, now: Snapshot): string {
  const town = now.towns.find((t) => t.x === place.x && t.y === place.y)
  if (!town) return `In ${now.year}, nobody lives here yet.`
  if (town.goneSince !== null) return `${tileAt(now.island, town.x, town.y)!.land ? 'In ruins' : 'Under the sea. Empty'} since ${town.goneSince}. The town was founded in ${town.founded}.`
  const tribe = now.tribes[town.tribe]!
  const people = `${town.pop} people`
  const rule = town.freeUnder
    ? `${people}, free of ${tribe.name} and led by ${town.freeUnder}.`
    : tribe.capital === town.id
      ? `${people}. ${capital(tribe.title)} ${tribe.ruler} rules ${tribe.name} from here.`
      : `${people} of ${tribe.name}, under ${capital(tribe.title)} ${tribe.ruler}.`
  const holy = tribe.temple?.town === town.id ? ` Its temple was built ${tribe.temple.faith === 'worship' ? 'to thank you' : 'out of fear of you'}.` : ''
  return (town.wonder ? `${rule} Home of ${town.wonder}.` : rule) + holy + pleas(town)
}

/* Showing a year */

function paint(): void {
  painter.paint(snapshotOf(year), seconds, camera.zoom >= CLOSE_FROM)
  painter.show(screen, camera)
}

/** Shows the island from where the camera now is, and keeps the town buttons on their towns. */
function look(): void {
  const pixel = bottle.clientWidth / ART_W
  bottle.classList.toggle('near', camera.zoom >= 2)
  // All read at once, before anything moves. What a town asks for comes first, so that other names make way for it.
  const signs = buttons
    .map(({ place, button }) => {
      const tag = button.querySelector<HTMLElement>('.tag')!
      const seen = !button.hidden && getComputedStyle(tag).visibility === 'visible'
      return { place, button, seen, half: tag.offsetWidth / 2, tall: tag.offsetHeight }
    })
    .toSorted((a, b) => Number(b.button.classList.contains('asks')) - Number(a.button.classList.contains('asks')))
  /** Where the names are so far, in pixels. */
  const taken: { x: number; half: number; top: number; bottom: number }[] = []
  for (const { place, button, seen, half, tall } of signs) {
    const { x, y } = centre(place)
    const at = project(camera, x + 0.5, y + 0.5)
    button.style.left = `${(at.x / ART_W) * 100}%`
    button.style.top = `${(at.y / ART_H) * 100}%`
    // Names near the side move in, so that they can be read.
    const nudge = Math.max(0, half - at.x * pixel) - Math.max(0, at.x * pixel + half - ART_W * pixel)
    const nameAt = (top: number) => ({ x: at.x * pixel + nudge, half, top, bottom: top + tall })
    const over = nameAt(at.y * pixel - 17 * camera.zoom - tall)
    const under = nameAt(at.y * pixel + 17 * camera.zoom)
    const free = (name: typeof over) => !taken.some((o) => Math.abs(o.x - name.x) < o.half + name.half && o.top < name.bottom && name.top < o.bottom)
    // No room above the town for its name, or another name there already: put it below, if that is any better.
    const low = over.top < 0 || (!free(over) && free(under))
    if (seen) taken.push(low ? under : over)
    button.classList.toggle('low', low)
    button.style.setProperty('--nudge', `${nudge}px`)
    button.classList.toggle('away', !inside(Math.round(at.x), Math.round(at.y)))
  }
  bottle.style.setProperty('--closeness', String(camera.zoom))
  bottle.classList.toggle('zoomed', camera.zoom > 1)
  zoomIn.disabled = goal.zoom >= MAX_ZOOM
  zoomOut.disabled = goal.zoom <= 1
  paint()
}

function render(): void {
  const now = snapshotOf(year)
  if (year > reached) {
    reached = year
    showYears()
  }
  scrub.value = String(year)
  scrub.setAttribute('aria-valuetext', `Year ${year}`)
  find('#year').textContent = String(year)
  find('#age').textContent = history.chapters.findLast((c) => c.from <= year)!.title
  find('#trouble').textContent = [now.war && 'War', now.drought && 'Drought'].filter(Boolean).join(' and ')
  playButton.textContent = playing ? 'Pause' : year === YEARS ? 'Replay' : 'Play'
  // Nothing is left to speed up, so the book takes that place.
  find('#speeds').hidden = year === YEARS
  readBook.hidden = year !== YEARS

  const wish = cards[0] && prayerIn(cards[0])
  const belief = Math.floor(now.belief)
  find<HTMLMeterElement>('meter').value = belief
  find('#belief b').textContent = String(belief)
  for (const { power, button } of powers) {
    button.disabled = year === YEARS || now.belief < POWERS[power].cost
    button.setAttribute('aria-pressed', String(aiming === power))
    button.classList.toggle('apt', wish !== undefined && PRAYERS[wish.kind].by.includes(power))
  }
  if (aiming && powers.find(({ power }) => power === aiming)!.button.disabled) aim(null)
  find<HTMLButtonElement>('#undo').disabled = acts.length === 0

  const past = lately.filter(({ line }) => line.event.year <= year)
  const column = find('#lately')
  const tall = column.scrollHeight
  for (const { line, item } of lately) item.hidden = line.event.year > year
  for (const { from, item } of headings) item.hidden = from > year
  // Beside the bottle, what is being read stays where it is when something is added above it.
  if (column.scrollTop > 0 && reading === 'lately') column.scrollTop += column.scrollHeight - tall
  const news = new Set(past.filter(({ line }) => year - line.event.year < NEWS).map(({ line }) => line.event.town))

  showPassing(past)

  const asked = askedIn(history.world, year)
  showAsking(asked)
  const wanted = new Set((aiming ? asked.filter((p) => PRAYERS[p.kind].by.includes(aiming!)) : wish ? [wish] : []).flatMap((p) => wantedBy(p, now)))
  const told = card.hidden ? '' : find('#card-text').textContent!
  bottle.classList.toggle('telling', !card.hidden)
  for (const { place, button, plea } of buttons) {
    const town = now.towns.find((t) => t.x === place.x && t.y === place.y)
    const plead = town && asked.find((p) => p.town === town.id)
    button.hidden = !town
    button.classList.toggle('asks', plead !== undefined)
    plea.textContent = plead ? `asks ${PRAYERS[plead.kind].ask}` : ''
    button.classList.toggle('open', place === open)
    button.classList.toggle('marked', place === marked)
    button.classList.toggle('wanted', town !== undefined && wanted.has(town.id))
    button.classList.toggle('named', told.includes(place.name))
    button.classList.toggle('news', town !== undefined && news.has(town.id))
    button.setAttribute('aria-label', town && town.goneSince !== null ? `Ruins of ${place.name}` : plead ? `${place.name}, ${plea.textContent}` : place.name)
  }

  find('#tribes').replaceChildren(
    ...now.tribes.map((tribe, i) => {
      const towns = now.towns.filter((t) => t.tribe === i && t.goneSince === null && !t.freeUnder)
      const people = towns.reduce((sum, t) => sum + t.pop, 0)
      const item = make('li', '', capital(tribe.name))
      item.append(make('i', 'ruler', ` under ${capital(tribe.title)} ${tribe.ruler}`), ' ')
      item.style.setProperty('--roof', ROOFS[i]!.r)
      item.append(make('span', '', `${towns.length} ${towns.length === 1 ? 'town' : 'towns'}, ${people} people`))
      return item
    }),
  )

  find('#regard').replaceChildren(
    ...now.tribes.flatMap((tribe, i) => {
      if (!tribe.stance) return []
      const item = make('li')
      const who = make('span', `people${i}`)
      who.append(make('span', 'the', 'The '), tribe.name.replace(/^the /, ''))
      item.append(who, ` ${VIEW_OF_GOD[tribe.stance]}`)
      return item
    }),
  )
  for (const [which, panel] of [['lately', '#news'], ['myths', '#myths'], ['family', '#family'], ['worlds', '#worlds']] as const) {
    find(panel).hidden = reading !== which
    find(`#see-${which}`).setAttribute('aria-pressed', String(reading === which))
  }
  showMyths()
  showFamily(now)
  story.hidden = !open
  find('#lately').hidden = open !== null
  if (open) {
    find('#story .about').replaceChildren(...coloured(about(open, now)))
    showHouseholds(open, now)
    // Someone reading the latest line keeps seeing the latest line.
    const following = playing && story.scrollTop > 0 && story.scrollHeight - story.scrollTop - story.clientHeight < 40
    for (const { line, item } of storyItems) item.hidden = line.event.year > year
    if (following) story.scrollTop = story.scrollHeight
  }
  look()
}

/** The last things that happened, for those who cannot see the history. */
const passing = find('#passing')
let headlines: (Line | FamilyLine)[] = []
let passingShown = ''
let pleasShown = ''

/** What towns want, above the news. */
function showAsking(asked: Prayer[]): void {
  const shown = `${writeActs(acts)} ${asked.map((p) => p.event).join()}`
  if (pleasShown === shown) return
  pleasShown = shown
  find('#asking').replaceChildren(
    ...asked.map((p) => {
      const row = make('li')
      const button = plainButton('', () => {
        open = null
        showCards([{ line: lineOf(p.event) }])
      })
      button.append(...coloured(`${wishOf(p)}, until ${p.until}`))
      row.append(button)
      return row
    }),
  )
}

const yearOf = (news: Line | FamilyLine) => ('headline' in news ? news.year : news.event.year)

function showPassing(past: typeof lately): void {
  const ours = (family?.lines ?? []).filter((line) => line.headline !== null && line.year <= year)
  headlines = [...past.slice(-PASSING).map(({ line }) => line), ...ours.slice(-PASSING)]
    .filter((news) => year - yearOf(news) < STALE)
    // What happens to one's own people comes first.
    .toSorted((a, b) => yearOf(b) - yearOf(a) || Number('headline' in b) - Number('headline' in a))
    .slice(0, PASSING)
  const texts = headlines.map((news) => capital('headline' in news ? news.headline! : nameOf(news.event)))
  const shown = texts.join('\n')
  if (passingShown === shown) return
  passingShown = shown
  passing.replaceChildren(
    ...headlines.map((news, i) => {
      const row = make('span', 'headline' in news ? 'ours' : '')
      row.append(make('b', '', String(yearOf(news))), ...coloured(texts[i]!))
      return row
    }),
  )
}

passing.addEventListener('click', (e) => {
  const row = (e.target as Element).closest('#passing > span')
  const news = headlines[row ? [...passing.children].indexOf(row) : 0]
  if (!news) return
  if (!('headline' in news)) return readAt(news)
  playing = false
  read('family')
  find('#reading').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' })
})

/* Time */

const speed = () => Number(find<HTMLInputElement>('#speeds :checked').value)

function setPlaying(on: boolean): void {
  if (on && year === YEARS) year = 1
  if (on && aiming) aim(null)
  // What was said about the last act has been read by now.
  if (on) {
    say('')
    putAway()
    marked = null
  }
  playing = on
  rate = speed()
  render()
}

/** How fast the years go by right now. */
let rate = 0

/** Lets time pass, more slowly when there is something to read. It stops for what nobody should miss, if that is wanted. */
function advance(passed: number): void {
  const wanted = speed()
  const stopping = stopsBox.checked
  const busy = !stopping && Array.from({ length: HELD }, (_, i) => year - i).some((y) => history.moments.has(y))
  const most = busy ? EASED : newsy.has(year) && wanted <= STEADY ? wanted * NEWSY : wanted
  rate = Math.min(most, rate + (wanted - rate) * (1 - Math.exp(-passed * 3)))
  owed += passed * rate
  const before = year
  while (owed >= 1 && year < YEARS) {
    owed--
    year++
    // Never past the year in which it begins, however fast it goes.
    if (stopping ? history.stops.has(year) : history.moments.has(year)) owed = 0
  }
  if (year === before) return
  const stop = stopping && year < YEARS && history.stops.get(year)
  if (stop) {
    if (year > reached) {
      reached = year
      showYears()
    }
    showCards(stop.map((line) => ({ line })))
    return
  }
  if (year === YEARS) playing = false
  render()
  if (year === YEARS) openBook()
}

let last = 0
let owed = 0
let sincePaint = 0
function frame(time: number): void {
  const passed = Math.min(0.25, (time - last) / 1000)
  last = time
  if (playing && !dragging) {
    advance(passed)
  }
  if (camera !== goal) {
    const near = Math.abs(goal.zoom / camera.zoom - 1) < 0.004 && Math.hypot(goal.x - camera.x, goal.y - camera.y) * camera.zoom < 0.5
    const part = near || calm.matches ? 1 : 1 - Math.exp(-passed * 14)
    const mix = (a: number, b: number) => a + (b - a) * part
    camera = part === 1 ? goal : { x: mix(camera.x, goal.x), y: mix(camera.y, goal.y), zoom: mix(camera.zoom, goal.zoom) }
    look()
  }
  sincePaint += passed
  if (sincePaint > (camera.zoom >= CLOSE_FROM || painter.stormy(year) ? 0.08 : 0.2) && !calm.matches) {
    seconds += sincePaint
    sincePaint = 0
    paint()
  }
  requestAnimationFrame(frame)
}

/**
 * As big as fits. The canvas holds whole multiples of the art and the browser
 * shrinks it to size, so art pixels look even at any scale.
 */
function fit(): void {
  const beside = innerWidth > 820
  const wide = find('#stage').clientWidth
  // Everything above and below the bottle stays on screen with it.
  const rest = find('header').offsetHeight + warning.offsetHeight + find('#god').offsetHeight + find('#time').offsetHeight + 50
  const tall = beside ? Math.max(ART_H, innerHeight - rest) : Infinity
  const scale = Math.min(wide / ART_W, tall / ART_H)
  const whole = Math.ceil(scale * devicePixelRatio)
  bottle.style.width = `${ART_W * scale}px`
  bottle.style.height = `${ART_H * scale}px`
  screen.width = ART_W * whole
  screen.height = ART_H * whole
  weave()
  look()
}

/* Looking closer */

function moveTo(next: Camera, atOnce = false): void {
  goal = clamp(next)
  if (atOnce) {
    camera = goal
    look()
  }
}

/** From the page to art pixels on the bottle. */
function onBottle(e: { clientX: number; clientY: number }): { x: number; y: number } {
  const box = bottle.getBoundingClientRect()
  return { x: ((e.clientX - box.left) / box.width) * ART_W, y: ((e.clientY - box.top) / box.height) * ART_H }
}

function zoomBy(factor: number): void {
  // With a story open, that town is what they want to see.
  const wanted = open ?? marked
  const middle = wanted && factor > 1 ? centre(wanted) : goal
  moveTo({ x: middle.x, y: middle.y, zoom: goal.zoom * factor })
}

zoomIn.addEventListener('click', () => zoomBy(1.7))
zoomOut.addEventListener('click', () => zoomBy(1 / 1.7))

// Zooming keeps the open story open.
find('#zoom').addEventListener('click', (e) => e.stopPropagation())

bottle.addEventListener(
  'wheel',
  (e) => {
    // Already all the way out: let the page scroll.
    if (e.deltaY > 0 && goal.zoom <= 1) return
    e.preventDefault()
    const { x, y } = onBottle(e)
    const lines = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 20 : 1
    const amount = Math.max(-60, Math.min(60, e.deltaY * lines)) * (e.ctrlKey ? 0.012 : 0.004)
    moveTo(zoomAt(goal, Math.exp(-amount), x, y))
  },
  { passive: false },
)

const fingers = new Map<number, { x: number; y: number }>()
let dragged = false
let travelled = 0
/** How fast one finger moves the island, in art pixels a millisecond, and when it last did. */
let pace = { x: 0, y: 0, at: 0 }
/** For how long the island glides on after it is let go, in milliseconds. */
const GLIDE = 130

// Two fingers on the island are for the island, or the browser would scroll or zoom the whole page with them.
bottle.addEventListener('touchmove', (e) => e.touches.length > 1 && e.cancelable && e.preventDefault(), { passive: false })
bottle.addEventListener('gesturestart', (e) => e.preventDefault())

bottle.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return
  if (fingers.size === 0) {
    dragged = false
    travelled = 0
    // A finger stops an island that is still gliding.
    if (goal !== camera) moveTo(camera)
  }
  pace = { x: 0, y: 0, at: e.timeStamp }
  fingers.set(e.pointerId, onBottle(e))
})
addEventListener('pointermove', (e) => {
  const before = fingers.get(e.pointerId)
  if (!before) return
  const after = onBottle(e)
  const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]
  fingers.set(e.pointerId, after)
  const dx = after.x - before.x
  const dy = after.y - before.y
  travelled += Math.hypot(dx, dy)
  // A click is never perfectly still.
  if (travelled > 3) dragged = true
  if (!dragged) return
  if (other) {
    const apart = (p: { x: number; y: number }) => Math.max(8, Math.hypot(p.x - other.x, p.y - other.y))
    moveTo(zoomAt(camera, apart(after) / apart(before), (after.x + other.x) / 2, (after.y + other.y) / 2), true)
  } else if (camera.zoom > 1) {
    bottle.classList.add('dragging')
    const passed = Math.max(1, e.timeStamp - pace.at)
    const mix = Math.min(1, passed / 40)
    pace = { x: pace.x + (dx / passed - pace.x) * mix, y: pace.y + (dy / passed - pace.y) * mix, at: e.timeStamp }
    moveTo({ ...camera, x: camera.x - dx / camera.zoom, y: camera.y - dy / camera.zoom }, true)
  }
})
for (const end of ['pointerup', 'pointercancel'] as const) {
  addEventListener(end, (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size > 0) return
    if (bottle.classList.contains('dragging') && e.timeStamp - pace.at < 60) {
      moveTo({ ...camera, x: camera.x - (pace.x * GLIDE) / camera.zoom, y: camera.y - (pace.y * GLIDE) / camera.zoom })
    }
    bottle.classList.remove('dragging')
  })
}
// Letting go after a drag is not a click on whatever is there.
bottle.addEventListener(
  'click',
  (e) => {
    if (dragged && e.detail > 0) e.stopPropagation()
    dragged = false
  },
  { capture: true },
)

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/** Two made-up town names, so the seed is easy to say to a friend. */
function surprise(): string {
  const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)]!
  const word = () => {
    return pick(pick(NAME_STYLES).towns).toLowerCase()
  }
  return `${word()} ${word()}`
}

find('#surprise').addEventListener('click', () => {
  location.search = writeCode({ seed: surprise(), rules: RULES, acts: [] })
})
scrub.addEventListener('input', () => {
  year = Number(scrub.value)
  owed = 0
  putAway()
  marked = null
  render()
})
scrub.addEventListener('pointerdown', () => (dragging = true))
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => (dragging = false))
playButton.addEventListener('click', () => setPlaying(!playing))
find('#close').addEventListener('click', closeStory)
let tapped = { x: 0, y: 0, at: -Infinity }
bottle.addEventListener('click', (e) => {
  const { x, y } = onBottle(e)
  if (!aiming) {
    // Twice in the same spot looks closer, or takes in the whole island again.
    const twice = e.timeStamp - tapped.at < 350 && Math.hypot(x - tapped.x, y - tapped.y) < 25
    tapped = { x, y, at: twice ? -Infinity : e.timeStamp }
    if (twice) moveTo(goal.zoom >= MAX_ZOOM * 0.8 ? WHOLE : zoomAt(goal, 2.2, x, y))
    else closeStory()
    return
  }
  const spot = unproject(camera, x, y)
  const tile = tileOf(spot.x, spot.y)
  if (tile.x < 0 || tile.y < 0 || tile.x >= WIDTH || tile.y >= HEIGHT) say('That is beyond your island.')
  else act(tile)
})
addEventListener('keydown', (e) => {
  if (book.open) return
  if (e.key === 'Escape') {
    if (aiming) aim(null)
    else if (!card.hidden) {
      putAway()
      render()
    } else closeStory()
  }
  if (!(e.target as Element).closest('input') && !e.metaKey && !e.ctrlKey) {
    if (e.key === '+' || e.key === '=') zoomBy(1.7)
    if (e.key === '-') zoomBy(1 / 1.7)
    const arrow = ARROWS[e.key]
    if (arrow && goal.zoom > 1) {
      e.preventDefault()
      moveTo({ ...goal, x: goal.x + (arrow[0] * 60) / goal.zoom, y: goal.y + (arrow[1] * 60) / goal.zoom })
    }
  }
  if (e.key === ' ' && !(e.target as Element).closest('button, a, summary, input:not([type=range], [type=radio])')) {
    e.preventDefault()
    setPlaying(!playing)
  }
})
addEventListener('resize', fit)
// On a phone nobody watches the island while they read, so the years wait for them.
new IntersectionObserver(([seen]) => {
  if (narrow.matches && playing && !seen!.isIntersecting) setPlaying(false)
}).observe(bottle)

/* A phone throws pages away when it needs the room. This finds the year again. */
const YEAR_KEY = 'holm.year'
let startsOver = false
try {
  const [code, ...kept] = JSON.parse(sessionStorage.getItem(YEAR_KEY) ?? '[]') as unknown[]
  if (code === onScreen()) [year, reached] = [0, 1].map((i) => (Number.isInteger(kept[i]) ? Math.min(YEARS, Math.max(1, kept[i] as number)) : 1)) as [number, number]
} catch {
  // Then it starts at the beginning.
}
addEventListener('pagehide', () => {
  try {
    if (startsOver) sessionStorage.removeItem(YEAR_KEY)
    else sessionStorage.setItem(YEAR_KEY, JSON.stringify([onScreen(), year, reached]))
  } catch {
    // Nothing is lost but the place.
  }
})
find('form').addEventListener('submit', () => (startsOver = true))

// Cloth for the page itself. style.css has a plain colour for when this is not wanted.
const { style } = document.documentElement
style.setProperty('--weave-red', `url(${woven(plain(24, 24, 'x'), 4).toDataURL()})`)
style.setProperty('--weave-ink', `url(${woven(plain(24, 24, 'k'), 4).toDataURL()})`)
style.setProperty('--border', `url(${woven(BORDER.map((row) => [...row]), 4).toDataURL()})`)

showHistory()
fillFamily()
showWorlds()
render()
fit()
document.fonts.ready.then(fit)
painter.prepare()
requestAnimationFrame(frame)
