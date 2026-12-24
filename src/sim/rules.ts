import { IDEAS, MATTERS, ORIGINS, PEACE_TERMS, PLAGUES, RELATIONS, WONDERS } from '../data/names.ts'
import { BARE, BELIEF, BETTER_FIELDS, CARRIES, FERRIED, FLATTENED, OVERSEA, POWERS, SOAKED, SWEPT, UNCLAIMED, type Power } from '../data/powers.ts'
import { around, distance, moveRiver, sameLand, tileAt, turnTide, type Tide, type Tile } from './island.ts'
import {
  add,
  addTown,
  capitalOf,
  decay,
  eventOf,
  heaviest,
  kill,
  landingSites,
  liveOff,
  livingTowns,
  nameOf,
  newRuler,
  otherTribe,
  personName,
  recent,
  record,
  siteScore,
  total,
  townName,
  townsOf,
  tribeOf,
  type HistoryEvent,
  type Intervention,
  type Town,
  type Tribe,
  type World,
} from './world.ts'
import { boldness, devotion, witness } from './faith.ts'
import { hear } from './prayers.ts'
import { EVENTS } from '../data/events.ts'

const aggression = (t: Tribe) => t.temperament.aggression * t.ruler.trait.aggression * boldness(t)
/** Paths wear in over time, so the far side of the island gets closer. */
const near = (w: World, a: Town, b: Town) =>
  distance(a, b) * (sameLand(w.island, a, b) ? 1 : w.island.kind === 'chain' ? FERRIED : OVERSEA) <= 16 + Math.min(24, w.year / 10)
const byId = (w: World, id: number) => w.towns[id]!

function strongest<T>(items: T[], value: (item: T) => number): T | undefined {
  return items.reduce<T | undefined>((a, b) => (a === undefined || value(b) > value(a) ? b : a), undefined)
}

/** "Varnby, Ostness and Myrdal" */
function places(towns: Town[]): string {
  const names = towns.map((t) => t.name)
  const last = names.pop()!
  return names.length > 0 ? `${names.join(', ')} and ${last}` : last
}

/* Arrival */

export function land(w: World): void {
  landingSites(w).forEach((site, i) => {
    const tribe = w.tribes[i]!
    const town = addTown(w, site, tribe, townName(w, tribe.style, site), 200, 0)
    const firstOrigin = w.rng.int(0, ORIGINS.length - 1, 'origin')
    const event = record(w, 'landing', {
      town,
      tribe,
      vars: { temperament: tribe.temperament.intro, origin: ORIGINS[(firstOrigin + i * 2) % ORIGINS.length]! },
    })
    town.foundedBy = event.id
  })
}

/* The god */

export function believe(w: World): void {
  w.belief = Math.min(BELIEF.most, w.belief + BELIEF.refill + w.tribes.reduce((sum, t) => sum + devotion(t), 0))
}

const ACTS: Record<Power, (w: World, at: Intervention) => HistoryEvent | undefined> = { lightning, quake, rain, stranger, tide }

/** Does what the god asked, if there is belief enough and something there to do it to. */
export function intervene(w: World, act: Intervention): void {
  const { cost, sight } = POWERS[act.power]
  if (w.belief < cost) {
    w.outcomes.push({ act, event: null, refused: 'belief' })
    return
  }
  const wasDry = w.year <= w.weather.until
  const event = ACTS[act.power](w, act)
  if (!event) {
    w.outcomes.push({ act, event: null, refused: 'nothing there' })
    return
  }
  const count = (towns: Town[]) => towns.reduce((sum, t) => sum + t.pop, 0)
  const towns = livingTowns(w)
  // A stranger is seen at the door, wherever the god was pointing.
  const at = event.type === 'stranger' ? byId(w, event.town!) : act
  // The defiant look the other way.
  const seenBy = count(towns.filter((t) => distance(t, at) <= sight && !tribeOf(w, t).defiant)) / Math.max(1, count(towns))
  const worth = event.type === 'rain' && wasDry ? BELIEF.mercy : 1
  w.belief = Math.min(BELIEF.most, w.belief - cost + seenBy * BELIEF.seen * worth)
  w.outcomes.push({ act, event: event.id })
  witness(w, event, at, sight)
  hear(w, event, at, sight)
}

const nearest = <T extends { x: number; y: number }>(items: T[], to: { x: number; y: number }) => strongest(items, (t) => -distance(t, to))

/** Hits the town or the forest closest to where it was aimed. */
function lightning(w: World, at: Intervention): HistoryEvent | undefined {
  const { reach } = POWERS.lightning
  const town = nearest(livingTowns(w), at)
  if (town && distance(town, at) <= reach) return smite(w, town)
  const standing = w.island.tiles.filter((t) => t.forest && !w.burnt.some((b) => b.x === t.x && b.y === t.y && w.year - b.year < BARE))
  const tree = nearest(standing, at)
  if (!town || !tree || distance(tree, at) > reach) return undefined
  const event = record(w, 'wildfire', {
    town,
    tribe: tribeOf(w, town),
    key: distance(town, tree) <= POWERS.lightning.sight ? 'near' : 'far',
    vars: { days: w.rng.int(3, 12, 'fire', w.year, tree.x, tree.y) },
  })
  for (const t of standing) if (distance(t, tree) <= 5) w.burnt.push({ x: t.x, y: t.y, year: w.year, event: event.id })
  return event
}

/** Saves the fields in a drought and fattens them otherwise. The same clouds twice are a flood. */
function rain(w: World, at: Intervention): HistoryEvent | undefined {
  const wet = livingTowns(w)
    .filter((t) => distance(t, at) <= POWERS.rain.reach)
    .sort((a, b) => distance(a, at) - distance(b, at))
  const town = wet[0]
  if (!town) return undefined
  const drought = w.year <= w.weather.until ? w.weather.event : null
  const soaked = wet.filter((t) => w.year - t.rained < SOAKED)
  const tribe = tribeOf(w, town)
  const event = record(w, 'rain', {
    town,
    tribe,
    causes: [drought],
    key: soaked.length > 0 ? 'again' : drought !== null ? 'saved' : 'gift',
    vars: { places: places(wet) },
  })
  for (const t of wet) {
    if (soaked.includes(t)) {
      drown(w, t, event)
      t.rained = w.year
      continue
    }
    t.rained = w.year
    t.food = Math.max(t.food, t.pop * 0.35)
    if (drought !== null) t.hunger = t.hunger.filter((e) => e.event !== drought)
    else t.boomUntil = Math.max(t.boomUntil, w.year + SOAKED - 1)
  }
  return event
}

function smite(w: World, town: Town): HistoryEvent {
  const tribe = tribeOf(w, town)
  const isCapital = tribe.capital === town.id && !town.free
  const struck = town.wonder ? town.wonder.name : isCapital ? 'the hall' : 'the granary'
  const event = record(w, 'smite', { town, tribe, vars: { struck, dead: kill(town, 0.1) } })
  town.food = 0
  add(town.hunger, event.id, 6)
  // Anyone who already has an enemy suspects them first.
  if (total(tribe.grudge) > 0.5) add(tribe.grudge, event.id, 3)
  if (town.wonder) loseWonder(w, town, tribe, event)
  if (tribe.building?.town === town.id) haltBuilding(w, tribe, event)
  if (isCapital) succeed(w, tribe, event)
  w.unexplained.push(event.id)
  return event
}

