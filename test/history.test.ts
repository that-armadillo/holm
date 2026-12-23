import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { consequences, tell } from '../src/chronicle/tell.ts'
import { simulate } from '../src/sim/simulate.ts'
import type { Intervention, World } from '../src/sim/world.ts'

const SEEDS = Array.from({ length: 40 }, (_, i) => `seed ${i}`)

/** Strikes a seat of power, which touches the most rules. */
function strike(seed: string, year: number): { alone: World; struck: World } {
  const before = simulate(seed, [], year)
  const act: Intervention = { year, power: 'smite', town: before.towns[before.tribes[0].capital]!.name }
  return { alone: simulate(seed), struck: simulate(seed, [act]) }
}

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

  it('gives every event an earlier cause, except weather, age, arrivals and the god', () => {
    const uncaused = new Set(['landing', 'drought', 'flood', 'boom', 'ruler', 'smite'])
    for (const seed of SEEDS) {
      for (const e of simulate(seed).events) {
        if (e.causes.length === 0) expect(uncaused, `${seed}, ${e.year}`).toContain(e.type)
        for (const cause of e.causes) expect(cause).toBeLessThan(e.id)
      }
    }
  })
})

describe('lightning', () => {
  it('leaves everything before it unchanged and changes what follows', () => {
    const { alone, struck } = strike('holm', 200)
    const past = (w: World) => w.events.filter((e) => e.year < 200)
    expect(past(struck)).toEqual(past(alone))
    expect(struck.events).not.toEqual(alone.events)
  })

  it('is remembered as a cause', () => {
    const { struck } = strike('holm', 200)
    const act = struck.events.find((e) => e.type === 'smite')!
    expect(consequences(struck, act.id).size).toBeGreaterThan(2)
  })

  it('names the towns that exist when the one asked for does not', () => {
    expect(() => simulate('holm', [{ year: 100, power: 'smite', town: 'Nowhere' }])).toThrow(/The towns then: \w+/)
  })
})

describe('the chronicle', () => {
  it('has words for everything that happens', () => {
    for (const seed of SEEDS) {
      for (const w of [simulate(seed), strike(seed, 180).struck]) {
        for (const { text } of tell(w).flatMap((chapter) => chapter.entries)) {
          expect(text).not.toMatch(/[{}[\]]|undefined|NaN/)
        }
      }
    }
  })
})
