import type { EventType } from '../data/events.ts'
import { BARE, POWERS } from '../data/powers.ts'
import { ART_H, ART_W, inSea, paintGlass, paintStand, TILE_H, TILE_W } from './bottle.ts'
import type { Camera } from './camera.ts'
import { distance, type Island } from '../sim/island.ts'
import type { History, Snapshot, TownView } from './history.ts'
import { clouds, gulls, roadsIn, skiff, smoke } from './life.ts'
import { People, type Spot, type Surroundings, type Thing } from './people.ts'
import { DRY_LEAVES, FINE, FREE_ROOF, KIN_ROOF, LEAVES, ROOFS, stamp } from './sprites.ts'
import { centre, createTerrain, tileOf, type Terrain } from './terrain.ts'

/** How long the marks of an event stay on the ground, in years. */
const BURNS: Partial<Record<EventType, number>> = { smite: 2, raid: 2, conquest: 2 }
const DROWNS: Partial<Record<EventType, number>> = { flood: 2 }
const MOURNS: Partial<Record<EventType, number>> = { plague: 5, quake: 3 }
/** For how many years the ground stays open after a quake. */
const CRACKED = 12
/** For how many years the mountain can be seen to burn. */
const ERUPTS = 2
/** For how many seconds the picture shakes. */
const SHAKES = 1.4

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

/** The size of a sketch, in art pixels. */
export const SKETCH_W = 150
export const SKETCH_H = 60
/** The moment to draw, in seconds: lightning is striking and a stranger is almost there. */
const SKETCHED_AT = 4

/** From this close, the island is drawn finer and people can be told apart. */
export const CLOSE_FROM = 1.5

const layer = (scale = 1) => {
  const canvas = document.createElement('canvas')
  canvas.width = ART_W * scale
  canvas.height = ART_H * scale
  return canvas
}

export class Painter {
  /** The ground in the year that is being painted. */
  private terrain: Terrain
  /** One for every shape the island has had. Drawing one takes a moment, so they are kept. */
  private readonly terrains = new Map<string, Terrain>()
  private readonly people: People
  /** The year that was painted last, and when a quake in it began, in seconds. */
  private painted = 0
  private shookAt = -Infinity
  private shift = 0
  /** The island and the sea, in every direction. The bottle is put around it afterwards. */
  private readonly far = layer()
  private readonly near = layer(FINE)
  private world = this.far
  private c = this.far.getContext('2d')!
  /** Pixels drawn for each art pixel. */
  private scale = 1
  /** Where the family that is followed lives, by town id. */
  homes: ReadonlySet<number> = new Set()
  private readonly opening = layer()
  private readonly stand = layer()
  private readonly glass = layer()

  constructor(private history: History) {
    paintGlass(this.glass.getContext('2d')!)
    paintStand(this.stand.getContext('2d')!)
    const o = this.opening.getContext('2d')!
    for (let y = 0; y < ART_H; y++) for (let x = 0; x < ART_W; x++) if (inSea(x, y)) o.fillRect(x, y, 1, 1)
    this.terrain = this.terrainOf(history.snapshots[0]!.island)
    this.people = new People(history)
  }

  /** The same island with another history. */
  follow(history: History): void {
    this.history = history
    this.people.history = history
    const shapes = new Set(history.snapshots.map(({ island }) => island.shape))
    for (const shape of this.terrains.keys()) if (!shapes.has(shape)) this.terrains.delete(shape)
  }

  private terrainOf(island: Island): Terrain {
    const terrain = this.terrains.get(island.shape) ?? createTerrain(island, this.history.world.seed)
    this.terrains.set(island.shape, terrain)
    return terrain
  }

  /** Whether something is going on this year that needs smooth drawing. */
  stormy(year: number): boolean {
    return this.skies(year).length > 0 || this.shift !== 0 || this.erupting(year)
  }

  private erupting(year: number): boolean {
    return this.history.world.events.some((e) => e.type === 'eruption' && e.year <= year && year - e.year < ERUPTS)
  }

  /** What the god did this year. */
  private skies(year: number) {
    return this.history.world.outcomes.filter(({ act, event }) => event !== null && act.year === year)
  }

  private preparing: ReturnType<typeof setTimeout> | undefined

