import type { EventType } from '../data/events.ts'
import type { HistoryEvent } from '../sim/world.ts'
import type { History, Snapshot, TownView } from './history.ts'
import { CLOTHES, type Picture } from './sprites.ts'
import { onWay } from './life.ts'
import { centre, type Terrain } from './terrain.ts'

export interface Spot {
  x: number
  y: number
}

export interface Thing extends Spot {
  picture: Picture
  colours?: Record<string, string>
  flip?: boolean
}

/** What the people of one town have around them. */
export interface Surroundings {
  town: TownView
  doors: Spot[]
  fields: Spot[]
  graves: Spot[]
  site: Spot | null
  burning: boolean
}

/** Art pixels a second. */
const WALK = 4
/** For how many years after an event its travellers are on the road. */
const ON_THE_ROAD = 3

const HAIR = ['#5a3a2e', '#2f2733', '#c98f45', '#8f8a86']
const clothes = (tribe: number, who: number) => ({ c: CLOTHES[tribe]!, t: HAIR[who % HAIR.length]! })

/** Everyone out and about. The same moment always gives the same picture. */
export class People {
  /** The ground they walk on, which is not the same in every year. */
  private terrain!: Terrain

  constructor(public history: History) {}

  at(now: Snapshot, terrain: Terrain, places: Surroundings[], seconds: number): Thing[] {
    this.terrain = terrain
    return [...places.flatMap((place) => this.locals(place, seconds)), ...this.travellers(now, seconds)]
  }

  private locals({ town, doors, fields, graves, site, burning }: Surroundings, seconds: number): Thing[] {
    const { rng } = this.history.world
    const dress = (who: number) => clothes(town.tribe, who + town.id)
    const working = Math.floor(seconds * 2)
    const things: Thing[] = []

    // Nobody hoes while the town burns.
    if (!burning) {
      fields.forEach(({ x, y }, i) => {
        if (i % 2 === 0) things.push({ x: x + (((working >> 3) + i) % 4) - 2, y: y + 1, picture: (working + i) % 2 ? 'hoeUp' : 'hoeDown', colours: dress(i) })
      })
    }
    if (site) {
      for (const side of [-1, 1]) {
        things.push({ x: site.x + side * 5, y: site.y + 1, picture: (working + side) % 2 ? 'hoeUp' : 'hoeDown', colours: dress(side + 1), flip: side > 0 })
      }
    }
    graves.forEach(({ x, y }, i) => {
      if (i % 2 === 0) things.push({ x: x + 3, y: y + 1, picture: 'stand', colours: dress(i) })
    })

    // The rest go from door to door, or run when there is a fire.
    const walkers = Math.min(12, doors.length)
    const leg = burning ? 2 : 6
    for (let i = 0; i < walkers; i++) {
      const time = seconds / leg + rng.roll('walker', town.id, i) * 10
      const trip = Math.floor(time)
      const door = (n: number) => doors[Math.floor(rng.roll('door', town.id, i, n) * doors.length)]!
      // They stop for a while at each door.
      const along = Math.min(1, (time - trip) * 1.6)
      things.push(...this.walker(door(trip), door(trip + 1), along, seconds + i * 0.4, 'walk', dress(i)))
    }
    return things
  }

  private travellers(now: Snapshot, seconds: number): Thing[] {
    const things: Thing[] = []
    const byId = (id: number) => now.towns.find((t) => t.id === id)
    const byName = (name: unknown) => now.towns.find((t) => t.name === name)

    if (now.pact) {
      const [a, b] = now.pact.map(byId)
      if (a && b) {
        const length = Math.hypot(a.x - b.x, a.y - b.y) * 6
        const time = (seconds * WALK) / length
        const there = Math.floor(time) % 2 === 0
        things.push(...this.walker(centre(there ? a : b), centre(there ? b : a), time % 1, seconds, 'cart', {}))
      }
    }

    const roads: Partial<Record<EventType, (e: HistoryEvent) => [unknown, unknown, 'spear' | 'pack']>> = {
      raid: (e) => [e.vars.from, e.vars.town, 'spear'],
      repelled: (e) => [e.vars.from, e.vars.town, 'spear'],
      settle: (e) => [e.vars.from, e.vars.town, 'pack'],
      migrate: (e) => [e.vars.from, e.vars.town, 'pack'],
      abandon: (e) => [e.vars.town, e.vars.to, 'pack'],
    }
    for (const event of this.history.world.events) {
      if (event.year > now.year || now.year - event.year >= ON_THE_ROAD) continue
      // The tribe of a razed town's event is the one that razed it.
      const road = event.key === 'razed' ? undefined : roads[event.type]?.(event)
      if (!road) continue
      const [from, to] = [byName(road[0]), byName(road[1])]
      if (!from || !to) continue
      const [a, b] = [centre(from), centre(to)]
      const length = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
      const start = (seconds * WALK * 1.5) / length
      for (let i = 0; i < 6; i++) {
        const along = (((start - (i >> 1) * (3 / length)) % 1) + 1) % 1
        things.push(...this.walker(a, b, along, seconds + i * 0.4, road[2], clothes(event.tribe!, i), (i % 2) * 2.4 - 1.2))
      }
    }
    return things
  }

  /** Someone part of the way from one spot to another, `beside` the middle of the road. Whoever has to cross the sea goes by boat. */
  private walker(a: Spot, b: Spot, along: number, seconds: number, how: 'walk' | 'spear' | 'pack' | 'cart', colours: Record<string, string>, beside = 0): Thing[] {
    // In town they go straight to the door.
    const spot = how === 'walk' ? { x: a.x + (b.x - a.x) * along, y: a.y + (b.y - a.y) * along } : onWay(a, b, along)
    const x = spot.x
    const y = spot.y + beside
    const flip = b.x < a.x
    if (!this.terrain.land(Math.round(x), Math.round(y))) return how === 'walk' ? [] : [{ x, y, picture: 'boat', colours, flip }]
    if (how === 'cart') return [{ x, y, picture: 'cart', flip }]
    const moving = along > 0 && along < 1
    if (!moving) return [{ x, y, picture: 'stand', colours }]
    const step = Math.floor(seconds * 4) % 2 ? '2' : ''
    return [{ x, y, picture: `${how}${step}`, colours, flip }]
  }
}
