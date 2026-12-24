/** What moves on the island when nothing is happening. All of it follows from the year and a clock. */
import { ART_H, ART_W, inSea, MAP_X, MAP_Y, TILE_H, TILE_W } from './bottle.ts'
import { HEIGHT, WIDTH } from '../sim/island.ts'
import type { Snapshot, TownView } from './history.ts'
import type { HistoryEvent } from '../sim/world.ts'
import type { Spot, Thing } from './people.ts'
import { centre, type Terrain } from './terrain.ts'

/**
 * A spot part of the way from one town to another. Nobody walks in a straight
 * line, and the way back is the same as the way there.
 */
export function onWay(a: Spot, b: Spot, along: number): Spot {
  if (a.x > b.x || (a.x === b.x && a.y > b.y)) return onWay(b, a, 1 - along)
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const length = Math.hypot(dx, dy) || 1
  const phase = (a.x * 7 + a.y * 13 + b.x * 3 + b.y * 5) % 7
  const aside = Math.sin(along * Math.PI) * Math.sin(along * Math.PI * 3 + phase) * Math.min(6, length * 0.12)
  return { x: a.x + dx * along - (dy / length) * aside, y: a.y + dy * along + (dx / length) * aside }
}

export interface Road {
  spots: Spot[]
  /** Old roads and trading roads are worn right through the grass. */
  worn: boolean
}

/** For how many years after settlers left there is no path to see yet, and when it is a road. */
const TRODDEN = 4
const WORN = 60

/** The ways between a town and the towns that grew out of it, and between those that trade. */
export function roadsIn(now: Snapshot, events: HistoryEvent[], terrain: Terrain): Road[] {
  const living = now.towns.filter((t) => t.goneSince === null)
  const roads: Road[] = []
  const lay = (a: TownView | undefined, b: TownView | undefined, worn: boolean) => {
    if (!a || !b || a === b) return
    const [from, to] = [centre(a), centre(b)]
    const steps = Math.ceil(Math.hypot(from.x - to.x, from.y - to.y))
    const spots = Array.from({ length: steps + 1 }, (_, i) => onWay(from, to, i / steps))
    // With water in between they take the boat.
    if (spots.every(({ x, y }) => terrain.land(Math.round(x), Math.round(y)))) roads.push({ spots, worn })
  }
  for (const e of events) {
    if (e.type !== 'settle' || now.year - e.year < TRODDEN) continue
    lay(living.find((t) => t.name === e.vars.from), living.find((t) => t.id === e.town), now.year - e.year >= WORN)
  }
  if (now.pact) lay(living.find((t) => t.id === now.pact![0]), living.find((t) => t.id === now.pact![1]), true)
  return roads
}

const moorings = new WeakMap<Terrain, Map<number, Spot | null>>()

/** The nearest open water that a town can fish in, if there is any. */
function mooring(town: TownView, terrain: Terrain): Spot | null {
  const known = moorings.get(terrain) ?? new Map<number, Spot | null>()
  moorings.set(terrain, known)
  const before = known.get(town.id)
  if (before !== undefined) return before
  const middle = centre(town)
  const open = ({ x, y }: Spot) => [-7, 0, 7].every((dx) => [-3, 0, 3].every((dy) => inSea(x + dx, y + dy) && !terrain.land(x + dx, y + dy)))
  let found: Spot | null = null
  for (let reach = 10; reach <= 36 && !found; reach += 2) {
    for (let i = 0; i < 16 && !found; i++) {
      const angle = ((i + town.id) / 16) * Math.PI * 2
      const spot = { x: Math.round(middle.x + Math.cos(angle) * reach), y: Math.round(middle.y + Math.sin(angle) * reach) }
      if (open(spot)) found = spot
    }
  }
  known.set(town.id, found)
  return found
}

