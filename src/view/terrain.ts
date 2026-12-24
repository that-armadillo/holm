import { HEIGHT, tileAt, WIDTH, type Island } from '../sim/island.ts'
import { Rng } from '../sim/rng.ts'
import { ART_H, ART_W, MAP_X, MAP_Y, TILE_H, TILE_W } from './bottle.ts'

const SHORE = 0.12
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

type Band = [upTo: number, colour: string]
const SEA: Band[] = [
  [-0.24, '#1f5c78'],
  [-0.08, '#27708a'],
  [0.05, '#33889a'],
  [SHORE, '#4ea7a8'],
]
const LAND: Band[] = [
  [0.165, '#e3cf95'],
  [0.36, '#7fae55'],
  [0.52, '#69994c'],
  [0.64, '#7d8f57'],
  [0.78, '#8b8779'],
  [0.9, '#a5a197'],
  [9, '#eef0e6'],
]
const DRY_LAND: Band[] = [
  [0.165, '#e6d29a'],
  [0.36, '#c0ac58'],
  [0.52, '#a99a4e'],
  [0.64, '#998b56'],
  [0.78, '#938872'],
  [0.9, '#a5a197'],
  [9, '#e2e0d2'],
]

export interface Tree {
  x: number
  y: number
  kind: 'pine' | 'oak'
}

export interface Terrain {
  /** Whether something can stand on this pixel: land, and not in a river. */
  dry(x: number, y: number): boolean
  /** Land, rivers included. */
  land(x: number, y: number): boolean
  fertile(x: number, y: number): number
  /** Sorted from back to front. */
  trees: Tree[]
  /** Where the open sea has waves, well away from the shore. */
  waves: { x: number; y: number }[]
  /** The bare ground. Drawn when first asked for. */
  ground(drought: boolean, scale: number): HTMLCanvasElement
}

/** The tile drawn at this spot. */
export const tileOf = (x: number, y: number) => ({ x: Math.floor((x - MAP_X) / TILE_W), y: Math.floor((y - MAP_Y) / TILE_H) })

/** Where the middle of a tile is drawn. */
export const centre = (tile: { x: number; y: number }) => ({
  x: MAP_X + tile.x * TILE_W + 2,
  y: MAP_Y + tile.y * TILE_H + 4,
})

/** Heights between the tiles, so the coast curves. Middles of land tiles always stay land. */
export function heights(island: Island, seed: string): Float32Array {
  const rng = new Rng(seed)
  const bumps = Array.from({ length: 64 * 64 }, (_, i) => rng.roll('bump', i) - 0.5)
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  const tile = (x: number, y: number) => {
    const t = tileAt(island, x, y)
    if (t) return t.land ? Math.max(0.17, t.height) : Math.min(0.07, t.height)
    const out = Math.max(-x, x - WIDTH + 1, (-y) * 1.6, (y - HEIGHT + 1) * 1.6)
    // Goes on from the sea at the edge of the map, or that edge would show.
    const edge = tileAt(island, Math.min(WIDTH - 1, Math.max(0, x)), Math.min(HEIGHT - 1, Math.max(0, y)))!
    return Math.min(-0.12, edge.height) - out * 0.05
  }
  // Worked out once for each tile that the picture reaches, not again for every pixel.
  const [left, top] = [Math.floor(-(MAP_X + 2) / TILE_W), Math.floor(-(MAP_Y + 4) / TILE_H)]
  const across = Math.ceil(ART_W / TILE_W) + 2
  const down = Math.ceil(ART_H / TILE_H) + 2
  const tiles = Array.from({ length: across * down }, (_, i) => tile(left + (i % across), top + Math.floor(i / across)))
  const ground = (x: number, y: number) => tiles[(y - top) * across + x - left]!
  const smooth = (value: (x: number, y: number) => number, x: number, y: number) => {
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const top = mix(value(x0, y0), value(x0 + 1, y0), x - x0)
    return mix(top, mix(value(x0, y0 + 1), value(x0 + 1, y0 + 1), x - x0), y - y0)
  }
  const bump = (x: number, y: number) => bumps[(y & 63) * 64 + (x & 63)]!
  const out = new Float32Array(ART_W * ART_H)
  for (let y = 0; y < ART_H; y++) {
    for (let x = 0; x < ART_W; x++) {
      const base = smooth(ground, (x - MAP_X - 2) / TILE_W, (y - MAP_Y - 4) / TILE_H)
      out[y * ART_W + x] = base + smooth(bump, x / 3.5, y / 3.5) * 0.08
    }
  }
  return out
}

