import * as rules from './rules.ts'
import { createWorld, type Intervention, type World } from './world.ts'

export const YEARS = 500

/** Order matters: the god first, then nature, then what people make of it. */
const EACH_YEAR = [
  rules.weather,
  rules.harvest,
  rules.boom,
  rules.plague,
  rules.flood,
  rules.leave,
  rules.rulers,
  rules.secede,
  rules.settle,
  rules.build,
  rules.meet,
  rules.neighbours,
  rules.war,
  rules.seers,
  rules.forget,
]

export function simulate(seed: string, interventions: Intervention[] = [], years = YEARS): World {
  const w = createWorld(seed)
  rules.land(w)
  for (w.year = 2; w.year <= years; w.year++) {
    for (const act of interventions) if (act.year === w.year) rules.smite(w, act.town)
    for (const rule of EACH_YEAR) rule(w)
  }
  w.year = years
  return w
}