/** Shakes every town in reach, flattens one that is right on top of it, and may send a river another way. */
function quake(w: World, at: Intervention): HistoryEvent | undefined {
  const { reach } = POWERS.quake
  const shaken = livingTowns(w)
    .filter((t) => distance(t, at) <= reach)
    .sort((a, b) => distance(a, at) - distance(b, at))
  const island = moveRiver(w.rng, w.island, at, reach, w.towns)
  if (shaken.length === 0 && !island) return undefined
  const town = shaken[0] ?? nearest(livingTowns(w), at)!
  const tribe = tribeOf(w, town)
  // The seat of a ruler is built to last, and its people have nowhere else to go.
  const falls = shaken.length > 0 && distance(town, at) <= FLATTENED && tribe.capital !== town.id
  const event = record(w, 'quake', {
    town,
    tribe,
    key: falls ? 'falls' : shaken.length > 0 ? 'stands' : 'far',
    vars:
      shaken.length > 0
        ? { places: places(shaken), dead: shaken.reduce((sum, t) => sum + kill(t, falls && t === town ? 0.25 : 0.1), 0) }
        : {},
  })
  for (const t of shaken) {
    const theirs = tribeOf(w, t)
    t.shaken = w.year
    t.walls = null
    t.food *= 0.4
    add(t.hunger, event.id, 3)
    if (t !== town) add(t.unrest, event.id, 1)
    if (t.wonder) loseWonder(w, t, theirs, event)
    if (theirs.building?.town === t.id) haltBuilding(w, theirs, event)
    if (theirs.capital === t.id && w.rng.chance(0.3, 'quake ruler', w.year, theirs.id)) succeed(w, theirs, event)
  }
  if (falls) abandon(w, town, event.id)
  if (shaken.length > 0) w.unexplained.push(event.id)
  if (island) followRiver(w, island, event)
  return event
}

/** The river has moved. Some towns now have it and others had it. */
function followRiver(w: World, island: World['island'], quake: HistoryEvent): void {
  w.island = island
  const lost: Town[] = []
  const found: Town[] = []
  for (const town of livingTowns(w)) {
    const had = town.river
    Object.assign(town, liveOff(island, town))
    if (had && !town.river) lost.push(town)
    if (!had && town.river) found.push(town)
  }
  const town = lost[0] ?? found[0]
  if (!town) {
    record(w, 'river', { town: byId(w, quake.town!), causes: [quake.id], key: 'far' })
    return
  }
  const tribe = tribeOf(w, town)
  const thief = lost.length > 0 ? found.find((t) => t.tribe !== town.tribe) : undefined
  const event = record(w, 'river', {
    town,
    tribe,
    ...(thief && { foe: tribeOf(w, thief) }),
    causes: [quake.id],
    key: thief ? 'taken' : lost.length > 0 ? 'lost' : 'found',
    vars: { places: places(lost.length > 0 ? lost : found), ...(thief && { foeTown: thief.name }) },
  })
  for (const t of lost) {
    add(t.hunger, event.id, 4)
    add(t.unrest, event.id, 1.5)
  }
  if (thief) add(tribe.grudge, event.id, 4)
}

/** Sends the sea away from where it was, or in over where it was not. */
function tide(w: World, at: Intervention): HistoryEvent | undefined {
  // The hall of a ruler stands on the highest ground there is, so it ends up on an island.
  const seats = w.tribes.map((t) => capitalOf(w, t))
  const turned = turnTide(w.rng, w.island, at, POWERS.tide.reach, seats, w.towns)
  if (!turned) return undefined
  return tileAt(w.island, at.x, at.y)!.land ? surge(w, at, turned) : ebb(w, at, turned)
}

/** The two towns closest to `at` that could walk to each other on one of these islands, and cannot on the other. */
function parted(towns: Town[], at: Intervention, whole: World['island'], broken: World['island']): [Town, Town] | undefined {
  const pairs = towns.flatMap((a, i) => towns.slice(i + 1).map((b): [Town, Town] => (distance(a, at) <= distance(b, at) ? [a, b] : [b, a])))
  return strongest(
    pairs.filter(([a, b]) => sameLand(whole, a, b) && !sameLand(broken, a, b)),
    ([a, b]) => -distance(a, at) - distance(b, at),
  )
}

function ebb(w: World, at: Intervention, { island, turned }: Tide): HistoryEvent {
  const towns = livingTowns(w)
  const joined = parted(towns, at, island, w.island)
  const alone = turned.every((t) => island.tiles.every((o) => o.mass !== t.mass || !tileAt(w.island, o.x, o.y)!.land))
  const town = joined?.[0] ?? nearest(towns, at)!
  const event = record(w, 'ebb', {
    town,
    tribe: tribeOf(w, town),
    key: joined ? 'bridge' : alone ? 'isle' : 'shore',
    vars: joined ? { to: joined[1].name } : {},
  })
  w.island = island
  w.raised.push(...turned.map(({ x, y }) => ({ x, y, event: event.id })))
  for (const t of towns) Object.assign(t, liveOff(island, t))
  return event
}

function surge(w: World, at: Intervention, { island }: Tide): HistoryEvent {
  const towns = livingTowns(w).sort((a, b) => distance(a, at) - distance(b, at))
  const under = (t: { x: number; y: number }) => !tileAt(island, t.x, t.y)!.land
  const drowned = towns.filter(under)
  const dry = towns.filter((t) => !under(t))
  const swept = dry.filter((t) => liveOff(island, t).capacity < t.capacity * (1 - SWEPT))
  const cut = parted(dry, at, w.island, island)
  const town = drowned[0] ?? cut?.[0] ?? swept[0] ?? towns[0]!
  const event = record(w, 'surge', {
    town,
    tribe: tribeOf(w, town),
    ...(drowned.length > 0
      ? { key: 'drowned', vars: { dead: drowned.reduce((sum, t) => sum + kill(t, 0.3), 0) } }
      : cut
        ? { key: 'cut', vars: { to: cut[1].name } }
        : swept.length > 0
          ? { key: 'fields', vars: { places: places(swept) } }
          : { key: 'far' }),
  })
  w.island = island
  w.raised = w.raised.filter((t) => !under(t))
  const lost = dry.filter((t) => t.river && !liveOff(island, t).river)
  for (const t of dry) Object.assign(t, liveOff(island, t))
  for (const t of swept) {
    t.swept = w.year
    t.food *= 0.6
    add(t.hunger, event.id, 3)
    add(t.unrest, event.id, 1)
  }
  if (lost.length > 0) {
    const river = record(w, 'river', { town: lost[0]!, tribe: tribeOf(w, lost[0]!), causes: [event.id], key: 'sea', vars: { places: places(lost) } })
    for (const t of lost) add(t.hunger, river.id, 2)
  }
  for (const t of drowned) {
    t.swept = w.year
    abandon(w, t, event.id)
  }
  if (swept.length > 0 && drowned.length === 0) w.unexplained.push(event.id)
  return event
}

