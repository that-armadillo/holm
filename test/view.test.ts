import { afterEach, describe, expect, it, vi } from 'vitest'
import { longestThread } from '../src/chronicle/tell.ts'
import { MYTHS, type MythKind } from '../src/data/myths.ts'
import { RULES, simulate, YEARS } from '../src/sim/simulate.ts'
import { ART_W, inSea } from '../src/view/bottle.ts'
import { readActs, readCode, writeActs, writeCode, type Recipe } from '../src/view/acts.ts'
import { bookOf } from '../src/view/book.ts'
import { clamp, MAX_ZOOM, project, unproject, WHOLE, zoomAt } from '../src/view/camera.ts'
import { familyOf, homeOf, householdsOf, livingIn } from '../src/view/family.ts'
import { askedIn, createHistory, namesOf } from '../src/view/history.ts'
import { onWay } from '../src/view/life.ts'
import { BORDER, POWER_WEAVES } from '../src/view/motifs.ts'
import { People } from '../src/view/people.ts'
import { leadsTo, loadShelf, shelve, storeShelf } from '../src/view/shelf.ts'
import { FIGURES, TAPESTRY_H, TAPESTRY_W, weaveMyth } from '../src/view/tapestry.ts'
import { centre, createTerrain, heights, isLand } from '../src/view/terrain.ts'
import { BARE, type Cloth, DYES, weaveYears, wovenUpTo } from '../src/view/weave.ts'

const SEEDS = Array.from({ length: 25 }, (_, i) => `seed ${i}`)

describe('the history on the page', () => {
  it('shows each year as the simulation left it', () => {
    const { snapshots } = createHistory('holm')
    expect(snapshots.map((s) => s.year)).toEqual(Array.from({ length: YEARS }, (_, i) => i + 1))
    for (const year of [1, 2, 137, 320, YEARS]) {
      const w = simulate('holm', [], year)
      const shown = snapshots[year - 1]!
      expect(shown.tribes.map((t) => t.ruler)).toEqual(w.tribes.map((t) => t.ruler.name))
      for (const town of shown.towns) {
        const real = w.towns.findLast((t) => t.x === town.x && t.y === town.y)!
        expect([town.id, town.pop, town.tribe, town.goneSince]).toEqual([real.id, real.pop, real.tribe, real.gone?.year ?? null])
      }
    }
  })

  it('keeps the land as it was before a river moved', () => {
    const moved = SEEDS.flatMap((seed) => {
      const river = simulate(seed, [], 1).island.tiles.filter((t) => t.river)
      const { x, y } = river[river.length >> 1]!
      return [createHistory(seed, [{ power: 'quake', year: 100, x, y }])]
    }).filter(({ world }) => world.island.shape !== '')
    expect(moved.length).toBeGreaterThan(3)
    for (const { snapshots, world } of moved) {
      const wet = (year: number) => snapshots[year - 1]!.island.tiles.filter((t) => t.river).map((t) => `${t.x},${t.y}`)
      expect(wet(99)).toEqual(simulate(world.seed, [], 1).island.tiles.filter((t) => t.river).map((t) => `${t.x},${t.y}`))
      expect(wet(100)).not.toEqual(wet(99))
      expect(snapshots.at(-1)!.island).toBe(world.island)
    }
  })

  it('has a story for every place, from its founding, through ruin and resettling', () => {
    let resettled = 0
    for (const seed of SEEDS) {
      const { places, world } = createHistory(seed)
      for (const { x, y, story } of places) {
        const here = world.towns.filter((t) => t.x === x && t.y === y)
        const told = story.map((line) => line.event.id)
        expect(told[0], seed).toBe(here[0]!.foundedBy)
        for (const town of here) {
          expect(told).toContain(town.foundedBy)
          if (town.gone) expect(told).toContain(town.gone.event)
        }
        if (here.length > 1) resettled++
      }
    }
    expect(resettled).toBeGreaterThan(0)
  })
})

