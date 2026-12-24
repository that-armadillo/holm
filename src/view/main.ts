import { NAME_STYLES } from '../data/names.ts'
import { POWERS, type Power } from '../data/powers.ts'
import { PRAYERS } from '../data/prayers.ts'
import { tellEvent } from '../chronicle/tell.ts'
import { HEIGHT, tileAt, WIDTH } from '../sim/island.ts'
import { RULES, YEARS } from '../sim/simulate.ts'
import { EVENTS } from '../data/events.ts'
import { nameOf, NUMBERS, type Intervention, type Prayer } from '../sim/world.ts'
import { readActs, readCode, writeActs, writeCode } from './acts.ts'
import { bookOf } from './book.ts'
import { ART_H, ART_W, inside } from './bottle.ts'
import { clamp, MAX_ZOOM, project, unproject, WHOLE, zoomAt, type Camera } from './camera.ts'
import { Painter, CLOSE_FROM, SKETCH_H, SKETCH_W } from './draw.ts'
import { familyOf, GENERATION, homeOf, householdsOf, listed, livingIn, type Family, type FamilyLine } from './family.ts'
import { askedIn, createHistory, peoplesOf, type Line, type MythView, type Place, type Snapshot } from './history.ts'
import { leadsTo, loadShelf, shelve, storeShelf } from './shelf.ts'
import { FINE, ROOFS } from './sprites.ts'
import { centre, tileOf } from './terrain.ts'

const LATELY = 7
/** For how many years the map names a town after something happened there. */
const NEWS = 3
/** How long a headline stays while the years go by, in milliseconds, and how old it can be, in years. */
const READ = 1800
const STALE = 15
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

const asked = readCode(location.search)
const seed = asked?.seed ?? 'holm'
/** In the order they were done, which need not be the order of their years. */
let acts = asked?.acts ?? readActs(new URLSearchParams(location.search).get('acts'))
let history = createHistory(seed, acts)
/** Which family is followed, and what became of it. Null if they never lived in this history. */
let kin = asked?.kin
let family: Family | null = kin ? familyOf(history, kin) : null
const painter = new Painter(history)
const screen = find<HTMLCanvasElement>('canvas')
const calm = matchMedia('(prefers-reduced-motion: reduce)')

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
/** The power that the next pick on the island will use. */
let aiming: Power | null = null
/** Moves water, fire and people, also while the years stand still. */
let seconds = 0
let camera = WHOLE
let goal = WHOLE

const snapshotOf = (y: number): Snapshot => history.snapshots[y - 1]!
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1)

/* Things that stay the same for the whole history */

const peoples = peoplesOf(history.world)
const NAMES = new RegExp(`\\b(${[...peoples.keys()].join('|')})\\b`)