/** Nobody knows what is in the bag until the town has opened the door. */
function stranger(w: World, at: Intervention): HistoryEvent | undefined {
  const town = nearest(livingTowns(w), at)
  if (!town || distance(town, at) > POWERS.stranger.reach) return undefined
  const tribe = tribeOf(w, town)
  const luck = w.rng.roll('stranger', w.year, town.x, town.y)
  if (luck < CARRIES.idea) {
    const kind = w.rng.pick(['fields', 'laws'] as const, 'idea kind', w.year, town.x, town.y)
    const unknown = IDEAS[kind].filter((idea) => !w.usedNames.has(idea))
    const idea = w.rng.pick(unknown.length > 0 ? unknown : IDEAS[kind], 'idea', w.year, town.x, town.y)
    w.usedNames.add(idea)
    const event = record(w, 'stranger', { town, tribe, key: kind, vars: { idea } })
    add(tribe.pride, event.id, 2)
    if (kind === 'fields') {
      town.craft *= BETTER_FIELDS
      Object.assign(town, liveOff(w.island, town))
    } else {
      for (const t of townsOf(w, tribe)) t.unrest = []
      tribe.grudge = decay(tribe.grudge, 0.4)
    }
    return event
  }
  if (luck < CARRIES.idea + CARRIES.faith) {
    const event = record(w, 'stranger', { town, tribe, key: 'faith' })
    // It had all been a misunderstanding, says the stranger.
    tribe.defiant = false
    tribe.wrath = decay(tribe.wrath, 0.3)
    return event
  }
  const event = record(w, 'stranger', { town, tribe, key: 'sickness' })
  infect(w, town, event.id)
  return event
}

/* Weather and food */

/** Whether an event of this type already gave `cause` as its reason. */
const blamedFor = (w: World, type: HistoryEvent['type'], cause: HistoryEvent) =>
  w.events.some((e) => e.type === type && e.causes.includes(cause.id))

export function weather(w: World): void {
  if (w.year <= w.weather.until) return
  w.weather = { kind: 'fair', until: 0, event: null }
  const last = w.events.findLast((e) => e.type === 'drought')
  if (w.year < 25 || (last && w.year - last.year < 35) || !w.rng.chance(1 / 35, 'drought', w.year)) return
  const years = w.rng.int(2, 4, 'drought length', w.year)
  const felled = w.events.findLast((e) => e.type === 'wonder' && w.year - e.year < 40 && !blamedFor(w, 'drought', e))
  const event = record(w, 'drought', { causes: [felled?.id], vars: { years, ...(felled && { work: felled.vars.work! }) } })
  w.weather = { kind: 'drought', until: w.year + years - 1, event: event.id }
}

export function harvest(w: World): void {
  const starving: Town[][] = [[], []]
  const dead = new Map<Town, number>()
  for (const town of livingTowns(w)) {
    let yieldRate = w.rng.between(0.88, 1.2, 'harvest', w.year, town.x, town.y)
    if (w.year <= town.boomUntil) yieldRate += 0.25
    // Burned, drowned or overrun fields take a few years to recover.
    yieldRate *= 1 - Math.min(0.4, total(town.hunger.filter((e) => e.event !== w.weather.event)) * 0.08)
    if (w.weather.event !== null && w.year - town.rained >= SOAKED) {
      yieldRate *= town.river ? 0.66 : 0.48
      add(town.hunger, w.weather.event, 2)
    }
    const fields = town.capacity * (1 + w.year / 900)
    const traded = w.pact?.towns.includes(town.id) ? 1.06 : 1
    town.food = Math.min(town.pop * 0.7, town.food + Math.min(town.pop * 1.5, fields) * yieldRate * traded - town.pop)
    if (town.food >= 0) {
      const room = 1 - town.pop / (fields * 0.88)
      town.pop = Math.round(town.pop * (1 + Math.max(-0.02, 0.055 * room)))
      continue
    }
    const shortage = -town.food / town.pop
    town.food = 0
    const died = kill(town, Math.min(0.35, shortage))
    if (shortage > 0.1 && w.year - town.lastFamine > 20) {
      town.lastFamine = w.year
      starving[town.tribe]!.push(town)
      dead.set(town, died)
    }
  }
  for (const towns of starving) {
    const worst = strongest(towns, (t) => dead.get(t)!)
    if (!worst) continue
    const others = towns.filter((t) => t !== worst)
    const cause = heaviest(worst.hunger)
    const same = w.events.findLast((e) => e.type === 'famine' && e.tribe === worst.tribe && cause !== null && e.causes[0] === cause)
    if (same) {
      // The same famine reached more towns. One telling is enough.
      for (const t of towns) add(t.unrest, same.id, EVENTS.famine.effects!.unrest!)
      continue
    }
    const growth = recent(w, worst, ['boom', 'migrate', 'trade', 'rain'], 40)
    const event = record(w, 'famine', {
      town: worst,
      tribe: tribeOf(w, worst),
      causes: [cause ?? growth?.id ?? worst.foundedBy],
      vars: { dead: towns.reduce((sum, t) => sum + dead.get(t)!, 0), places: places([worst, ...others]) },
    })
    for (const t of others) add(t.unrest, event.id, EVENTS.famine.effects!.unrest!)
    w.unexplained.push(event.id)
  }
}

export function boom(w: World): void {
  for (const town of livingTowns(w)) {
    if (w.year < 20 || w.year <= town.boomUntil + 50 || w.weather.event !== null) continue
    const silt = recent(w, town, ['flood'], 5)
    const ash = w.burnt.find((b) => distance(b, town) < 8 && w.year - b.year > 1 && w.year - b.year < 15)
    const peace = w.lastPeace && w.year - w.lastPeace.year < 25 ? w.lastPeace.event : undefined
    if (!w.rng.chance(silt ? 0.2 : ash ? 0.06 : peace !== undefined ? 0.006 : 0.0015, 'boom', w.year, town.x, town.y)) continue
    const years = w.rng.int(4, 8, 'boom length', w.year, town.x, town.y)
    town.boomUntil = w.year + years
    record(w, 'boom', { town, tribe: tribeOf(w, town), causes: [silt?.id ?? ash?.event ?? peace], vars: { years } })
  }
}

/* Disasters */