describe('a story read on its own', () => {
  it('gives the year of a cause the first time it comes up', () => {
    for (const seed of SEEDS) {
      const { places, world } = createHistory(seed)
      for (const { name, story } of places) {
        const named = new Set<number>()
        for (const { event, text, template } of story) {
          const cause = world.events[event.causes[0]!]
          if (template.includes('{sin}')) named.add(event.causes[1]!)
          if (template.includes('{wallcause}')) named.add(world.events[event.causes[1]!]!.causes[0]!)
          if (!cause || !template.includes('{cause}')) continue
          const when = event.year === cause.year ? '' : event.year === cause.year + 1 ? 'the year before' : cause.year === 1 ? 'in the first year' : `in ${cause.year}`
          if (!named.has(cause.id)) expect(text, `${seed}, ${name}, ${event.year}`).toContain(when)
          named.add(cause.id)
        }
      }
    }
  })
})

describe('acts in the address', () => {
  it('come back as they were, and nonsense is left out', () => {
    const acts = [{ power: 'rain', year: 38, x: 12, y: 8 }, { power: 'lightning', year: 20, x: 0, y: 27 }] as const
    expect(readActs(writeActs([...acts]))).toEqual(acts)
    expect(readActs('rain.9999.1.1_toString.5.1.1_rain.5.1_rain.5.-1.2_rain.5.60.2_')).toEqual([])
    expect(readActs(null)).toEqual([])
  })
})

describe('a share code', () => {
  const acts = readActs('rain.38.12.8_tide.90.8.18')

  it('brings the same world to someone else', () => {
    for (const seed of ['one', 'varnby skarrow', 'a&b=c+d #1?', 'Åse 島 %20']) {
      const world = { seed, rules: RULES, acts }
      const opened = readCode(new URL(`https://holm.example/?${writeCode(world)}`).search)
      expect(opened).toEqual(world)
      expect(createHistory(opened!.seed, opened!.acts).lines).toEqual(createHistory(seed, acts).lines)
    }
    expect(writeCode({ seed: 'one', rules: 1, acts: [] })).toBe('seed=one&rules=1')
  })

  it('keeps the version it was made with', () => {
    expect(readCode('seed=one&rules=7')!.rules).toBe(7)
  })

  it('counts links from before there were versions as version 1', () => {
    expect(readCode('?seed=one&acts=rain.38.12.8_tide.90.8.18')).toEqual({ seed: 'one', rules: 1, acts })
    for (const rules of ['', '0', '-3', '1.5', 'new', '99999999999']) expect(readCode(`seed=one&rules=${rules}`)!.rules, rules).toBe(1)
  })

  it('needs a seed', () => {
    for (const code of ['', '?', 'seed=', 'seed=+', 'rules=1&acts=rain.38.12.8']) expect(readCode(code), code).toBeNull()
  })
})

