import type { EventType } from '../data/events.ts'
import { BARE, POWERS } from '../data/powers.ts'
import { ART_H, ART_W, inSea, paintGlass, paintStand, TILE_H, TILE_W } from './bottle.ts'
import type { Camera } from './camera.ts'
import type { History, Snapshot, TownView } from './history.ts'
import { People, type Spot, type Surroundings, type Thing } from './people.ts'
import { DRY_LEAVES, FINE, FREE_ROOF, LEAVES, ROOFS, stamp } from './sprites.ts'
import { centre, createTerrain, tileOf, type Terrain } from './terrain.ts'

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

/** From this close, the island is drawn finer and people can be told apart. */
export const CLOSE_FROM = 1.5

const layer = (scale = 1) => {
  const canvas = document.createElement('canvas')
  canvas.width = ART_W * scale
  canvas.height = ART_H * scale
  return canvas
}

export class Painter {
  private readonly terrain: Terrain
  private readonly people: People
  /** The island and the sea, in every direction. The bottle is put around it afterwards. */
  private readonly far = layer()
  private readonly near = layer(FINE)
  private world = this.far
  private c = this.far.getContext('2d')!
  /** Pixels drawn for each art pixel. */
  private scale = 1
  private readonly opening = layer()
  private readonly stand = layer()
  private readonly glass = layer()
  private readonly waves: Spot[] = []

  constructor(private history: History) {
    paintGlass(this.glass.getContext('2d')!)
    paintStand(this.stand.getContext('2d')!)
    const o = this.opening.getContext('2d')!
    for (let y = 0; y < ART_H; y++) for (let x = 0; x < ART_W; x++) if (inSea(x, y)) o.fillRect(x, y, 1, 1)
    this.terrain = createTerrain(history.world.island, history.world.seed)
    this.people = new People(history, this.terrain)
    const { rng } = history.world
    for (let i = 0; i < 160; i++) {
      const spot = { x: rng.int(0, ART_W - 1, 'wave x', i), y: rng.int(0, ART_H - 1, 'wave y', i) }
      const open = [-3, 0, 3, 6].every((d) => [-3, 0, 3].every((e) => !this.terrain.land(spot.x + d, spot.y + e)))
      if (open) this.waves.push(spot)
    }
  }

  /** The same island with another history. */
  follow(history: History): void {
    this.history = history
    this.people.history = history
  }

  /** Whether something is going on this year that needs smooth drawing. */
  stormy(year: number): boolean {
    return this.skies(year).length > 0
  }

  /** What the god did this year. */
  private skies(year: number) {
    return this.history.world.outcomes.filter(({ act, event }) => event !== null && act.year === year)
  }

  /** Draws the fine ground ahead of time, so that the first zoom does not stutter. */
  prepare(): void {
    this.terrain.ground(false, FINE)
  }

  private onLand(x: number, y: number): boolean {
    return this.terrain.dry(x, y)
  }

  /** Puts what was last painted into the bottle. Only the island gets closer, the bottle stays. */
  show(screen: HTMLCanvasElement, { x, y, zoom }: Camera): void {
    const c = screen.getContext('2d')!
    const { width, height } = screen
    c.imageSmoothingEnabled = false
    c.globalCompositeOperation = 'copy'
    const w = ART_W / zoom
    const h = ART_H / zoom
    const s = this.scale
    c.drawImage(this.world, (x - w / 2) * s, (y - h / 2) * s, w * s, h * s, 0, 0, width, height)
    c.globalCompositeOperation = 'destination-in'
    c.drawImage(this.opening, 0, 0, width, height)
    c.globalCompositeOperation = 'destination-over'
    c.drawImage(this.stand, 0, 0, width, height)
    c.globalCompositeOperation = 'source-over'
    c.drawImage(this.glass, 0, 0, width, height)
  }

