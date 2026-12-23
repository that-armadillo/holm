import type { EventType } from '../data/events.ts'
import { ART_H, ART_W, inSea, paintGlass, paintStand } from './bottle.ts'
import type { History, Snapshot, TownView } from './history.ts'
import { DRY_LEAVES, FREE_ROOF, LEAVES, ROOFS, stamp, type Picture } from './sprites.ts'
import { centre, createTerrain, type Terrain } from './terrain.ts'

interface Spot {
  x: number
  y: number
}

interface Thing extends Spot {
  picture: Picture
  colours?: Record<string, string>
}

/** How long the marks of an event stay on the ground, in years. */
const BURNS: Partial<Record<EventType, number>> = { smite: 2, raid: 2, conquest: 2 }
const DROWNS: Partial<Record<EventType, number>> = { flood: 2 }
const MOURNS: Partial<Record<EventType, number>> = { plague: 5 }

/** The same scatter for a place every year, so houses stay put as the town grows. */
function spots(town: Spot & { id: number }, from: number, to: number, spacing: number): Spot[] {
  const middle = centre(town)
  return Array.from({ length: to - from }, (_, n) => {
    const i = n + from
    const angle = i * 2.4 + town.x + town.y
    const reach = spacing * Math.sqrt(i)
    return { x: middle.x + Math.round(Math.cos(angle) * reach * 1.15), y: middle.y + Math.round(Math.sin(angle) * reach * 0.85) }
  })
}

const housesIn = (town: TownView) => Math.max(2, Math.min(14, Math.round(Math.sqrt(town.pop) / 2.6)))
const reachOf = (town: TownView) => (town.goneSince === null ? 3.9 * Math.sqrt(housesIn(town)) : 6)

export class Painter {
  private readonly terrain: Terrain
  private readonly c: CanvasRenderingContext2D
  private readonly glass = document.createElement('canvas')
  private readonly waves: Spot[] = []

  constructor(
    canvas: HTMLCanvasElement,
    private readonly history: History,
  ) {
    canvas.width = this.glass.width = ART_W
    canvas.height = this.glass.height = ART_H
    this.c = canvas.getContext('2d')!
    paintGlass(this.glass.getContext('2d')!)
    this.terrain = createTerrain(history.world.island, history.world.seed)
    const { rng } = history.world
    for (let i = 0; i < 160; i++) {
      const spot = { x: rng.int(0, ART_W - 1, 'wave x', i), y: rng.int(0, ART_H - 1, 'wave y', i) }
      const open = [-3, 0, 3, 6].every((d) => inSea(spot.x + d, spot.y) && [-3, 0, 3].every((e) => !this.onLand(spot.x + d, spot.y + e)))
      if (open) this.waves.push(spot)
    }
  }

  private onLand(x: number, y: number): boolean {
    return this.terrain.dry(x, y)
  }

  /** `tick` only moves water and fire. */
  paint(now: Snapshot, tick: number): void {
    const { c, terrain } = this
    c.clearRect(0, 0, ART_W, ART_H)
    paintStand(c)
    c.drawImage(now.drought ? terrain.drought : terrain.fair, 0, 0)
    c.fillStyle = 'rgba(214, 243, 232, 0.55)'
    this.waves.forEach(({ x, y }, i) => {
      if ((i + tick) % 5 < 2) c.fillRect(x + ((i + tick) % 5), y, 3, 1)
    })

    const happened = (kinds: Partial<Record<EventType, number>>, town: TownView) =>
      this.history.world.events.some((e) => e.town === town.id && e.year <= now.year && now.year - e.year < (kinds[e.type] ?? 0))

    const things: Thing[] = []
    for (const town of now.towns) {
      if (town.goneSince === null) {
        this.fields(town, now.drought)
        if (happened(DROWNS, town)) this.water(town, tick)
        if (town.walls) this.wall(town, 'back')
        things.push(...this.buildings(town, now, happened(BURNS, town) ? tick : null, happened(MOURNS, town)))
      } else things.push(...this.ruins(town))
    }
    const leaves = now.drought ? DRY_LEAVES : LEAVES
    for (const { x, y, kind } of terrain.trees) {
      const cleared = now.towns.some((town) => {
        const middle = centre(town)
        return Math.hypot((x - middle.x) / 1.15, (y - 1 - middle.y) / 0.85) < reachOf(town) + 4
      })
      if (!cleared) things.push({ x, y, picture: kind, colours: leaves[kind] })
    }
    // Things further down the picture stand in front.
    for (const { picture, x, y, colours } of things.sort((a, b) => a.y - b.y)) stamp(c, picture, x, y, colours)
    for (const town of now.towns) if (town.walls && town.goneSince === null) this.wall(town, 'front')
    c.drawImage(this.glass, 0, 0)
  }