describe('the shelf', () => {
  const code = (seed: string, acts = '', rules = RULES) => writeCode({ seed, rules, acts: readActs(acts) })
  const [one, more] = ['rain.38.12.8', 'rain.38.12.8_tide.90.8.18']

  /** As a browser keeps it. */
  function storage(kept: string | null, full = false) {
    vi.stubGlobal('localStorage', {
      getItem: () => kept,
      setItem: (_: string, value: string) => {
        if (full) throw new DOMException('Full', 'QuotaExceededError')
        kept = value
      },
    })
  }
  afterEach(() => vi.unstubAllGlobals())

  it('comes back as it was left', () => {
    storage(null)
    expect(loadShelf()).toEqual([])
    expect(storeShelf([code('one', more), code('two')])).toBe(true)
    expect(loadShelf()).toEqual([code('one', more), code('two')])
  })

  it('is empty when the browser has no storage, or refuses it', () => {
    vi.stubGlobal('localStorage', undefined)
    expect([loadShelf(), storeShelf([code('one')])]).toEqual([[], false])
    vi.stubGlobal('localStorage', { getItem: () => { throw new DOMException('No', 'SecurityError') } })
    expect(loadShelf()).toEqual([])
  })

  it('says so when it is full, and keeps what it had', () => {
    storage(JSON.stringify([code('one')]), true)
    expect(storeShelf([code('two'), code('one')])).toBe(false)
    expect(loadShelf()).toEqual([code('one')])
  })

  it('leaves out what makes no sense', () => {
    for (const broken of ['', '{', 'null', '7', '"seed=one"', '{"0":"seed=one"}']) {
      storage(broken)
      expect(loadShelf(), broken).toEqual([])
    }
    storage(JSON.stringify([null, 3, 'nonsense', { seed: 'one' }, code('one'), code('one'), 'rules=1']))
    expect(loadShelf()).toEqual([code('one')])
  })

  it('has a world once, as it was last saved', () => {
    const shelf = [code('two'), code('one', one)]
    expect(shelve(shelf, code('one', more))).toEqual([code('one', more), code('two')])
    expect(shelve(shelf, code('one', one))).toEqual([code('one', one), code('two')])
    expect(shelve([code('one', one, 9)], code('one', one))).toEqual([code('one', one)])
    // Undo does not lead from these to the saved ones.
    expect(shelve([code('one', more)], code('one', one))).toEqual([code('one', one), code('one', more)])
    expect(shelve([code('one', one)], code('one', 'rain.38.12.80'))).toHaveLength(2)
    expect(shelve([code('one', one)], code('one', 'rain.38.12.9'))).toHaveLength(2)
    // About to be opened, so it has to stay.
    expect(shelve(shelf, code('one', more), code('one', one))).toEqual([code('one', more), code('two'), code('one', one)])
  })

  it('knows which world grew out of which', () => {
    const world = (acts: string): Recipe => ({ seed: 'one', rules: 1, acts: readActs(acts) })
    expect(leadsTo(world(''), world(one))).toBe(true)
    expect(leadsTo(world(one), world(''))).toBe(false)
    expect(leadsTo(world('rain.38.12.1'), world('rain.38.12.10'))).toBe(false)
    expect(leadsTo({ ...world(''), seed: 'two' }, world(one))).toBe(false)
  })
})

describe('the picture', () => {
  it('keeps the whole island inside the glass, and every town on land', () => {
    for (const seed of SEEDS) {
      const w = simulate(seed)
      const height = heights(w.island, seed)
      height.forEach((h, i) => {
        if (isLand(h) && !inSea(i % ART_W, Math.floor(i / ART_W))) throw new Error(`${seed}: land outside the bottle`)
      })
      for (const town of w.towns) {
        const { x, y } = centre(town)
        expect(isLand(height[y * ART_W + x]!), `${seed}, ${town.name}`).toBe(true)
      }
    }
  })
})

describe('new land', () => {
  it('stays inside the glass, however close to it the sea goes out', () => {
    let risen = 0
    for (const seed of SEEDS.slice(0, 6)) {
      for (const x of [0, 2, 26, 49, 51]) {
        for (const y of [0, 2, 14, 25, 27]) {
          const w = simulate(seed, [{ year: 2, power: 'tide', x, y }], 2)
          if (w.events[w.outcomes[0]!.event ?? -1]?.type !== 'ebb') continue
          risen++
          const height = heights(w.island, seed)
          expect(height.findIndex((h, i) => isLand(h) && !inSea(i % ART_W, Math.floor(i / ART_W))), `${seed}, ${x} ${y}`).toBe(-1)
        }
      }
    }
    expect(risen).toBeGreaterThan(40)
  })
})

describe('a road', () => {
  it('is the same there and back, and ends in both towns', () => {
    const [a, b] = [{ x: 40, y: 90 }, { x: 95, y: 60 }]
    for (const along of [0, 0.2, 0.5, 0.9, 1]) {
      const [there, back] = [onWay(a, b, along), onWay(b, a, 1 - along)]
      expect(there.x).toBeCloseTo(back.x)
      expect(there.y).toBeCloseTo(back.y)
    }
    expect(onWay(a, b, 0).x).toBeCloseTo(a.x)
    expect(onWay(a, b, 1).y).toBeCloseTo(b.y)
  })
})