export function plague(w: World): void {
  if (w.year - w.lastPlague < 40) return
  for (const town of livingTowns(w)) {
    const partner = w.pact?.towns.includes(town.id) ? byId(w, w.pact.towns.find((id) => id !== town.id)!) : undefined
    const weak = recent(w, town, ['famine', 'migrate'], 4)
    const ruined = recent(w, town, ['raid', 'repelled', 'flood', 'conquest', 'quake', 'surge', 'eruption'], 3)
    const risk = 0.0007 + (ruined ? 0.012 : 0) + (partner ? 0.006 : 0) + (weak ? 0.02 : 0) + (town.pop > 700 ? 0.002 : 0)
    if (!w.rng.chance(risk, 'plague', w.year, town.x, town.y)) continue

    const byTrade = partner && !weak && !ruined ? w.pact!.event : undefined
    const crowd = recent(w, town, ['boom', 'famine', 'migrate'], 12)
    const event = infect(w, town, weak?.id ?? ruined?.id ?? byTrade ?? crowd?.id)
    if (byTrade !== undefined) {
      add(tribeOf(w, town).grudge, event.id, 4)
      w.pact = null
    }
    return
  }
}

/** How far the ash of an eruption falls on towns and on woods, in tiles. */
const ASHFALL = 12
const SCORCHED = 7

/** Only on an island with a volcano. The ash is good for the fields, some years later. */
export function erupt(w: World): void {
  const { crater } = w.island
  if (!crater || w.year < 40) return
  const last = w.events.findLast((e) => e.type === 'eruption')
  if ((last && w.year - last.year < 70) || !w.rng.chance(1 / 60, 'eruption', w.year)) return
  const towns = livingTowns(w).sort((a, b) => distance(a, crater) - distance(b, crater))
  const under = towns.filter((t) => distance(t, crater) <= ASHFALL)
  const town = towns[0]!
  const event = record(w, 'eruption', {
    town,
    tribe: tribeOf(w, town),
    key: under.length > 0 ? 'ash' : 'far',
    vars: under.length > 0 ? { places: places(under), dead: under.reduce((sum, t) => sum + kill(t, 0.1), 0) } : {},
  })
  for (const t of under) {
    t.food *= 0.4
    add(t.hunger, event.id, 4)
    if (t !== town) add(t.unrest, event.id, 1)
  }
  for (const t of w.island.tiles) if (t.forest && distance(t, crater) <= SCORCHED) w.burnt.push({ x: t.x, y: t.y, year: w.year, event: event.id })
  if (under.length > 0) w.unexplained.push(event.id)
}

/** A sickness breaks out in this town, and the towns that can be walked to from there may catch it. */
function infect(w: World, town: Town, cause: number | undefined): HistoryEvent {
  const tribe = tribeOf(w, town)
  const others = livingTowns(w).filter(
    (t) => t !== town && distance(t, town) < 16 && sameLand(w.island, t, town) && w.rng.chance(0.45, 'spread', w.year, t.x, t.y),
  )
  const dead = [town, ...others].reduce(
    (sum, t) => sum + kill(t, w.rng.between(0.25, 0.65, 'plague deaths', w.year, t.x, t.y)),
    0,
  )
  const event = record(w, 'plague', {
    town,
    tribe,
    foe: otherTribe(w, tribe),
    causes: [cause],
    vars: { plague: w.rng.pick(PLAGUES, 'plague name', w.year), dead, places: places([town, ...others]) },
  })
  for (const t of others) add(t.unrest, event.id, 1)
  for (const ill of w.tribes) {
    const capital = capitalOf(w, ill)
    if ([town, ...others].includes(capital) && w.rng.chance(0.4, 'plague ruler', w.year, ill.id)) succeed(w, ill, event)
    if (ill.building && ill.capital === town.id) haltBuilding(w, ill, event)
  }
  w.unexplained.push(event.id)
  w.lastPlague = w.year
  return event
}

export function flood(w: World): void {
  if (w.weather.event !== null) return
  for (const town of livingTowns(w)) {
    if (!town.river || w.year - town.founded < 15 || recent(w, town, ['flood'], 60)) continue
    const felled = w.events.findLast((e) => e.type === 'wonder' && w.year - e.year < BARE && distance(byId(w, e.town!), town) < 14)
    const burnt = w.burnt.findLast((b) => w.year - b.year < BARE && distance(b, town) < 10)
    if (!w.rng.chance(felled || burnt ? 0.012 : 0.003, 'flood', w.year, town.x, town.y)) continue
    drown(w, town, burnt ? eventOf(w, burnt.event) : felled)
    return
  }
}

function drown(w: World, town: Town, cause?: HistoryEvent): void {
  const tribe = tribeOf(w, town)
  const event = record(w, 'flood', {
    town,
    tribe,
    causes: [cause?.id],
    vars: { dead: kill(town, 0.12), ...(cause?.vars.work !== undefined && { work: cause.vars.work }) },
  })
  town.food *= 0.2
  add(town.hunger, event.id, 4)
  if (town.wonder && w.rng.chance(0.35, 'flood wonder', w.year)) loseWonder(w, town, tribe, event)
  if (tribe.capital === town.id && w.rng.chance(0.12, 'flood ruler', w.year)) succeed(w, tribe, event)
  w.unexplained.push(event.id)
}

function loseWonder(w: World, town: Town, tribe: Tribe, cause: HistoryEvent, foe?: Tribe): HistoryEvent {
  const wonder = town.wonder!
  town.wonder = null
  return record(w, 'wonderlost', {
    town,
    tribe,
    ...(foe && { foe }),
    causes: [cause.id, wonder.event],
    vars: { work: wonder.name, age: w.year - wonder.year },
  })
}

/* Coming and going */

export function settle(w: World): void {
  for (const tribe of w.tribes) {
    const towns = townsOf(w, tribe)
    if (towns.length >= 6 || w.weather.event !== null || w.war) continue
    for (const from of towns) {
      if (from.pop < from.capacity * (towns.length < 3 ? 0.55 : 0.75) || w.year - from.founded < 15) continue
      const kin = w.events.findLast((e) => e.type === 'settle' && e.tribe === tribe.id)
      if (kin && w.year - kin.year < 12) continue
      // The first colonies come quickly, while the island is still empty.
      if (!w.rng.chance(towns.length < 3 ? 0.14 : 0.06, 'settle', w.year, from.x, from.y)) continue
      const site = bestSite(w, from)
      if (!site) continue

      const ruin = w.towns.findLast((t) => t.gone && t.x === site.x && t.y === site.y)
      const shore = w.raised.find((t) => t.x === site.x && t.y === site.y)?.event
      const push = recent(w, from, ['smite', 'quake', 'surge', 'eruption', 'famine', 'plague', 'flood', 'raid', 'boom', 'depose', 'peace', 'rain'], 18) ?? recent(w, from, ['ruler'], 4)
      const settlers = Math.round(from.pop * 0.25)
      from.pop -= settlers
      const town = addTown(w, site, tribe, ruin?.name ?? townName(w, tribe.style, site), settlers, 0)
      const event = record(w, 'settle', {
        town,
        tribe,
        causes: ruin ? [ruin.gone!.event, push?.id] : [shore ?? push?.id ?? from.foundedBy, ...(shore === undefined ? [] : [push?.id])],
        ...(ruin ? { key: 'ruins' } : !sameLand(w.island, from, site) && { key: 'oversea' }),
        vars: {
          from: from.name,
          founder: personName(w, tribe.style, 'founder', w.year, tribe.id),
          ...(ruin && { oldtown: ruin.name }),
        },
      })
      town.foundedBy = event.id
      break
    }
  }
}

