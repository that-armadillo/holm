/**
 * Randomness is keyed, not streamed: each roll depends only on the seed and
 * its own key (year, town, purpose). An intervention therefore changes only
 * what it causes. With one shared stream, a single extra roll would reshuffle
 * the rest of history and make two histories impossible to compare.
 */
export type Key = string | number

export class Rng {
  constructor(private readonly seed: string) {}

  /** A number in [0, 1). */
  roll(...key: Key[]): number {
    const text = `${this.seed}|${key.join('|')}`
    let a = 0xdeadbeef
    let b = 0x41c6ce57
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i)
      a = Math.imul(a ^ c, 2654435761)
      b = Math.imul(b ^ c, 1597334677)
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
    a = Math.imul(a ^ (a >>> 15), 2246822507)
    return ((a ^ (a >>> 13)) >>> 0) / 4294967296
  }

  chance(p: number, ...key: Key[]): boolean {
    return this.roll(...key) < p
  }

  between(min: number, max: number, ...key: Key[]): number {
    return min + this.roll(...key) * (max - min)
  }

  int(min: number, max: number, ...key: Key[]): number {
    return Math.floor(this.between(min, max + 1, ...key))
  }

  pick<T>(items: readonly T[], ...key: Key[]): T {
    if (items.length === 0) throw new Error(`Nothing to pick from for ${key.join('|')}`)
    return items[Math.floor(this.roll(...key) * items.length)]!
  }
}
