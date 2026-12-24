import { ART_H, ART_W } from './bottle.ts'

export const MAX_ZOOM = 6

/** Which part of the picture is looked at: its middle, in art pixels, and how much bigger it is shown. */
export interface Camera {
  x: number
  y: number
  zoom: number
}

export const WHOLE: Camera = { x: ART_W / 2, y: ART_H / 2, zoom: 1 }

const limit = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Never further out than the whole bottle, and never past the edge of the picture. */
export function clamp({ x, y, zoom }: Camera): Camera {
  const z = limit(zoom, 1, MAX_ZOOM)
  const halfW = ART_W / 2 / z
  const halfH = ART_H / 2 / z
  return { x: limit(x, halfW, ART_W - halfW), y: limit(y, halfH, ART_H - halfH), zoom: z }
}

/** From a place in the picture to where it appears on the bottle, both in art pixels. */
export const project = (c: Camera, x: number, y: number) => ({
  x: (x - c.x) * c.zoom + ART_W / 2,
  y: (y - c.y) * c.zoom + ART_H / 2,
})

/** The other way round. */
export const unproject = (c: Camera, x: number, y: number) => ({
  x: (x - ART_W / 2) / c.zoom + c.x,
  y: (y - ART_H / 2) / c.zoom + c.y,
})

/** Zooms while the spot under the pointer stays under the pointer. */
export function zoomAt(c: Camera, factor: number, atX: number, atY: number): Camera {
  const zoom = limit(c.zoom * factor, 1, MAX_ZOOM)
  const shift = 1 / c.zoom - 1 / zoom
  return clamp({ x: c.x + (atX - ART_W / 2) * shift, y: c.y + (atY - ART_H / 2) * shift, zoom })
}
