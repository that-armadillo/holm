/** Small pictures as text. Each letter is a colour from the palette, a dot is empty. */
const PICTURES = {
  house: ['.rrr.', 'rrrrr', 'RRRRR', 'wwdww', 'wwdWW'],
  hut: ['.rr.', 'rrrr', 'RRRR', 'wdwW'],
  hall: ['....f..', '....ff.', '....p..', '.rrrrr.', 'rrrrrrr', 'rrrrrrr', 'RRRRRRR', 'wwwwwww', 'wdwdwdw', 'wwwdwWW'],
  wonder: ['...g...', '...g...', '..ggg..', '..sss..', '..sdS..', '..ssS..', '.gggGG.', '.sssSS.', '.sdsdS.', '.sssSS.', 'gggggGG', 'ssssSSS', 'sdsdsdS', 'sssdSSS'],
  scaffold: ['p.p.p.p', 'ppppppp', 'p.p.p.p', 'p.sss.p', 'ppppppp', 'p.sSs.p', 'pssSSsp', 'psdsdSp'],
  ruin: ['s....', 'ss..s', 'sS.sS', 'sSdSS'],
  stub: ['.s..', 'sS.s', 'SSmS'],
  oak: ['.nn.', 'nnnN', 'nnNN', '.pN.'],
  pine: ['.n.', '.nN', 'nnN', 'nNN', '.p.'],
  fire: ['.o..', 'oo.o', 'oyoo', 'yyyo'],
  fire2: ['..o.', 'o.oo', 'ooyo', 'oyyy'],
  grave: ['.k.', 'kkk', '.k.', '.k.'],
} as const
export type Picture = keyof typeof PICTURES

const COLOURS: Record<string, string> = {
  w: '#f0e3c4',
  W: '#cdb893',
  d: '#4a3140',
  p: '#7a5230',
  s: '#d9d6cb',
  S: '#9b99a0',
  m: '#6f8a4c',
  g: '#f3c650',
  G: '#c48f34',
  o: '#e8622c',
  y: '#ffe27a',
  k: '#f7f3ea',
}

export const ROOFS = [
  { r: '#d2503f', R: '#962f35', f: '#d2503f' },
  { r: '#6f5cc4', R: '#463a8c', f: '#6f5cc4' },
]
export const FREE_ROOF = { r: '#e9c46a', R: '#b08a3c', f: '#ffffff' }
export const LEAVES = { oak: { n: '#4a8042', N: '#2f5f3b' }, pine: { n: '#33684a', N: '#234c3f' } }
export const DRY_LEAVES = { oak: { n: '#8b8a3f', N: '#686a35' }, pine: { n: '#57703f', N: '#3f5437' } }

const cache = new Map<string, HTMLCanvasElement>()

/** Draws a picture standing on (x, y), centred. */
export function stamp(
  c: CanvasRenderingContext2D,
  name: Picture,
  x: number,
  y: number,
  colours: Record<string, string> = {},
): void {
  const rows = PICTURES[name]
  const key = `${name} ${Object.values(colours).join()}`
  let picture = cache.get(key)
  if (!picture) {
    picture = document.createElement('canvas')
    picture.width = rows[0].length
    picture.height = rows.length
    const p = picture.getContext('2d')!
    rows.forEach((row, py) =>
      [...row].forEach((letter, px) => {
        if (letter === '.') return
        p.fillStyle = colours[letter] ?? COLOURS[letter]!
        p.fillRect(px, py, 1, 1)
      }),
    )
    cache.set(key, picture)
  }
  c.drawImage(picture, x - (picture.width >> 1), y - picture.height + 1)
}
