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
  /** Which piece of land it is part of, or 0 for water. */
  mass: number
  /** How good the ground is without a river, 0 to 1. */
  soil: number
  /** The same with the water that is near, 0 to 1. */
  fertile: number
}

/** How the land lies. A chain is several islands with narrow water in between. */
export type Kind = 'round' | 'long' | 'chain' | 'volcano'

/** Never changed in place: when the land moves there is a new island, so that every year can keep its own. */
export interface Island {
  kind: Kind
  /** The mouth of the volcano, if there is one. */
  crater: { x: number; y: number } | null
  tiles: Tile[]
  /** What has moved since the beginning. Two islands of one seed with the same shape are the same. */
  shape: string
}

export function tileAt(island: Island, x: number, y: number): Tile | undefined {
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return undefined
  return island.tiles[y * WIDTH + x]
}

/**
 * Not `Math.hypot`: browsers round its last digit differently, and that is
 * enough for a phone and a laptop to grow different histories from one link.
 */
const length = (x: number, y: number): number => Math.sqrt(x * x + y * y)

/** Map rows are about twice as tall as columns are wide, in a terminal and here. */
export function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return length(a.x - b.x, (a.y - b.y) * 1.6)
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

/** How far from the edge of the map the ground begins to sink, in tiles, and how much further in that can be. */
const SHELF = 4
const RUGGED = 4
/** How round the corners of the map are, in tiles. */
const CORNER = 11

/** The ground before chance has been at it, and how much chance may change. */
interface Plan {
  lift(x: number, y: number): number
  rough: number
}

/** The ways a long island or a chain can lie: along the map, or slanted. */
const LIES = [[1, 0], [0.96, 0.28], [0.96, -0.28], [0.8, 0.6], [0.8, -0.6]] as const
/** How wide the water between two islands of a chain is at least, in tiles. */
const STRAIT = 3
/** An island of a chain that is smaller than this is only a rock, and left out. */
const ROCK = 14

/** From the middle of the map, along and across the way the island lies. Bent, since nothing on a map is straight. */
function lie(rng: Rng): (x: number, y: number) => { along: number; across: number } {
  const [cos, sin] = rng.pick(LIES, 'lie')
  const bend = rng.between(-0.016, 0.016, 'bend')
  return (x, y) => {
    const east = x - (WIDTH - 1) / 2
    const south = (y - (HEIGHT - 1) / 2) * 1.6
    const along = east * cos + south * sin
    return { along, across: south * cos - east * sin + bend * (along * along - 200) }
  }
}

const PLANS: Record<Kind, (rng: Rng, crater: { x: number; y: number }) => Plan> = {
  round: () => ({
    lift: (x, y) => (1 - length((x + 0.5) / WIDTH - 0.5, (y + 0.5) / HEIGHT - 0.5) * 2.1) * 0.75 + 0.08,
    rough: 0.9,
  }),
  long(rng) {
    const at = lie(rng)
    return {
      lift(x, y) {
        const { along, across } = at(x, y)
        return 0.68 - length(along / 27, across / 8) * 0.6
      },
      rough: 0.55,
    }
  },
  chain(rng) {
    const at = lie(rng)
    const count = rng.int(3, 5, 'islands')
    const islands = Array.from({ length: count }, (_, i) => ({
      along: ((i + 0.5) / count - 0.5) * 50 + rng.between(-2, 2, 'isle along', i),
      // To one side and then the other, so that there is room for all of them.
      across: (i % 2 ? 1 : -1) * rng.between(2, 9, 'isle across', i),
      size: rng.between(8.5, 12.5, 'isle size', i),
    }))
    return {
      lift(x, y) {
        const here = at(x, y)
        const shores = islands.map((o) => length(here.along - o.along, here.across - o.across) - o.size).sort((a, b) => a - b)
        // Halfway between two of them there is always water.
        const between = Math.max(0, STRAIT - (shores[1]! - shores[0]!))
        return 0.12 - shores[0]! * 0.055 - between * 0.35
      },
      rough: 0.5,
    }
  },
  volcano(_, crater) {
    return {
      lift(x, y) {
        const away = distance({ x, y }, crater)
        // Steep near the top, and the top itself is a hole.
        return away < 1 ? 0.8 : 0.78 - away * 0.034 + Math.max(0, 8 - away) * 0.06
      },
      rough: 0.4,
    }
  },
}

