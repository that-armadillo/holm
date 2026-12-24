/** The myths as tapestries. Each time a story is told again, somebody weaves it again, and gets it more wrong. */
import type { MythKind } from '../data/myths.ts'
import { BEASTS, inColours, person, PROPS, type Look, type Motif } from './motifs.ts'
import { BARE, fillIn, plain, put, type Cloth } from './weave.ts'

export const TAPESTRY_W = 100
export const TAPESTRY_H = 66
/** The border takes this many rows at the top and at the bottom. */
const EDGE = 7
/** The row that people stand on. */
const GROUND = 51

/** A motif, the column of its middle, and its last row. */
type Part = [rows: Motif, x: number, foot: number]

const prop = (name: keyof typeof PROPS, x: number, foot = GROUND): Part => [PROPS[name], x, foot]
const who = (body: Look['body'], hair: string, dress: string, trim: string, x = 50, foot = GROUND): Part => [person({ body, hair, dress, trim }), x, foot]

/** What each kind of act looks like: the sky, the ground, and what stands or falls around the figure. */
interface Scene {
  sky: string
  ground: string
  parts: Part[]
  /** What falls from the sky, or stands in it. */
  air?: 'rain' | 'stars'
  /** The row from which there is water. */
  water?: number
  hill?: boolean
}

const homes = (foot = GROUND): Part[] => [prop('house', 12, foot), prop('house', 87, foot)]
const clouds: Part[] = [prop('cloud', 14, 13), prop('cloud', 38, 11), prop('cloud', 62, 12), prop('cloud', 86, 13)]
const barley: Part[] = Array.from({ length: 16 }, (_, i) => prop('barley', 4 + i * 6, 58))

const SCENES: Record<MythKind, Scene> = {
  rain: { sky: 'B', ground: 'G', air: 'rain', hill: true, parts: [...clouds, ...homes(), ...barley] },
  flood: { sky: 'B', ground: 'G', air: 'rain', water: 44, parts: [...clouds, ...homes(48)] },
  fire: { sky: 'k', ground: 'n', parts: [...clouds, prop('bolt', 24, 25), prop('house', 24, 50), prop('burning', 24, 39), prop('bolt', 80, 27), prop('tree', 80), prop('burning', 80, 42), prop('burning', 91)] },
  woods: { sky: 'k', ground: 'G', parts: [8, 19, 30, 70, 81, 92].flatMap((x, i) => [prop(i % 2 ? 'tree' : 'burning', x, GROUND - (i % 3)), prop('burning', x + 4, GROUND + 6)]) },
  justice: { sky: 'r', ground: 'n', parts: [...clouds.slice(2), prop('bolt', 86, 26), prop('burning', 86, 40), [inColours(PROPS.house, '2', '1'), 86, GROUND], prop('house', 12)] },
  envy: { sky: 'b', ground: 'o', parts: [prop('cloud', 82, 14), ...[74, 80, 86, 92].map((x) => prop('tears', x, 27)), [inColours(PROPS.house, '2', '1'), 86, GROUND], prop('house', 12), ...barley.slice(11)] },
  quake: { sky: 'w', ground: 'n', parts: [prop('house', 14, 27), prop('house', 86, 25), prop('tree', 32, 28), prop('tree', 68, 28)] },
  shore: { sky: 'b', ground: 'y', parts: [prop('house', 12), prop('folk', 26, 55), prop('folk', 78, 56), prop('sheep', 90, 54)] },
  sea: { sky: 'k', ground: 'B', air: 'stars', water: 42, parts: [prop('house', 10, 46), prop('tree', 90, 47)] },
  idea: { sky: 'b', ground: 'g', parts: [...homes(), prop('folk', 28, 55), prop('folk', 72, 55), prop('tree', 6, 57), prop('tree', 94, 57)] },
  faith: { sky: 'k', ground: 'G', air: 'stars', parts: [...homes(), prop('folk', 27, 56), prop('folk', 35, 57), prop('folk', 66, 57), prop('folk', 74, 56)] },
  sickness: { sky: 's', ground: 'G', parts: [...homes(), prop('tree', 95, 56), prop('folk', 28, 56)] },
  silence: { sky: 'k', ground: 'g', air: 'stars', parts: [...homes(56), prop('folk', 28, 57), prop('folk', 36, 57), prop('folk', 64, 57), prop('folk', 72, 57)] },
}

