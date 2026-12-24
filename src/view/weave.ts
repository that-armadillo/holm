/** Weaving: cloth is rows of stitches, and each stitch is the letter of a dye. Bare thread is a space. */
import type { EventType } from '../data/events.ts'
import type { Power } from '../data/powers.ts'
import { YEARS } from '../sim/simulate.ts'
import type { History } from './history.ts'
import { DEED_WEAVES, inColours, YEAR_WEAVES, type Motif } from './motifs.ts'

export type Cloth = string[][]

export const BARE = ' '

/** The dyes of the page. style.css has the same ones for everything that is not woven. */
export const DYES: Record<string, string> = {
  k: '#171c33',
  B: '#2b4c7a',
  b: '#5b8fb5',
  /** The ground of the page, a little darker than anything woven on it. */
  x: '#6d1f1b',
  r: '#7d2620',
  R: '#c2402e',
  o: '#cc7430',
  y: '#eab23c',
  w: '#efe3c8',
  g: '#5f8a52',
  G: '#355a3c',
  n: '#5d3726',
  s: '#a5a096',
  /** Of the two tribes, as their roofs are on the island. */
  1: '#c94a38',
  2: '#6450bd',
}

export const plain = (width: number, height: number, dye: string): Cloth => Array.from({ length: height }, () => Array<string>(width).fill(dye))

export function fillIn(cloth: Cloth, x: number, y: number, width: number, height: number, dye: string): void {
  for (let j = Math.max(0, y); j < Math.min(cloth.length, y + height); j++) {
    for (let i = Math.max(0, x); i < Math.min(cloth[j]!.length, x + width); i++) cloth[j]![i] = dye
  }
}

/** Weaves a motif in, with its upper left corner here. */
export function put(cloth: Cloth, rows: Motif, x: number, y: number): void {
  rows.forEach((row, j) =>
    [...row].forEach((dye, i) => {
      if (dye !== '.' && cloth[y + j]?.[x + i] !== undefined) cloth[y + j]![x + i] = dye
    }),
  )
}

/* The cloth of years */

export const YEARS_TALL = 22
/** The rows between the two borders. */
const [TOP, FOOT] = [2, YEARS_TALL - 3]

const columnOf = (year: number, width: number) => Math.floor(((year - 1) / (YEARS - 1)) * (width - 1))

/** What gets a picture, if there is room for it. What comes first here gets its room first. */
const TOLD: [EventType, keyof typeof YEAR_WEAVES][] = [
  ['landing', 'ship'],
  ['eruption', 'mountain'],
  ['temple', 'temple'],
  ['wonder', 'tower'],
  ['peace', 'hands'],
  ['settle', 'house'],
  ['plague', 'grave'],
  ['flood', 'waves'],
  ['depose', 'crown'],
  ['drought', 'sun'],
  ['famine', 'bowl'],
  ['split', 'crown'],
  ['abandon', 'ruin'],
  ['boom', 'barley'],
  ['trade', 'hands'],
  ['raid', 'fire'],
]

export interface YearCloth {
  /** All 500 years, as if they were done. */
  cloth: Cloth
  /** The columns with what the god did, from and up to. */
  deeds: [number, number][]
}