export function createIsland(rng: Rng): Island {
  const luck = rng.roll('kind')
  const kind: Kind = luck < 0.31 ? 'round' : luck < 0.52 ? 'long' : luck < 0.76 ? 'chain' : 'volcano'
  const top = { x: rng.int(22, 29, 'crater x'), y: rng.int(12, 15, 'crater y') }
  const { lift, rough } = PLANS[kind](rng, top)
  const tiles: Tile[] = []
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      // The ground sinks towards the edge of the map, or the coast would be cut off straight there.
      // Faster where high ground can lie close to it.
      const sideways = Math.max(0, CORNER - Math.min(x, WIDTH - 1 - x))
      const upright = Math.max(0, CORNER - Math.min(y, HEIGHT - 1 - y) * 1.6)
      const margin = CORNER - length(sideways, upright) - noise(rng, 'shelf', x / 5, y / 3) * RUGGED
      const sinks = Math.max(0, SHELF - margin) * ((kind === 'round' ? 0.52 : 1.1) / SHELF)
      const height = lift(x, y) + (noise(rng, 'height', x / 9, y / 6) - 0.5) * rough - sinks
      tiles.push({ x, y, height, land: height > 0.12, river: false, flowsTo: null, forest: false, coast: false, mass: 0, soil: 0, fertile: 0 })
    }
  }
  const island: Island = { kind, crater: kind === 'volcano' ? top : null, tiles, shape: '' }
  keepLargest(island, kind === 'chain' ? ROCK : Infinity)
  survey(island)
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

/** Finds the shores, and which land hangs together. */
function survey(island: Island): void {
  for (const t of island.tiles) {
    t.coast = t.land && neighbours(island, t).some((n) => !n.land)
    t.mass = 0
  }
  let masses = 0
  for (const start of island.tiles) {
    if (!start.land || start.mass > 0) continue
    start.mass = ++masses
    const queue = [start]
    for (let t = queue.pop(); t; t = queue.pop()) {
      for (const n of neighbours(island, t)) {
        if (!n.land || n.mass > 0) continue
        n.mass = masses
        queue.push(n)
      }
    }
  }
}

