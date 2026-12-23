import { HEIGHT, WIDTH } from '../sim/island.ts'

/** All sizes are in art pixels. The page scales the finished picture up. */
export const TILE_W = 5
export const TILE_H = 8
export const ART_W = 362
export const ART_H = 274
export const MAP_X = 22
export const MAP_Y = 20

const MAP_W = WIDTH * TILE_W
const MIDDLE = MAP_Y + (HEIGHT * TILE_H) / 2
const LEFT = 5
const BODY = 126
const END = 48
const SHOULDER = MAP_X + MAP_W - 6
const NECK = SHOULDER + 44
const CORK = NECK + 22
const NECK_HALF = 30
const GLASS = 3

/** Half the height of the bottle at this column, or 0 outside it. */
function halfHeight(x: number): number {
  if (x < LEFT || x >= CORK) return 0
  if (x < LEFT + END) {
    const t = (LEFT + END - x) / END
    return BODY - END + END * Math.sqrt(1 - t * t)
  }
  if (x < SHOULDER) return BODY
  if (x < NECK) {
    const t = (x - SHOULDER) / (NECK - SHOULDER)
    return BODY - (BODY - NECK_HALF) * t * t * (3 - 2 * t)
  }
  return x >= CORK - 6 ? NECK_HALF + 3 : NECK_HALF
}

const inBottle = (x: number, y: number) => Math.abs(y + 0.5 - MIDDLE) < halfHeight(x)

/** Whether a pixel is behind the glass wall, where the sea is. */
export function inside(x: number, y: number): boolean {
  const g = GLASS
  return [
    [g, 0],
    [-g, 0],
    [0, g],
    [0, -g],
    [2, 2],
    [-2, 2],
    [2, -2],
    [-2, -2],
  ].every(([dx, dy]) => inBottle(x + dx!, y + dy!))
}

/** The sea ends in a curve where the neck begins. */
export const inSea = (x: number, y: number) =>
  inside(x, y) && x < NECK - 4 - Math.min(1, ((y - MIDDLE) / NECK_HALF) ** 2) * 3

export function paintStand(c: CanvasRenderingContext2D): void {
  for (const x of [66, 214]) {
    c.fillStyle = '#6e4326'
    c.fillRect(x, MIDDLE + BODY - 9, 40, 19)
    c.fillStyle = '#a56a38'
    c.fillRect(x, MIDDLE + BODY - 9, 40, 2)
    c.fillStyle = '#8a552d'
    c.fillRect(x + 2, MIDDLE + BODY - 5, 36, 10)
    c.fillStyle = '#4d2d1b'
    c.fillRect(x - 3, MIDDLE + BODY + 10, 46, 4)
  }
}

/** Glass, reflections and cork, drawn over the sea. */
export function paintGlass(c: CanvasRenderingContext2D): void {
  for (let x = LEFT; x < CORK; x++) {
    const half = halfHeight(x)
    for (let y = Math.floor(MIDDLE - half); y <= MIDDLE + half; y++) {
      if (!inBottle(x, y)) continue
      const above = y + 0.5 < MIDDLE
      if (!inside(x, y)) {
        const outer = ![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => inBottle(x + dx!, y + dy!))
        c.fillStyle = outer ? '#a9dccb' : above ? '#6fb3a8' : '#4b8f8c'
      } else {
        const depth = half - Math.abs(y + 0.5 - MIDDLE)
        const shine = above && depth > 7 && depth < 11 && x > 40 && x < SHOULDER - 6 && !(x > 176 && x < 184)
        const glint = above && depth > 13 && depth < 15 && x > 52 && x < 128
        const low = !above && depth > 5 && depth < 7 && x > 60 && x < SHOULDER
        if (shine) c.fillStyle = 'rgba(240, 255, 246, 0.5)'
        else if (glint) c.fillStyle = 'rgba(240, 255, 246, 0.3)'
        else if (low) c.fillStyle = 'rgba(190, 240, 226, 0.22)'
        else if (!inSea(x, y)) c.fillStyle = y < MIDDLE - NECK_HALF + 12 && y > MIDDLE - NECK_HALF + 7 ? '#8fbdb4' : '#55757c'
        else continue
      }
      c.fillRect(x, y, 1, 1)
    }
  }
  const top = MIDDLE - NECK_HALF + 5
  const tall = NECK_HALF * 2 - 10
  c.fillStyle = '#c48d50'
  c.fillRect(CORK - 9, top, 24, tall)
  c.fillStyle = '#dba968'
  c.fillRect(CORK - 9, top, 24, 5)
  c.fillStyle = '#93602f'
  c.fillRect(CORK - 9, top + tall - 6, 24, 6)
  c.fillRect(CORK + 14, top, 1, tall)
  for (let i = 0; i < 16; i++) c.fillRect(CORK - 7 + ((i * 7) % 20), top + 7 + ((i * 11) % (tall - 15)), 2, 1)
}