const twice = (rows: Motif): Motif => rows.flatMap((row) => Array<string>(2).fill([...row].map((dye) => dye + dye).join('')))

/** Everyone in `MYTHS` who has a name. */
export const FIGURES: Record<string, Part[]> = {
  'the Weeping Mother': [who('dress', 'n', 'R', 'y', 50, 45), prop('tears', 50, 33)],
  'the Cloud Shepherd': [who('tunic', 'n', 'o', 'y', 50, 45), prop('staff', 64, 45), prop('sheep', 24, 24), prop('sheep', 44, 19), prop('sheep', 78, 23)],
  'the Guest Who Stayed': [who('tunic', 'k', 'g', 'y'), prop('chair', 66, 50)],
  'the Potter': [who('tunic', 's', 'o', 'w', 46, 47), prop('jug', 65, 34), prop('tears', 65, 40)],
  'the Red Smith': [who('tunic', 'r', 'R', 'y'), prop('hammer', 64, 45)],
  'the Archer': [who('dress', 'o', 'y', 'R'), prop('bow', 63, 46)],
  'the Burning Stag': [[BEASTS.stag, 50, GROUND]],
  'the Ash Widow': [who('dress', 's', 'n', 'o'), prop('lamp', 65)],
  'the Fair Judge': [who('dress', 'y', 'B', 'y', 46), prop('scales', 64, 44)],
  'the Long Arm': [[inColours(BEASTS.arm.map((row) => row.replaceAll('a', '1').replaceAll('q', 'y')), 'B', 'B'), 50, 30], prop('folk', 38, 55), prop('folk', 60, 55)],
  'the Cloud Thief': [who('tunic', 'k', 'G', 'y', 48), prop('ladder', 63), prop('ladder', 63, 30), prop('cloud', 40, 24)],
  'the Blind Gardener': [who('tunic', 's', 'g', 'w', 48), prop('blindfold', 48, 34), prop('can', 63, 45)],
  'the Sleeper': [[BEASTS.sleeper, 50, 50]],
  'the Bull Below': [[BEASTS.bull, 50, 50]],
  'the Thirsty Giant': [...[who('tunic', 'o', 'G', 'y', 50, 52), prop('cup', 77, 40)].map(([rows, x, foot]): Part => [twice(rows), x, foot])],
  'the Tidy Aunt': [who('dress', 's', 'R', 'w'), prop('broom', 65)],
  'the Salt King': [who('tunic', 'w', 'g', 'y', 50, 46), prop('crown', 50, 25), prop('trident', 65, 45)],
  'the Girl with the Bucket': [who('dress', 'o', 'R', 'w', 50, 46), prop('bucket', 66, 44)],
  'the Barefoot Teacher': [who('tunic', 'n', 'w', 'o'), prop('book', 65, 45)],
  'the Woman with the Sack': [who('dress', 'n', 'B', 'y'), prop('sack', 65)],
  'the Lamp Bearer': [who('dress', 'y', 'w', 'y'), prop('lamp', 64, 46)],
  'the Man Who Listened': [who('tunic', 'n', 'b', 'w'), [PROPS.ears, 50, 37]],
  'the Grey Walker': [who('tunic', 'k', 'B', 'w'), prop('staff', 64)],
  'the Cold Bride': [who('dress', 'k', 'w', 'b'), [PROPS.veil, 50, 40]],
  'the Deaf Uncle': [who('tunic', 's', 'R', 'y', 50, 41), prop('horn', 59, 26), prop('cloud', 40, 41), prop('cloud', 60, 42)],
  'the Woman at the Window': [who('dress', 'n', 'y', 'R', 50, 36), [PROPS.window, 50, 31]],
}

const drop = ([rows, x, foot]: Part, cloth: Cloth) => put(cloth, rows, x - (rows[0]!.length >> 1), foot - rows.length + 1)

