import { HEIGHT, tileAt, WIDTH, type Island } from '../sim/island.ts'
import { Rng } from '../sim/rng.ts'
import { ART_H, ART_W, inSea, MAP_X, MAP_Y, TILE_H, TILE_W } from './bottle.ts'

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
  fertile(x: number, y: number): number
  /** Sorted from back to front. */
  trees: Tree[]
  fair: HTMLCanvasElement
  drought: HTMLCanvasElement
}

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
    return -0.12 - out * 0.05
  }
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
      const base = smooth(tile, (x - MAP_X - 2) / TILE_W, (y - MAP_Y - 4) / TILE_H)
      out[y * ART_W + x] = base + smooth(bump, x / 3.5, y / 3.5) * 0.08
    }
  }
  return out
}

export const isLand = (height: number) => height > SHORE

function riverPixels(island: Island, height: Float32Array): Set<number> {
  const upstream = new Map<string, number>()
  const rivers = island.tiles.filter((t) => t.river)
  for (const start of rivers) {
    for (let t = start; t.flowsTo; ) {
      const next = tileAt(island, t.flowsTo.x, t.flowsTo.y)!
      upstream.set(`${next.x},${next.y}`, (upstream.get(`${next.x},${next.y}`) ?? 0) + 1)
      t = next
    }
  }
  const wet = new Set<number>()
  for (const t of rivers) {
    if (!t.flowsTo) continue
    const a = centre(t)
    const b = centre(t.flowsTo)
    const wide = (upstream.get(`${t.x},${t.y}`) ?? 0) > 3
    for (let i = 0; i <= 8; i++) {
      const bend = Math.round(Math.sin((i / 8) * Math.PI) * ((t.x * 7 + t.y * 3) % 2 ? 1 : -1))
      const x = Math.round(a.x + ((b.x - a.x) * i) / 8) + (a.x === b.x ? bend : 0)
      const y = Math.round(a.y + ((b.y - a.y) * i) / 8) + (a.y === b.y ? bend : 0)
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

function paint(height: Float32Array, rivers: Set<number>, land: Band[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = ART_W
  canvas.height = ART_H
  const c = canvas.getContext('2d')!
  const at = (x: number, y: number) => height[y * ART_W + x] ?? -1
  for (let y = 0; y < ART_H; y++) {
    for (let x = 0; x < ART_W; x++) {
      if (!inSea(x, y)) continue
      const h = at(x, y)
      const dither = (BAYER[(y & 3) * 4 + (x & 3)]! / 15 - 0.5) * 0.05
      const shade = (bands: Band[], value: number) => bands.find(([upTo]) => value < upTo)?.[1] ?? bands.at(-1)![1]
      if (rivers.has(y * ART_W + x)) c.fillStyle = '#4a9fb0'
      else if (isLand(h)) {
        c.fillStyle = shade(land, h < 0.2 ? h : h + dither)
      } else if (isLand(at(x, y - 1))) c.fillStyle = '#a88a58'
      else if ([at(x - 1, y), at(x + 1, y), at(x, y + 1), at(x, y - 2)].some(isLand)) c.fillStyle = '#c4e6d6'
      else c.fillStyle = shade(SEA, h + dither)
      c.fillRect(x, y, 1, 1)
      // Light falls from the upper left.
      if (isLand(h) && h > 0.3 && !rivers.has(y * ART_W + x)) {
        const slope = at(x + 2, y + 2) - at(x - 2, y - 2) + dither
        if (Math.abs(slope) < 0.05) continue
        c.fillStyle = slope > 0 ? 'rgba(255, 250, 214, 0.2)' : 'rgba(38, 42, 66, 0.24)'
        c.fillRect(x, y, 1, 1)
      }
    }
  }
  return canvas
}

export function createTerrain(island: Island, seed: string): Terrain {
  const height = heights(island, seed)
  const rivers = riverPixels(island, height)
  const dry = (x: number, y: number) => isLand(height[y * ART_W + x] ?? -1) && !rivers.has(y * ART_W + x)
  return {
    dry,
    fertile: (x, y) => tileAt(island, Math.floor((x - MAP_X) / TILE_W), Math.floor((y - MAP_Y) / TILE_H))?.fertile ?? 0,
    trees: growTrees(island, seed, dry),
    fair: paint(height, rivers, LAND),
    drought: paint(height, rivers, DRY_LAND),
  }
}
