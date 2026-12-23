import { NAME_STYLES } from '../data/names.ts'
import { YEARS } from '../sim/simulate.ts'
import { ART_H, ART_W, inside } from './bottle.ts'
import { clamp, MAX_ZOOM, project, WHOLE, zoomAt, type Camera } from './camera.ts'
import { Painter, CLOSE_FROM } from './draw.ts'
import { createHistory, type Line, type Place, type Snapshot } from './history.ts'
import { ROOFS } from './sprites.ts'
import { centre } from './terrain.ts'

const LATELY = 7
/** For how many years the map names a town after something happened there. */
const NEWS = 3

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

const seed = new URLSearchParams(location.search).get('seed')?.trim() || 'holm'
const history = createHistory(seed)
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
let playing = false
let dragging = false
let open: Place | null = null
/** Moves water, fire and people, also while the years stand still. */
let seconds = 0
let camera = WHOLE
let goal = WHOLE

const snapshotOf = (y: number): Snapshot => history.snapshots[y - 1]!
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1)

/* Things that stay the same for the whole history */

function entry({ event, text }: Line): HTMLElement {
  const item = make('li')
  item.append(make('b', '', String(event.year)), make('span', '', text))
  return item
}

find<HTMLInputElement>('#seed').value = seed
document.title = `Holm, grown from ${seed}`
scrub.max = String(YEARS)

const lately = history.lines.map((line) => ({ line, item: entry(line) }))
find('#lately ol').append(...lately.map(({ item }) => item).toReversed())

const buttons = history.places.map((place) => {
  const button = make('button', 'place') as HTMLButtonElement
  button.type = 'button'
  button.append(make('span', 'tag', place.name))
  button.addEventListener('click', (e) => {
    e.stopPropagation()
    openStory(place)
  })
  return { place, button }
})
find('#places').append(...buttons.map(({ button }) => button))

const share = (y: number) => `${((y - 1) / (YEARS - 1)) * 100}%`
for (const { from } of history.chapters.slice(1)) {
  const mark = make('i', 'chapter')
  mark.style.left = share(from)
  find('#marks').append(mark)
}
history.snapshots.forEach((s, i) => {
  if (!s.war || history.snapshots[i - 1]?.war) return
  const end = history.snapshots.slice(i).find((later) => !later.war)?.year ?? YEARS
  const mark = make('i', 'war')
  mark.style.left = share(s.year)
  mark.style.right = `calc(100% - ${share(end)})`
  find('#marks').prepend(mark)
})

/* The story of one place */

let storyItems: { line: Line; item: HTMLElement }[] = []

function openStory(place: Place): void {
  open = place
  storyItems = place.story.map((line) => ({ line, item: entry(line) }))
  find('#story h2').textContent = place.name
  find('#story ol').replaceChildren(...storyItems.map(({ item }) => item))
  render()
  story.scrollTop = 0
  find('#story h2').focus({ preventScroll: true })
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
}

function about(place: Place, now: Snapshot): string {
  const town = now.towns.find((t) => t.x === place.x && t.y === place.y)
  if (!town) return `In ${now.year}, nobody lives here yet.`
  if (town.goneSince !== null) return `In ruins since ${town.goneSince}. The town was founded in ${town.founded}.`
  const tribe = now.tribes[town.tribe]!
  const people = `${town.pop} people`
  const rule = town.freeUnder
    ? `${people}, free of ${tribe.name} and led by ${town.freeUnder}.`
    : tribe.capital === town.id
      ? `${people}. ${tribe.ruler} rules ${tribe.name} from here.`
      : `${people} of ${tribe.name}, under ${tribe.ruler}.`
  return town.wonder ? `${rule} Home of ${town.wonder}.` : rule
}

/* Showing a year */

function paint(): void {
  painter.paint(snapshotOf(year), seconds, camera.zoom >= CLOSE_FROM)
  painter.show(screen, camera)
}

