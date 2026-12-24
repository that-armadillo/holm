import type { EventType } from './events.ts'

/**
 * How one family's years are told. These lines never change the history.
 *
 * Placeholders: {event} is the event as others call it, {town} where they live,
 * {dead} those of the family who died in it, {eldest} the oldest one there,
 * plus everything that the event itself knows. A line has to work for one
 * person as well as for nine, and for children as well as for the old.
 *
 * A line in `once` is told once in each family. After that the `plain` ones
 * are used, and these may repeat.
 */
export interface Lines {
  plain: string[]
  once?: string[]
}
type ByEvent = Partial<Record<EventType, Lines>>

/** What a household is known for: in the story, and on the page. */
export const TRADES: { story: string; are: string }[] = [
  { story: 'who kept bees', are: 'beekeepers' },
  { story: 'who mended nets', are: 'net menders' },
  { story: 'who baked', are: 'bakers' },
  { story: 'who made pots', are: 'potters' },
  { story: 'who kept goats', are: 'goatherds' },
  { story: 'who brewed', are: 'brewers' },
  { story: 'who carved spoons', are: 'spoon carvers' },
  { story: 'who dug wells', are: 'well diggers' },
  { story: 'who wove', are: 'weavers' },
  { story: 'who sang at funerals', are: 'funeral singers' },
  { story: 'who pressed apples', are: 'cider makers' },
  { story: 'who thatched roofs', are: 'thatchers' },
]

export const BEGINNING: Lines = { plain: ['In {town} lived {parents}, {trade}, with {children}.'] }

/** Someone of the family died of it. */
export const LOST: ByEvent = {
  plague: {
    plain: ['{event} took {dead}.', '{dead} died of {event}.'],
    once: [
      'They sat up for nine nights with {dead} during {event}, and there was no tenth.',
      '{dead} died of {event}. The window was left open for a month.',
    ],
  },
  famine: {
    plain: ['{dead} died in {event}.', '{dead} did not live through {event}.'],
    once: [
      'There was not enough for everyone in {event}. {dead} died, and nobody at the table said who had given up what.',
      '{dead} died in {event}. For a year afterwards somebody set out a bowl too many.',
    ],
  },
  flood: {
    plain: ['{dead} drowned in {event}.'],
    once: ['{dead} drowned in {event}. The door of the house was found two fields away.', '{event} took {dead}, and the lower half of the house.'],
  },
  raid: {
    plain: ['{dead} died in {event}.'],
    once: ['The raiders came to every house in the street. {dead} died in {event}.', '{event} cost them {dead}, the cow and the good blanket.'],
  },
  repelled: {
    plain: ['{dead} had gone with {captain}, and did not come back from {event}.'],
    once: ['{dead} left behind {captain} with a good lunch. After {event} somebody brought back the bag.'],
  },
  smite: { plain: ['{dead} died in {event}.'], once: ['{dead} died in {event}. After that nobody in the house went out without looking up.'] },
  quake: {
    plain: ['{dead} died in {event}.'],
    once: ['The roof came down in {event}, and {dead} died under it.', '{dead} died in {event}. The cups on the high shelf were not even chipped.'],
  },
  surge: { plain: ['The sea took {dead} in {event}.'] },
  eruption: {
    plain: ['{dead} died under the ash in {event}.'],
    once: ['{event} took {dead}. The ash was so deep that the grave was dug in it, and not in the ground.'],
  },
}

/** It came to their town, and they all lived. */
export const SPARED: ByEvent = {
  plague: {
    plain: ['Nobody in the house died of {event}.'],
    once: ['{event} went past the door. {eldest} had hung onions on it, and took the credit.', 'Nobody in the house caught {event}. They did not mention it to the neighbours.'],
  },
  famine: {
    plain: ['They came through {event}.'],
    once: ['They got through {event} on nettles, and on a goose that was not, strictly, theirs.', 'They came out of {event} thin, but they came out of it.'],
  },
  flood: { plain: ['They sat out {event} on the roof.'], once: ['They sat out {event} on the roof, and sang.'] },
  raid: {
    plain: ['They lived through {event}.'],
    once: ['They lay in the root cellar during {event} and listened to boots.', 'They were in the far field during {event}, and came home to a cold hearth and no hens.'],
  },
  repelled: { plain: ['They helped to drive off the raiders from {from}.'], once: ['They threw roof tiles at the raiders from {from}, and later had to buy roof tiles.'] },
  smite: { plain: ['They lived through {event}.'], once: ['{event} missed the house by two streets. {eldest} did not sleep well for a year.'] },
  quake: { plain: ['They lived through {event}, and slept outdoors.'], once: ['Everything in the house fell down in {event} except the people.'] },
  surge: { plain: ['They lived through {event}.'], once: ['They stood on the hill in {event} and watched the water take the lower field.'] },
  eruption: { plain: ['They swept the ash off the roof again after {event}.'], once: ['They came through {event} with wet cloths over their faces, and swept the roof every morning for a month.'] },
}