function bestSite(w: World, from: Town): Tile | undefined {
  const open = w.island.tiles.filter((t) => {
    if (!t.land || t.river || distance(t, from) > 15) return false
    if (livingTowns(w).some((o) => distance(o, t) < 7)) return false
    if (w.island.crater && distance(w.island.crater, t) < SCORCHED) return false
    // A town under the sea is in nobody's way.
    const ruin = w.towns.findLast((o) => o.gone && distance(o, t) < 7 && tileAt(w.island, o.x, o.y)!.land)
    return !ruin || (w.year - ruin.gone!.year > 30 && ruin.x === t.x && ruin.y === t.y)
  })
  const unclaimed = new Set(w.raised.map((t) => tileAt(w.island, t.x, t.y)))
  const best = strongest(open, (t) => siteScore(w.island, t) - distance(t, from) * 0.25 + (unclaimed.has(t) ? UNCLAIMED : 0))
  return best && siteScore(w.island, best) > 5 ? best : undefined
}

export function leave(w: World): void {
  for (const town of livingTowns(w)) {
    const tribe = tribeOf(w, town)
    if (tribe.capital === town.id || w.year <= town.boomUntil) continue
    const blow = recent(w, town, ['famine', 'plague', 'flood', 'smite', 'quake', 'surge', 'eruption', 'raid'], 6)
    if (town.pop < 55 && w.year - town.founded > 12) {
      abandon(w, town, w.events.findLast((e) => e.town === town.id && !['migrate', 'rain', 'wildfire', 'river', 'stranger', 'ebb', 'prayer', 'answer', 'unheard'].includes(e.type))!.id)
      continue
    }
    if (!blow) continue
    if (town.pop < town.capacity * 0.45 && w.year - town.founded > 25 && w.rng.chance(0.1, 'abandon', w.year, town.x, town.y)) {
      abandon(w, town, blow.id)
      continue
    }
    if (w.events.some((e) => e.type === 'migrate' && w.year - e.year < 40)) continue
    if (!w.rng.chance(0.04, 'leave', w.year, town.x, town.y)) continue
    const haven = strongest(
      livingTowns(w).filter((t) => t !== town && !t.free && distance(t, town) < 18 && (t.tribe === town.tribe || !w.war)),
      (t) => t.food,
    )
    if (!haven) continue
    const number = Math.round(town.pop * 0.35)
    town.pop -= number
    haven.pop += number
    const host = tribeOf(w, haven)
    const foreign = host !== tribe
    const event = record(w, 'migrate', {
      town: haven,
      tribe,
      ...(foreign && { foe: host, key: 'welcome' }),
      ...(!sameLand(w.island, town, haven) && { key: foreign ? 'welcomeOversea' : 'oversea' }),
      causes: [blow.id],
      vars: { from: town.name, number },
    })
    add(haven.hunger, event.id, 2)
    if (foreign) for (const entry of tribe.grudge) entry.weight *= 0.6
  }
}

function abandon(w: World, town: Town, cause: number, razedBy?: Tribe): void {
  const tribe = tribeOf(w, town)
  const havens = livingTowns(w).filter((t) => t.tribe === town.tribe && t !== town && tileAt(w.island, t.x, t.y)!.land)
  const haven = strongest(havens, (t) => -distance(t, town))!
  const event = record(w, 'abandon', {
    town,
    tribe: razedBy ?? tribe,
    ...(razedBy && { foe: tribe, key: 'razed' }),
    causes: [cause],
    vars: { number: Math.max(Math.round(town.pop * 0.2), 4), age: w.year - town.founded, to: haven.name },
  })
  if (razedBy) add(tribe.grudge, event.id, 5)
  haven.pop += town.pop
  town.pop = 0
  town.wonder = null
  town.gone = { year: w.year, event: event.id }
  if (w.pact?.towns.includes(town.id)) w.pact = null
}

/* Rulers */

/** The ruler is dead. A cause is needed unless it was age or bad luck. */
function succeed(w: World, tribe: Tribe, cause?: HistoryEvent): void {
  const old = tribe.ruler
  const young = w.year - old.born < 52
  tribe.ruler = newRuler(w, tribe)
  record(w, 'ruler', {
    town: capitalOf(w, tribe),
    tribe,
    causes: [cause?.id],
    ...(!cause && young && { key: 'young' }),
    vars: {
      old: old.name,
      reign: w.year - old.since,
      title: tribe.style.title,
      relation: w.rng.pick(RELATIONS, 'relation', w.year, tribe.id),
      trait: w.rng.pick(tribe.ruler.trait.words, 'trait words', w.year, tribe.id),
    },
  })
}

export function rulers(w: World): void {
  for (const tribe of w.tribes) {
    const capital = capitalOf(w, tribe)
    const age = w.year - tribe.ruler.born
    if (tribe.ruler.since < w.year && w.rng.chance(0.005 + Math.max(0, age - 48) * 0.006, 'death', w.year, tribe.id)) {
      succeed(w, tribe)
    }
    const harsh = Math.min(1.5, tribe.ruler.trait.aggression)
    if (total(capital.unrest) > 2.6 && w.year - tribe.ruler.since > 4 && w.rng.chance(0.09 * harsh, 'depose', w.year, tribe.id)) {
      depose(w, tribe, capital)
    }
    comeHome(w, tribe, capital)
  }
}

function depose(w: World, tribe: Tribe, capital: Town): void {
  const old = tribe.ruler
  const cause = eventOf(w, heaviest(capital.unrest)!)
  const host = !w.war && w.rng.chance(0.5, 'refuge', w.year, tribe.id) ? 'foe' : 'hills'
  tribe.ruler = newRuler(w, tribe)
  const heir = personName(w, tribe.style, 'heir', w.year, tribe.id)
  const event = record(w, 'depose', {
    town: capital,
    tribe,
    causes: [cause.id],
    vars: {
      old: old.name,
      heir,
      refuge: host === 'foe' ? `to ${otherTribe(w, tribe).name}` : 'into the hills',
      ...(cause.vars.work !== undefined && { work: cause.vars.work }),
    },
  })
  tribe.exile = { name: heir, event: event.id, year: w.year, host }
  tribe.sins.push(event.id)
  if (tribe.building) haltBuilding(w, tribe, event)
  capital.unrest = []
}

