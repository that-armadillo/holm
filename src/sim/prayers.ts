/** What towns ask the god for, and what they remember of the answer. */
import { REGARD } from '../data/myths.ts'
import { BELIEF } from '../data/powers.ts'
import { PRAYERS } from '../data/prayers.ts'
import { hit, startStory } from './faith.ts'
import { distance } from './island.ts'
import { add, otherTribe, record, townsOf, type HistoryEvent, type Prayer, type Town, type Tribe, type World } from './world.ts'

/** For how many years a town goes on asking. */
const PATIENCE = { rain: 8, revenge: 15, sign: 15 }
/** How long a tribe waits before it asks again: sooner if somebody listened. */
const ENCOURAGED = 8
const DISCOURAGED = 25
/** How grateful a tribe is, on top of what it makes of the act itself. */
const GRATITUDE = 1.5

type Wish = Pick<Prayer, 'kind'> & { town: Town; cause: number; chance: number }

/** What weighs on a tribe most, if it is something to pray about. */
function wishOf(w: World, tribe: Tribe): Wish | undefined {
  const towns = townsOf(w, tribe)
  const latest = (types: HistoryEvent['type'][], years: number) =>
    w.events.findLast((e) => w.year - e.year <= years && types.includes(e.type) && towns.some((t) => t.id === e.town))
  const at = (e: HistoryEvent) => towns.find((t) => t.id === e.town)!

  const wrong = latest(['raid'], 2)
  // Not by their own people, before the town changed hands.
  if (wrong && wrong.tribe !== tribe.id) return { kind: 'revenge', town: at(wrong), cause: wrong.id, chance: 0.35 }
  const { event: drought, until } = w.weather
  if (drought !== null && until > w.year) {
    const town = towns.reduce((a, b) => (b.food / b.pop < a.food / a.pop ? b : a))
    return { kind: 'rain', town, cause: drought, chance: 0.4 }
  }
  const doubt = latest(['plague', 'famine', 'eruption', 'flood', 'ruler', 'omen', 'smite'], 3)
  return doubt && { kind: 'sign', town: at(doubt), cause: doubt.id, chance: 0.08 }
}

function end(w: World, prayer: Prayer, how: NonNullable<Prayer['ended']>['how']): void {
  prayer.ended = { year: w.year, how }
}

export function pray(w: World): void {
  for (const tribe of w.tribes) {
    const last = w.prayers.findLast((p) => p.tribe === tribe.id)
    if (last && !last.ended) {
      const town = w.towns[last.town]!
      if (town.gone || town.free || town.tribe !== tribe.id) end(w, last, 'dropped')
      else if (w.year >= last.until) goUnheard(w, tribe, last, town)
      continue
    }
    if (w.year < 15 || tribe.defiant) continue
    const how = last?.ended?.how
    if (last?.ended && w.year - last.ended.year < (how === 'heard' ? ENCOURAGED : DISCOURAGED)) continue
    const wish = wishOf(w, tribe)
    if (!wish || !w.rng.chance(wish.chance * tribe.temperament.piety, 'pray', w.year, tribe.id)) continue
    const { kind, town, cause } = wish
    const event = record(w, 'prayer', {
      town,
      tribe,
      foe: otherTribe(w, tribe),
      causes: [cause],
      key: `${kind} ${how === 'heard' || how === 'unheard' ? how : 'first'}`,
      vars: { ask: PRAYERS[kind].ask },
    })
    w.prayers.push({ town: town.id, tribe: tribe.id, kind, event: event.id, year: w.year, until: w.year + PATIENCE[kind], ended: null })
  }
}

/** Silence only hurts from somebody who is known to be there. An island left alone goes on as if nobody had asked. */
function goUnheard(w: World, tribe: Tribe, prayer: Prayer, town: Town): void {
  end(w, prayer, 'unheard')
  if (tribe.myths.length === 0) return
  const event = record(w, 'unheard', { town, tribe, foe: otherTribe(w, tribe), causes: [prayer.event], key: prayer.kind })
  add(tribe.wrath, event.id, Math.abs(REGARD.silence))
  startStory(w, tribe, 'silence', event)
}

/** Whether an act did harm to this town. */
function hurt(w: World, event: HistoryEvent, town: Town): boolean {
  switch (event.type) {
    case 'smite':
      return event.town === town.id
    case 'quake':
      return town.shaken === w.year
    case 'surge':
      return town.swept === w.year
    case 'rain':
      return event.key === 'again' && town.rained === w.year
    case 'stranger':
      return event.key === 'sickness' && event.town === town.id
    default:
      return false
  }
}

/** Whether an act is what was asked for, or something like it. */
function answers(w: World, prayer: Prayer, event: HistoryEvent, at: { x: number; y: number }, sight: number): 'yes' | 'amiss' | 'no' {
  const town = w.towns[prayer.town]!
  if (town.gone) return 'no'
  const hurts = hurt(w, event, town)
  switch (prayer.kind) {
    case 'rain':
      if (event.type !== 'rain' || town.rained !== w.year || hurts) return 'no'
      return w.year <= w.weather.until ? 'yes' : 'amiss'
    case 'revenge': {
      const harmful = event.type === 'smite' || event.type === 'quake' || event.type === 'surge'
      return harmful && !hurts && hit(w, event, otherTribe(w, w.tribes[prayer.tribe]!)) ? 'yes' : 'no'
    }
    case 'sign':
      if (hurts) return 'amiss'
      return event.town === town.id || distance(town, at) <= sight ? 'yes' : 'no'
  }
}

/** Looks whether anyone had asked for what the god just did. */
export function hear(w: World, event: HistoryEvent, at: { x: number; y: number }, sight: number): void {
  for (const prayer of w.prayers) {
    if (prayer.ended) continue
    const answer = answers(w, prayer, event, at, sight)
    if (answer === 'no') continue
    const tribe = w.tribes[prayer.tribe]!
    // Rain that comes late still counts. A sign that falls on their heads does not.
    const welcome = answer === 'yes' || prayer.kind === 'rain'
    end(w, prayer, welcome ? 'heard' : 'dropped')
    const answered = record(w, 'answer', {
      town: w.towns[prayer.town]!,
      tribe,
      foe: otherTribe(w, tribe),
      causes: [prayer.event, event.id],
      key: answer === 'yes' ? prayer.kind : `${prayer.kind} amiss`,
    })
    if (!welcome) continue
    add(tribe.favour, answered.id, GRATITUDE)
    w.belief = Math.min(BELIEF.most, w.belief + BELIEF.answer)
  }
}