/** The whole history as one band of cloth. Where a picture is does not depend on how far it is woven. */
export function weaveYears({ world, snapshots, chapters }: Pick<History, 'world' | 'snapshots' | 'chapters'>, width: number): YearCloth {
  const cloth = plain(width, YEARS_TALL, 'w')
  const taken: [number, number][] = []
  const free = (from: number, to: number) => from >= 0 && to <= width && taken.every(([a, b]) => to < a || from > b)

  for (const { from } of chapters.slice(1)) for (let y = TOP; y <= FOOT; y += 2) cloth[y]![columnOf(from, width)] = 'k'

  snapshots.forEach(({ war, year }, i) => {
    if (!war || snapshots[i - 1]?.war) return
    const end = snapshots.slice(i).find((later) => !later.war)?.year ?? YEARS
    const from = columnOf(year, width)
    const to = Math.max(from + 3, columnOf(end, width))
    fillIn(cloth, from, TOP, to - from, FOOT - TOP + 1, 'R')
    if (to - from >= 9) put(cloth, YEAR_WEAVES.spears, (from + to - 7) >> 1, 7)
    taken.push([from, to])
  })

  const deeds = world.outcomes.flatMap(({ act, event }): [number, number][] => {
    if (event === null) return []
    const rows: Motif = DEED_WEAVES[act.power as Power]
    const wide = rows[0]!.length + 4
    const from = Math.min(width - wide, Math.max(0, columnOf(act.year, width) - (wide >> 1)))
    fillIn(cloth, from, TOP, wide, FOOT - TOP + 1, 'k')
    fillIn(cloth, from + 1, TOP, wide - 2, FOOT - TOP + 1, 'y')
    put(cloth, rows, from + 2, (YEARS_TALL - rows.length) >> 1)
    return [[from, from + wide]]
  })
  taken.push(...deeds)

  for (const [type, name] of TOLD) {
    for (const event of world.events) {
      if (event.type !== type) continue
      const own = event.tribe === 1 ? '2' : '1'
      const rows = inColours(YEAR_WEAVES[name], own, own === '1' ? '2' : '1')
      const wide = rows[0]!.length
      // The first ones are at the very edge.
      const from = Math.max(1, columnOf(event.year, width) - (wide >> 1))
      if (!free(from, from + wide)) continue
      put(cloth, rows, from, FOOT - rows.length)
      taken.push([from, from + wide])
    }
  }

  for (let x = 0; x < width; x++) {
    cloth[0]![x] = cloth[YEARS_TALL - 1]![x] = 'y'
    cloth[1]![x] = cloth[YEARS_TALL - 2]![x] = x % 4 < 2 ? 'r' : 'k'
  }
  return { cloth, deeds }
}

/** The cloth as far as the years have been seen. What the god did is no secret, so that it can be found again. */
export function wovenUpTo({ cloth, deeds }: YearCloth, year: number): Cloth {
  const last = Math.max(1, columnOf(year, cloth[0]!.length))
  return cloth.map((row) => row.map((dye, x) => (x <= last || deeds.some(([from, to]) => x >= from && x < to) ? dye : BARE)))
}

/* Drawing it */

const shades = new Map<string, string[]>()

/** Wool never takes a dye quite evenly. */
function shadesOf(dye: string): string[] {
  let found = shades.get(dye)
  if (!found) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(DYES[dye]!.slice(i, i + 2), 16)) as [number, number, number]
    // A dark dye shows it less.
    const uneven = Math.min(1, (r + g + b) / 420)
    found = [-7, -2, 2, 6].map((d) => `rgb(${[r, g, b].map((part) => Math.round(part + d * uneven)).join(' ')})`)
    shades.set(dye, found)
  }
  return found
}

/** Draws cloth on a canvas, `size` pixels for each stitch. `thread` is the colour of what is still bare. */
export function draw(canvas: HTMLCanvasElement, cloth: Cloth, size: number, thread = '#b5a996'): void {
  const width = cloth[0]!.length * size
  const height = cloth.length * size
  // Setting the size also wipes the canvas.
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')!
  const shade = Math.max(1, Math.round(size / 5))
  cloth.forEach((row, y) =>
    row.forEach((dye, x) => {
      if (dye === BARE) {
        if (y % 2) return
        c.fillStyle = thread
        c.fillRect(x * size, y * size, size, Math.max(1, Math.round(size / 3)))
        return
      }
      c.fillStyle = shadesOf(dye)[(x * 7 + y * 13 + ((x * y) % 5)) % 4]!
      c.fillRect(x * size, y * size, size, size)
    }),
  )
  // The thread below lies in the shadow of the one above it.
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = 'rgb(0 0 0 / 0.15)'
  for (let y = 0; y < cloth.length; y++) c.fillRect(0, (y + 1) * size - shade, width, shade)
  if (size >= 4) {
    c.fillStyle = 'rgb(0 0 0 / 0.07)'
    for (let x = 0; x < cloth[0]!.length; x++) c.fillRect((x + 1) * size - 1, 0, 1, height)
  }
}

export function woven(cloth: Cloth, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  draw(canvas, cloth, size)
  return canvas
}