function comeHome(w: World, tribe: Tribe, capital: Town): void {
  const exile = tribe.exile
  if (!exile || w.year - exile.year < 9) return
  if (w.year - exile.year > 30) {
    tribe.exile = null
    return
  }
  if (!w.rng.chance(0.06, 'return', w.year, tribe.id)) return
  const old = tribe.ruler
  const success = w.rng.chance(0.3 + total(capital.unrest) * 0.12, 'claim', w.year, tribe.id)
  if (success) {
    tribe.ruler = { ...newRuler(w, tribe, [w.year - exile.year + 3, w.year - exile.year + 18]), name: exile.name }
    capital.unrest = []
  }
  const event = record(w, 'exile', {
    town: capital,
    tribe,
    causes: [exile.event, heaviest(capital.unrest)],
    key: success ? 'success' : 'failure',
    vars: {
      heir: exile.name,
      old: old.name,
      age: w.year - exile.year,
      place: exile.host === 'foe' ? `among ${otherTribe(w, tribe).name}` : 'in the hills',
    },
  })
  if (exile.host === 'foe') {
    if (success) tribe.grudge = decay(tribe.grudge, 0.3)
    else add(tribe.grudge, event.id, 3)
  }
  tribe.exile = null
}

/* Wonders and seers */

export function build(w: World): void {
  for (const tribe of w.tribes) {
    const capital = capitalOf(w, tribe)
    const work = tribe.building
    if (work) {
      if (w.year < work.ends) {
        const blow = recent(w, capital, ['famine'], 0)
        if (blow && w.rng.chance(0.6, 'halt', w.year, tribe.id)) haltBuilding(w, tribe, blow)
        continue
      }
      const event = record(w, 'wonder', {
        town: capital,
        tribe,
        foe: otherTribe(w, tribe),
        causes: [work.cause],
        vars: { work: work.name, length: w.year - work.started, builder: work.builder, foeName: otherTribe(w, tribe).name },
      })
      capital.wonder = { name: work.name, event: event.id, year: w.year }
      tribe.building = null
      tribe.lastWonder = w.year
      continue
    }
    if (w.war || capital.wonder || w.year - tribe.lastWonder < 60 || w.year < 40) continue
    if (total(tribe.pride) < 2 || capital.pop < 280 || !w.rng.chance(0.06, 'build', w.year, tribe.id)) continue
    const unused = WONDERS.filter((name) => !w.usedNames.has(name))
    if (unused.length === 0) continue
    const name = w.rng.pick(unused, 'wonder', w.year, tribe.id)
    w.usedNames.add(name)
    tribe.building = {
      name,
      town: capital.id,
      cause: heaviest(tribe.pride)!,
      started: w.year,
      ends: w.year + w.rng.int(9, 28, 'wonder length', w.year, tribe.id),
      builder: tribe.ruler.name,
    }
  }
}

function haltBuilding(w: World, tribe: Tribe, cause: HistoryEvent): void {
  const work = tribe.building
  if (!work) return
  tribe.building = null
  tribe.lastWonder = w.year - 25
  if (w.year - work.started < 2) return
  record(w, 'halted', {
    town: byId(w, work.town),
    tribe,
    causes: [cause.id, work.cause],
    vars: { work: work.name, builder: work.builder, length: w.year - work.started },
  })
}

/** After a disaster, people look for what they did to deserve it. */
export function seers(w: World): void {
  w.unexplained = w.unexplained.filter((id) => w.year - eventOf(w, id).year <= 2)
  for (const id of w.unexplained) {
    const disaster = eventOf(w, id)
    if (disaster.year === w.year) continue
    const town = byId(w, disaster.town!)
    if (town.gone || town.free) continue
    const tribe = tribeOf(w, town)
    const heavenly = disaster.type === 'smite' || disaster.type === 'quake' || disaster.type === 'surge'
    if (!heavenly && w.events.some((e) => e.type === 'omen' && w.year - e.year < 25)) continue
    if (!w.rng.chance(heavenly ? 1 : 0.14 * tribe.temperament.piety, 'omen', w.year, tribe.id, disaster.type)) continue

    const sin = tribe.sins.findLast((s) => s < id && w.year - eventOf(w, s).year < 70)
    if (sin === undefined && !heavenly) continue
    const againstFoe = sin !== undefined && eventOf(w, sin).type !== 'depose'
    const key = sin === undefined ? 'nosin' : againstFoe && !w.war ? 'amends' : 'blame'
    const foe = otherTribe(w, tribe)
    const event = record(w, 'omen', { town, tribe, foe, causes: [id, sin], key })
    if (key === 'amends') {
      foe.grudge = decay(foe.grudge, 0.4)
      tribe.sins = tribe.sins.filter((s) => s !== sin)
    } else if (key === 'blame') {
      add(capitalOf(w, tribe).unrest, event.id, 5)
    }
    w.unexplained = w.unexplained.filter((other) => other !== id)
    return
  }
}

/* Towns that go their own way */

export function secede(w: World): void {
  for (const town of livingTowns(w)) {
    const tribe = tribeOf(w, town)
    if (town.free) {
      reunite(w, town, tribe, town.free)
      continue
    }
    if (tribe.capital === town.id || total(town.unrest) < 2.6) continue
    if (!w.rng.chance(0.05, 'secede', w.year, town.x, town.y)) continue

    if (town.origin !== tribe.id) {
      const taken = w.events.findLast((e) => e.type === 'conquest' && e.town === town.id)!
      if (w.year - taken.year < 6) continue
      if (w.year - taken.year > 90) {
        // Nobody is left who knows the old songs.
        town.origin = tribe.id
        continue
      }
      const home = w.tribes[town.origin]!
      const leader = personName(w, home.style, 'rebel', w.year, town.id)
      town.tribe = home.id
      town.unrest = []
      // The road it traded along now leads to its own people.
      if (w.pact?.towns.includes(town.id)) w.pact = null
      // Nobody builds a monument to a conquest that got away.
      tribe.pride = tribe.pride.filter((e) => e.event !== taken.id)
      record(w, 'revolt', { town, tribe: home, foe: tribe, causes: [taken.id], vars: { leader, age: w.year - taken.year } })
      continue
    }
    if (livingTowns(w).some((t) => t.free) || townsOf(w, tribe).length < 3) continue
    const cause = eventOf(w, heaviest(town.unrest)!)
    const leader = personName(w, tribe.style, 'rebel', w.year, town.id)
    const event = record(w, 'split', {
      town,
      tribe,
      causes: [cause.id],
      vars: { leader, capital: capitalOf(w, tribe).name, ...(cause.vars.work !== undefined && { work: cause.vars.work }) },
    })
    town.free = { leader, event: event.id, year: w.year }
    town.unrest = []
    if (w.pact?.towns.includes(town.id)) w.pact = null
  }
}

function reunite(w: World, town: Town, tribe: Tribe, free: NonNullable<Town['free']>): void {
  const age = w.year - free.year
  if (age < 8) return
  const foe = otherTribe(w, tribe)
  if (!w.war && livingTowns(w).some((t) => t.tribe === foe.id && near(w, t, town)) && w.rng.chance(0.012, 'defect', w.year, town.id)) {
    town.tribe = foe.id
    town.origin = foe.id
    town.free = null
    const event = record(w, 'rejoin', { town, tribe: foe, foe: tribe, causes: [free.event], key: 'defect', vars: { age } })
    add(tribe.grudge, event.id, 4)
    return
  }
  const reason =
    recent(w, town, ['famine', 'plague', 'flood', 'smite', 'quake', 'surge', 'eruption'], 3) ?? recent(w, capitalOf(w, tribe), ['ruler', 'exile'], 3)
  if (!reason || reason.year <= free.year || !w.rng.chance(0.12, 'rejoin', w.year, town.id)) return
  town.free = null
  record(w, 'rejoin', { town, tribe, causes: [reason.id, free.event], vars: { age } })
}

