/** Small pictures as text. Each letter is a colour from the palette, a dot is empty. */
const FAR = {
  house: ['.rrr.', 'rrrrr', 'RRRRR', 'wwdww', 'wwdWW'],
  hut: ['.rr.', 'rrrr', 'RRRR', 'wdwW'],
  hall: ['....f..', '....ff.', '....p..', '.rrrrr.', 'rrrrrrr', 'rrrrrrr', 'RRRRRRR', 'wwwwwww', 'wdwdwdw', 'wwwdwWW'],
  wonder: ['...g...', '...g...', '..ggg..', '..sss..', '..sdS..', '..ssS..', '.gggGG.', '.sssSS.', '.sdsdS.', '.sssSS.', 'gggggGG', 'ssssSSS', 'sdsdsdS', 'sssdSSS'],
  temple: ['....g....', '...sss...', '..sssSS..', '.sssssSS.', '.s.s.s.S.', '.sdsdsdS.', '.sdsdsdS.', 'ssssssSSS'],
  dolmen: ['.SSSSSSS.', 'SSSSSSSSS', '.SkSSSkS.', '.SSSdSSS.', '.SSdddSS.', '.SSdddSS.', 'SSSSSSSSS'],
  scaffold: ['p.p.p.p', 'ppppppp', 'p.p.p.p', 'p.sss.p', 'ppppppp', 'p.sSs.p', 'pssSSsp', 'psdsdSp'],
  ruin: ['s....', 'ss..s', 'sS.sS', 'sSdSS'],
  stub: ['.s..', 'sS.s', 'SSmS'],
  oak: ['.nn.', 'nnnN', 'nnNN', '.pN.'],
  pine: ['.n.', '.nN', 'nnN', 'nNN', '.p.'],
  fire: ['.o..', 'oo.o', 'oyoo', 'yyyo'],
  fire2: ['..o.', 'o.oo', 'ooyo', 'oyyy'],
  charred: ['.d.', '.dS', '.d.'],
  grave: ['.k.', 'kkk', '.k.', '.k.'],
  skiff: ['..k..', '..kk.', '..kkk', 'ppppp', '.ppp.'],
  flag: ['kvvv..', 'kvvvvv', 'kvvvVV', 'kVVV..', 'k.....', 'k.....', 'k.....'],
  flag2: ['k.vvv.', 'kvvvvv', 'kvvvvV', 'k.VVV.', 'k.....', 'k.....', 'k.....'],
  gull: ['k...k', '.k.k.', '..k..'],
  gull2: ['.....', 'kkkkk', '..k..'],
  stranger: ['.l...', 'lhl.y', 'lllp.', 'lllp.', 'l.lp.'],
}

/** How much finer the island is drawn from close by. */
export const FINE = 3

