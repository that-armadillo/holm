import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { consequences, tell } from '../src/chronicle/tell.ts'
import { MYTHS } from '../src/data/myths.ts'
import { NAME_STYLES } from '../src/data/names.ts'
import { tileAt, type Island } from '../src/sim/island.ts'
import { aimAt, simulate } from '../src/sim/simulate.ts'
import type { World } from '../src/sim/world.ts'

const SEEDS = Array.from({ length: 40 }, (_, i) => `seed ${i}`)
const worlds = SEEDS.map((seed) => simulate(seed))

/** Strikes a seat of power, which touches the most rules. */
function strike(seed: string, year: number): World {
  const before = simulate(seed, [], year)
  const { x, y } = before.towns[before.tribes[0].capital]!
  return simulate(seed, [{ year, power: 'lightning', x, y }])
}

/** Uses every power, all through history. */
const meddled = new Map<string, World>()
function meddle(seed: string): World {
  const w = meddled.get(seed) ?? growMeddled(seed)
  meddled.set(seed, w)
  return w
}
function growMeddled(seed: string): World {
  const { tiles } = simulate(seed, [], 1).island
  const forest = tiles.filter((t) => t.forest)
  const land = tiles.filter((t) => t.land)
  return simulate(
    seed,
    Array.from({ length: 98 }, (_, i) => {
      const power = (['lightning', 'rain', 'stranger', 'quake', 'rain'] as const)[i % 5]!
      const { x, y } = power === 'lightning' ? forest[(i * 31) % forest.length]! : land[(i * 37) % land.length]!
      return { year: 5 + i * 5, power, x, y }
    }),
  )
}

describe('names', () => {
  it('are short, and never shared between two peoples', () => {
    const names = NAME_STYLES.flatMap((s) => [...s.people, ...s.towns])
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
    expect(names.filter((n) => n.length > 10)).toEqual([])
  })

  it('come back only when nobody new is left to name', () => {
    for (const w of worlds) {
      for (const { style } of w.tribes) {
        const used = w.names.filter((n) => style.people.includes(n))
        expect(new Set(used).size).toBe(Math.min(used.length, style.people.length))
      }
    }
  })
})

describe('the simulation', () => {
  it('gives the same history for the same seed', () => {
    expect(simulate('holm').events).toEqual(simulate('holm').events)
    expect(simulate('holm').events).not.toEqual(simulate('another').events)
  })

  it('takes no randomness or time from outside the seed', () => {
    for (const file of readdirSync('src/sim')) {
      expect(readFileSync(`src/sim/${file}`, 'utf8'), file).not.toMatch(/Math\.random|Date\b|performance\./)
    }
  })

  it('gives every event an earlier cause, except weather, sickness, age, arrivals and the god', () => {
    const uncaused = new Set(['landing', 'drought', 'flood', 'boom', 'plague', 'ruler', 'smite', 'rain', 'wildfire', 'quake', 'stranger'])
    for (const w of worlds) {
      for (const e of w.events) {
        if (e.causes.length === 0) expect(uncaused, `${w.seed}, ${e.year}`).toContain(e.type)
        for (const cause of e.causes) expect(cause).toBeLessThan(e.id)
      }
    }
  })
})

describe('pacing', () => {
  const median = (numbers: number[]) => numbers.toSorted((a, b) => a - b)[numbers.length >> 1]!

  it('brings the tribes together early, in every world', () => {
    const firstDealings = worlds.map((w) => w.events.find((e) => e.type === 'trade' || e.type === 'dispute')?.year ?? Infinity)
    expect(Math.max(...worlds.map((w) => w.met ?? Infinity))).toBeLessThanOrEqual(80)
    expect(Math.max(...firstDealings)).toBeLessThan(200)
    expect(median(firstDealings)).toBeLessThan(80)
  })

  it('does not explain sickness, quarrels or trade by something long forgotten', () => {
    const recentOnly = new Set(['plague', 'dispute', 'trade'])
    const gaps = worlds.flatMap((w) =>
      w.events.filter((e) => recentOnly.has(e.type) && e.causes.length > 0).map((e) => e.year - w.events[e.causes[0]!]!.year),
    )
    expect(gaps.filter((gap) => gap > 80).length / gaps.length).toBeLessThan(0.05)
  })
})

describe('lightning', () => {
  it('leaves everything before it unchanged and changes what follows', () => {
    const alone = simulate('holm')
    const struck = strike('holm', 200)
    const past = (w: World) => w.events.filter((e) => e.year < 200)
    expect(past(struck)).toEqual(past(alone))
    expect(struck.events).not.toEqual(alone.events)
  })

  it('is remembered as a cause', () => {
    const struck = strike('holm', 200)
    const act = struck.events.find((e) => e.type === 'smite')!
    expect(consequences(struck, act.id).size).toBeGreaterThan(2)
  })

  it('names the towns that exist when the one asked for does not', () => {
    expect(() => aimAt('holm', [], 'lightning', 100, 'Nowhere')).toThrow(/The towns then: \w+/)
  })
})

describe('rain', () => {
  const dry = worlds.flatMap((w) => {
    const { seed } = w
    const famine = w.events.find((e) => e.type === 'famine' && w.events[e.causes[0]!]!.type === 'drought')
    return famine ? [{ seed, famine, town: w.towns[famine.town!]!, year: w.events[famine.causes[0]!]!.year + 1 }] : []
  })

  it('saves a town from the drought, and drowns it when sent again', () => {
    expect(dry.length).toBeGreaterThan(20)
    for (const { seed, town, year } of dry) {
      const act = { power: 'rain', year, x: town.x, y: town.y } as const
      if (simulate(seed, [], year - 1).towns.every((t) => t.id !== town.id)) continue
      const w = simulate(seed, [act], year + 2)
      const hungry = w.events.filter((e) => e.type === 'famine' && e.town === town.id && e.year >= year)
      expect(hungry, seed).toEqual([])
      const twice = simulate(seed, [act, { ...act, year: year + 1 }], year + 1)
      expect(twice.events.filter((e) => e.type === 'flood' && e.year === year + 1).map((e) => e.town), seed).toContain(town.id)
    }
  })
})