  /**
   * Draws the ground ahead of time, so that the first zoom and a changing coast do not stutter.
   * One picture at a time, since the page stands still while one is drawn.
   */
  prepare(): void {
    clearTimeout(this.preparing)
    const islands = [...new Map(this.history.snapshots.map((s) => [s.island.shape, s.island])).values()]
    const todo = islands.flatMap((island) => [1, FINE].map((scale) => () => this.terrainOf(island).ground(false, scale)))
    const next = () => {
      const draw = todo.shift()
      if (!draw) return
      draw()
      this.preparing = setTimeout(next, 30)
    }
    this.preparing = setTimeout(next, 200)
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
    // Only the island shakes. Nobody has touched the bottle.
    c.drawImage(this.world, (x - w / 2 + this.shift) * s, (y - h / 2) * s, w * s, h * s, 0, 0, width, height)
    c.globalCompositeOperation = 'destination-in'
    c.drawImage(this.opening, 0, 0, width, height)
    c.globalCompositeOperation = 'destination-over'
    c.drawImage(this.stand, 0, 0, width, height)
    c.globalCompositeOperation = 'source-over'
    c.drawImage(this.glass, 0, 0, width, height)
  }

  /** A piece of the island around a tile, as it was that year, without the bottle. */
  sketch(canvas: HTMLCanvasElement, now: Snapshot, at: Spot): void {
    this.paint(now, SKETCHED_AT, true)
    const c = canvas.getContext('2d')!
    c.imageSmoothingEnabled = false
    const [w, h] = [SKETCH_W, SKETCH_H]
    const { x, y } = centre(at)
    const left = Math.max(0, Math.min(ART_W - w, x - w / 2))
    const top = Math.max(0, Math.min(ART_H - h, y - h / 2))
    c.drawImage(this.world, left * FINE, top * FINE, w * FINE, h * FINE, 0, 0, canvas.width, canvas.height)
  }