/** Drawn by hand for close by. Pictures missing here are the ones above, enlarged. */
const NEAR = {
  house: [
    '...........SS..',
    '....rrrrrrrSS..',
    '...rrrrrrrrSS..',
    '..rrRrrRrrRrr..',
    '..rrrrrrrrrrr..',
    '.rrrrRrrRrrRrr.',
    '.rrrrrrrrrrrrr.',
    'rrRrrRrrRrrRrrr',
    'RRRRRRRRRRRRRRR',
    '.wwwwwwwwwwwWW.',
    '.wwwwwwdddwwWW.',
    '.wbbwwwdddwwWW.',
    '.wbbwwwdddwwWW.',
    '.wwwwwwdddwwWW.',
    '.SSSSSSdddSSSS.',
  ],
  hut: [
    '...rrrrrr...',
    '..rrrrrrrr..',
    '.rrRrrRrrrr.',
    '.rrrrrrrrrr.',
    'rrrRrrRrrRrr',
    'RRRRRRRRRRRR',
    '.wwwwwwwwWW.',
    '.wwwdddwwWW.',
    '.wwwdddwwWW.',
    '.wwwdddwwWW.',
    '.SSSdddSSSS.',
  ],
  hall: [
    '..........p..........',
    '..........pfff.......',
    '..........pfffff.....',
    '..........pfff.......',
    '..........p..........',
    '......rrrrrrrrr......',
    '.....rrrrrrrrrrr.....',
    '....rrRrrRrrRrrrr....',
    '...rrrrrrrrrrrrrrr...',
    '..rrrRrrRrrRrrRrrrr..',
    '.rrrrrrrrrrrrrrrrrrr.',
    'rrRrrRrrRrrRrrRrrRrrr',
    'RRRRRRRRRRRRRRRRRRRRR',
    '.wwwwwwwwwwwwwwwWWWW.',
    '.wbbwwbbwwwwwbbwWbbW.',
    '.wbbwwbbwdddwbbwWbbW.',
    '.wwwwwwwwdddwwwwWWWW.',
    '.wwwwwwwdddddwwwWWWW.',
    '.wwwwwwwdddddwwwWWWW.',
    '.SSSSSSSdddddSSSSSSS.',
  ],
  stranger: [
    '....ll......',
    '...llll.....',
    '..lllhh...y.',
    '..lllhh..yyy',
    '..llll.p..y.',
    '.llllllp....',
    '.lllllhp....',
    'pplllllp....',
    'ppllllLp....',
    '.llllll.p...',
    '.lllllL.p...',
    '.llllll.p...',
    'lllllll.p...',
    '..l..l..p...',
    '..l..l..p...',
  ],
  flag: ['kvvvv......', 'kvvvvvvv...', 'kvvvvvvvvvv', 'kvvvvvvvVVV', 'kVVvvvVVV..', 'kVVVVV.....', 'k..........', 'k..........', 'k..........', 'k..........', 'k..........', 'k..........', 'k..........'],
  flag2: ['k...vvv....', 'kvvvvvvvv..', 'kvvvvvvvvvv', 'kvvvvvvvvVV', 'kVVvvvvVVV.', 'k..VVVVV...', 'k..........', 'k..........', 'k..........', 'k..........', 'k..........', 'k..........', 'k..........'],
  // People face right. They are only drawn from close by.
  stand: ['.tt.', '.hh.', 'cccc', 'cccc', '.cc.', '.ll.', '.ll.'],
  walk: ['.tt.', '.hh.', 'cccc', 'cccc', '.cc.', '.ll.', 'l..l'],
  walk2: ['.tt.', '.hh.', 'cccc', 'cccc', '.cc.', '.ll.', '.ll.'],
  spear: ['.....k', '.....k', '.tt..p', '.hh..p', 'cccccp', 'cccc.p', '.cc..p', '.ll..p', 'l..l.p'],
  spear2: ['.....k', '.....k', '.tt..p', '.hh..p', 'cccccp', 'cccc.p', '.cc..p', '.ll..p', '.ll..p'],
  pack: ['....tt.', 'ppp.hh.', 'pppcccc', 'pppcccc', '....cc.', '....ll.', '...l..l'],
  pack2: ['....tt.', 'ppp.hh.', 'pppcccc', 'pppcccc', '....cc.', '....ll.', '....ll.'],
  hoeUp: ['.tt..kk', '.hh..pk', 'ccccp..', 'cccc...', '.cc....', '.ll....', 'l..l...'],
  hoeDown: ['.tt....', '.hh....', 'cccc...', 'ccccp..', '.cc..p.', '.ll..pk', 'l..l.kk'],
  cart: [
    '...wwwwwww...........',
    '..wwwwwwwww..........',
    '.wwwWwwwWwww.........',
    '.wwwWwwwWwww......n..',
    '.wwwWwwwWwww.....nnnn',
    'pppppppppppp.nnnnnnnn',
    'pppppppppppppnnnnnn..',
    '..dd....dd...nnnnnn..',
    '.dSSd..dSSd..n.n.n.n.',
    '..dd....dd...n.n.n.n.',
  ],
  boat: [
    '.......p.......',
    '.......pww.....',
    '.......pwwww...',
    '.......pwwwww..',
    '.......pwwwwww.',
    '.......pwwwww..',
    '..hh...p...hh..',
    '..cc...p...cc..',
    'ppppppppppppppp',
    '.ppppppppppppp.',
    '..ppppppppppp..',
  ],
}
export type Picture = keyof typeof FAR | keyof typeof NEAR

