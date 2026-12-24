import { describe, expect, it } from 'vitest'
import { simulate, YEARS } from '../src/sim/simulate.ts'
import { ART_W, inSea } from '../src/view/bottle.ts'
import { readActs, writeActs } from '../src/view/acts.ts'
import { clamp, MAX_ZOOM, project, unproject, WHOLE, zoomAt } from '../src/view/camera.ts'
import { createHistory } from '../src/view/history.ts'
import { People } from '../src/view/people.ts'
import { centre, createTerrain, heights, isLand } from '../src/view/terrain.ts'

const SEEDS = Array.from({ length: 25 }, (_, i) => `seed ${i}`)

describe('the history on the page', () => {
  it('shows each year as the simulation left it', () => {
    const { snapshots } = createHistory('holm')
    expect(snapshots.map((s) => s.year)).toEqual(Array.from({ length: YEARS }, (_, i) => i + 1))
    for (const year of [1, 2, 137, 320, YEARS]) {
      const w = simulate('holm', [], year)
      const shown = snapshots[year - 1]!
      expect(shown.tribes.map((t) => t.ruler)).toEqual(w.tribes.map((t) => t.ruler.name))
      for (const town of shown.towns) {
        const real = w.towns.findLast((t) => t.x === town.x && t.y === town.y)!
        expect([town.id, town.pop, town.tribe, town.goneSince]).toEqual([real.id, real.pop, real.tribe, real.gone?.year ?? null])
      }
    }
  })

  it('keeps the land as it was before a river moved', () => {
    const moved = SEEDS.flatMap((seed) => {
      const river = simulate(seed, [], 1).island.tiles.filter((t) => t.river)
      const { x, y } = river[river.length >> 1]!
      return [createHistory(seed, [{ power: 'quake', year: 100, x, y }])]
    }).filter(({ world }) => world.island.shape !== '')
    expect(moved.length).toBeGreaterThan(3)
    for (const { snapshots, world } of moved) {
      const wet = (year: number) => snapshots[year - 1]!.island.tiles.filter((t) => t.river).map((t) => `${t.x},${t.y}`)
      expect(wet(99)).toEqual(simulate(world.seed, [], 1).island.tiles.filter((t) => t.river).map((t) => `${t.x},${t.y}`))
      expect(wet(100)).not.toEqual(wet(99))
      expect(snapshots.at(-1)!.island).toBe(world.island)
    }
  })

  it('has a story for every place, from its founding, through ruin and resettling', () => {
    let resettled = 0
    for (const seed of SEEDS) {
      const { places, world } = createHistory(seed)
      for (const { x, y, story } of places) {
        const here = world.towns.filter((t) => t.x === x && t.y === y)
        const told = story.map((line) => line.event.id)
        expect(told[0], seed).toBe(here[0]!.foundedBy)
        for (const town of here) {
          expect(told).toContain(town.foundedBy)
          if (town.gone) expect(told).toContain(town.gone.event)
        }
        if (here.length > 1) resettled++
      }
    }
    expect(resettled).toBeGreaterThan(0)
  })
})

describe('a story read on its own', () => {
  it('gives the year of a cause the first time it comes up', () => {
    for (const seed of SEEDS) {
      const { places, world } = createHistory(seed)
      for (const { name, story } of places) {
        const named = new Set<number>()
        for (const { event, text, template } of story) {
          const cause = world.events[event.causes[0]!]
          if (template.includes('{sin}')) named.add(event.causes[1]!)
          if (template.includes('{wallcause}')) named.add(world.events[event.causes[1]!]!.causes[0]!)
          if (!cause || !template.includes('{cause}')) continue
          const when = event.year === cause.year ? '' : event.year === cause.year + 1 ? 'the year before' : cause.year === 1 ? 'in the first year' : `in ${cause.year}`
          if (!named.has(cause.id)) expect(text, `${seed}, ${name}, ${event.year}`).toContain(when)
          named.add(cause.id)
        }
      }
    }
  })
})

describe('acts in the address', () => {
  it('come back as they were, and nonsense is left out', () => {
    const acts = [{ power: 'rain', year: 38, x: 12, y: 8 }, { power: 'lightning', year: 20, x: 0, y: 27 }] as const
    expect(readActs(writeActs([...acts]))).toEqual(acts)
    expect(readActs('rain.9999.1.1_toString.5.1.1_rain.5.1_rain.5.-1.2_rain.5.60.2_')).toEqual([])
    expect(readActs(null)).toEqual([])
  })
})

describe('the picture', () => {
  it('keeps the whole island inside the glass, and every town on land', () => {
    for (const seed of SEEDS) {
      const w = simulate(seed)
      const height = heights(w.island, seed)
      height.forEach((h, i) => {
        if (isLand(h) && !inSea(i % ART_W, Math.floor(i / ART_W))) throw new Error(`${seed}: land outside the bottle`)
      })
      for (const town of w.towns) {
        const { x, y } = centre(town)
        expect(isLand(height[y * ART_W + x]!), `${seed}, ${town.name}`).toBe(true)
      }
    }
  })
})

describe('new land', () => {
  it('stays inside the glass, however close to it the sea goes out', () => {
    let risen = 0
    for (const seed of SEEDS.slice(0, 6)) {
      for (const x of [0, 2, 26, 49, 51]) {
        for (const y of [0, 2, 14, 25, 27]) {
          const w = simulate(seed, [{ year: 2, power: 'tide', x, y }], 2)
          if (w.events[w.outcomes[0]!.event ?? -1]?.type !== 'ebb') continue
          risen++
          const height = heights(w.island, seed)
          expect(height.findIndex((h, i) => isLand(h) && !inSea(i % ART_W, Math.floor(i / ART_W))), `${seed}, ${x} ${y}`).toBe(-1)
        }
      }
    }
    expect(risen).toBeGreaterThan(40)
  })
})

describe('looking closer', () => {
  it('keeps the spot under the pointer where it is, and stays inside the picture', () => {
    const start = clamp({ x: 150, y: 120, zoom: 2 })
    const spot = { x: 160, y: 130 }
    const at = project(start, spot.x, spot.y)
    const after = project(zoomAt(start, 1.5, at.x, at.y), spot.x, spot.y)
    expect(after.x).toBeCloseTo(at.x)
    expect(after.y).toBeCloseTo(at.y)
    const back = unproject(start, at.x, at.y)
    expect([back.x, back.y]).toEqual([spot.x, spot.y])
    expect(zoomAt(start, 0.01, at.x, at.y)).toEqual(WHOLE)
    expect(clamp({ x: -500, y: 9000, zoom: 99 }).zoom).toBe(MAX_ZOOM)
  })

  it('shows raiders, settlers and traders when the history has them', () => {
    const history = createHistory('one')
    const people = new People(history)
    const terrain = createTerrain(history.world.island, 'one')
    const seen = (year: number) =>
      new Set(Array.from({ length: 60 }, (_, s) => people.at(history.snapshots[year - 1]!, terrain, [], s)).flat().map((t) => t.picture.replace('2', '')))
    const yearOf = (type: string) => history.world.events.find((e) => e.type === type)!.year
    expect(seen(yearOf('raid'))).toContain('spear')
    expect(seen(yearOf('settle'))).toContain('pack')
    expect(seen(history.snapshots.find((s) => s.pact)!.year)).toContain('cart')
    expect(seen(1)).toEqual(new Set())
  })
})
