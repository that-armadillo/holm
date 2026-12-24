/** What the tribes make of the god: whether they love or fear it, and the stories they tell. */
import { DRIFT, DRIFT_SPREAD, MYTHS, REGARD, type MythKind } from '../data/myths.ts'
import { BELIEF } from '../data/powers.ts'
import { distance } from './island.ts'
import {
  add,
  capitalOf,
  decay,
  eventOf,
  heaviest,
  livingTowns,
  nameOf,
  otherTribe,
  record,
  total,
  townsOf,
  type HistoryEvent,
  type Myth,
  type Town,
  type Tribe,
  type World,
} from './world.ts'

export type Stance = 'worship' | 'fear' | 'defiance'

/** Below this, people have other things to think about. */
const CARES = 1.2
/** From here on they build something about it. */
const MOVED = 2.4

const regard = (tribe: Tribe) => total(tribe.favour) - total(tribe.wrath)

export function stanceOf(tribe: Tribe): Stance | null {
  if (tribe.defiant) return 'defiance'
  const feeling = regard(tribe)
  return feeling >= CARES ? 'worship' : feeling <= -CARES ? 'fear' : null
}

/** People who feel looked after are slower to fight, and so are people who feel watched. */
export const boldness = (tribe: Tribe): number => ({ worship: 0.9, fear: 0.8, defiance: 1.2, none: 1 })[stanceOf(tribe) ?? 'none']

/** What a tribe adds to the belief that comes in each year. */
export const devotion = (tribe: Tribe): number => (tribe.temple && !tribe.defiant ? BELIEF.temple : 0)

const nearHome = (w: World, tribe: Tribe) => livingTowns(w).filter((t) => t.tribe === tribe.id)

/** Whether an act reached one of this tribe's towns, for good or ill. */
export function hit(w: World, event: HistoryEvent, tribe: Tribe): boolean {
  if (event.type === 'rain') return nearHome(w, tribe).some((t) => t.rained === w.year)
  // Also a town that did not survive it.
  if (event.type === 'quake') return w.towns.some((t) => t.tribe === tribe.id && t.shaken === w.year)
  if (event.type === 'surge') return w.towns.some((t) => t.tribe === tribe.id && t.swept === w.year)
  return event.tribe === tribe.id
}

/** What kind of story this tribe will make of an act. */
function kindOf(w: World, event: HistoryEvent, tribe: Tribe): MythKind {
  const ours = hit(w, event, tribe)
  switch (event.type) {
    case 'wildfire':
      return 'woods'
    case 'smite':
      return ours ? 'fire' : 'justice'
    case 'quake':
      // One that hits nobody still shakes everybody.
      return !ours && hit(w, event, otherTribe(w, tribe)) ? 'justice' : 'quake'
    case 'surge':
      return !ours && hit(w, event, otherTribe(w, tribe)) ? 'justice' : 'sea'
    case 'ebb':
      return 'shore'
    case 'stranger':
      return event.key === 'sickness' || event.key === 'faith' ? event.key : 'idea'
    default:
      return event.key === 'again' ? (ours ? 'flood' : 'justice') : ours ? 'rain' : 'envy'
  }
}

/** Everyone close enough to see an act has an opinion about it, and starts a story. */
export function witness(w: World, event: HistoryEvent, at: { x: number; y: number }, sight: number): void {
  // Decided for both before anything changes.
  const seen = w.tribes
    .filter((tribe) => nearHome(w, tribe).some((t) => distance(t, at) <= sight) || ((event.type === 'quake' || event.type === 'surge') && hit(w, event, tribe)))
    .map((tribe) => ({ tribe, kind: kindOf(w, event, tribe) }))
  for (const { tribe, kind } of seen) {
    const weight = REGARD[kind]
    add(weight > 0 ? tribe.favour : tribe.wrath, event.id, Math.abs(weight))
    if (tribe.defiant && (kind === 'fire' || kind === 'flood' || kind === 'quake' || kind === 'sea')) {
      tribe.defiant = false
      record(w, 'humbled', { town: capitalOf(w, tribe), tribe, causes: [event.id] })
    }
    startStory(w, tribe, kind, event)
  }
}

/** Starts a story, or feeds the one that this tribe already has about such things. */
export function startStory(w: World, tribe: Tribe, kind: MythKind, event: HistoryEvent): void {
  const known = tribe.myths.find((m) => m.kind === kind)
  if (known) {
    known.acts.push(event.id)
    if (known.told.length >= 2 && !known.again) {
      known.again = true
      tell(w, tribe, known, event, 'again')
    }
    return
  }
  tribe.myths.push({
    kind,
    figure: (w.rng.int(0, 1, 'figure', kind) + tribe.id) % 2,
    acts: [event.id],
    told: [],
    again: false,
    // The one struck by lightning is the one in the story, not the successor.
    hero: String(event.tribe === tribe.id ? event.vars.ruler : tribe.ruler.name),
  })
}

export const figureOf = (myth: Myth) => MYTHS[myth.kind][myth.figure]!

