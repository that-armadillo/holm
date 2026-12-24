import { EVENTS } from '../data/events.ts'
import { HEIGHT, tileAt, WIDTH } from '../sim/island.ts'
import { capitalOf, livingTowns, nameOf, type HistoryEvent, type World } from '../sim/world.ts'
import { consequences, lookBack, longestThread, tell, tellEvent } from './tell.ts'

const PAGE = 88

function wrap(text: string, indent: string): string {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    if (line && indent.length + line.length + word.length + 1 > PAGE) {
      lines.push(line)
      line = word
    } else line = line ? `${line} ${word}` : word
  }
  return [...lines, line].join(`\n${indent}`)
}

function map(w: World): string {
  const rows: string[] = []
  for (let y = 0; y < HEIGHT; y++) {
    let row = ''
    for (let x = 0; x < WIDTH; x++) {
      const tile = tileAt(w.island, x, y)!
      const town = w.towns.findLast((t) => t.x === x && t.y === y)
      if (town) row += town.gone ? 'x' : town.tribe === 0 ? 'A' : 'B'
      else if (!tile.land) row += ' '
      else if (tile.river) row += '~'
      else if (tile.height > 0.62) row += '^'
      else row += tile.fertile > 0.4 ? '"' : '.'
    }
    rows.push(row.trimEnd())
  }
  return rows.join('\n').replace(/^\n+|\n+$/g, '')
}

function nowadays(w: World): string {
  const lines = w.tribes.map((tribe, i) => {
    const towns = livingTowns(w).filter((t) => t.tribe === tribe.id)
    const list = towns.map((t) => `${t.name} (${t.pop}${t.id === tribe.capital ? ', the seat' : ''}${t.free ? ', free' : ''})`)
    return `${'AB'[i]}  ${wrap(`${tribe.name.replace('the', 'The')}, under ${tribe.ruler.name}: ${list.join(', ')}.`, '   ')}`
  })
  const ruins = w.towns.filter((t) => t.gone && !livingTowns(w).some((o) => o.x === t.x && o.y === t.y))
  if (ruins.length > 0) lines.push(`x  ${wrap(`Ruins: ${ruins.map((t) => t.name).join(', ')}.`, '   ')}`)
  return lines.join('\n')
}

export function printChronicle(w: World): string {
  const acts = w.outcomes.flatMap(({ event }) => (event === null ? [] : [w.events[event]!]))
  const touched = consequences(w, ...acts.map((e) => e.id))
  const out = [`HOLM, the island grown from "${w.seed}"`]
  if (acts.length > 0) {
    out.push(`\nYour doing: ${acts.map((e) => lookBack(e, w.year)).join(', ')}. What people trace back to that is marked with *.`)
  }
  for (const chapter of tell(w)) {
    out.push(`\n\n${chapter.title.toUpperCase()}  (${chapter.from} to ${chapter.to})\n`)
    for (const { event, text } of chapter.entries) {
      out.push(`${String(event.year).padStart(4)} ${touched.has(event.id) ? '*' : ' '} ${wrap(text, '       ')}`)
    }
  }
  out.push(`\n\nTHE YEAR ${w.year}\n`, map(w), '', nowadays(w))
  out.push('\n\nTHE LONGEST THREAD\n')
  for (const event of longestThread(w)) out.push(`${String(event.year).padStart(4)}   ${lookBack(event, event.year)}`)
  return out.join('\n')
}

/** What the struck world lost and gained, set against the one left alone. */
export function printComparison(alone: World, struck: World): string {
  const from = Math.min(...struck.outcomes.map(({ act }) => act.year))
  const big = (w: World) => w.events.filter((e) => EVENTS[e.type].weight === 3 && e.year >= from)
  // The same thing a few years sooner or later still counts as having happened.
  const inBoth = (e: HistoryEvent) =>
    struck.events.some((o) => o.type === e.type && Math.abs(o.year - e.year) <= 10 && nameOf(o) === nameOf(e))
  const lost = big(alone).filter((e) => !inBoth(e))
  const list = lost.map((e) => `${String(e.year).padStart(4)}   ${wrap(tellEvent(alone, e), '       ')}`)
  const seat = (w: World) => w.tribes.map((t) => `${t.ruler.name} rules ${t.name} from ${capitalOf(w, t).name}`).join('; ')
  const people = (w: World) => livingTowns(w).reduce((sum, t) => sum + t.pop, 0)
  const summary = (w: World) => wrap(`${livingTowns(w).length} towns, ${people(w)} people. ${seat(w)}.`, '         ')
  return [
    '\n\nIF YOU HAD LEFT THEM ALONE\n',
    'These things would have happened, and now never did:\n',
    list.join('\n') || '       Nothing of note.',
    `\nIn ${struck.year}:`,
    `  Alone: ${summary(alone)}`,
    `  Yours: ${summary(struck)}`,
  ].join('\n')
}
