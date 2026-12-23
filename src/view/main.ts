import { NAME_STYLES } from '../data/names.ts'
import { YEARS } from '../sim/simulate.ts'
import { ART_H, ART_W } from './bottle.ts'
import { Painter } from './draw.ts'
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
const art = document.createElement('canvas')
const painter = new Painter(art, history)
const screen = find<HTMLCanvasElement>('canvas')
const calm = matchMedia('(prefers-reduced-motion: reduce)')

const bottle = find('#bottle')
const scrub = find<HTMLInputElement>('#scrub')
const playButton = find('#play')
const story = find('#story')

let year = 1
let playing = false
let dragging = false
let open: Place | null = null
let tick = 0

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
  const { x, y } = centre(place)
  button.type = 'button'
  button.style.left = `${((x + 0.5) / ART_W) * 100}%`
  button.style.top = `${((y + 0.5) / ART_H) * 100}%`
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

function show(): void {
  painter.paint(snapshotOf(year), tick)
  const c = screen.getContext('2d')!
  c.imageSmoothingEnabled = false
  c.clearRect(0, 0, screen.width, screen.height)
  c.drawImage(art, 0, 0, screen.width, screen.height)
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
  show()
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
let sinceTick = 0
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
  sinceTick += passed
  if (sinceTick > 0.4 && !calm.matches) {
    sinceTick = 0
    tick++
    show()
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
  show()
}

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
  if (e.key === ' ' && !(e.target as Element).closest('button, input:not([type=range])')) {
    e.preventDefault()
    setPlaying(!playing)
  }
})
addEventListener('resize', fit)

render()
fit()
document.fonts.ready.then(fit)
requestAnimationFrame(frame)
