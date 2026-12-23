import type { Rng } from './rng.ts'

export const WIDTH = 52
export const HEIGHT = 28

export interface Tile {
  x: number
  y: number
  height: number
  land: boolean
  river: boolean
  /** The next tile downstream, for rivers. */
  flowsTo: { x: number; y: number } | null
  forest: boolean
  coast: boolean
  /** 0 to 1. */
  fertile: number
}

export interface Island {
  tiles: Tile[]
}

export function tileAt(island: Island, x: number, y: number): Tile | undefined {
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return undefined
  return island.tiles[y * WIDTH + x]
}

/** Map rows are about twice as tall as columns are wide, in a terminal and here. */
export function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, (a.y - b.y) * 1.6)
}

export function around(island: Island, x: number, y: number, radius: number): Tile[] {
  const found: Tile[] = []
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const tile = tileAt(island, x + dx, y + dy)
      if (tile) found.push(tile)
    }
  }
  return found
}

export function createIsland(rng: Rng): Island {
  const tiles: Tile[] = []
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const nx = (x + 0.5) / WIDTH - 0.5
      const ny = (y + 0.5) / HEIGHT - 0.5
      const falloff = 1 - Math.hypot(nx, ny) * 2.1
      const height = falloff * 0.75 + (noise(rng, 'height', x / 9, y / 6) - 0.5) * 0.9 + 0.08
      tiles.push({ x, y, height, land: height > 0.12, river: false, flowsTo: null, forest: false, coast: false, fertile: 0 })
    }
  }
  const island: Island = { tiles }
  keepLargestLandmass(island)
  for (const t of tiles) t.coast = t.land && neighbours(island, t).some((n) => !n.land)
  carveRivers(rng, island)
  for (const t of tiles) {
    if (!t.land) continue
    const lowland = Math.max(0, 1 - Math.abs(t.height - 0.3) * 1.8)
    const water = around(island, t.x, t.y, 1).some((n) => n.river) ? 0.35 : 0
    t.fertile = Math.min(1, lowland * (0.25 + noise(rng, 'soil', t.x / 5, t.y / 5) * 0.6) + water)
    t.forest = !t.river && !t.coast && t.height < 0.66 && noise(rng, 'forest', t.x / 5, t.y / 4) > 0.5
  }
  return island
}

function neighbours(island: Island, t: Tile): Tile[] {
  return [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].flatMap(([dx, dy]) => tileAt(island, t.x + dx!, t.y + dy!) ?? [])
}

function noise(rng: Rng, name: string, x: number, y: number): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const fx = smooth(x - x0)
  const fy = smooth(y - y0)
  const corner = (dx: number, dy: number) => rng.roll('noise', name, x0 + dx, y0 + dy)
  const top = corner(0, 0) * (1 - fx) + corner(1, 0) * fx
  const bottom = corner(0, 1) * (1 - fx) + corner(1, 1) * fx
  return top * (1 - fy) + bottom * fy
}

function keepLargestLandmass(island: Island): void {
  const seen = new Set<Tile>()
  let largest = new Set<Tile>()
  for (const start of island.tiles) {
    if (!start.land || seen.has(start)) continue
    const mass = new Set([start])
    const queue = [start]
    for (let t = queue.pop(); t; t = queue.pop()) {
      for (const n of neighbours(island, t)) {
        if (n.land && !mass.has(n)) {
          mass.add(n)
          queue.push(n)
        }
      }
    }
    for (const t of mass) seen.add(t)
    if (mass.size > largest.size) largest = mass
  }
  for (const t of island.tiles) t.land = largest.has(t)
}

/** Floods the land inward from the sea, lowest first, so every river has a way out. */
function carveRivers(rng: Rng, island: Island): void {
  const downstream = new Map<Tile, Tile>()
  const reached = new Set(island.tiles.filter((t) => !t.land))
  const edge = [...reached]
  while (edge.length > 0) {
    let lowest = 0
    for (let i = 1; i < edge.length; i++) if (edge[i]!.height < edge[lowest]!.height) lowest = i
    const t = edge.splice(lowest, 1)[0]!
    for (const n of neighbours(island, t)) {
      if (reached.has(n)) continue
      reached.add(n)
      downstream.set(n, t)
      edge.push(n)
    }
  }
  const sources: Tile[] = []
  const high = island.tiles.filter((t) => t.land && !t.coast).sort((a, b) => b.height - a.height)
  const wanted = rng.int(3, 5, 'rivers')
  for (const t of high) {
    if (sources.length === wanted) break
    if (sources.every((s) => distance(s, t) > 8)) sources.push(t)
  }
  for (const source of sources) {
    for (let t: Tile | undefined = source; t?.land; t = downstream.get(t)) {
      const next = downstream.get(t)
      t.river = true
      t.flowsTo = next ? { x: next.x, y: next.y } : null
    }
  }
}
