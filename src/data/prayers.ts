/**
 * What towns ask the god for, and what they say when it comes or does not.
 *
 * `asked` has three moods: nobody has asked before, the last prayer of the
 * tribe was heard, or it was not. In `asked`, {cause} is why they ask. In
 * `answered` and `unheard`, {cause} is the prayer. {sin} is what the god did.
 * {foe} is the other tribe.
 */
export type PrayerKind = 'rain' | 'revenge' | 'sign'

interface Words {
  /** Follows "prayer" and "asking". */
  ask: string
  asked: { first: string[]; heard: string[]; unheard: string[] }
  answered: string[]
  /** It came, but not the way they meant it. */
  amiss?: string[]
  unheard: string[]
}

export const PRAYERS: Record<PrayerKind, Words> = {
  rain: {
    ask: 'for rain',
    asked: {
      first: [
        '{town} had dug its wells as deep as the ladder went. Because of {cause}, {tribe} stood in the market with their faces up and asked for rain. They did not say whom.',
        'Somebody in {town} had hung out the washing, which had always worked before. It was {cause} that made them ask aloud. They asked for rain, and added please.',
      ],
      heard: [
        'The last time {tribe} had asked for something, it had come. So because of {cause} the people of {town} asked for rain, and put the buckets out first.',
        'Asking had worked before. Because of {cause}, {town} asked for rain, and sent somebody up to the roof to say when to stop.',
      ],
      unheard: [
        '{tribe} remembered how it had gone the last time they asked for anything. But {cause} had emptied the last well in {town}, so they asked for rain all the same, in a flat voice.',
        'It had been no use asking before. Because of {cause} the people of {town} asked for rain anyway, and then went on digging, so as not to look foolish.',
      ],
    },
    answered: [
      '{town} had asked for rain, and here was rain. People stood in it and did sums. It had taken {since} years, which was thought quick.',
      'First there was {cause}, and then there was {sin}. In {town} they said thank you at once, all together, before anyone could point out that it might have rained anyway.',
    ],
    amiss: ['The rain that {town} had asked for came when the drought was already over. {tribe} agreed that it was the thought that counted, and moved the hay indoors.'],
    unheard: [
      '{town} had asked for rain, and got a very good view of the sky. {after}, somebody took in the buckets. {tribe} knew that there was somebody up there, and that made it worse.',
      'Nothing ever came of {cause}. In {town} they stopped looking up and went back to looking at the ground, which had at least never promised anything.',
    ],
  },
  revenge: {
    ask: 'for revenge',
    asked: {
      first: [
        'After {cause} the people of {town} washed their dead, and then asked the sky to do something about {foe}. They were not particular about what.',
        '{town} drew up a list of what {foe} had done, with {cause} at the top, and burned it on the hill so that the smoke would take it up. It was a request.',
      ],
      heard: [
        '{tribe} had been listened to before. After {cause} the people of {town} went up the hill again, spoke slowly, and pointed to where {foe} lived.',
        'Whoever had listened the last time might do it again. After {cause}, {town} asked for something heavy to fall on {foe}, and left the choice to the sky.',
      ],
      unheard: [
        'The last time, nobody had listened. After {cause} the people of {town} asked for revenge on {foe} anyway, and sharpened a few things in the meantime.',
        'They did not expect much in {town}. But after {cause} they told the sky what {foe} had done, all of it, with names, in case it had been looking the other way.',
      ],
    },
    answered: [
      'After {sin} the people of {town} looked at each other. They had asked for something to happen to {foe}, and now it had, and they stopped talking about it in front of the children.',
      '{foe} had it coming, they said in {town}, and after {sin} nobody could say that it had not come. A few of them felt sick about it. They had asked, after all.',
    ],
    unheard: [
      '{foe} were doing well. In {town} they had been watching for {since} years for something to fall on them, and nothing did. {tribe} took it personally.',
      '{town} had been promised nothing, and that was what it got. Since {cause} not one thing had happened to {foe}. {tribe} began to wonder whose side the sky was on.',
    ],
  },
  sign: {
    ask: 'for a sign',
    asked: {
      first: [
        'After {cause}, {tribe} wanted to know whether there was anyone there at all. In {town} they asked for a sign. A cloud was considered, but it was only a cloud.',
        '{town} put a question to the sky after {cause}, and left a pause for the answer. A sign would do, they said. Any sign.',
      ],
      heard: [
        'There had been an answer the last time. So after {cause} the people of {town} asked for a sign with some confidence, and brought cushions.',
        'After {cause}, {town} asked for a sign, as one asks a neighbour for an egg. They had been given the last one, after all.',
      ],
      unheard: [
        'Nobody had answered the last time. After {cause}, one old man in {town} asked for a sign, by himself, and the others pretended to be passing by.',
        'It was a habit by now, more than a hope. After {cause} they asked for a sign in {town}, waited for as long as was polite, and went in to supper.',
      ],
    },
    answered: [
      '{town} had asked for a sign. After {sin} there was some discussion about what it meant, but none at all about whether it was one.',
      'It had been {since} years since {what}. Then came {sin}, and a child in {town} said thank you, in case nobody else had thought of it.',
    ],
    amiss: ['{town} had asked for a sign, and got {sin}. The next time, said {tribe}, somebody should ask for a small one.'],
    unheard: [
      '{tribe} had asked for a sign and waited {since} years. In the end {town} agreed that the silence had been the sign, and that they did not care for it.',
      'No sign came to {town}. Since {cause} people had seen it in a potato, a goose and the shape of a stain, and each time it had turned out to be a potato, a goose and a stain.',
    ],
  },
}

/** The same words by event key, as the chronicle looks them up. */
export function prayerText(part: 'asked' | 'answered' | 'unheard'): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(PRAYERS).flatMap(([kind, words]): [string, string[]][] => {
      if (part === 'asked') return Object.entries(words.asked).map(([mood, lines]) => [`${kind} ${mood}`, lines])
      if (part === 'unheard') return [[kind, words.unheard]]
      return [[kind, words.answered], ...(words.amiss ? [[`${kind} amiss`, words.amiss] as [string, string[]]] : [])]
    }),
  )
}
