/**
 * One more sentence after an event, about what came before it. Which of them
 * fit is worked out in tell.ts. Each is used once in a world.
 *
 * {town} and {tribe} are those of the event, {foe} the other tribe. {nth} is
 * how many of its kind there have been, {since} how many years ago the last
 * one was, {age} how old the town is.
 */
export const ASIDES = {
  raidAgain: [
    'It was the {nth} raid on {town}, and people had begun to leave the good plates somewhere else.',
    'That made it the {nth} time. In {town} the children could tell raiders apart by their boots.',
    'It was the {nth} raid that {town} had lived through, and nobody ran any more. They walked, quickly.',
  ],
  raidSoon: ['The roofs from the last time had only just been finished.', 'It was {since} years since the last one, and there was still soot in the bread.'],
  raidFirst: ['Nobody had ever attacked {town} before, in {age} years. They had not known where to stand.'],
  famineAgain: [
    'It was the {nth} hunger in {town}. There was a song for it by now, a short one.',
    'This was the {nth} time, and people in {town} kept a sack hidden from then on, and lied about it, and all knew.',
  ],
  famineFirst: ['{town} had stood for {age} years and never been hungry. Nobody knew how it was done.'],
  plagueAgain: ['It was the {nth} sickness to find {town}. The gravedigger had two apprentices.'],
  floodAgain: ['The river had done this {nth} times by now, and in {town} they painted a line on the wall for each.'],
  warAgain: [
    'It was the {nth} war between them, and the songs were beginning to run together.',
    'It was their {nth} war. Some of the spears had been in all of them.',
    'People had stopped giving the wars names. This was the {nth}.',
  ],
  warSoon: ['The peace had lasted {since} years. Somebody in {tribe} had only just finished unpacking.', 'There had been {since} years of peace, and hardly anyone had got used to it.'],
  warLate: ['There had been no war for {since} years, and they had to ask the old people how one began.', 'After {since} years of peace most of the shields had been made into tables.'],
  rulerLong: ['Most of {tribe} had never had to learn another name.', 'There were grandparents in {tribe} who could not remember anyone else in that chair.'],
  rulerShort: ['The feast for the last one had hardly been paid for.', 'They had not even finished the portrait.'],
  settleMany: ['{tribe} now had more towns than anyone could count on one hand without putting down the cup.'],
  repelledAgain: ['It was the {nth} time that {town} had held, and they were becoming difficult to talk to about it.'],
  disputeAgain: ['It was the {nth} thing that {town} had fallen out with somebody over, and there was a jar for it, with a lid.'],
} satisfies Record<string, string[]>

export type Aside = keyof typeof ASIDES
