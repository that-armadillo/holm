import { POWERS, type Power } from '../data/powers.ts'
import { HEIGHT, WIDTH } from '../sim/island.ts'
import { YEARS } from '../sim/simulate.ts'
import type { Intervention } from '../sim/world.ts'

/** How many households of a town can be followed. */
export const HOUSES = 3

/** A household: which of a town's, and in which year it stood there. */
export interface Kin {
  year: number
  x: number
  y: number
  house: number
}

/** All it takes to grow a world again. */
export interface Recipe {
  seed: string
  /** The rules it was grown by, see `RULES`. */
  rules: number
  /** In the order they were done. */
  acts: Intervention[]
  /** The family that is followed. It changes nothing in the world. */
  kin?: Kin
}

/** Acts as they stand in the address: "rain.38.12.8_lightning.200.30.14", in the order they were done. */
export const writeActs = (acts: Intervention[]): string => acts.map(({ power, year, x, y }) => [power, year, x, y].join('.')).join('_')

/** Anything that makes no sense is left out, since anyone can type an address. */
export function readActs(text: string | null): Intervention[] {
  return (text ?? '').split('_').flatMap((part) => {
    const [power, ...numbers] = part.split('.')
    const [year, x, y] = numbers.map(Number)
    const whole = numbers.length === 3 && numbers.every((n) => /^\d+$/.test(n))
    if (!whole || !Object.hasOwn(POWERS, power!) || year! < 2 || year! > YEARS || x! >= WIDTH || y! >= HEIGHT) return []
    return [{ power: power as Power, year: year!, x: x!, y: y! }]
  })
}

/** "31.12.8.0", or nothing that makes sense. */
function readKin(text: string | null): Kin | undefined {
  if (!/^\d+(\.\d+){3}$/.test(text ?? '')) return undefined
  const [year, x, y, house] = text!.split('.').map(Number) as [number, number, number, number]
  return year >= 1 && year <= YEARS && x < WIDTH && y < HEIGHT && house < HOUSES ? { year, x, y, house } : undefined
}

/** The share code: "seed=one&rules=1&acts=rain.38.12.8". It is also the address of the world, and what the shelf keeps. */
export const writeCode = ({ seed, rules, acts, kin }: Recipe): string =>
  String(new URLSearchParams({ seed, rules: String(rules), ...(acts.length > 0 && { acts: writeActs(acts) }), ...(kin && { kin: [kin.year, kin.x, kin.y, kin.house].join('.') }) }))

/** Links from before there were versions have none. They count as version 1, the rules that stood when counting began. */
const UNVERSIONED = 1

/** Null when there is no seed in it. */
export function readCode(code: string): Recipe | null {
  const parts = new URLSearchParams(code)
  const seed = parts.get('seed')?.trim()
  if (!seed) return null
  const rules = parts.get('rules') ?? ''
  const kin = readKin(parts.get('kin'))
  return { seed, rules: /^[1-9]\d{0,5}$/.test(rules) ? Number(rules) : UNVERSIONED, acts: readActs(parts.get('acts')), ...(kin && { kin }) }
}