/** Enlarges a picture and rounds its corners, by looking at each letter's neighbours (Scale3x). */
function enlarge(rows: string[]): string[] {
  const at = (x: number, y: number) => rows[y]?.[x] ?? '.'
  return rows.flatMap((row, y) => {
    const out = ['', '', '']
    for (let x = 0; x < row.length; x++) {
      const [a, b, c, d, e, f, g, h, i] = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => at(x + dx, y + dy))) as [string, string, string, string, string, string, string, string, string]
      const plain = b === h || d === f
      out[0] += plain ? e + e + e : (d === b ? d : e) + ((d === b && e !== c) || (b === f && e !== a) ? b : e) + (b === f ? f : e)
      out[1] += plain ? e + e + e : ((d === b && e !== g) || (d === h && e !== a) ? d : e) + e + ((b === f && e !== i) || (h === f && e !== c) ? f : e)
      out[2] += plain ? e + e + e : (d === h ? d : e) + ((d === h && e !== i) || (h === f && e !== g) ? h : e) + (h === f ? f : e)
    }
    return out
  })
}

function picture(name: Picture, fine: boolean): string[] {
  if (fine && name in NEAR) return NEAR[name as keyof typeof NEAR]
  if (!(name in FAR)) throw new Error(`${name} can only be drawn from close by`)
  const rows = FAR[name as keyof typeof FAR]
  return fine ? enlarge(rows) : rows
}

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
  b: '#6d8fa8',
  c: '#b9a184',
  t: '#5a3a2e',
  h: '#f6cda4',
  l: '#3a2a3a',
  L: '#5a4460',
  n: '#8d7562',
  v: '#8df3ff',
  V: '#3fb4cc',
}

export const ROOFS = [
  { r: '#d2503f', R: '#962f35', f: '#d2503f' },
  { r: '#6f5cc4', R: '#463a8c', f: '#6f5cc4' },
]
export const CLOTHES = ['#bf3340', '#5443b8']
/** The house of the family that is followed. */
export const KIN_ROOF = { r: '#4cc3d9', R: '#23809a' }
export const FREE_ROOF = { r: '#e9c46a', R: '#b08a3c', f: '#ffffff' }
export const LEAVES = { oak: { n: '#4a8042', N: '#2f5f3b' }, pine: { n: '#33684a', N: '#234c3f' } }
export const DRY_LEAVES = { oak: { n: '#8b8a3f', N: '#686a35' }, pine: { n: '#57703f', N: '#3f5437' } }

const cache = new Map<string, HTMLCanvasElement>()

/** Draws a picture standing on a spot in the art, centred, and mirrored if it faces left. */
export function stamp(
  c: CanvasRenderingContext2D,
  name: Picture,
  x: number,
  y: number,
  colours: Record<string, string> = {},
  flip = false,
  scale = 1,
): void {
  const key = `${name} ${flip} ${scale} ${Object.values(colours).join()}`
  let drawn = cache.get(key)
  if (!drawn) {
    const rows = picture(name, scale > 1)
    drawn = document.createElement('canvas')
    drawn.width = rows[0]!.length
    drawn.height = rows.length
    const p = drawn.getContext('2d')!
    rows.forEach((row, py) =>
      [...row].forEach((letter, px) => {
        if (letter === '.') return
        p.fillStyle = colours[letter] ?? COLOURS[letter]!
        p.fillRect(flip ? row.length - 1 - px : px, py, 1, 1)
      }),
    )
    cache.set(key, drawn)
  }
  const middle = Math.round(x * scale + (scale - 1) / 2)
  c.drawImage(drawn, middle - (drawn.width >> 1), Math.round((y + 1) * scale) - drawn.height)
}
