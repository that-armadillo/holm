export type Power = 'lightning' | 'quake' | 'rain' | 'stranger' | 'tide'

export interface PowerDef {
  name: string
  /** In belief. */
  cost: number
  /** How far from the chosen place it can find something to act on, in tiles. */
  reach: number
  /** From how far off it can be seen, in tiles. */
  sight: number
  /** Shown while choosing where. */
  aim: string
  /** Shown when there is nothing in reach. */
  nothing: string
}

export const POWERS: Record<Power, PowerDef> = {
  lightning: {
    name: 'Lightning',
    cost: 35,
    reach: 3,
    sight: 14,
    aim: 'Pick a town or a forest to strike.',
    nothing: 'There is no town or forest there to strike.',
  },
  quake: {
    name: 'Quake',
    cost: 45,
    reach: 6,
    sight: 20,
    aim: 'Pick where to shake the island. A town right there falls, unless a ruler sits in it. Rivers can move.',
    nothing: 'There is no town or river there to shake.',
  },
  rain: {
    name: 'Rain',
    cost: 25,
    reach: 9,
    sight: 14,
    aim: 'Pick where it should rain. Twice within four years is a flood.',
    nothing: 'Nobody lives there to be rained on.',
  },
  stranger: {
    name: 'Stranger',
    cost: 20,
    reach: 6,
    // Only the town that opens the door.
    sight: 0,
    aim: 'Pick a town to visit. A stranger brings an idea, a faith or a sickness, and does not say which.',
    nothing: 'No town is near enough for a stranger to find.',
  },
  tide: {
    name: 'Tide',
    cost: 35,
    reach: 4.5,
    sight: 20,
    aim: 'Pick water to drain it, or land to drown it. Only the seats of rulers stay dry.',
    nothing: 'The sea will not move any further there.',
  },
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
  /** Gained on top of that by doing what a town has asked for. */
  answer: 12,
}

/** For how many years a rain keeps the fields wet. Raining again within that time floods. */
export const SOAKED = 4
/** For how many years after a fire the bare slopes do not hold the rain. */
export const BARE = 40
/** A town this close to the middle of a quake does not survive it, in tiles. */
export const FLATTENED = 2
/** A town that loses this share of what its land can feed has something to say about it. */
export const SWEPT = 0.08
/** How much better than it is new land looks to settlers, since nobody can say that it was theirs. */
export const UNCLAIMED = 8
/** How many times as far a town seems when the sea is in between. */
export const OVERSEA = 2.5
/** The same on a chain of islands, where everybody has a boat. */
export const FERRIED = 1.4
/** What a stranger carries. The rest of the time it is a sickness. */
export const CARRIES = { idea: 0.45, faith: 0.3 }
/** How many times as many people a town can feed once it farms in a new way. */
export const BETTER_FIELDS = 1.25
