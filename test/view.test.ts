import { describe, expect, it } from 'vitest'
import { simulate, YEARS } from '../src/sim/simulate.ts'
import { ART_W, inSea } from '../src/view/bottle.ts'
import { clamp, MAX_ZOOM, project, WHOLE, zoomAt } from '../src/view/camera.ts'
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

describe('looking closer', () => {
  it('keeps the spot under the pointer where it is, and stays inside the picture', () => {
    const start = clamp({ x: 150, y: 120, zoom: 2 })
    const spot = { x: 160, y: 130 }
    const at = project(start, spot.x, spot.y)
    const after = project(zoomAt(start, 1.5, at.x, at.y), spot.x, spot.y)
    expect(after.x).toBeCloseTo(at.x)
    expect(after.y).toBeCloseTo(at.y)
    expect(zoomAt(start, 0.01, at.x, at.y)).toEqual(WHOLE)
    expect(clamp({ x: -500, y: 9000, zoom: 99 }).zoom).toBe(MAX_ZOOM)
  })

  it('shows raiders, settlers and traders when the history has them', () => {
    const history = createHistory('one')
    const people = new People(history, createTerrain(history.world.island, 'one'))
    const seen = (year: number) =>
      new Set(Array.from({ length: 60 }, (_, s) => people.at(history.snapshots[year - 1]!, [], s)).flat().map((t) => t.picture.replace('2', '')))
    const yearOf = (type: string) => history.world.events.find((e) => e.type === type)!.year
    expect(seen(yearOf('raid'))).toContain('spear')
    expect(seen(yearOf('settle'))).toContain('pack')
    expect(seen(history.snapshots.find((s) => s.pact)!.year)).toContain('cart')
    expect(seen(1)).toEqual(new Set())
  })
})