  /** `seconds` only moves water, fire and people. */
  paint(now: Snapshot, seconds: number, close: boolean): void {
    this.world = close ? this.near : this.far
    this.scale = close ? FINE : 1
    this.c = this.world.getContext('2d')!
    const { c, terrain, scale } = this
    const tick = Math.floor(seconds / 0.4)
    c.drawImage(terrain.ground(now.drought, scale), 0, 0)
    c.fillStyle = 'rgba(214, 243, 232, 0.55)'
    this.waves.forEach(({ x, y }, i) => {
      if ((i + tick) % 5 < 2) c.fillRect((x + ((i + tick) % 5)) * scale, y * scale, 3 * scale, 1)
    })

    const happened = (kinds: Partial<Record<EventType, number>>, town: TownView) =>
      this.history.world.events.some((e) => e.town === town.id && e.year <= now.year && now.year - e.year < (kinds[e.type] ?? 0))

    const things: Thing[] = []
    const around: Surroundings[] = []
    for (const town of now.towns) {
      if (town.goneSince !== null) {
        things.push(...this.ruins(town))
        continue
      }
      const fields = this.fields(town, now.drought)
      if (happened(DROWNS, town)) this.water(town, tick)
      if (town.walls) this.wall(town, 'back')
      const burning = happened(BURNS, town)
      const buildings = this.buildings(town, now, burning ? tick : null, happened(MOURNS, town))
      things.push(...buildings)
      const those = (...pictures: Thing['picture'][]) => buildings.filter((b) => pictures.includes(b.picture))
      around.push({
        town,
        doors: those('house', 'hut', 'hall').map(({ x, y }) => ({ x, y: y + 2 })),
        fields,
        graves: those('grave'),
        site: those('scaffold')[0] ?? null,
        burning,
      })
    }
    if (close) things.push(...this.people.at(now, around, seconds))
    const burnt = new Map(this.history.world.burnt.filter((b) => b.year <= now.year).map((b) => [`${b.x},${b.y}`, b.year]))
    const leaves = now.drought ? DRY_LEAVES : LEAVES
    for (const { x, y, kind } of terrain.trees) {
      const cleared = now.towns.some((town) => {
        const middle = centre(town)
        return Math.hypot((x - middle.x) / 1.15, (y - 1 - middle.y) / 0.85) < reachOf(town) + 4
      })
      if (cleared) continue
      const tile = tileOf(x, y)
      const fire = burnt.get(`${tile.x},${tile.y}`)
      // One by one, the trees come back.
      const back = 12 + ((x * 7 + y * 13) % (BARE - 12))
      if (fire === undefined || now.year - fire >= back) things.push({ x, y, picture: kind, colours: leaves[kind] })
      else if (now.year - fire < 2) things.push({ x, y, picture: (tick + x) % 2 ? 'fire' : 'fire2' })
      else if (now.year - fire < 12) things.push({ x, y, picture: 'charred' })
    }
    // Things further down the picture stand in front.
    for (const { picture, x, y, colours, flip } of things.sort((a, b) => a.y - b.y)) stamp(c, picture, x, y, colours, flip, scale)
    for (const town of now.towns) if (town.walls && town.goneSince === null) this.wall(town, 'front')
    for (const { act, event } of this.skies(now.year)) {
      if (act.power === 'rain') this.rain(centre(act), seconds)
      // Where it struck, not where it was aimed.
      else if (tick % 5 < 2) this.bolt(centre(this.struck(event!) ?? act))
    }
  }

  private struck(event: number): Spot | undefined {
    const { events, towns, burnt } = this.history.world
    return events[event]!.type === 'smite' ? towns[events[event]!.town!] : burnt.find((b) => b.event === event)
  }

  private rain(middle: Spot, seconds: number): void {
    const { c, scale } = this
    // Distances on the map count rows as taller than they are drawn.
    const wide = POWERS.rain.reach * TILE_W
    const tall = (POWERS.rain.reach / 1.6) * TILE_H
    c.fillStyle = 'rgba(38, 42, 66, 0.22)'
    for (let y = -tall; y <= tall; y++) {
      const half = Math.round(wide * Math.sqrt(1 - (y / tall) ** 2))
      c.fillRect((middle.x - half) * scale, Math.round(middle.y + y) * scale, half * 2 * scale, scale)
    }
    c.fillStyle = 'rgba(196, 228, 240, 0.8)'
    for (let i = 0; i < 150; i++) {
      const x = ((i * 0.618034) % 1) * 2 - 1
      const half = tall * Math.sqrt(1 - x * x)
      const fallen = (i * 0.754878 + seconds * 1.4) % 1
      c.fillRect(Math.round((middle.x + x * wide) * scale), Math.round((middle.y - half + fallen * half * 2) * scale), 1, 4 * scale)
    }
  }