function tell(w: World, tribe: Tribe, myth: Myth, act: HistoryEvent, version: number | 'again'): HistoryEvent {
  const towns = nearHome(w, tribe)
  const place = String(act.vars.town)
  // Where it happened if they still live there, else wherever people gather.
  const town = towns.find((t) => t.name === place) ?? capitalOf(w, tribe)
  const elsewhere = (towns.length > 1 ? towns : livingTowns(w)).filter((t) => t.name !== place)
  // The newest town is the one that can least have been there.
  const wrong = elsewhere.reduce<Town | undefined>((a, b) => (a && a.founded >= b.founded ? a : b), undefined)
  const named = version === 'again' || version > 1
  const event = record(w, 'myth', {
    town,
    tribe,
    foe: otherTribe(w, tribe),
    causes: [act.id, myth.told.at(-1)],
    key: `${myth.kind}${myth.figure}${version}`,
    vars: {
      place,
      when: String(act.year),
      age: w.year - act.year,
      hero: myth.hero,
      wrong: wrong?.name ?? town.name,
      story: named ? `the story of ${figureOf(myth).name}` : `the tale of ${nameOf(act, act.vars.town)}`,
    },
  })
  if (version !== 'again') myth.told.push(event.id)
  return event
}

/** Stories drift, whether or not anyone means them to. */
export function drift(w: World): void {
  for (const tribe of w.tribes) {
    for (const myth of tribe.myths) {
      const next = myth.told.length
      if (next === DRIFT.length) continue
      const act = eventOf(w, myth.acts[0]!)
      if (w.year - act.year < DRIFT[next]! + w.rng.int(0, DRIFT_SPREAD, 'drift', tribe.id, myth.kind, next)) continue
      tell(w, tribe, myth, act, next + 1)
    }
  }
}

/** Temples, and those who have had enough of them. */
export function worship(w: World): void {
  for (const tribe of w.tribes) {
    const temple = tribe.temple
    const home = temple && w.towns[temple.town]!
    if (home && (home.gone || home.free || home.tribe !== tribe.id)) tribe.temple = null

    const feeling = regard(tribe)
    const capital = capitalOf(w, tribe)
    if (tribe.defiant) {
      // It takes the anger, and a ruler who feeds it.
      if (feeling > -CARES / 2 || tribe.ruler.trait.aggression < 0.8) tribe.defiant = false
      continue
    }
    if (feeling <= -MOVED && tribe.ruler.trait.aggression >= 1.15 && w.rng.chance(0.05, 'defy', w.year, tribe.id)) {
      tribe.defiant = true
      record(w, 'defiance', { town: capital, tribe, causes: [heaviest(tribe.wrath)], key: tribe.temple ? 'temple' : 'bare' })
      tribe.temple = null
      continue
    }
    const faith = feeling >= MOVED ? 'worship' : feeling <= -MOVED ? 'fear' : null
    if (!faith || tribe.temple?.faith === faith || !w.rng.chance(0.07, 'temple', w.year, tribe.id)) continue
    const cause = heaviest(faith === 'worship' ? tribe.favour : tribe.wrath)!
    const myth = tribe.myths.find((m) => m.told.length >= 2 && m.acts.includes(cause))
    const town = tribe.temple ? w.towns[tribe.temple.town]! : capital
    const event = record(w, 'temple', {
      town,
      tribe,
      causes: [cause],
      key: tribe.temple ? `${faith}Again` : myth ? `${faith}Named` : faith,
      vars: { figure: myth ? figureOf(myth).name : 'whoever it was' },
    })
    tribe.temple = { town: town.id, faith, event: event.id }
  }
}

/** Two peoples who both saw it, and tell it differently. */
export function heresy(w: World): void {
  if (w.war || w.met === null || w.events.some((e) => e.type === 'heresy' && w.year - e.year < 90)) return
  const [a, b] = w.tribes
  for (const mine of a.myths) {
    const theirs = b.myths.find((m) => m.told.length >= 2 && m.acts[0] === mine.acts[0])
    if (!theirs || mine.told.length < 2 || !w.rng.chance(0.03, 'heresy', w.year)) continue
    const [tribe, foe, own, other] = w.rng.chance(0.5, 'who mocks', w.year) ? [a, b, mine, theirs] : [b, a, theirs, mine]
    record(w, 'heresy', {
      town: capitalOf(w, tribe),
      tribe,
      foe,
      causes: [mine.acts[0], own.told.at(-1), other.told.at(-1)],
      vars: { figure: figureOf(own).name, foeFigure: figureOf(other).name, foeTown: capitalOf(w, foe).name },
    })
    return
  }
}

export function forgive(w: World): void {
  for (const tribe of w.tribes) {
    tribe.favour = decay(tribe.favour, 0.988)
    tribe.wrath = decay(tribe.wrath, 0.988)
    // A good year needs a reason, and they have one.
    if (stanceOf(tribe) === 'worship') for (const town of townsOf(w, tribe)) town.unrest = decay(town.unrest, 0.97)
  }
}
