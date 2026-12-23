import { parseArgs } from 'node:util'
import { simulate, YEARS } from '../sim/simulate.ts'
import type { Intervention } from '../sim/world.ts'
import { printChronicle, printComparison } from './print.ts'

const USAGE = 'Usage: npm run chronicle -- <seed> [--smite <year> <town>]'

function main(): void {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { smite: { type: 'string' } } })
  // `--smite 212 Varnby` leaves the town name behind as the second positional.
  const [seed, town] = values.smite === undefined || !smiteCameFirst() ? positionals : [positionals[1], positionals[0]]
  if (!seed) throw new Error(USAGE)
  if (values.smite === undefined) {
    console.log(printChronicle(simulate(seed)))
    return
  }
  const year = Number(values.smite)
  if (!town || !Number.isInteger(year) || year < 2 || year > YEARS) {
    throw new Error(`${USAGE}\nThe year must be between 2 and ${YEARS}.`)
  }
  const act: Intervention = { year, power: 'smite', town }
  const struck = simulate(seed, [act])
  console.log(printChronicle(struck))
  console.log(printComparison(simulate(seed), struck))
}

function smiteCameFirst(): boolean {
  return process.argv[2]?.startsWith('--smite') ?? false
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