/* Between the tribes */

function borders(w: World): [Town, Town][] {
  const [a, b] = w.tribes
  return townsOf(w, a).flatMap((t) =>
    townsOf(w, b)
      .filter((o) => near(w, t, o))
      .map((o): [Town, Town] => [t, o]),
  )
}

/** Someone is bound to walk far enough. */
export function meet(w: World): void {
  if (w.met !== null || w.year < 12) return
  if (!w.rng.chance(w.year < 45 ? 0.05 : 0.3, 'meet', w.year)) return
  w.met = w.year
  const [a, b] = w.tribes
  const [tribe, foe] = w.rng.chance(0.5, 'who meets', w.year) ? [a, b] : [b, a]
  const warmth = (a.temperament.trade * b.temperament.trade) / (aggression(a) * aggression(b))
  const friendly = w.rng.chance(warmth / (1 + warmth), 'warm meeting', w.year)
  const from = w.rng.pick(townsOf(w, tribe), 'who walks', w.year)
  const event = record(w, 'meeting', {
    town: from,
    tribe,
    foe,
    causes: [byId(w, foe.capital).foundedBy],
    key: `${friendly ? 'friendly' : 'hostile'}${sameLand(w.island, from, capitalOf(w, foe)) ? '' : 'Oversea'}`,
    vars: { walker: personName(w, tribe.style, 'walker', w.year), foeTown: capitalOf(w, foe).name },
  })
  if (!friendly) add(foe.grudge, event.id, 2.5)
}

export function neighbours(w: World): void {
  if (w.war || w.met === null) return
  const pairs = borders(w)
  if (pairs.length === 0) return
  const [a, b] = w.rng.pick(pairs, 'border', w.year)
  const bad = w.tribes.reduce((sum, t) => sum + total(t.grudge), 0)

  // Strangers quarrel sooner than old neighbours.
  const heat = (w.lastDispute < 0 ? 0.12 : 0.045) * (w.weather.event !== null ? 3 : 1)
  if (w.year - w.lastDispute > 28 && w.rng.chance(heat, 'dispute', w.year)) {
    dispute(w, a, b)
    return
  }
  if (!w.pact) {
    const hungry = [a, b].find((t) => recent(w, t, ['famine'], 4))
    const generosity = w.tribes[0].temperament.trade * w.tribes[1].temperament.trade
    if (bad < 4 && w.rng.chance((hungry ? 0.2 : 0.045) * generosity, 'trade', w.year)) {
      const [guest, host] = hungry === b ? [b, a] : [a, b]
      const reason =
        recent(w, guest, ['famine'], 4) ??
        recent(w, guest, ['boom'], 12) ??
        (w.lastPeace && w.year - w.lastPeace.year < 40 ? eventOf(w, w.lastPeace.event) : undefined)
      const newer = guest.founded > host.founded ? guest : host
      const event = record(w, 'trade', {
        town: guest,
        tribe: tribeOf(w, guest),
        foe: tribeOf(w, host),
        causes: [reason?.id ?? borderReason(w, [a, b], newer)],
        ...(reason?.type !== 'famine' && !sameLand(w.island, guest, host) && { key: 'oversea' }),
        vars: { foeTown: host.name },
      })
      w.pact = { event: event.id, year: w.year, towns: [guest.id, host.id], owed: reason?.type === 'famine' }
      if (hungry) guest.food += guest.pop * 0.4
    }
    return
  }
  const age = w.year - w.pact.year
  if (age < 5 || !w.rng.chance(w.pact.owed ? 0.07 : 0.01, 'debt', w.year)) return
  const [debtor] = w.pact.towns.map((id) => byId(w, id)) as [Town, Town]
  const tribe = tribeOf(w, debtor)
  const start = eventOf(w, w.pact.event)
  const famine = w.pact.owed ? start.causes[0] : undefined
  record(w, 'debt', { town: debtor, tribe, foe: otherTribe(w, tribe), causes: [famine ?? start.id, start.id] })
  w.pact = null
}

/** Why these two towns, and why now. A new neighbour matters for a generation, then other things do. */
function borderReason(w: World, pair: [Town, Town], newer: Town): number {
  const fresh = w.year - newer.founded <= 30 ? newer.foundedBy : undefined
  const shore = pair.map((t) => recent(w, t, ['ebb'], 30)).find((e) => e)?.id
  const rich = pair.map((t) => recent(w, t, ['boom'], 20)).find((e) => e)?.id
  const last = w.events.findLast((e) => ['dispute', 'peace', 'meeting', 'conquest', 'revolt'].includes(e.type))
  return fresh ?? shore ?? rich ?? last?.id ?? newer.foundedBy
}

function dispute(w: World, a: Town, b: Town): void {
  const wet = (t: Town, what: 'river' | 'coast') => around(w.island, t.x, t.y, 2).some((tile) => tile[what])
  const open = MATTERS.filter(
    (m) => !w.usedNames.has(m.name) && (m.needs === 'any' || wet(a, m.needs) || wet(b, m.needs)),
  )
  if (open.length === 0) return
  const matter = w.rng.pick(open, 'matter', w.year).name
  w.usedNames.add(matter)
  const [winner, loser] = w.rng.chance(aggression(tribeOf(w, a)) / (aggression(tribeOf(w, a)) + aggression(tribeOf(w, b))), 'winner', w.year)
    ? [a, b]
    : [b, a]
  const newer = a.founded > b.founded ? a : b
  const event = record(w, 'dispute', {
    town: winner,
    tribe: tribeOf(w, winner),
    foe: tribeOf(w, loser),
    causes: [w.weather.event ?? borderReason(w, [a, b], newer)],
    vars: { matter, foeTown: loser.name },
  })
  tribeOf(w, winner).sins.push(event.id)
  w.lastDispute = w.year
}

export function war(w: World): void {
  if (!w.war) {
    declareWar(w)
    return
  }
  if (w.year - w.war.lastRaid >= 2 && w.rng.chance(0.33, 'raid', w.year)) raid(w)
  else makePeace(w)
}

function declareWar(w: World): void {
  if (w.lastPeace && w.year - w.lastPeace.year < 22) return
  for (const tribe of w.tribes) {
    if (w.met === null || total(tribe.grudge) * aggression(tribe) < 2.8 || borders(w).length === 0) continue
    if (!w.rng.chance(0.12, 'feud', w.year, tribe.id)) continue
    const cause = eventOf(w, heaviest(tribe.grudge)!)
    if (w.year - cause.year < 2) continue
    const event = record(w, 'feud', {
      town: capitalOf(w, tribe),
      tribe,
      foe: otherTribe(w, tribe),
      causes: [cause.id, w.pact?.event],
      vars: { over: String(cause.vars.matter ?? nameOf(cause)) },
    })
    w.war = { event: event.id, year: w.year, lastRaid: w.year - 1, raids: 0, weariness: [] }
    w.pact = null
    return
  }
}