describe('a family', () => {
  const picked = SEEDS.slice(0, 12).flatMap((seed) => {
    const history = createHistory(seed)
    return history.snapshots[119]!.towns.flatMap((town) => householdsOf(history, town, 120).map((family) => ({ history, family })))
  })

  it('can be picked in every town that is lived in, and is the same family every time', () => {
    for (const { history, family } of picked) {
      expect(livingIn(family, 120).length).toBeGreaterThan(0)
      expect(familyOf(history, family.kin)).toEqual(family)
    }
    const history = createHistory('holm')
    for (const town of history.snapshots[119]!.towns) expect(householdsOf(history, town, 120).length > 0, town.name).toBe(town.goneSince === null)
  })

  it('lives where there is a town, and usually lasts', () => {
    for (const { history, family } of picked) {
      for (let year = family.kin.year; year <= YEARS; year += 7) {
        const towns = history.snapshots[year - 1]!.towns
        for (const p of livingIn(family, year)) expect(towns.find((t) => t.id === homeOf(p, year))?.goneSince, `${history.world.seed}, ${year}, ${p.name}`).toBeNull()
      }
    }
    const lasting = picked.filter(({ family }) => livingIn(family, YEARS).length > 0).length / picked.length
    expect(lasting).toBeGreaterThan(0.6)
    expect(lasting).toBeLessThan(0.95)
  })

  it('lives through what the simulation says, in words that are filled in', () => {
    const met = new Set<string>()
    for (const { history, family } of picked) {
      expect(family.lines.map((l) => l.year)).toEqual(family.lines.map((l) => l.year).toSorted((a, b) => a - b))
      for (const { text, year, event } of family.lines) {
        expect(text).not.toMatch(/[{}[\]]|undefined|NaN/)
        if (!event) continue
        expect(event).toBe(history.world.events[event.id])
        expect(event.year).toBe(year)
        met.add(event.type)
      }
    }
    for (const type of ['plague', 'famine', 'raid', 'feud', 'peace', 'settle']) expect(met).toContain(type)
  })

  it('keeps its past when the god acts, and can lose its future', () => {
    let changed = 0
    for (const { history, family } of picked.slice(0, 40)) {
      const { seed } = history.world
      const { x, y } = family.kin
      const struck = familyOf(createHistory(seed, [{ power: 'lightning', year: 200, x, y }]), family.kin)!
      const before = (f: typeof family) => f.lines.filter((l) => l.year < 200).map((l) => l.text)
      expect(before(struck), seed).toEqual(before(family))
      if (JSON.stringify(struck.people) !== JSON.stringify(family.people)) changed++
    }
    expect(changed).toBeGreaterThan(10)
  })

  it('travels in the address, and changes nothing about the world', () => {
    const kin = { year: 91, x: 12, y: 8, house: 2 }
    const code = writeCode({ seed: 'one', rules: RULES, acts: [], kin })
    expect(code).toBe(`seed=one&rules=${RULES}&kin=91.12.8.2`)
    expect(readCode(code)!.kin).toEqual(kin)
    for (const wrong of ['91.12.8', '0.1.1.1', '91.60.8.1', '91.12.8.3', 'x.1.1.1', '91.12.8.-1']) expect(readCode(`seed=one&kin=${wrong}`)!.kin, wrong).toBeUndefined()
    // The same world with someone else to follow takes its place on the shelf.
    expect(shelve([writeCode({ seed: 'one', rules: RULES, acts: [] })], code)).toEqual([code])
  })
})