  /** `seconds` only moves water, fire and people. */
  paint(now: Snapshot, seconds: number, close: boolean): void {
    this.world = close ? this.near : this.far
    this.scale = close ? FINE : 1
    this.c = this.world.getContext('2d')!
    this.terrain = this.terrainOf(now.island)
    this.shake(now.year, seconds)
    const { c, terrain, scale } = this
    const tick = Math.floor(seconds / 0.4)
    c.drawImage(terrain.ground(now.drought, scale), 0, 0)
    for (const { act, event } of this.history.world.outcomes) {
      if (act.power === 'quake' && event !== null && act.year <= now.year && now.year - act.year < CRACKED) this.cracks(act, now.year - act.year)
    }
    c.fillStyle = 'rgba(214, 243, 232, 0.55)'
    terrain.waves.forEach(({ x, y }, i) => {
      if ((i + tick) % 5 < 2) c.fillRect((x + ((i + tick) % 5)) * scale, y * scale, 3 * scale, 1)
    })

    for (const { act, event } of this.skies(now.year)) if (act.power === 'tide') this.tide(act, this.history.world.events[event!]!.type === 'surge', seconds)

    const happened = (kinds: Partial<Record<EventType, number>>, town: TownView) =>
      this.history.world.events.some((e) => e.town === town.id && e.year <= now.year && now.year - e.year < (kinds[e.type] ?? 0))

    if (now.island.crater) this.crater(centre(now.island.crater), this.erupting(now.year), tick)
    this.roads(now)

    const things: Thing[] = []
    const around: Surroundings[] = []
    const hearths: Thing[] = []
    for (const town of now.towns) {
      if (town.goneSince !== null) {
        things.push(...this.ruins(town))
        continue
      }
      const fields = this.fields(town, now.drought)
      if (happened(DROWNS, town)) this.water(town, tick)
      if (town.walls) this.wall(town, 'back')
      const burning = happened(BURNS, town)
      const mourning = happened(MOURNS, town)
      const buildings = this.buildings(town, now, burning ? tick : null, mourning)
      things.push(...buildings)
      if (!burning) things.push(...skiff(town, terrain, seconds))
      if (!burning && !mourning) hearths.push(...buildings)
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
    if (close) things.push(...this.people.at(now, terrain, around, seconds))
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
    for (const { act, event } of this.skies(now.year)) if (act.power === 'stranger') things.push(this.stranger(event!, now, seconds))
    // Things further down the picture stand in front.
    for (const { picture, x, y, colours, flip } of things.sort((a, b) => a.y - b.y)) stamp(c, picture, x, y, colours, flip, scale)
    for (const town of now.towns) if (town.walls && town.goneSince === null) this.wall(town, 'front')
    smoke(c, hearths, seconds, scale)
    if (now.island.crater) this.plume(centre(now.island.crater), this.erupting(now.year), seconds)
    // Over the roofs, so that they can be found from afar.
    for (const { x, y, colours } of things) if (colours === KIN_ROOF) stamp(c, tick % 2 ? 'flag' : 'flag2', x + 3, y - 4, {}, false, scale)
    if (!now.drought) clouds(c, seconds, scale)
    for (const { picture, x, y } of gulls(seconds)) stamp(c, picture, x, y, {}, false, scale)
    for (const { act, event } of this.skies(now.year)) {
      if (act.power === 'rain') this.rain(centre(act), seconds)
      // Where it struck, not where it was aimed.
      else if (act.power === 'lightning' && tick % 5 < 2) this.bolt(centre(this.struck(event!) ?? act))
    }
  }

  /** The mouth of the volcano. */
  private crater({ x, y }: Spot, erupting: boolean, tick: number): void {
    const { c, scale } = this
    const glow = erupting ? ['#e8622c', '#ffe27a'] : ['#7d3a34', '#b8502e']
    for (const [wide, tall, colour] of [[8, 5, '#6b6470'], [7, 4, '#4a3f4c'], [5, 2.5, glow[0]!], [2.5, 1.2, glow[(tick >> 1) % 2]!]] as const) {
      c.fillStyle = colour
      for (let dy = -tall * scale; dy <= tall * scale; dy++) {
        const half = Math.round(wide * scale * Math.sqrt(Math.max(0, 1 - (dy / (tall * scale)) ** 2)))
        c.fillRect(x * scale - half, Math.round(y * scale + dy), half * 2, 1)
      }
    }
  }

  /** What comes out of it: a thread of smoke, or everything. */
  private plume({ x, y }: Spot, erupting: boolean, seconds: number): void {
    const { c, scale } = this
    const puffs = erupting ? 46 : 7
    for (let i = 0; i < puffs; i++) {
      const risen = (seconds / (erupting ? 4 : 9) + i / puffs) % 1
      const size = Math.round((erupting ? 3 + risen * 11 : 1 + risen * 4) * scale)
      const aside = Math.sin(i * 2.4) * risen * (erupting ? 26 : 4) + risen * risen * 14
      c.fillStyle = erupting ? `rgba(58, 48, 62, ${0.75 * (1 - risen)})` : `rgba(226, 220, 222, ${0.5 * (1 - risen)})`
      c.fillRect(Math.round((x + aside) * scale) - (size >> 1), Math.round((y - risen * (erupting ? 62 : 30)) * scale) - (size >> 1), size, size)
    }
    if (!erupting) return
    for (let i = 0; i < 26; i++) {
      const flown = (seconds / 1.8 + i * 0.618034) % 1
      const reach = Math.sin(i * 1.7) * 34
      c.fillStyle = i % 3 ? '#e8622c' : '#ffe27a'
      c.fillRect(Math.round((x + reach * flown) * scale), Math.round((y - 60 * flown * (1 - flown) + 14 * flown) * scale), scale, scale)
    }
  }

  /** Paths that people have worn between their towns, with planks where they cross a river. */
  private roads(now: Snapshot): void {
    const { c, scale, terrain } = this
    for (const { spots, worn } of roadsIn(now, this.history.world.events, terrain)) {
      spots.forEach(({ x, y }, i) => {
        const wet = !terrain.dry(Math.round(x), Math.round(y))
        if (!worn && !wet && i % 3 === 0) return
        c.fillStyle = wet ? '#8a552d' : worn ? '#cdb277' : 'rgba(205, 178, 119, 0.65)'
        c.fillRect(Math.round(x * scale), Math.round(y * scale), scale, scale === 1 ? 1 : 2)
      })
    }
  }

  /** Shakes for a moment when a year with a quake comes up, and then holds still. */
  private shake(year: number, seconds: number): void {
    const quake = this.skies(year).some(({ act }) => act.power === 'quake')
    if (quake && year !== this.painted) this.shookAt = seconds
    this.painted = year
    const passed = seconds - this.shookAt
    // Not at the very start, or it would stay crooked for those who asked for less motion.
    this.shift = passed > 0 && passed < SHAKES ? (Math.floor(passed / 0.08) % 2 ? 2 : -2) * (1 - passed / SHAKES) : 0
  }

  /** Cracks run out from the middle of a quake, and close from the ends over the years. */
  private cracks(at: Spot, age: number): void {
    const { c, scale } = this
    const { rng } = this.history.world
    const middle = centre(at)
    const length = Math.round(26 * (1 - age / CRACKED))
    c.fillStyle = '#4a3140'
    for (let i = 0; i < 5; i++) {
      const angle = ((i + rng.roll('crack', at.x, at.y, i) * 0.7) / 5) * Math.PI * 2
      let turn = 0
      let { x, y } = middle
      for (let step = 0; step < length * scale; step++) {
        if (step % (4 * scale) === 0) turn = (rng.roll('crack turn', at.x, at.y, i, step / scale) - 0.5) * 1.8
        x += Math.cos(angle + turn) / scale
        y += (Math.sin(angle + turn) * 0.8) / scale
        const wide = step < (length * scale) / 2 ? 2 : 1
        if (this.onLand(Math.floor(x), Math.floor(y))) c.fillRect(Math.floor(x * scale), Math.floor(y * scale), wide, scale)
      }
    }
  }

  /** Foam that rolls in where the sea is coming, and out where it is going. */
  private tide(at: Spot, comesIn: boolean, seconds: number): void {
    const { c, scale, terrain } = this
    const middle = centre(at)
    const steps = 150 * scale
    for (const start of [0, 1 / 3, 2 / 3]) {
      const along = (seconds / 3 + start) % 1
      const reach = POWERS.tide.reach * (comesIn ? 1.5 - along * 1.3 : 0.8 + along)
      c.fillStyle = `rgba(233, 250, 242, ${0.85 * Math.sin(along * Math.PI)})`
      for (let i = 0; i < steps; i++) {
        // Broken into pieces, as foam is.
        if (Math.floor(i / (5 * scale)) % 3 === 0) continue
        const angle = (i / steps) * Math.PI * 2
        const x = middle.x + Math.cos(angle) * reach * TILE_W
        const y = middle.y + (Math.sin(angle) * reach * TILE_H) / 1.6
        if (!terrain.land(Math.floor(x), Math.floor(y))) c.fillRect(Math.round(x * scale), Math.round(y * scale), scale, scale)
      }
    }
  }

  /** Walks in from the shore, over and over, with a light to be found by. */
  private stranger(event: number, now: Snapshot, seconds: number): Thing {
    const { c, scale } = this
    const { events, towns } = this.history.world
    const town = towns[events[event]!.town!]!
    // Far enough off to be seen coming, also when the town is on the shore.
    const shore = now.island.tiles.filter((t) => t.coast && distance(t, town) > 4).reduce((a, b) => (distance(b, town) < distance(a, town) ? b : a))
    const [from, to] = [centre(shore), centre(town)]
    const along = Math.min(1, (seconds % 7) / 5)
    const x = from.x + (to.x - from.x) * along
    const y = from.y + 6 + (to.y - from.y) * along
    // From far off the glow is all there is to see.
    c.fillStyle = `rgba(255, 226, 122, ${scale === 1 ? 0.55 : 0.3})`
    for (const reach of [9, 6]) {
      for (let dy = -reach * scale; dy <= reach * scale; dy++) {
        const half = Math.round(Math.sqrt((reach * scale) ** 2 - dy * dy))
        c.fillRect(Math.round(x * scale) - half, Math.round((y - 2) * scale) + dy, half * 2, 1)
      }
    }
    return { x, y, picture: 'stranger', flip: to.x < from.x }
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
    // The last house in the smallest towns, and the same one in all others.
    const kin = this.homes.has(town.id) ? Math.min(3, wanted - 1) : -1
    const free = spots(town, 0, 60, 3.9).filter(
      ({ x, y }, i) => i === 0 || [[-2, 0], [2, 0], [0, -2]].every(([dx, dy]) => this.onLand(x + dx!, y + dy!)),
    )
    const things = free.slice(0, wanted).map(({ x, y }, i): Thing => {
      if (i === 0 && isCapital) return { x, y: y + 2, picture: 'hall', colours }
      if (i === 1 && town.wonder) return { x, y: y + 1, picture: 'wonder' }
      if (i === 1 && isCapital && now.tribes[town.tribe]!.building) return { x, y: y + 1, picture: 'scaffold' }
      if (i === holy) return { x, y: y + 1, picture: temple!.faith === 'worship' ? 'temple' : 'dolmen' }
      return { x, y: y + 1, picture: i % 3 === 2 ? 'hut' : 'house', colours: i === kin ? KIN_ROOF : colours }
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
    const middle = centre(town)
    // What the sea has taken still sticks out of it here and there.
    if (!this.terrain.land(middle.x, middle.y)) return spots(town, 0, 4, 3.9).map(({ x, y }) => ({ x, y: y + 1, picture: 'stub' }))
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
