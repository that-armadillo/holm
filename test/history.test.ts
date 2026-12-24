import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { consequences, tell } from '../src/chronicle/tell.ts'
import { MYTHS } from '../src/data/myths.ts'
import { NAME_STYLES } from '../src/data/names.ts'
import { HEIGHT, sameLand, tileAt, WIDTH, type Island } from '../src/sim/island.ts'
import { aimAt, RULES, simulate } from '../src/sim/simulate.ts'
import type { Intervention, World } from '../src/sim/world.ts'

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
      const power = (['lightning', 'rain', 'stranger', 'quake', 'tide', 'rain'] as const)[i % 6]!
      const places = { lightning: forest, tide: tiles }[power as string] ?? land
      const { x, y } = places[(i * 37) % places.length]!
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

describe('the island', () => {
  it('has sea all along the edge of the map, so no coast is cut off straight', () => {
    for (const seed of SEEDS) {
      const { tiles } = simulate(seed, [], 1).island
      expect(tiles.filter((t) => t.land && (t.x === 0 || t.y === 0 || t.x === WIDTH - 1 || t.y === HEIGHT - 1)), seed).toEqual([])
    }
  })
})

describe('trade', () => {
  it('is only ever between the two tribes, also after a town has risen', () => {
    let risen = 0
    // Too rare to count on the usual seeds.
    for (let i = 0; i < 120; i++) {
      simulate(`words ${i}`, [], undefined, (w) => {
        if (w.events.at(-1)?.type === 'revolt') risen++
        if (w.pact) expect(new Set(w.pact.towns.map((id) => w.towns[id]!.tribe)).size, `words ${i}, ${w.year}`).toBe(2)
      })
    }
    expect(risen).toBeGreaterThan(0)
  }, 30_000)
})

describe('the rules version', () => {
  /** What came out of each version. Add a line for a new one, and leave the old lines alone. */
  const FINGERPRINTS: Record<number, string> = {
    1: '32ca4151e751126b',
    2: '8515ab6f2746a94c',
  }

  it('is raised whenever histories change', () => {
    const powers = ['tide', 'rain', 'quake', 'stranger', 'lightning'] as const
    const acts = Array.from({ length: 24 }, (_, i) => ({ power: powers[i % 5]!, year: 10 + i * 20, x: 14 + ((i * 7) % 26), y: 8 + ((i * 5) % 14) }))
    const done = new Set<string>()
    const hash = createHash('sha256')
    for (const seed of SEEDS.slice(0, 20)) {
      for (const w of [simulate(seed), simulate(seed, acts)]) {
        for (const { act, event } of w.outcomes) if (event !== null) done.add(act.power)
        hash.update(JSON.stringify([w.events, w.outcomes, w.belief, w.towns.map((t) => [t.name, t.x, t.y, t.pop])]))
      }
    }
    expect(done.size, 'every power is covered').toBe(powers.length)
    expect(
      hash.digest('hex').slice(0, 16),
      `Histories are no longer what they were under rules ${RULES}. If that is on purpose, raise RULES in src/sim/simulate.ts and add its fingerprint here, so that people opening an older world are warned.`,
    ).toBe(FINGERPRINTS[RULES])
  })

  it('stands for the same history in every browser', () => {
    // These may be rounded differently from one browser to the next.
    const loose = /Math\.(hypot|pow|exp|expm1|log\w*|a?(sin|cos|tan)h?|atan2|cbrt)\b|[\w)\]] \*\* /
    for (const file of readdirSync('src/sim')) expect(readFileSync(`src/sim/${file}`, 'utf8').replace(/\/\*[^]*?\*\/|\/\/.*/g, ''), file).not.toMatch(loose)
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
const toEachTown = (power: 'quake' | 'stranger' | 'tide') =>
  SEEDS.slice(0, 12).flatMap((seed) => {
    const before = simulate(seed, [], 199)
    return before.towns
      .filter((t) => !t.gone)
      .map((town) => ({ seed, before, town, w: simulate(seed, [{ year: 200, power, x: town.x, y: town.y }], 200) }))
  })

function expectRiversToReachTheSea(island: Island, name: string): void {
  for (const source of island.tiles.filter((t) => t.river)) {
    let t = source
    for (let steps = 0; t.land; steps++) {
      expect(t.river && t.flowsTo !== null && steps < 200, `${name}, ${t.x} ${t.y}`).toBe(true)
      t = tileAt(island, t.flowsTo!.x, t.flowsTo!.y)!
    }
  }
}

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
      expectRiversToReachTheSea(w.island, seed)
      // It goes around the towns, not through them.
      for (const town of w.towns) {
        if (!before.island.tiles.some((t) => t.river && t.x === town.x && t.y === town.y)) expect(tileAt(w.island, town.x, town.y)!.river).toBe(false)
      }
    }
    expect(moved).toBeGreaterThan(5)
  })
})