describe('the book', () => {
  const powers = ['rain', 'lightning', 'quake', 'stranger', 'tide'] as const
  /** Two different acts on the same town in each world. */
  const meddled = SEEDS.map((seed, i) => {
    const { x, y } = createHistory(seed).snapshots[79]!.towns[0]!
    return createHistory(seed, [80, 200].map((year, n) => ({ year, power: powers[(i + n * 2) % 5]!, x, y })))
  })
  const everyText = ({ opening, peoples, thread, family }: ReturnType<typeof bookOf>) =>
    [opening, ...peoples, thread?.about, ...(thread?.links ?? []).map(({ text }) => text), family?.title, family?.text].filter((t) => t !== undefined)

  it('is written in whole sentences, whatever happened', () => {
    for (const history of [...meddled, ...SEEDS.map((seed) => createHistory(seed))]) {
      const [home] = householdsOf(history, history.places[0]!, 100)
      for (const text of everyText(bookOf(history, home ?? null))) {
        expect(text).toMatch(/^\S.*\S$/)
        expect(text).not.toMatch(/[{}]|undefined|null|NaN| {2}/)
      }
    }
  })

  it('has every story, in the order in which things happened', () => {
    for (const history of meddled) {
      const { myths } = bookOf(history, null)
      expect(myths).toHaveLength(history.myths.length)
      const ids = myths.map(({ truth }) => truth.event.id)
      expect(ids).toEqual(ids.toSorted((a, b) => a - b))
    }
  })

  it('follows a thread that the god began, link by link, and leaves out the middle of a long one', () => {
    let long = 0
    for (const { world } of meddled) {
      const deeds = new Set(world.outcomes.flatMap(({ event }) => event ?? []))
      const thread = longestThread(world, deeds)
      if (thread.length > 0) expect(deeds).toContain(thread[0]!.id)
      thread.slice(1).forEach((event, i) => expect(event.causes[0]).toBe(thread[i]!.id))
    }
    for (const history of meddled) {
      const links = bookOf(history, null).thread?.links ?? []
      expect(links.length).toBeLessThanOrEqual(10)
      if (links.some(({ year }) => year === null)) long++
    }
    expect(long).toBeGreaterThan(0)
  })

  it('claims nothing for a god who did nothing', () => {
    for (const seed of SEEDS) {
      const { opening, myths, peoples, thread } = bookOf(createHistory(seed), null)
      expect(opening).toContain('did not do a thing')
      expect(myths).toEqual([])
      expect(peoples.join()).not.toMatch(/\byou/i)
      expect(thread?.about).toContain('no part in it')
    }
  })
})

describe('big moments', () => {
  it('are the years in which every war begins, and few enough to slow down for', () => {
    for (const seed of SEEDS) {
      const { moments, world } = createHistory(seed)
      for (const e of world.events) if (e.type === 'feud' || e.type === 'eruption') expect(moments).toContain(e.year)
      expect(moments.size, seed).toBeLessThan(26)
    }
  })
})

describe('what the years stop for', () => {
  it('is every prayer, war and peace, and not too much else', () => {
    for (const seed of SEEDS) {
      const { stops, lines } = createHistory(seed)
      for (const [year, about] of stops) for (const { event } of about) expect(event.year).toBe(year)
      const shown = new Set([...stops.values()].flat())
      for (const line of lines) if (['prayer', 'feud', 'peace'].includes(line.event.type)) expect(shown, seed).toContain(line)
      expect(stops.has(1)).toBe(false)
      expect(stops.size, seed).toBeLessThan(65)
    }
  })

  it('includes what the god did', () => {
    const { x, y } = createHistory('holm').world.towns[0]!
    const { stops, world } = createHistory('holm', [{ power: 'rain', year: 60, x, y }])
    expect(stops.get(60)?.map(({ event }) => event.id)).toContain(world.outcomes[0]!.event)
  })
})

describe('a name', () => {
  it('is known to be a town or not, for every town and ruler there is', () => {
    for (const seed of SEEDS) {
      const { world } = createHistory(seed)
      const names = namesOf(world)
      for (const { name } of world.towns) expect(names.get(name)?.town, name).toBe(true)
      for (const { vars } of world.events) if (vars.ruler) expect(names.get(String(vars.ruler))?.town, String(vars.ruler)).toBe(false)
    }
  })
})