  private buildings(town: TownView, now: Snapshot, fire: number | null, graves: boolean): Thing[] {
    const colours = town.freeUnder ? FREE_ROOF : ROOFS[town.tribe]!
    const isCapital = now.tribes[town.tribe]!.capital === town.id
    const wanted = housesIn(town)
    const free = spots(town, 0, 60, 3.9).filter(
      ({ x, y }, i) => i === 0 || [[-2, 0], [2, 0], [0, -2]].every(([dx, dy]) => this.onLand(x + dx!, y + dy!)),
    )
    const things = free.slice(0, wanted).map(({ x, y }, i): Thing => {
      if (i === 0 && isCapital) return { x, y: y + 2, picture: 'hall', colours }
      if (i === 1 && town.wonder) return { x, y: y + 1, picture: 'wonder' }
      if (i === 1 && isCapital && now.tribes[town.tribe]!.building) return { x, y: y + 1, picture: 'scaffold' }
      return { x, y: y + 1, picture: i % 3 === 2 ? 'hut' : 'house', colours }
    })
    if (fire !== null) {
      things.push(
        ...free
          .slice(0, wanted)
          .filter((_, i) => i % 3 === 0)
          .map(({ x, y }, i): Thing => ({ x, y: y + 2, picture: (fire + i) % 2 ? 'fire' : 'fire2' })),
      )
    }
    if (graves) things.push(...free.slice(wanted + 1, wanted + 5).map(({ x, y }): Thing => ({ x, y, picture: 'grave' })))
    return things
  }

  private ruins(town: TownView): Thing[] {
    return spots(town, 0, 5, 3.9)
      .filter(({ x, y }) => this.onLand(x, y))
      .map(({ x, y }, i) => ({ x, y: y + 1, picture: i % 2 ? 'stub' : 'ruin' }))
  }

  private fields(town: TownView, drought: boolean): void {
    const { c, terrain } = this
    const houses = housesIn(town)
    const [light, dark] = drought ? ['#c9a860', '#a98548'] : ['#dcc45f', '#a9a845']
    for (const { x, y } of spots(town, houses + 1, Math.round(houses * 1.9) + 3, 4.4)) {
      if (terrain.fertile(x, y) < 0.3) continue
      for (let dy = -2; dy < 2; dy++) {
        for (let dx = -3; dx < 3; dx++) {
          if (!terrain.dry(x + dx, y + dy)) continue
          c.fillStyle = dy & 1 ? dark! : light!
          c.fillRect(x + dx, y + dy, 1, 1)
        }
      }
    }
  }

  private wall(town: TownView, side: 'back' | 'front'): void {
    const middle = centre(town)
    const reach = reachOf(town) + 2
    for (let i = 0; i < 120; i++) {
      const angle = (i / 120) * Math.PI * 2
      if (Math.sin(angle) > 0 !== (side === 'front')) continue
      const x = middle.x + Math.round(Math.cos(angle) * reach * 1.15)
      const y = middle.y + Math.round(Math.sin(angle) * reach * 0.85)
      if (!this.onLand(x, y)) continue
      this.c.fillStyle = '#c9c6bf'
      this.c.fillRect(x, y - 1 - (x & 1), 1, 1 + (x & 1))
      this.c.fillStyle = '#7f7d86'
      this.c.fillRect(x, y, 1, 1)
    }
  }

  private water(town: TownView, tick: number): void {
    const middle = centre(town)
    const reach = reachOf(town) + 3
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const x = middle.x + Math.round(dx)
        const y = middle.y + Math.round(dy * 0.85)
        if (Math.hypot(dx, dy) > reach || !this.onLand(x, y)) continue
        this.c.fillStyle = (x + y * 3 + tick) % 11 === 0 ? '#c4e6d6' : '#4a9fb0'
        this.c.fillRect(x, y, 1, 1)
      }
    }
  }
}