/** Every name wears the colour of its people, so it is clear whose side everyone is on. */
function coloured(text: string): (Node | string)[] {
  // Splitting by a group keeps what matched, at the odd places.
  return text.split(NAMES).map((part, i) => (i % 2 ? make('span', `people${peoples.get(part)}`, part) : part))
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
find<HTMLInputElement>('#rules').value = String(RULES)
document.title = `Holm, grown from ${seed}`
scrub.max = String(YEARS)

/* Things that change when the god does something */

let lately: { line: Line; item: HTMLElement }[] = []
let buttons: { place: Place; button: HTMLButtonElement; plea: HTMLElement }[] = []
/** On the timeline, wars and chapters, with the years they run from and to. */
let marks: { mark: HTMLElement; from: number; to: number }[] = []

const share = (y: number) => `${((y - 1) / (YEARS - 1)) * 100}%`
function showHistory(): void {
  lately = history.lines.map((line) => ({ line, item: entry(line) }))
  find('#news ol').replaceChildren(...lately.map(({ item }) => item).toReversed())

  buttons = history.places.map((place) => {
    const button = make('button', 'place') as HTMLButtonElement
    button.type = 'button'
    const tag = make('span', 'tag', place.name)
    const plea = make('small')
    tag.append(plea)
    button.append(tag)
    button.addEventListener('click', (e) => {
      e.stopPropagation()
      if (aiming) act(place)
      else openStory(place)
    })
    return { place, button, plea }
  })
  find('#places').replaceChildren(...buttons.map(({ button }) => button))

  marks = []
  history.snapshots.forEach((s, i) => {
    if (!s.war || history.snapshots[i - 1]?.war) return
    const end = history.snapshots.slice(i).find((later) => !later.war)?.year ?? YEARS
    const mark = make('i', 'war')
    mark.style.left = share(s.year)
    marks.push({ mark, from: s.year, to: end })
  })
  const pin = (kind: string, y: number) => {
    const mark = make('i', kind)
    mark.style.left = share(y)
    return mark
  }
  marks.push(...history.chapters.slice(1).map(({ from }) => ({ mark: pin('chapter', from), from, to: from })))
  // What the god did is no secret, so that it can be found again.
  const deeds = history.world.outcomes.filter(({ event }) => event !== null).map(({ act }) => pin('act', act.year))
  find('#marks').replaceChildren(...marks.map(({ mark }) => mark), ...deeds)
  showMarks()
}

/** Nothing on the timeline tells what is still to come, not even how long a war will last. */
function showMarks(): void {
  for (const { mark, from, to } of marks) {
    mark.hidden = from > reached
    if (to > from) mark.style.right = `calc(100% - ${share(Math.min(to, reached))})`
  }
}

/* The god */

const more = find('#more')

function say(text: string): void {
  find('#word').replaceChildren(...coloured(text))
  unfold(false)
}

/** Shows two lines, with a way to read the rest if there is more. */
function unfold(whole: boolean): void {
  const word = find('#word')
  word.classList.toggle('whole', whole)
  more.hidden = !whole && word.scrollHeight <= word.clientHeight + 1
  more.textContent = whole ? 'Less' : 'More'
  more.setAttribute('aria-expanded', String(whole))
}

more.addEventListener('click', () => unfold(!find('#word').classList.contains('whole')))

const powers = (Object.keys(POWERS) as Power[]).map((power) => {
  const { name, cost } = POWERS[power]
  const button = make('button', '', `${name} `) as HTMLButtonElement
  button.type = 'button'
  button.append(make('small', '', String(cost)))
  button.setAttribute('aria-label', `${name}, costs ${cost} belief`)
  button.addEventListener('click', () => aim(aiming === power ? null : power))
  find('#powers').append(button)
  return { power, button }
})

function aim(power: Power | null): void {
  aiming = power
  if (power) playing = false
  bottle.classList.toggle('aiming', power !== null)
  say(power ? POWERS[power].aim : '')
  render()
  look()
}

/** Grows the island again with these acts. Everything before `from` stays as it was, and what comes after has not been seen yet. */
function rewrite(next: Intervention[], from: number): void {
  const { outcomes } = history.world
  const had = new Set(outcomes.filter((o) => o.event !== null).map((o) => o.act))
  acts = next
  history = createHistory(seed, acts)
  family = kin ? familyOf(history, kin) : null
  reached = Math.max(year, Math.min(reached, from - 1))
  painter.follow(history)
  painter.prepare()
  const lost = history.world.outcomes.find((o) => o.event === null && had.has(o.act))
  if (lost) say(`Your ${lost.act.power} in ${lost.act.year} no longer happens: ${lost.refused === 'belief' ? 'too little belief by then' : 'nothing is there now'}.`)

  window.history.replaceState(null, '', `?${onScreen()}`)
  showHistory()
  fillFamily()
  note('')
  showWorlds()
  const same = open && history.places.find((p) => p.x === open!.x && p.y === open!.y)
  open = null
  if (same) fillStory(same)
  render()
  look()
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
  rewrite([...acts, done], year)
  if (find('#word').textContent) return
  const answered = history.world.events.filter((e) => e.type === 'answer' && e.causes[1] === outcome.event).map((e) => String(e.vars.town))
  const thanks = answered.length > 0 ? `You answered ${listed(answered)}. ` : ''
  say(thanks + (history.lines.find(({ event }) => event.id === outcome.event)?.text ?? ''))
}

find('#undo').addEventListener('click', () => {
  const last = acts.at(-1)
  if (!last) return
  aim(null)
  say(`Your ${last.power} in ${last.year} never happened.`)
  rewrite(acts.slice(0, -1), last.year)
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

/** The newest version of a story, beside what really happened. */
function mythCard({ tribe, figure, truth, told }: MythView): HTMLElement {
  const card = make('article', 'myth')
  const now = told.at(-1)!
  const title = told.length > 1 ? figure : String(now.event.vars.story)
  const who = make('p', 'about')
  who.append('Told by ', ...coloured(history.world.tribes[tribe]!.name), ` in ${now.event.year}`)
  const words = make('p')
  words.append(...coloured(now.text))
  const really = make('p', 'truth')
  really.append(make('b', '', `What happened in ${truth.event.year}`), ...coloured(truth.text))
  card.append(make('h3', '', capital(title)), who, words, really)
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
      const { tribe, figure, told } = myth
      const card = mythCard(myth)
      if (told.length > 1) {
        const older = make('details') as HTMLDetailsElement
        older.dataset.myth = `${tribe} ${figure}`
        older.open = opened.has(older.dataset.myth)
        const list = make('ol')
        list.append(...told.slice(0, -1).map(entry))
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

const plainButton = (text: string, onClick: () => void): HTMLButtonElement => {
  const button = make('button', '', text) as HTMLButtonElement
  button.type = 'button'
  button.addEventListener('click', onClick)
  return button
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

/** From its beginning, or at one event in it. */
function openStory(place: Place, at?: Line): void {
  fillStory(place)
  render()
  story.scrollTop = 0
  find('#story h2').focus({ preventScroll: true })
  const here = at && storyItems.find(({ line }) => line.event.id === at.event.id)?.item
  if (here) {
    here.classList.add('here')
    here.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' })
    return
  }
  // On a phone the story is below the bottle.
  if (find('#reading').getBoundingClientRect().top > innerHeight - 160) {
    find('#time').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' })
  }
}

function closeStory(): void {
  if (!open) return
  const button = buttons.find(({ place }) => place === open)?.button
  const hadFocus = story.contains(document.activeElement)
  open = null
  render()
  if (hadFocus && !button?.hidden) button?.focus({ preventScroll: true })
  // Far down a long story on a phone, the shorter list would begin above the screen.
  const reading = find('#reading')
  if (reading.getBoundingClientRect().top < 0) reading.scrollIntoView()
}

/** What a town wants from the god, and what it has learned to expect. */
function pleas(town: { id: number }): string {
  const { prayers, events } = history.world
  const asked = askedIn(history.world, year).find((p) => p.town === town.id)
  const past = prayers.filter((p) => p.town === town.id && p.ended && p.ended.year <= year && p.ended.how !== 'dropped')
  const heard = past.filter((p) => p.ended!.how === 'heard').length
  const count = (n: number) => NUMBERS[n] ?? n
  const memory =
    past.length === 0 ? '' : past.length === 1 ? ` You ${heard ? 'answered' : 'did not answer'} its only prayer so far.` : ` You have answered ${count(heard)} of its ${count(past.length)} prayers.`
  return memory + (asked ? ` ${tellEvent(history.world, events[asked.event]!)} You have until ${asked.until}.` : '')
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
  const above: { x: number; y: number }[] = []
  for (const { place, button } of buttons) {
    const { x, y } = centre(place)
    const at = project(camera, x + 0.5, y + 0.5)
    button.style.left = `${(at.x / ART_W) * 100}%`
    button.style.top = `${(at.y / ART_H) * 100}%`
    // No room above the town for its name, or another name there already: put it below.
    const crowded = above.some((o) => Math.abs(o.x - at.x) * pixel < 70 && Math.abs(o.y - at.y) * pixel < 22)
    const low = at.y * pixel < 17 * camera.zoom + (button.classList.contains('asks') ? 48 : 28) || (!button.hidden && crowded)
    if (!low && !button.hidden) above.push(at)
    button.classList.toggle('low', low)
    button.classList.toggle('away', !inside(Math.round(at.x), Math.round(at.y)))
  }
  bottle.style.setProperty('--closeness', String(camera.zoom))
  bottle.classList.toggle('close', camera.zoom >= 2)
  bottle.classList.toggle('zoomed', camera.zoom > 1)
  zoomIn.disabled = goal.zoom >= MAX_ZOOM
  zoomOut.disabled = goal.zoom <= 1
  paint()
}

function render(): void {
  const now = snapshotOf(year)
  if (year > reached) {
    reached = year
    showMarks()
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

  const belief = Math.floor(now.belief)
  find<HTMLMeterElement>('meter').value = belief
  find('#belief b').textContent = String(belief)
  for (const { power, button } of powers) {
    button.disabled = year === YEARS || now.belief < POWERS[power].cost
    button.setAttribute('aria-pressed', String(aiming === power))
  }
  if (aiming && powers.find(({ power }) => power === aiming)!.button.disabled) aim(null)
  find<HTMLButtonElement>('#undo').disabled = acts.length === 0

  const past = lately.filter(({ line }) => line.event.year <= year)
  const shown = new Set(past.slice(-LATELY))
  for (const each of lately) each.item.hidden = !shown.has(each)
  const news = new Set(past.filter(({ line }) => year - line.event.year < NEWS).map(({ line }) => line.event.town))

  showPassing(past)

  const asked = askedIn(history.world, year)
  showAsking(asked)
  for (const { place, button, plea } of buttons) {
    const town = now.towns.find((t) => t.x === place.x && t.y === place.y)
    const wish = town && asked.find((p) => p.town === town.id)
    button.hidden = !town
    button.classList.toggle('asks', wish !== undefined)
    plea.textContent = wish ? `asks ${PRAYERS[wish.kind].ask}` : ''
    button.classList.toggle('open', place === open)
    button.classList.toggle('news', town !== undefined && news.has(town.id))
    button.setAttribute('aria-label', town && town.goneSince !== null ? `Ruins of ${place.name}` : wish ? `${place.name}, ${plea.textContent}` : place.name)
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
      item.append(make('span', `people${i}`, capital(tribe.name)), ` ${VIEW_OF_GOD[tribe.stance]}`)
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
  paint()
}

/** The last big thing that happened, for those who cannot see the list of news. */
const passing = find('#passing')
let headline: Line | FamilyLine | undefined
let headlineAt = 0
let pleasShown = ''

/** What towns want, above the news. */
function showAsking(asked: Prayer[]): void {
  const shown = `${writeActs(acts)} ${asked.map((p) => p.event).join()}`
  if (pleasShown === shown) return
  pleasShown = shown
  find('#asking').replaceChildren(
    ...asked.map((p) => {
      const town = history.world.towns[p.town]!
      const row = make('li')
      const button = plainButton('', () => openStory(history.places.find((o) => o.x === town.x && o.y === town.y)!))
      button.append(...coloured(town.name), ` asks ${PRAYERS[p.kind].ask}, until ${p.until}`)
      row.append(button)
      return row
    }),
  )
}

function showPassing(past: typeof lately): void {
  const latest = past.findLast(({ line }) => {
    const { type } = line.event
    return EVENTS[type].weight === 3 || type === 'plague' || type === 'famine' || type === 'myth'
  })?.line
  const ours = family?.lines.findLast((line) => line.headline !== null && line.year <= year)
  // What happens to one's own people comes first.
  const news = ours && ours.year >= (latest?.event.year ?? 0) ? ours : latest
  const at = news && ('headline' in news ? news.year : news.event.year)
  const next = at !== undefined && year - at < STALE ? news : undefined
  if (next === headline || (playing && !history.moments.has(year) && performance.now() - headlineAt < READ)) return
  headline = next
  headlineAt = performance.now()
  passing.replaceChildren(...(next ? [make('b', '', String(at)), ...coloured(capital('headline' in next ? next.headline! : nameOf(next.event)))] : []))
}

passing.addEventListener('click', () => {
  if (!headline) return
  if ('headline' in headline) {
    read('family')
    find('#reading').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' })
    return
  }
  const { event } = headline
  const town = history.world.towns.find((t) => t.id === event.town)
  const place = town && history.places.find((p) => p.x === town.x && p.y === town.y)
  if (place) openStory(place, headline)
})

/* Time */

const speed = () => Number(find<HTMLInputElement>('#speeds :checked').value)

function setPlaying(on: boolean): void {
  if (on && year === YEARS) year = 1
  if (on && aiming) aim(null)
  // What was said about the last act has been read by now.
  if (on) say('')
  playing = on
  rate = speed()
  render()
}

/** How fast the years go by right now. */
let rate = 0

/** Lets time pass, more slowly for a while when a war or a disaster comes. */
function advance(passed: number): void {
  const wanted = speed()
  const busy = Array.from({ length: HELD }, (_, i) => year - i).some((y) => history.moments.has(y))
  rate = busy ? Math.min(wanted, EASED) : rate + (wanted - rate) * (1 - Math.exp(-passed * 3))
  owed += passed * rate
  const before = year
  while (owed >= 1 && year < YEARS) {
    owed--
    year++
    // Never past the year in which it begins, however fast it goes.
    if (history.moments.has(year)) owed = 0
  }
  if (year === before) return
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
  // Scrolling on a phone hides the address bar, which counts as a resize. What is open stays open.
  unfold(find('#word').classList.contains('whole'))
  const beside = innerWidth > 820
  const wide = beside ? find('#stage').clientWidth : document.documentElement.clientWidth - 6
  // Everything above and below the bottle stays on screen with it.
  const rest = find('header').offsetHeight + warning.offsetHeight + find('#god').offsetHeight + find('#time').offsetHeight + 50
  const tall = beside ? Math.max(ART_H, innerHeight - rest) : Infinity
  const scale = Math.min(wide / ART_W, tall / ART_H)
  const whole = Math.ceil(scale * devicePixelRatio)
  bottle.style.width = `${ART_W * scale}px`
  bottle.style.height = `${ART_H * scale}px`
  screen.width = ART_W * whole
  screen.height = ART_H * whole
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
  const middle = open && factor > 1 ? centre(open) : goal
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

bottle.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return
  if (fingers.size === 0) {
    dragged = false
    travelled = 0
  }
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
    moveTo({ ...camera, x: camera.x - dx / camera.zoom, y: camera.y - dy / camera.zoom }, true)
  }
})
for (const end of ['pointerup', 'pointercancel'] as const) {
  addEventListener(end, (e) => {
    fingers.delete(e.pointerId)
    if (fingers.size === 0) bottle.classList.remove('dragging')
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
  render()
})
scrub.addEventListener('pointerdown', () => (dragging = true))
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => (dragging = false))
playButton.addEventListener('click', () => setPlaying(!playing))
find('#close').addEventListener('click', closeStory)
bottle.addEventListener('click', (e) => {
  if (!aiming) return closeStory()
  const { x, y } = onBottle(e)
  const spot = unproject(camera, x, y)
  const tile = tileOf(spot.x, spot.y)
  if (tile.x < 0 || tile.y < 0 || tile.x >= WIDTH || tile.y >= HEIGHT) say('That is beyond your island.')
  else act(tile)
})
addEventListener('keydown', (e) => {
  if (book.open) return
  if (e.key === 'Escape') {
    if (aiming) aim(null)
    else closeStory()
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

showHistory()
fillFamily()
showWorlds()
render()
fit()
document.fonts.ready.then(fit)
painter.prepare()
requestAnimationFrame(frame)
