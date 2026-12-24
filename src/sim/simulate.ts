import * as faith from './faith.ts'
import { pray } from './prayers.ts'
import * as rules from './rules.ts'
import type { Power } from '../data/powers.ts'
import { createWorld, livingTowns, type Intervention, type World } from './world.ts'

export const YEARS = 500

/**
 * Which rules histories are grown by. Shared and saved worlds carry it, so the
 * page can warn when they come from other rules.
 *
 * Raise it by one whenever a seed or an act can lead to another history: a new
 * event, a changed number, a new name. New wording does not count. A test
 * fails if this is forgotten.
 */
export const RULES = 3

/** Order matters: the god first, then nature, then what people make of it. */
const EACH_YEAR = [
  rules.believe,
  rules.weather,
  rules.harvest,
  rules.boom,
  rules.plague,
  rules.flood,
  rules.erupt,
  rules.leave,
  rules.rulers,
  rules.secede,
  rules.settle,
  rules.build,
  rules.meet,
  rules.neighbours,
  rules.war,
  pray,
  rules.seers,
  faith.drift,
  faith.worship,
  faith.heresy,
  faith.forgive,
  rules.forget,
]

/** `eachYear` sees the world as it stands at the end of every year. It must not change it. */
export function simulate(
  seed: string,
  interventions: Intervention[] = [],
  years = YEARS,
  eachYear?: (w: World) => void,
): World {
  const w = createWorld(seed)
  rules.land(w)
  eachYear?.(w)
  for (w.year = 2; w.year <= years; w.year++) {
    for (const act of interventions) if (act.year === w.year) rules.intervene(w, act)
    for (const rule of EACH_YEAR) rule(w)
    eachYear?.(w)
  }
  w.year = years
  return w
}

/** An act aimed at a town by name, as things stand just before that year. */
export function aimAt(seed: string, before: Intervention[], power: Power, year: number, name: string): Intervention {
  const towns = livingTowns(simulate(seed, before, year - 1))
  const town = towns.find((t) => t.name.toLowerCase() === name.toLowerCase())
  if (!town) {
    throw new Error(`There is no town called "${name}" in year ${year}. The towns then: ${towns.map((t) => t.name).join(', ')}.`)
  }
  return { year, power, x: town.x, y: town.y }
}