/** Whether someone could walk from one to the other. */
export function sameLand(island: Island, a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  return tileAt(island, a.x, a.y)!.mass === tileAt(island, b.x, b.y)!.mass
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

/** Drowns every piece of land but the largest, and those of at least `enough` tiles. */
function keepLargest(island: Island, enough: number): void {
  survey(island)
  const sizes = new Map<number, number>()
  for (const { mass } of island.tiles) if (mass > 0) sizes.set(mass, (sizes.get(mass) ?? 0) + 1)
  const [largest] = [...sizes].reduce((a, b) => (b[1] > a[1] ? b : a))
  for (const t of island.tiles) t.land = t.mass === largest || (sizes.get(t.mass) ?? 0) >= enough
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

const downstream = (island: Island, t: Tile): Tile | null => t.flowsTo && tileAt(island, t.flowsTo.x, t.flowsTo.y)!

/** The river from here to where it ends. The last tile is water, unless the land has just changed. */
function courseOf(island: Island, from: Tile): Tile[] {
  const course: Tile[] = []
  for (let t: Tile | null = from; t; t = downstream(island, t)) course.push(t)
  return course
}

/** Every river tile whose water comes past here, this one included. */
const upstreamOf = (island: Island, from: Tile): Set<Tile> =>
  new Set([from, ...island.tiles.filter((t) => t.river && courseOf(island, t).includes(from))])

/** The cheapest way from a tile to the nearest one that will do. `price` is for one step, and undefined where nothing can go. */
function wayOut(island: Island, from: Tile, ends: (t: Tile) => boolean, price: (t: Tile, next: Tile) => number | undefined): Tile[] | undefined {
  const cost = new Map([[from, 0]])
  const cameFrom = new Map<Tile, Tile>()
  const done = new Set<Tile>()
  while (true) {
    const open = [...cost.keys()].filter((t) => !done.has(t))
    if (open.length === 0) return undefined
    const t = open.reduce((a, b) => (cost.get(b)! < cost.get(a)! ? b : a))
    done.add(t)
    if (t !== from && ends(t)) {
      const way = [t]
      while (way[0] !== from) way.unshift(cameFrom.get(way[0]!)!)
      return way
    }
    for (const n of neighbours(island, t)) {
      const step = price(t, n)
      if (step === undefined || cost.get(t)! + step >= (cost.get(n) ?? Infinity)) continue
      cost.set(n, cost.get(t)! + step)
      cameFrom.set(n, t)
    }
  }
}

/** Lets a river run along these tiles. The last one is the water it ends in. */
function lay(island: Island, course: Tile[]): void {
  course.slice(0, -1).forEach((t, i) => {
    const { x, y } = course[i + 1]!
    Object.assign(tileAt(island, t.x, t.y)!, { river: true, flowsTo: { x, y }, forest: false })
  })
}

const copy = (island: Island): Tile[] => island.tiles.map((t) => ({ ...t }))
const named = (tiles: { x: number; y: number }[]) => tiles.map((t) => `${t.x}.${t.y}`).join('-')
const isAt = (places: { x: number; y: number }[], t: Tile) => places.some((o) => o.x === t.x && o.y === t.y)

/** A river has to lose and find at least this many tiles, or nobody would notice. */
const NOTICED = 3
/** How far uphill a quake can push a river, in height. */
const PUSHED = 0.08
/** How much further a river would rather run than climb by 1. */
const CLIMB = 15

/**
 * The same island after the river closest to `at` has left its bed and found
 * another way to the sea, or into another river. Undefined if there is none in
 * reach, or none that can get out. `taken` is where it cannot go.
 */
export function moveRiver(rng: Rng, island: Island, at: { x: number; y: number }, reach: number, taken: { x: number; y: number }[]): Island | undefined {
  const rivers = island.tiles.filter((t) => t.river)
  const breaks = rivers.filter((t) => distance(t, at) <= reach).sort((a, b) => distance(a, at) - distance(b, at))
  for (const from of breaks) {
    // The old bed dries up as far as the place where other water joins it.
    const bed = new Set<Tile>()
    for (let t = downstream(island, from); t?.river; t = downstream(island, t)) {
      if (rivers.filter((r) => downstream(island, r) === t).length > 1) break
      bed.add(t)
    }
    if (bed.size < NOTICED) continue
    const upstream = upstreamOf(island, from)

    // The easiest way out: short, and uphill only if it must be.
    const course = wayOut(
      island,
      from,
      (t) => !t.land || t.river,
      (t, n) => {
        if (bed.has(n) || upstream.has(n) || isAt(taken, n) || n.height > from.height + PUSHED) return undefined
        // Keeps away from the old bed, or the river would hardly have moved.
        const beside = neighbours(island, n).some((o) => bed.has(o)) ? 2 : 0
        return 1 + Math.max(0, n.height - t.height) * CLIMB + beside + rng.roll('new bed', n.x, n.y)
      },
    )
    if (!course || course.length - 2 < NOTICED) continue

    const moved: Island = { ...island, tiles: copy(island), shape: `${island.shape}/${named(course)}` }
    for (const t of bed) Object.assign(tileAt(moved, t.x, t.y)!, { river: false, flowsTo: null })
    lay(moved, course)
    water(moved)
    return moved
  }
  return undefined
}

/** Fewer tiles than this are only a high or a low tide. */
const TURNED = 4
/** How ragged a new shore is, in tiles. */
const RAGGED = 1.2

export interface Tide {
  island: Island
  /** The tiles that were sea and are land now, or the other way round. */
  turned: Tile[]
}

/**
 * The same island after the sea has gone out around `at`, if that was water, or
 * come in over it, if that was land. Undefined if there is hardly anything to
 * turn. `seats` stay dry, `taken` is where rivers cannot go.
 */
export function turnTide(rng: Rng, island: Island, at: { x: number; y: number }, reach: number, seats: { x: number; y: number }[], taken: { x: number; y: number }[]): Tide | undefined {
  const rises = !tileAt(island, at.x, at.y)!.land
  const next: Island = { ...island, tiles: copy(island) }
  const turning = next.tiles.filter((t) => {
    if (t.land === rises || (!isAt([at], t) && distance(t, at) + rng.roll('tide', t.x, t.y) * RAGGED > reach)) return false
    // There is always sea along the glass.
    if (rises) return t.x > 0 && t.y > 0 && t.x < WIDTH - 1 && t.y < HEIGHT - 1
    return !seats.some((s) => Math.abs(s.x - t.x) <= 1 && Math.abs(s.y - t.y) <= 1)
  })
  if (turning.length < TURNED) return undefined

  for (const t of turning) {
    const roll = rng.roll('sea bed', t.x, t.y)
    if (rises) Object.assign(t, { land: true, height: 0.18 + roll * 0.08, soil: 0.4 + roll * 0.2 })
    else Object.assign(t, { land: false, height: -roll * 0.05, soil: 0, fertile: 0, forest: false })
  }
  let longer: Tile[][] = []
  if (rises) longer = reachTheSea(rng, next, taken)
  else cutShort(next)
  const turned = turning.filter((t) => t.land === rises)
  if (turned.length < TURNED) return undefined
  survey(next)
  water(next)
  next.shape += `/${rises ? 'up' : 'down'} ${named(turned)} ${longer.map(named).join(' ')}`
  return { island: next, turned }
}

/** Where the sea has come in, rivers end sooner, and what was below that has no water left. */
function cutShort(island: Island): void {
  const rivers = island.tiles.filter((t) => t.flowsTo)
  const fed = new Set(rivers.map((t) => downstream(island, t)))
  const wet = new Set<Tile>()
  for (const spring of rivers) {
    if (fed.has(spring)) continue
    for (const t of courseOf(island, spring)) {
      if (!t.land) break
      wet.add(t)
    }
  }
  for (const t of rivers) if (!wet.has(t)) Object.assign(t, { river: false, flowsTo: null })
}

/** Where the sea has gone out, rivers have further to run. Returns the new stretches. */
function reachTheSea(rng: Rng, island: Island, taken: { x: number; y: number }[]): Tile[][] {
  const stretches: Tile[][] = []
  for (const mouth of island.tiles.filter((t) => t.river)) {
    const dry = downstream(island, mouth)!
    if (!dry.land || dry.river) continue
    const upstream = upstreamOf(island, mouth)
    const course = wayOut(
      island,
      mouth,
      (t) => !t.land || (t.river && !courseOf(island, t).at(-1)!.land),
      (t, n) => (upstream.has(n) || isAt(taken, n) ? undefined : 1 + Math.max(0, n.height - t.height) * CLIMB + rng.roll('new mouth', n.x, n.y)),
    )
    if (course) {
      lay(island, course)
      stretches.push(course)
    }
    // Nowhere to go, so the water stays where it was.
    else Object.assign(dry, { land: false, height: 0, soil: 0 })
  }
  return stretches
}
