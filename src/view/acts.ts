import { POWERS, type Power } from '../data/powers.ts'
import { HEIGHT, WIDTH } from '../sim/island.ts'
import { YEARS } from '../sim/simulate.ts'
import type { Intervention } from '../sim/world.ts'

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
