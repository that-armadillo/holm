/**
 * The words of the book that closes a world, for what no event has words for.
 *
 * Placeholders: {years} is how long the history was, {deeds} how often the god
 * did something, {stories} how many stories are told about it.
 */
import type { Stance } from '../sim/faith.ts'

export const OPENING = {
  alone: 'In {years} years you did not do a thing here. They managed.',
  untold: 'In {years} years you did {deeds} here. Nobody has made a story of it yet.',
  toldOnce: 'In {years} years you did {deeds} here. They tell one story about you, and it is wrong.',
  told: 'In {years} years you did {deeds} here. They tell {stories} about you. Every one of them is wrong by now, some by more than others.',
}

/** {tribe} has {towns} with {people} people. {ruler} rules from {capital}. */
export const PEOPLE = '{tribe} have {towns} and {people} people. {ruler} rules them from {capital}.'

/** What a tribe thinks of the god in the end. `none` is only said if the god did something. */
export const REMEMBERS: Record<Stance | 'none', string> = {
  worship: 'They love you, or whoever they think you are.',
  fear: 'They are afraid of you, and keep their voices down outdoors.',
  defiance: 'They want nothing more to do with you, and have told the sky so.',
  none: 'They have no strong feelings about you.',
}

export const TEMPLE = {
  worship: 'Your temple in {town} is swept every day.',
  fear: 'Your temple in {town} is kept locked, from the outside.',
}

/** {towns} are names. */
export const FREE = { one: '{towns} answers to nobody.', more: '{towns} answer to nobody.' }
export const EMPTY = { one: 'Nobody lives in {towns} any more.', more: 'Nobody lives in {towns} any more.' }

/** Above the longest chain of events, each the reason for the next. */
export const THREAD = {
  yours: 'It began with you. Each of these was the reason they gave for the next.',
  theirs: 'You had no part in it. Each of these was the reason they gave for the next.',
  /** In place of the middle of a long one. */
  skipped: 'And so on, {count} times.',
}

export const FAMILY = {
  /** {trade} is "beekeepers", {count} is everyone who was ever part of it. */
  all: '{trade} from {home}, since {since}. There were {count} of them in all.',
  left: { one: '{names} is still alive.', more: '{names} are still alive.' },
  gone: 'The last was {names}, who died in {year}.',
}
