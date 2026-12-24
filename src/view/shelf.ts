import { readCode, writeActs, type Recipe } from './acts.ts'

/** The saved worlds as share codes, the latest first. */
const KEY = 'holm.shelf'

/** Browsers can refuse all storage, and what is in it can be anything. */
export function loadShelf(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(kept)) return []
    return [...new Set(kept.filter((code): code is string => typeof code === 'string' && readCode(code) !== null))]
  } catch {
    return []
  }
}

/** Whether the browser took it. */
export function storeShelf(shelf: string[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(shelf))
    return true
  } catch {
    return false
  }
}

/** Whether undoing the latest acts of `later` leads back to `earlier`. Also true if they are the same. */
export function leadsTo(earlier: Recipe, later: Recipe): boolean {
  return earlier.seed === later.seed && `${writeActs(later.acts)}_`.startsWith(earlier.acts.length > 0 ? `${writeActs(earlier.acts)}_` : '')
}

/**
 * Puts a world in front. An earlier state of the same world makes way for it,
 * since Undo leads back there. `keep` is one that has to stay all the same.
 */
export function shelve(shelf: string[], code: string, keep?: string): string[] {
  const world = readCode(code)!
  return [code, ...shelf.filter((other) => other !== code && (other === keep || !leadsTo(readCode(other)!, world)))]
}