export const isLand = (height: number) => height > SHORE

function riverPixels(island: Island, seed: string, height: Float32Array): Set<number> {
  const rng = new Rng(seed)
  const upstream = new Map<string, number>()
  const rivers = island.tiles.filter((t) => t.river)
  for (const start of rivers) {
    for (let t = start; t.flowsTo; ) {
      const next = tileAt(island, t.flowsTo.x, t.flowsTo.y)!
      upstream.set(`${next.x},${next.y}`, (upstream.get(`${next.x},${next.y}`) ?? 0) + 1)
      t = next
    }
  }
  // No river runs through the middle of every tile it crosses.
  const bedOf = (t: { x: number; y: number }) => {
    const { x, y } = centre(t)
    return { x: x + rng.int(-2, 2, 'bed x', t.x, t.y), y: y + rng.int(-2, 2, 'bed y', t.x, t.y) }
  }
  const wet = new Set<number>()
  for (const t of rivers) {
    if (!t.flowsTo) continue
    const a = bedOf(t)
    const b = bedOf(t.flowsTo)
    const wide = (upstream.get(`${t.x},${t.y}`) ?? 0) > 3
    const steps = 12
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(a.x + ((b.x - a.x) * i) / steps)
      const y = Math.round(a.y + ((b.y - a.y) * i) / steps)
      for (const [dx, dy] of wide ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0]]) {
        const p = (y + dy!) * ART_W + x + dx!
        if (isLand(height[p]!)) wet.add(p)
      }
    }
  }
  return wet
}

function growTrees(island: Island, seed: string, dry: Terrain['dry']): Tree[] {
  const rng = new Rng(seed)
  const trees: Tree[] = []
  for (const t of island.tiles) {
    if (!t.forest) continue
    for (let i = 0; i < 2; i++) {
      const x = MAP_X + t.x * TILE_W + rng.int(0, 4, 'tree x', t.x, t.y, i)
      const y = MAP_Y + t.y * TILE_H + i * 4 + rng.int(0, 3, 'tree y', t.x, t.y, i)
      const pine = rng.chance(t.height > 0.42 ? 0.9 : 0.15, 'pine', t.x, t.y, i)
      if (dry(x, y) && dry(x + 1, y)) trees.push({ x, y, kind: pine ? 'pine' : 'oak' })
    }
  }
  return trees.sort((a, b) => a.y - b.y)
}

function openSea(seed: string, land: Terrain['land']): Terrain['waves'] {
  const rng = new Rng(seed)
  return Array.from({ length: 160 }, (_, i) => ({ x: rng.int(0, ART_W - 1, 'wave x', i), y: rng.int(0, ART_H - 1, 'wave y', i) })).filter(({ x, y }) =>
    [-3, 0, 3, 6].every((d) => [-3, 0, 3].every((e) => !land(x + d, y + e))),
  )
}

