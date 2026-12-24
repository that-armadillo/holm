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
  /** How good the ground is without a river, 0 to 1. */
  soil: number
  /** The same with the water that is near, 0 to 1. */
  fertile: number
}

/** Never changed in place: when the land moves there is a new island, so that every year can keep its own. */
export interface Island {
  tiles: Tile[]
  /** What has moved since the beginning. Two islands of one seed with the same shape are the same. */
  shape: string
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
      tiles.push({ x, y, height, land: height > 0.12, river: false, flowsTo: null, forest: false, coast: false, soil: 0, fertile: 0 })
    }
  }
  const island: Island = { tiles, shape: '' }
  keepLargestLandmass(island)
  for (const t of tiles) t.coast = t.land && neighbours(island, t).some((n) => !n.land)
  carveRivers(rng, island)
  for (const t of tiles) {
    if (!t.land) continue
    const lowland = Math.max(0, 1 - Math.abs(t.height - 0.3) * 1.8)
    t.soil = lowland * (0.25 + noise(rng, 'soil', t.x / 5, t.y / 5) * 0.6)
    t.forest = !t.river && !t.coast && t.height < 0.66 && noise(rng, 'forest', t.x / 5, t.y / 4) > 0.5
  }
  water(island)
  return island
}

/** Land beside a river is better land. */
function water(island: Island): void {
  for (const t of island.tiles) {
    if (t.land) t.fertile = Math.min(1, t.soil + (around(island, t.x, t.y, 1).some((n) => n.river) ? 0.35 : 0))
  }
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

/** A river has to lose and find at least this many tiles, or nobody would notice. */
const NOTICED = 3
/** How far uphill a quake can push a river, in height. */
const PUSHED = 0.08

/**
 * The same island after the river closest to `at` has left its bed and found
 * another way to the sea, or into another river. Undefined if there is none in
 * reach, or none that can get out. `taken` is where it cannot go.
 */
export function moveRiver(rng: Rng, island: Island, at: { x: number; y: number }, reach: number, taken: { x: number; y: number }[]): Island | undefined {
  const next = (t: Tile) => t.flowsTo && tileAt(island, t.flowsTo.x, t.flowsTo.y)!
  const rivers = island.tiles.filter((t) => t.river)
  const breaks = rivers.filter((t) => distance(t, at) <= reach).sort((a, b) => distance(a, at) - distance(b, at))
  for (const from of breaks) {
    // The old bed dries up as far as the place where other water joins it.
    const bed = new Set<Tile>()
    for (let t = next(from); t?.river; t = next(t)) {
      if (rivers.filter((r) => next(r) === t).length > 1) break
      bed.add(t)
    }
    if (bed.size < NOTICED) continue
    const upstream = new Set([from])
    for (const r of rivers) {
      const course: Tile[] = []
      for (let t: Tile | null = r; t; t = next(t)) {
        course.push(t)
        if (t === from) for (const above of course) upstream.add(above)
      }
    }
    const closed = (t: Tile) => bed.has(t) || upstream.has(t) || taken.some((o) => o.x === t.x && o.y === t.y)

    // The easiest way out: short, and uphill only if it must be.
    const cost = new Map([[from, 0]])
    const cameFrom = new Map<Tile, Tile>()
    const done = new Set<Tile>()
    let end: Tile | undefined
    while (!end) {
      const open = [...cost.keys()].filter((t) => !done.has(t))
      if (open.length === 0) break
      const t = open.reduce((a, b) => (cost.get(b)! < cost.get(a)! ? b : a))
      done.add(t)
      if (t !== from && (!t.land || t.river)) {
        end = t
        break
      }
      for (const n of neighbours(island, t)) {
        if (closed(n) || n.height > from.height + PUSHED) continue
        const climb = Math.max(0, n.height - t.height) * 15
        // Keeps away from the old bed, or the river would hardly have moved.
        const beside = neighbours(island, n).some((o) => bed.has(o)) ? 2 : 0
        const total = cost.get(t)! + 1 + climb + beside + rng.roll('new bed', n.x, n.y)
        if (total >= (cost.get(n) ?? Infinity)) continue
        cost.set(n, total)
        cameFrom.set(n, t)
      }
    }
    if (!end) continue
    const course = [end]
    while (course[0] !== from) course.unshift(cameFrom.get(course[0]!)!)
    if (course.length - 2 < NOTICED) continue

    const moved: Island = { tiles: island.tiles.map((t) => ({ ...t })), shape: `${island.shape}/${course.map((t) => `${t.x}.${t.y}`).join('-')}` }
    for (const t of bed) Object.assign(tileAt(moved, t.x, t.y)!, { river: false, flowsTo: null })
    course.slice(0, -1).forEach((t, i) => {
      const { x, y } = course[i + 1]!
      Object.assign(tileAt(moved, t.x, t.y)!, { river: true, flowsTo: { x, y }, forest: false })
    })
    water(moved)
    return moved
  }
  return undefined
}