function backdrop({ sky, ground, air, hill }: Scene): Cloth {
  const cloth = plain(TAPESTRY_W, TAPESTRY_H, sky)
  if (air === 'rain') for (let y = 15; y < GROUND; y += 6) for (let x = y % 12 ? 2 : 5; x < TAPESTRY_W; x += 7) put(cloth, ['w', 'b', 'b'], x, y)
  if (air === 'stars') for (let i = 0; i < 22; i++) put(cloth, i % 3 ? ['w'] : ['.w.', 'www', '.w.'], (i * 37) % TAPESTRY_W, EDGE + 2 + ((i * 11) % 24))
  fillIn(cloth, 0, GROUND - 1, TAPESTRY_W, TAPESTRY_H, ground)
  if (hill) for (let y = 42; y < GROUND; y++) fillIn(cloth, 50 - (14 + (y - 42) * 4), y, 28 + (y - 42) * 8, 1, y % 3 ? 'g' : 'G')
  return cloth
}

/** The ground in a quake is deep enough to have somebody in it, and it opens. */
function split(cloth: Cloth): void {
  fillIn(cloth, 0, 28, TAPESTRY_W, TAPESTRY_H, 'n')
  fillIn(cloth, 0, 28, TAPESTRY_W, 2, 'o')
  for (let y = 28; y < 58; y++) for (const x of [20, 82]) fillIn(cloth, x + [0, 1, 2, 3, 2, 1][y % 6]!, y, 3, 1, 'k')
}

function waves(cloth: Cloth, from: number): void {
  for (let y = from; y < TAPESTRY_H - EDGE; y++) {
    const [crest, body] = [(y - from) % 5 === 0, (y - from) % 10 < 5 ? 'b' : 'B']
    for (let x = 0; x < TAPESTRY_W; x++) if (y > from || x % 8 < 5) cloth[y]![x] = crest && x % 8 < 5 ? 'w' : body
  }
}

function border(cloth: Cloth): void {
  for (const top of [0, TAPESTRY_H - EDGE]) {
    fillIn(cloth, 0, top, TAPESTRY_W, EDGE, 'r')
    fillIn(cloth, 0, top, TAPESTRY_W, 1, 'y')
    fillIn(cloth, 0, top + EDGE - 1, TAPESTRY_W, 1, 'y')
    for (let x = 3; x < TAPESTRY_W; x += 10) put(cloth, ['.w.', 'wRw', '.w.'], x, top + 2)
  }
}

/**
 * `version` counts from 0, as in `MYTHS`:
 *   0. what happened, but more of it, and nobody in it yet
 *   1. somebody is in it
 *   2. the wrong way round, in the colours of the wrong tribe, and with a ruler who was never there
 *   3. nobody remembers who it was, so there is a hole in the cloth
 */
export function weaveMyth(kind: MythKind, figure: string, version: number, tribe: number): Cloth {
  const scene = SCENES[kind]
  let cloth = backdrop(scene)
  if (kind === 'quake') split(cloth)
  for (const part of scene.parts) drop(part, cloth)

  if (version > 0) {
    const under = cloth.map((row) => [...row])
    for (const part of FIGURES[figure]!) drop(part, cloth)
    if (version === 3) cloth = cloth.map((row, y) => row.map((dye, x) => (dye === under[y]![x] ? dye : BARE)))
  }
  if (scene.water) {
    const dry = cloth.map((row) => [...row])
    waves(cloth, scene.water)
    // The hole goes all the way through.
    if (version === 3) dry.forEach((row, y) => row.forEach((dye, x) => dye === BARE && (cloth[y]![x] = BARE)))
  }
  if (version === 2) {
    cloth = cloth.map((row) => row.toReversed())
    drop(prop('hero', 57, 58), cloth)
  }
  border(cloth)
  const [own, other] = (tribe === 0) === (version !== 2) ? ['1', '2'] : ['2', '1']
  return cloth.map((row) => row.map((dye) => (dye === '1' ? own : dye === '2' ? other : dye)))
}