/** `scale` is how many pixels to draw for each art pixel. */
function paint(height: Float32Array, rivers: Set<number>, land: Band[], scale: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = ART_W * scale)
  const h = (canvas.height = ART_H * scale)
  const wet = new Float32Array(ART_W * ART_H)
  for (const p of rivers) wet[p] = 1

  // Between the art pixels, so coasts and rivers get smoother rather than blockier.
  const between = (from: Float32Array): Float32Array => {
    if (scale === 1) return from
    const out = new Float32Array(w * h)
    for (let y = 0; y < h; y++) {
      const ay = Math.min(ART_H - 1.001, Math.max(0, (y + 0.5) / scale - 0.5))
      const y0 = Math.floor(ay)
      for (let x = 0; x < w; x++) {
        const ax = Math.min(ART_W - 1.001, Math.max(0, (x + 0.5) / scale - 0.5))
        const x0 = Math.floor(ax)
        const p = y0 * ART_W + x0
        const top = from[p]! + (from[p + 1]! - from[p]!) * (ax - x0)
        const low = from[p + ART_W]! + (from[p + ART_W + 1]! - from[p + ART_W]!) * (ax - x0)
        out[y * w + x] = top + (low - top) * (ay - y0)
      }
    }
    return out
  }
  const heights = between(height)
  const water = between(wet)
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : heights[y * w + x]!)
  const landAt = (x: number, y: number) => isLand(at(x, y))
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
  const colours = (bands: Band[]) => bands.map(([upTo, hex]) => ({ upTo, colour: rgb(hex) }))
  const [seaBands, landBands] = [colours(SEA), colours(land)]
  const shade = (bands: typeof seaBands, value: number) => (bands.find(({ upTo }) => value < upTo) ?? bands.at(-1)!).colour
  const [RIVER, CLIFF, FOAM, LIGHT, SHADOW] = ['#4a9fb0', '#a88a58', '#c4e6d6', '#fffad6', '#262a42'].map(rgb)

  const c = canvas.getContext('2d')!
  const image = c.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x
      const value = heights[p]!
      const dither = (BAYER[(y & 3) * 4 + (x & 3)]! / 15 - 0.5) * 0.05
      const river = water[p]! >= 0.5
      let [r, g, b] = SHADOW!
      if (isLand(value)) {
        ;[r, g, b] = river ? RIVER! : shade(landBands, value < 0.2 ? value : value + dither)
        // Light falls from the upper left.
        const slope = value > 0.3 && !river ? at(x + 2 * scale, y + 2 * scale) - at(x - 2 * scale, y - 2 * scale) + dither : 0
        if (Math.abs(slope) >= 0.05) {
          const [tint, much] = slope > 0 ? [LIGHT!, 0.2] : [SHADOW!, 0.24]
          r += (tint[0] - r) * much
          g += (tint[1] - g) * much
          b += (tint[2] - b) * much
        }
      } else if (landAt(x, y - scale) || landAt(x, y - 1)) [r, g, b] = CLIFF!
      else if (landAt(x - scale, y) || landAt(x + scale, y) || landAt(x, y + scale) || landAt(x, y - 2 * scale)) [r, g, b] = FOAM!
      else [r, g, b] = shade(seaBands, value + dither)
      image.data.set([r, g, b, 255], p * 4)
    }
  }
  c.putImageData(image, 0, 0)
  return canvas
}

export function createTerrain(island: Island, seed: string): Terrain {
  const height = heights(island, seed)
  const rivers = riverPixels(island, seed, height)
  const grounds = new Map<string, HTMLCanvasElement>()
  const land = (x: number, y: number) => isLand(height[y * ART_W + x] ?? -1)
  const dry = (x: number, y: number) => land(x, y) && !rivers.has(y * ART_W + x)
  return {
    dry,
    land,
    fertile(x, y) {
      const tile = tileOf(x, y)
      return tileAt(island, tile.x, tile.y)?.fertile ?? 0
    },
    trees: growTrees(island, seed, dry),
    waves: openSea(seed, land),
    ground(drought, scale) {
      const key = `${drought} ${scale}`
      const drawn = grounds.get(key) ?? paint(height, rivers, drought ? DRY_LAND : LAND, scale)
      grounds.set(key, drawn)
      return drawn
    },
  }
}