function raid(w: World): void {
  const war = w.war!
  const pairs = borders(w)
  if (pairs.length === 0) return
  const [first, second] = w.tribes
  const anger = (t: Tribe) => (1 + total(t.grudge)) * aggression(t)
  const attacker =
    war.raids === 0
      ? w.tribes[eventOf(w, war.event).tribe!]!
      : w.rng.chance(anger(first) / (anger(first) + anger(second)), 'attacker', w.year)
        ? first
        : second
  const defender = otherTribe(w, attacker)
  // A captain who came home goes out again, so readers get to know them.
  const veteran = attacker.captain && w.year - attacker.captain.year < 20 ? attacker.captain : null
  const theirs = pairs.filter((pair) => pair.some((t) => t.id === veteran?.home))
  const [a, b] = w.rng.pick(theirs.length > 0 ? theirs : pairs, 'raid pair', w.year)
  const [from, town] = a.tribe === attacker.id ? [a, b] : [b, a]
  war.raids++
  war.lastRaid = w.year

  const might = townsOf(w, attacker).reduce((sum, t) => sum + t.pop, 0) * 0.35 + from.pop
  const guard = townsOf(w, defender).reduce((sum, t) => sum + t.pop, 0) * 0.25 + town.pop * (town.walls ? 2 : 1.25)
  const luck = w.rng.between(0.55, 1.6, 'battle', w.year)
  const odds = (might / guard) * luck

  const hungry = recent(w, from, ['famine'], 3)
  const grievance = heaviest(attacker.grudge) ?? war.event
  const captain = veteran?.home === from.id ? veteran.name : personName(w, attacker.style, 'captain', w.year)
  attacker.captain = odds < 0.8 ? null : { name: captain, home: from.id, year: w.year }
  const common = { town, tribe: attacker, foe: defender }
  const oversea = !sameLand(w.island, from, town)
  const base = { captain, from: from.name }

  if (odds < 0.8) {
    const event = record(w, 'repelled', {
      ...common,
      causes: [grievance, town.walls],
      ...(town.walls !== null ? { key: 'walls' } : oversea && { key: 'oversea' }),
      vars: { ...base, dead: kill(from, 0.1) },
    })
    if (attacker.capital === from.id && w.rng.chance(0.25, 'ruler falls', w.year)) succeed(w, attacker, event)
    return
  }
  const isCapital = defender.capital === town.id
  if (odds > 1.25 && !isCapital && war.raids > 1 && w.rng.chance(0.55, 'conquest', w.year)) {
    if (town.pop < 110) {
      abandon(w, town, grievance, attacker)
      attacker.sins.push(town.gone!.event)
      return
    }
    const event = record(w, 'conquest', {
      ...common,
      causes: [grievance],
      vars: { captain, days: w.rng.int(9, 90, 'siege', w.year) },
    })
    town.tribe = attacker.id
    if (town.origin === attacker.id) town.unrest = []
    attacker.sins.push(event.id)
    return
  }

  const taking = !attacker.captive && w.rng.chance(0.3, 'captive', w.year)
  const captive = taking ? personName(w, defender.style, 'captive', w.year) : undefined
  const key = hungry ? 'hungry' : captive ? 'captive' : w.rng.chance(0.15, 'wedding', w.year) ? 'wedding' : oversea ? 'oversea' : undefined
  const event = record(w, 'raid', {
    ...common,
    causes: [hungry?.id ?? grievance],
    ...(key && { key }),
    vars: { ...base, dead: kill(town, w.rng.between(0.06, 0.16, 'raid deaths', w.year)), ...(captive && { captive }) },
  })
  if (captive && key === 'captive') attacker.captive = { name: captive, event: event.id, year: w.year }
  town.food *= 0.25
  add(town.hunger, event.id, 5)
  attacker.sins.push(event.id)
  if (town.wonder && w.rng.chance(0.4, 'pull down', w.year)) {
    attacker.sins.push(loseWonder(w, town, attacker, event, defender).id)
  } else if (town.walls === null && w.rng.chance(0.5, 'walls', w.year)) {
    town.walls = record(w, 'walls', { town, tribe: defender, causes: [event.id] }).id
  }
}

function makePeace(w: World): void {
  const war = w.war!
  const length = w.year - war.year
  if (length < 3 || (war.raids === 0 && length < 12)) return
  const calm = w.tribes.reduce((sum, t) => sum + (t.ruler.trait.aggression < 0.8 ? 0.05 : 0), 0)
  if (!w.rng.chance(0.022 * total(war.weariness) + calm + (length > 25 || borders(w).length === 0 ? 0.2 : 0), 'peace', w.year)) return

  const since = (types: HistoryEvent['type'][], years: number) =>
    w.events.findLast((e) => types.includes(e.type) && w.year - e.year <= years && e.year >= war.year && e.town !== null)
  const holder = w.tribes.find((t) => t.captive && w.year - t.captive.year >= 8)
  const newcomer = w.tribes.find((t) => t.ruler.trait.aggression < 0.9 && t.ruler.since > war.year && w.year - t.ruler.since < 6)
  const last = since(['raid', 'repelled', 'conquest', 'abandon', 'wonderlost', 'smite', 'quake', 'surge'], 40)
  let cause: number
  if (holder) cause = holder.captive!.event
  else cause = (since(['plague', 'famine', 'smite', 'quake', 'surge', 'eruption'], 3) ?? (newcomer && since(['ruler'], 6)) ?? last)?.id ?? war.event

  const maker = eventOf(w, cause).type === 'ruler' ? w.tribes[eventOf(w, cause).tribe!]! : (holder ?? w.tribes[0])
  const site = strongest(borders(w).flat(), (t) => w.rng.roll('peace site', w.year, t.id)) ?? capitalOf(w, maker)
  const unsworn = PEACE_TERMS.filter((t) => !w.usedNames.has(t))
  const term = w.rng.pick(unsworn.length > 0 ? unsworn : PEACE_TERMS, 'term', w.year)
  w.usedNames.add(term)
  const event = record(w, 'peace', {
    town: site,
    tribe: maker,
    foe: otherTribe(w, maker),
    causes: [cause, war.event],
    ...(holder && { key: 'captive' }),
    vars: {
      length,
      term,
      ...(holder && { captive: holder.captive!.name }),
    },
  })
  for (const t of w.tribes) {
    t.captive = null
    t.grudge = decay(t.grudge, 0.25)
  }
  w.war = null
  w.lastPeace = { event: event.id, year: w.year }
}

/* Forgetting */

export function forget(w: World): void {
  for (const town of livingTowns(w)) {
    town.hunger = decay(town.hunger, 0.6)
    town.unrest = decay(town.unrest, 0.93)
  }
  for (const tribe of w.tribes) {
    tribe.grudge = decay(tribe.grudge, 0.985)
    tribe.pride = decay(tribe.pride, 0.965)
  }
}