describe('the tide', () => {
  const dry = (w: World, at: { x: number; y: number }) => tileAt(w.island, at.x, at.y)!.land
  const living = (w: World) => w.towns.filter((t) => !t.gone)

  it('takes the town it is aimed at, unless a ruler sits there', () => {
    for (const { seed, before, town, w } of toEachTown('tide')) {
      const seat = before.tribes.some((t) => t.capital === town.id)
      expect(dry(w, town), seed).toBe(seat)
      expect(w.towns[town.id]!.gone?.year, seed).toBe(seat ? undefined : 200)
      expect(living(w).every((t) => dry(w, t)), seed).toBe(true)
      expectRiversToReachTheSea(w.island, seed)
    }
  })

  it('leaves new land when it goes out, and rivers cross it to the sea', () => {
    let longer = 0
    for (const seed of SEEDS.slice(0, 12)) {
      const before = simulate(seed, [], 99)
      const mouths = before.island.tiles.filter((t) => t.river).map((t) => tileAt(before.island, t.flowsTo!.x, t.flowsTo!.y)!)
      for (const { x, y } of mouths.filter((t) => !t.land)) {
        const w = simulate(seed, [{ year: 100, power: 'tide', x, y }], 100)
        if (w.outcomes[0]!.event === null) continue
        const land = (island: Island) => island.tiles.filter((t) => t.land).length
        expect(land(w.island), seed).toBeGreaterThan(land(before.island))
        expectRiversToReachTheSea(w.island, seed)
        if (tileAt(w.island, x, y)!.river) longer++
      }
    }
    expect(longer).toBeGreaterThan(5)
  })

  it('gives settlers somewhere new to go', () => {
    const settled = SEEDS.slice(0, 12).filter((seed) => {
      const { island, towns } = simulate(seed, [], 29)
      const { x, y } = island.tiles
        .filter((t) => !t.land && t.x > 3 && t.y > 3 && t.x < 48 && t.y < 24 && Math.hypot(t.x - towns[0]!.x, (t.y - towns[0]!.y) * 1.6) > 8)
        .reduce((a, b) => (Math.hypot(b.x - towns[0]!.x, b.y - towns[0]!.y) < Math.hypot(a.x - towns[0]!.x, a.y - towns[0]!.y) ? b : a))
      const w = simulate(seed, [{ year: 30, power: 'tide', x, y }], 200)
      return w.events.some((e) => e.type === 'settle' && w.events[e.causes[0]!]!.type === 'ebb')
    })
    expect(settled.length).toBeGreaterThan(2)
  })

  it('can cut the island in two, and join it again', () => {
    // A narrow island: two tides are enough.
    const cut: Intervention[] = []
    for (let year = 61; !simulate('seed 20', cut, year).events.some((e) => e.key === 'cut'); year++) {
      expect(year).toBeLessThan(65)
      const { island } = simulate('seed 20', cut, year)
      const left = island.tiles.filter((t) => t.x === 10 && t.land)
      cut.push({ year: year + 1, power: 'tide', x: 10, y: left[Math.min(1, left.length - 1)]!.y })
    }
    const last = cut.at(-1)!
    const apart = simulate('seed 20', cut, last.year)
    const { town, vars } = apart.events.find((e) => e.key === 'cut')!
    const [here, there] = [apart.towns[town!]!, apart.towns.find((t) => t.name === vars.to)!]
    expect(sameLand(apart.island, here, there)).toBe(false)

    const mended = simulate('seed 20', [...cut, { ...last, year: 150 }], 150)
    expect(mended.events.find((e) => e.type === 'ebb')!.key).toBe('bridge')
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