  private bolt({ x, y }: Spot): void {
    const { c, scale } = this
    let at = x
    for (let up = 0; up < y; up++) {
      const lean = Math.floor(up / 9) % 2 ? 1 : -1
      if (up % 9 > 2) at += lean
      c.fillStyle = '#ffe27a'
      c.fillRect((at - 1) * scale, (y - up) * scale, 3 * scale, scale)
      c.fillStyle = '#ffffff'
      c.fillRect(at * scale, (y - up) * scale, scale, scale)
    }
  }

  private buildings(town: TownView, now: Snapshot, fire: number | null, graves: boolean): Thing[] {
    const colours = town.freeUnder ? FREE_ROOF : ROOFS[town.tribe]!
    const isCapital = now.tribes[town.tribe]!.capital === town.id
    const { temple } = now.tribes[town.tribe]!
    const wanted = housesIn(town)
    // In the smallest towns there are only two houses.
    const holy = temple?.town === town.id ? Math.min(2, wanted - 1) : -1
    const free = spots(town, 0, 60, 3.9).filter(
      ({ x, y }, i) => i === 0 || [[-2, 0], [2, 0], [0, -2]].every(([dx, dy]) => this.onLand(x + dx!, y + dy!)),
    )
    const things = free.slice(0, wanted).map(({ x, y }, i): Thing => {
      if (i === 0 && isCapital) return { x, y: y + 2, picture: 'hall', colours }
      if (i === 1 && town.wonder) return { x, y: y + 1, picture: 'wonder' }
      if (i === 1 && isCapital && now.tribes[town.tribe]!.building) return { x, y: y + 1, picture: 'scaffold' }
      if (i === holy) return { x, y: y + 1, picture: temple!.faith === 'worship' ? 'temple' : 'dolmen' }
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

  /** Ploughs the good soil around a town, and says where. */
  private fields(town: TownView, drought: boolean): Spot[] {
    const { c, terrain, scale } = this
    const houses = housesIn(town)
    const [light, dark, green] = drought ? ['#c9a860', '#a98548', '#8f7a3c'] : ['#dcc45f', '#a9a845', '#6f9440']
    const ploughed = spots(town, houses + 1, Math.round(houses * 1.9) + 3, 4.4).filter(
      ({ x, y }) => terrain.fertile(x, y) >= 0.3 && terrain.dry(x, y),
    )
    for (const { x, y } of ploughed) {
      for (let dy = -2 * scale; dy < 2 * scale; dy++) {
        for (let dx = -3 * scale; dx < 3 * scale; dx++) {
          if (!terrain.dry(x + Math.floor(dx / scale), y + Math.floor(dy / scale))) continue
          // Furrows, with something growing in them.
          const furrow = scale === 1 ? (dy & 1) === 1 : ((dy % 3) + 3) % 3 === 0
          const crop = scale > 1 && ((dy % 3) + 3) % 3 === 1 && (dx & 3) === 0
          c.fillStyle = crop ? green! : furrow ? dark! : light!
          c.fillRect(x * scale + dx, y * scale + dy, 1, 1)
        }
      }
    }
    return ploughed
  }

  private wall(town: TownView, side: 'back' | 'front'): void {
    const { c, scale } = this
    const middle = centre(town)
    const reach = reachOf(town) + 2
    const steps = 120 * scale
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2
      if (Math.sin(angle) > 0 !== (side === 'front')) continue
      const x = Math.round((middle.x + Math.cos(angle) * reach * 1.15) * scale)
      const y = Math.round((middle.y + Math.sin(angle) * reach * 0.85) * scale)
      if (!this.onLand(Math.floor(x / scale), Math.floor(y / scale))) continue
      const tooth = Math.floor(x / scale) & 1 ? scale : 0
      c.fillStyle = '#c9c6bf'
      c.fillRect(x, y - scale - tooth, 1, scale + tooth)
      c.fillStyle = '#7f7d86'
      c.fillRect(x, y, 1, scale)
    }
  }

  private water(town: TownView, tick: number): void {
    const { c, scale } = this
    const middle = centre(town)
    const reach = (reachOf(town) + 3) * scale
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const x = middle.x * scale + Math.round(dx)
        const y = middle.y * scale + Math.round(dy * 0.85)
        if (Math.hypot(dx, dy) > reach || !this.onLand(Math.floor(x / scale), Math.floor(y / scale))) continue
        c.fillStyle = (Math.floor(x / scale) + y * 3 + tick) % (11 * scale) === 0 ? '#c4e6d6' : '#4a9fb0'
        c.fillRect(x, y, 1, 1)
      }
    }
  }
}