/** Shows the island from where the camera now is, and keeps the town buttons on their towns. */
function look(): void {
  const pixel = bottle.clientWidth / ART_W
  for (const { place, button } of buttons) {
    const { x, y } = centre(place)
    const at = project(camera, x + 0.5, y + 0.5)
    button.style.left = `${(at.x / ART_W) * 100}%`
    button.style.top = `${(at.y / ART_H) * 100}%`
    // No room above the town for its name: put it below.
    button.classList.toggle('low', at.y * pixel < 17 * camera.zoom + 28)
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
  scrub.value = String(year)
  scrub.setAttribute('aria-valuetext', `Year ${year}`)
  find('#year').textContent = String(year)
  find('#age').textContent = history.chapters.findLast((c) => c.from <= year)!.title
  find('#trouble').textContent = [now.war && 'War', now.drought && 'Drought'].filter(Boolean).join(' and ')
  playButton.textContent = playing ? 'Pause' : year === YEARS ? 'Replay' : 'Play'

  const past = lately.filter(({ line }) => line.event.year <= year)
  const shown = new Set(past.slice(-LATELY))
  for (const each of lately) each.item.hidden = !shown.has(each)
  const news = new Set(past.filter(({ line }) => year - line.event.year < NEWS).map(({ line }) => line.event.town))

  for (const { place, button } of buttons) {
    const town = now.towns.find((t) => t.x === place.x && t.y === place.y)
    button.hidden = !town
    button.classList.toggle('open', place === open)
    button.classList.toggle('news', town !== undefined && news.has(town.id))
    button.setAttribute('aria-label', town && town.goneSince !== null ? `Ruins of ${place.name}` : place.name)
  }

  find('#tribes').replaceChildren(
    ...now.tribes.map((tribe, i) => {
      const towns = now.towns.filter((t) => t.tribe === i && t.goneSince === null && !t.freeUnder)
      const people = towns.reduce((sum, t) => sum + t.pop, 0)
      const item = make('li', '', capital(tribe.name))
      item.append(make('i', 'ruler', ` under ${tribe.ruler}`), ' ')
      item.style.setProperty('--roof', ROOFS[i]!.r)
      item.append(make('span', '', `${towns.length} ${towns.length === 1 ? 'town' : 'towns'}, ${people} people`))
      return item
    }),
  )

  story.hidden = !open
  find('#lately').hidden = open !== null
  if (open) {
    find('#story .about').textContent = about(open, now)
    // Someone reading the latest line keeps seeing the latest line.
    const following = playing && story.scrollTop > 0 && story.scrollHeight - story.scrollTop - story.clientHeight < 40
    for (const { line, item } of storyItems) item.hidden = line.event.year > year
    if (following) story.scrollTop = story.scrollHeight
  }
  paint()
}

/* Time */

const speed = () => Number(find<HTMLInputElement>('#speeds :checked').value)

function setPlaying(on: boolean): void {
  if (on && year === YEARS) year = 1
  playing = on
  render()
}

let last = 0
let owed = 0
let sincePaint = 0
function frame(time: number): void {
  const passed = Math.min(0.25, (time - last) / 1000)
  last = time
  if (playing && !dragging) {
    owed += passed * speed()
    const steps = Math.floor(owed)
    if (steps > 0) {
      owed -= steps
      year = Math.min(YEARS, year + steps)
      if (year === YEARS) playing = false
      render()
    }
  }
  if (camera !== goal) {
    const near = Math.abs(goal.zoom / camera.zoom - 1) < 0.004 && Math.hypot(goal.x - camera.x, goal.y - camera.y) * camera.zoom < 0.5
    const part = near || calm.matches ? 1 : 1 - Math.exp(-passed * 14)
    const mix = (a: number, b: number) => a + (b - a) * part
    camera = part === 1 ? goal : { x: mix(camera.x, goal.x), y: mix(camera.y, goal.y), zoom: mix(camera.zoom, goal.zoom) }
    look()
  }
  sincePaint += passed
  if (sincePaint > (camera.zoom >= CLOSE_FROM ? 0.08 : 0.4) && !calm.matches) {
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
  const wide = beside ? find('#stage').clientWidth : document.documentElement.clientWidth - 6
  // Everything above and below the bottle stays on screen with it.
  const rest = find('header').offsetHeight + find('#time').offsetHeight + 38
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
    const { starts, ends } = pick(NAME_STYLES).towns
    return (pick(starts) + pick(ends)).toLowerCase()
  }
  return `${word()} ${word()}`
}

find('#surprise').addEventListener('click', () => {
  location.search = String(new URLSearchParams({ seed: surprise() }))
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
bottle.addEventListener('click', closeStory)
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeStory()
  if (!(e.target as Element).closest('input') && !e.metaKey && !e.ctrlKey) {
    if (e.key === '+' || e.key === '=') zoomBy(1.7)
    if (e.key === '-') zoomBy(1 / 1.7)
    const arrow = ARROWS[e.key]
    if (arrow && goal.zoom > 1) {
      e.preventDefault()
      moveTo({ ...goal, x: goal.x + (arrow[0] * 60) / goal.zoom, y: goal.y + (arrow[1] * 60) / goal.zoom })
    }
  }
  if (e.key === ' ' && !(e.target as Element).closest('button, input:not([type=range])')) {
    e.preventDefault()
    setPlaying(!playing)
  }
})
addEventListener('resize', fit)

render()
fit()
document.fonts.ready.then(fit)
setTimeout(() => painter.prepare(), 200)
requestAnimationFrame(frame)