describe('what towns ask for', () => {
  it('can be seen until it is heard or the time is up', () => {
    const { world } = createHistory('holm')
    expect(world.prayers.length).toBeGreaterThan(3)
    for (const p of world.prayers) {
      expect(askedIn(world, p.year)).toContain(p)
      expect(askedIn(world, p.year - 1)).not.toContain(p)
      expect(askedIn(world, p.ended?.year ?? p.until)).not.toContain(p)
    }
  })
})

describe('looking closer', () => {
  it('keeps the spot under the pointer where it is, and stays inside the picture', () => {
    const start = clamp({ x: 150, y: 120, zoom: 2 })
    const spot = { x: 160, y: 130 }
    const at = project(start, spot.x, spot.y)
    const after = project(zoomAt(start, 1.5, at.x, at.y), spot.x, spot.y)
    expect(after.x).toBeCloseTo(at.x)
    expect(after.y).toBeCloseTo(at.y)
    const back = unproject(start, at.x, at.y)
    expect([back.x, back.y]).toEqual([spot.x, spot.y])
    expect(zoomAt(start, 0.01, at.x, at.y)).toEqual(WHOLE)
    expect(clamp({ x: -500, y: 9000, zoom: 99 }).zoom).toBe(MAX_ZOOM)
  })

  it('shows raiders, settlers and traders when the history has them', () => {
    const history = createHistory('one')
    const people = new People(history)
    const terrain = createTerrain(history.world.island, 'one')
    const seen = (year: number) =>
      new Set(Array.from({ length: 60 }, (_, s) => people.at(history.snapshots[year - 1]!, terrain, [], s)).flat().map((t) => t.picture.replace('2', '')))
    const yearOf = (type: string) => history.world.events.find((e) => e.type === type)!.year
    expect(seen(yearOf('raid'))).toContain('spear')
    expect(seen(yearOf('settle'))).toContain('pack')
    expect(seen(history.snapshots.find((s) => s.pact)!.year)).toContain('cart')
    expect(seen(1)).toEqual(new Set())
  })
})

describe('weaving', () => {
  /** A letter without a dye would stop the page when it is drawn. */
  const strange = (cloth: Cloth) => cloth.flat().filter((dye) => dye !== BARE && !(dye in DYES))

  it('has a picture for every figure, and another one each time the story is told', () => {
    for (const [kind, figures] of Object.entries(MYTHS)) {
      figures.forEach(({ name }, tribe) => {
        expect(FIGURES, name).toHaveProperty([name])
        const versions = [0, 1, 2, 3].map((version) => weaveMyth(kind as MythKind, name, version, tribe))
        for (const cloth of versions) {
          expect([cloth.length, ...new Set(cloth.map((row) => row.length))], name).toEqual([TAPESTRY_H, TAPESTRY_W])
          expect(strange(cloth), name).toEqual([])
        }
        expect(new Set(versions.map((cloth) => cloth.map((row) => row.join('')).join('\n'))).size, name).toBe(4)
      })
    }
  })

  it('has pictures that are the same size for all powers, in dyes that exist', () => {
    for (const rows of Object.values(POWER_WEAVES)) expect([rows.length, ...new Set(rows.map((row) => row.length))]).toEqual([16, 22])
    for (const rows of [BORDER, ...Object.values(POWER_WEAVES)]) expect(strange(rows.map((row) => [...row]))).toEqual([])
  })

  it('does not show the years to come on the timeline, only what the god did in them', () => {
    const years = weaveYears(createHistory('one', readActs('lightning.300.33.9')), 200)
    expect(strange(years.cloth)).toEqual([])
    const row = wovenUpTo(years, 100)[10]!
    const [[from, to]] = years.deeds as [[number, number]]
    row.forEach((dye, x) => expect(dye === BARE, `column ${x}`).toBe(x > 39 && (x < from || x >= to)))
    expect(from).toBeGreaterThan(100)
    expect(wovenUpTo(years, YEARS)).toEqual(years.cloth)
  })
})