/** Does one thing to every town there is in year 200. */
const toEachTown = (power: 'quake' | 'stranger') =>
  SEEDS.slice(0, 12).flatMap((seed) => {
    const before = simulate(seed, [], 199)
    return before.towns
      .filter((t) => !t.gone)
      .map((town) => ({ seed, before, town, w: simulate(seed, [{ year: 200, power, x: town.x, y: town.y }], 200) }))
  })

describe('a quake', () => {
  const quakes = toEachTown('quake')

  it('flattens the town it is aimed at, unless a ruler sits there', () => {
    for (const { seed, before, town, w } of quakes) {
      const seat = before.tribes.some((t) => t.capital === town.id)
      const after = w.towns[town.id]!
      if (seat) expect(after.gone, seed).toBeNull()
      else expect(after.gone?.year, seed).toBe(200)
      expect(after.walls).toBeNull()
    }
  })

  it('can move a river, and every river still ends in the sea', () => {
    const wet = (island: Island) => island.tiles.filter((t) => t.river)
    let moved = 0
    for (const { seed, before, w } of quakes) {
      if (w.island.shape === '') continue
      moved++
      expect(wet(w.island).map((t) => [t.x, t.y]), seed).not.toEqual(wet(before.island).map((t) => [t.x, t.y]))
      expect(w.events.some((e) => e.type === 'river' && e.year === 200)).toBe(true)
      for (const source of wet(w.island)) {
        let t = source
        for (let steps = 0; t.land; steps++) {
          expect(t.river && t.flowsTo !== null && steps < 200, `${seed}, ${t.x} ${t.y}`).toBe(true)
          t = tileAt(w.island, t.flowsTo!.x, t.flowsTo!.y)!
        }
      }
      // It goes around the towns, not through them.
      for (const town of w.towns) {
        if (!before.island.tiles.some((t) => t.river && t.x === town.x && t.y === town.y)) expect(tileAt(w.island, town.x, town.y)!.river).toBe(false)
      }
    }
    expect(moved).toBeGreaterThan(5)
  })
})

describe('a stranger', () => {
  it('brings an idea, a faith or a sickness, and only that town notices', () => {
    const brought = new Set<string>()
    for (const { before, town, w } of toEachTown('stranger')) {
      const { key } = w.events.find((e) => e.type === 'stranger')!
      brought.add(key!)
      const after = w.towns[town.id]!
      if (key === 'fields') expect(after.capacity).toBeGreaterThan(town.capacity)
      expect(w.events.some((e) => e.type === 'plague' && e.year === 200 && w.events[e.causes[0]!]?.type === 'stranger')).toBe(key === 'sickness')
      for (const tribe of w.tribes) expect(tribe.myths.length).toBe(tribe.id === before.towns[town.id]!.tribe ? 1 : 0)
    }
    expect([...brought].sort()).toEqual(['faith', 'fields', 'laws', 'sickness'])
  })
})

describe('belief', () => {
  it('is never overspent, and limits what can be done', () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const w = meddle(seed)
      expect(w.belief).toBeGreaterThanOrEqual(0)
      const happened = w.outcomes.filter((o) => o.event !== null)
      expect(happened.length).toBeGreaterThan(10)
      expect(w.outcomes.some((o) => o.refused === 'belief')).toBe(true)
    }
  })
})

describe('myths', () => {
  const told = (w: World) => w.events.filter((e) => e.type === 'myth')

  it('need a god: an island left alone has none', () => {
    for (const w of worlds) {
      expect(w.events.filter((e) => ['myth', 'temple', 'defiance', 'humbled', 'heresy'].includes(e.type))).toEqual([])
    }
  })

  it('drift in order, from an act that this tribe could see', () => {
    for (const seed of SEEDS.slice(0, 15)) {
      const w = meddle(seed)
      expect(told(w).length).toBeGreaterThan(4)
      for (const tribe of w.tribes) {
        for (const myth of tribe.myths) {
          const years = [myth.acts[0]!, ...myth.told].map((id) => w.events[id]!.year)
          expect(years).toEqual(years.toSorted((a, b) => a - b))
          expect(years[1] ?? Infinity).toBeGreaterThanOrEqual(years[0]! + 25)
        }
      }
    }
  })

  it('are never told the same way by both tribes', () => {
    for (const seed of SEEDS.slice(0, 15)) {
      const keys = told(meddle(seed)).map((e) => e.key)
      expect(new Set(keys).size).toBe(keys.length)
    }
  })

  it('only use words that the telling can fill in', () => {
    const slots = new Set(['tribe', 'tribeFolk', 'town', 'place', 'when', 'hero', 'age', 'wrong', 'foe'])
    for (const { told, again } of Object.values(MYTHS).flat()) {
      for (const words of [...told, again]) for (const [, slot] of words.matchAll(/\{(\w+)\}/g)) expect(slots, words).toContain(slot)
    }
  })
})

describe('the chronicle', () => {
  it('has words for everything that happens', () => {
    for (const world of worlds) {
      for (const w of [world, strike(world.seed, 180), meddle(world.seed)]) {
        for (const { text } of tell(w).flatMap((chapter) => chapter.entries)) {
          expect(text).not.toMatch(/[{}[\]]|undefined|NaN/)
        }
      }
    }
  }, 20_000)
})
