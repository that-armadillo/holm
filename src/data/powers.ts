export type Power = 'lightning' | 'rain'

export interface PowerDef {
  name: string
  /** In belief. */
  cost: number
  /** How far from the chosen place it can find something to act on, in tiles. */
  reach: number
  /** Shown while choosing where. */
  aim: string
}

export const POWERS: Record<Power, PowerDef> = {
  lightning: { name: 'Lightning', cost: 35, reach: 3, aim: 'Pick a town or a forest to strike.' },
  rain: { name: 'Rain', cost: 25, reach: 9, aim: 'Pick where it should rain. Twice within four years is a flood.' },
}

export const BELIEF = {
  start: 50,
  most: 100,
  /** Gained every year. */
  refill: 1,
  /** Gained on top of that for every temple. */
  temple: 0.3,
  /** Gained by an act that everyone alive sees. Fewer witnesses, less belief. */
  seen: 20,
  /** How many times as much an act is worth when it saves people. */
  mercy: 2,
  /** From how far off an act can be seen, in tiles. */
  sight: 14,
}

/** For how many years a rain keeps the fields wet. Raining again within that time floods. */
export const SOAKED = 4
/** For how many years after a fire the bare slopes do not hold the rain. */
export const BARE = 40