/** Things that came to their town, or to everyone, and killed nobody of theirs. */
export const SEEN: ByEvent = {
  rain: {
    plain: ['They stood out in {event}.'],
    once: ['They stood out in {event} with their mouths open.', 'After {event} there was so much barley that {eldest} slept in the shed, to make room for it.'],
  },
  wildfire: { plain: ['They watched {event} from the roof.'], once: ['They watched {event} from the roof, with wet blankets.'] },
  ebb: { plain: ['They walked out over the new land after {event}.'], once: ['They walked out over the new land after {event}, and {eldest} found a shoe.'] },
  conquest: { plain: ['{town} changed hands in {event}.'], once: ['{town} changed hands in {event}. The family kept its head down, and its good knives buried.'] },
  revolt: { plain: ['{eldest} was there on the night of {event}.'], once: ['On the night of {event}, {eldest} came home very late and would not say why.'] },
  split: { plain: ['After {event} they answered to {leader}.'], once: ['After {event} the tithe went to {leader}. It was the same tithe.'] },
  feud: {
    plain: ['There was war again.'],
    once: [
      'It was war. {eldest} sharpened the spear, and then the scythe, to have something useful to show for it.',
      'War was declared. Somebody painted a shield, and it was used as a table until it was needed.',
    ],
  },
  peace: {
    plain: ['There was peace again.'],
    once: ['After {event} the spear went up over the door, and was used for drying onions.', '{event} was read out in the market. {eldest} asked for it to be read out twice.'],
  },
  wonder: { plain: ['{eldest} had carried stones for {work}.'], once: ['{eldest} had carried stones for {work}, and told everyone which ones.'] },
  temple: { plain: ['They gave two days of work to the temple in {town}.'], once: ['They gave two days of work and a hen to the temple in {town}.'] },
  prayer: { plain: ['{eldest} stood in the crowd in {town} that asked {ask}.'] },
}

/** By what the stranger brought. */
export const VISITED: Record<string, Lines> = {
  fields: { plain: ['{eldest} learned {idea} from a stranger.'], once: ['{eldest} learned {idea} from a stranger, and would not stop talking about it.'] },
  laws: { plain: ['A stranger taught {town} {idea}.'], once: ['A stranger taught {town} {idea}. It was tried out at home first, and somebody was sent to bed.'] },
  faith: { plain: ['{eldest} heard the stranger speak in {town}.'], once: ['{eldest} heard the stranger speak in {town}, and looked up more often after that.'] },
  sickness: { plain: ['{eldest} shook the hand of a stranger in {town}.'] },
}

export const MOVED = {
  settle: { plain: ['{who} left {from} with {founder} to found {town}.'], once: ['{who} went with {founder} to found {town}, and took the smaller of the two pots.'] },
  migrate: { plain: ['{who} left {from} for {town} because of {reason}.'] },
  abandon: { plain: ['{from} was given up. {who} carried what they could to {town}.'] },
} satisfies Record<string, Lines>

export const BORN: Lines = {
  plain: ['{name} was born to {parent}.', '{parent} had a child, {name}.'],
  once: [
    '{name} was born, loudly. {parent} was proud and very tired.',
    '{parent} named the new child {name}, after a long discussion.',
    '{name} was born to {parent} in the middle of the barley harvest, which was held to be good luck, or bad manners.',
    '{parent} had a child, {name}, with a great deal of hair.',
    '{name} was born to {parent}. The goat came in to look.',
    '{parent} had a child, {name}, who was said to look like a turnip and grew out of it.',
  ],
}

export const DIED = {
  infant: { plain: ['{name}, the child of {parent}, did not live to walk.'] },
  child: { plain: ['{name} died in the winter, {age} years old.'] },
  young: {
    plain: ['{name} died of a fever at {age}.', '{name} died at {age}.'],
    once: ['{name} went out fishing and did not come back. {name} was {age}.', '{name} died at {age}, of a cut that nobody had thought about twice.'],
  },
  old: {
    plain: ['{name} died at {age}.', '{name} died in {town}, at {age}.'],
    once: [
      '{name} died at {age}, having outlived two dogs and a quarrel with the neighbours.',
      '{name} died at {age}, in the chair by the fire. For a while nobody sat in it.',
      '{name} died at {age}, and left instructions about the hens.',
      '{name} died at {age}, and had been right about the roof.',
      '{name} died at {age}. The whole street came, and most of them had been taught to swim by {name}.',
      '{name} died at {age}, after a good supper.',
    ],
  },
} satisfies Record<string, Lines>

export const LAST: Lines = { plain: ['That was the last of the family of {founder}. The neighbours took in the cat.'] }
