import type { Power } from '../data/powers.ts'
import { aimAt, simulate, YEARS } from '../sim/simulate.ts'
import type { Intervention } from '../sim/world.ts'
import { printChronicle, printComparison } from './print.ts'

const USAGE = 'Usage: npm run chronicle -- <seed> [--smite|--quake|--rain|--stranger|--tide <year> <town>]...'

function main(): void {
  const args = process.argv.slice(2)
  const asked: { power: Power; year: number; town: string }[] = []
  for (const [flag, power] of [['--smite', 'lightning'], ['--quake', 'quake'], ['--rain', 'rain'], ['--stranger', 'stranger'], ['--tide', 'tide']] as const) {
    while (args.includes(flag)) {
      const [, year, town] = args.splice(args.indexOf(flag), 3)
      if (!town || !Number.isInteger(Number(year)) || Number(year) < 2 || Number(year) > YEARS) {
        throw new Error(`${USAGE}\nThe year must be between 2 and ${YEARS}.`)
      }
      asked.push({ power, year: Number(year), town })
    }
  }
  const [seed] = args
  if (!seed || args.length > 1) throw new Error(USAGE)

  const acts: Intervention[] = []
  // In order, since a town may only exist because of an earlier act.
  for (const { power, year, town } of asked.toSorted((a, b) => a.year - b.year)) acts.push(aimAt(seed, acts, power, year, town))
  const world = simulate(seed, acts)
  const refused = world.outcomes.find((o) => o.event === null)
  if (refused) throw new Error(`Not enough belief for ${refused.act.power} in ${refused.act.year}.`)
  console.log(printChronicle(world))
  if (acts.length > 0) console.log(printComparison(simulate(seed), world))
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