/** Out fishing, never far from home. */
export function skiff(town: TownView, terrain: Terrain, seconds: number): Thing[] {
  const spot = mooring(town, terrain)
  if (!spot) return []
  const time = seconds / 9 + town.id
  return [{ x: spot.x + Math.sin(time) * 4, y: spot.y + (Math.sin(seconds * 1.3 + town.id) > 0 ? 1 : 0), picture: 'skiff', flip: Math.cos(time) < 0 }]
}

const MIDDLE = { x: MAP_X + (WIDTH * TILE_W) / 2, y: MAP_Y + (HEIGHT * TILE_H) / 2 }

/** Two small flocks that follow the shore around the island. */
export function gulls(seconds: number): Thing[] {
  return [0, 1].flatMap((flock) => {
    const angle = (seconds / 26 + flock * 2.6) * (flock ? -1 : 1)
    const x = MIDDLE.x + Math.cos(angle) * 104 + Math.sin(seconds / 5 + flock) * 6
    const y = MIDDLE.y + Math.sin(angle) * 84 + Math.cos(seconds / 7) * 5
    return [0, 1, 2].map((i): Thing => ({
      x: x - i * 6 + (i === 1 ? 2 : 0),
      y: y + (i % 2) * 5,
      picture: (Math.floor(seconds * 2.5) + i * 2 + flock) % 5 < 2 ? 'gull2' : 'gull',
    }))
  })
}

/** Soft round shapes, drawn once. */
const shadows = [
  [[0, 0, 34, 12], [22, -7, 24, 10], [-24, 4, 20, 8]],
  [[0, 0, 26, 10], [-18, -5, 18, 8]],
  [[0, 0, 40, 13], [-28, 6, 24, 8], [26, 5, 22, 9]],
]
let drawn: HTMLCanvasElement[] = []
const WIND = 2.2

/** Shadows of clouds that pass over. There are none in a drought. */
export function clouds(c: CanvasRenderingContext2D, seconds: number, scale: number): void {
  if (drawn.length === 0) {
    drawn = shadows.map((puffs) => {
      const canvas = document.createElement('canvas')
      canvas.width = 120
      canvas.height = 50
      const p = canvas.getContext('2d')!
      p.fillStyle = '#262a42'
      for (let y = 0; y < 50; y++) {
        for (let x = 0; x < 120; x++) {
          const deep = Math.max(...puffs.map(([px, py, w, h]) => 1 - ((x - 60 - px!) / w!) ** 2 - ((y - 25 - py!) / h!) ** 2))
          // The edge is dithered, like the ground.
          if (deep > 0.22 || (deep > 0 && (x + y) % 2 === 0)) p.fillRect(x, y, 1, 1)
        }
      }
      return canvas
    })
  }
  const span = ART_W + 160
  c.globalAlpha = 0.13
  drawn.forEach((cloud, i) => {
    const x = Math.round((i * span) / 3 + seconds * WIND) % span
    const y = Math.round(ART_H * [0.12, 0.62, 0.36][i]!)
    c.drawImage(cloud, (x - 140) * scale, y * scale, 120 * scale, 50 * scale)
  })
  c.globalAlpha = 1
}

/** Someone is cooking in some of these houses. The smoke goes where the clouds go. */
export function smoke(c: CanvasRenderingContext2D, houses: Thing[], seconds: number, scale: number): void {
  houses.forEach(({ x, y, picture }, i) => {
    if (picture !== 'hall' && (picture !== 'house' || (Math.round(x) * 5 + Math.round(y) * 3) % 3 !== 0)) return
    const top = y - (picture === 'hall' ? 6 : 4)
    for (let puff = 0; puff < 3; puff++) {
      const risen = (seconds / 5 + puff / 3 + ((x * 0.37 + y * 0.61 + i * 0.13) % 1)) % 1
      const size = scale === 1 ? 1 : 2 + Math.round(risen * 2)
      c.fillStyle = `rgba(240, 236, 226, ${0.6 * (1 - risen)})`
      c.fillRect(Math.round((x + 2 + risen * risen * 5) * scale), Math.round((top - risen * 8) * scale), size, size)
    }
  })
}
