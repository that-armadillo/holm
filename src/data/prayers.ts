import type { Power } from './powers.ts'

/**
 * What towns ask the god for, and what they say when it comes or does not.
 *
 * `asked` has three moods: nobody has asked before, the last prayer of the
 * tribe was heard, or it was not. In `asked`, {cause} is why they ask. In
 * `answered` and `unheard`, {cause} is the prayer. {sin} is what the god did.
 * {foe} is the other tribe. {asker} is whoever spoke for the town.
 */
export type PrayerKind = 'rain' | 'revenge' | 'sign'

interface Words {
  /** Follows "prayer" and "asking". */
  ask: string
  /** What the god can do about it, for the page. {foe}, {town} and {until} are known. */
  how: string
  /** The powers that can answer it, the plainest first. */
  by: Power[]
  asked: { first: string[]; heard: string[]; unheard: string[] }
  answered: string[]
  /** It came, but not the way they meant it. */
  amiss?: string[]
  unheard: string[]
}

export const PRAYERS: Record<PrayerKind, Words> = {
  rain: {
    ask: 'for rain',
    how: 'Send rain to {town} by {until}.',
    by: ['rain'],
    asked: {
      first: [
        '{town} had dug its wells as deep as the ladder went. Because of {cause}, {tribe} stood in the market with their faces up and asked for rain. They did not say whom.',
        'Somebody in {town} had hung out the washing, which had always worked before. It was {cause} that made them ask aloud. They asked for rain, and added please.',
          '{asker} climbed onto the roof of the grain store in {town} and asked for rain, on behalf of everyone. {cause} had gone on long enough, said {asker}. There were barley stalks for proof.',
          'It started with {asker} of {town}, who talked to the turnips, and because of {cause} had begun to talk to the sky as well. By the end of the week half the town stood behind {asker}, asking for rain.',
          'The well in {town} gave mud, then sand, then an echo. Because of {cause}, {asker} shouted a wish down it, for rain, and hoped that it would be passed on.',
      ],
      heard: [
        'The last time {tribe} had asked for something, it had come. So because of {cause} the people of {town} asked for rain, and put the buckets out first.',
        'Asking had worked before. Because of {cause}, {town} asked for rain, and sent somebody up to the roof to say when to stop.',
          '{asker} of {town} had been right about asking the last time, and had not let anyone forget it. Because of {cause}, {asker} asked for rain again, with a small bow.',
          'Because of {cause}, {tribe} sent {asker} to the hill above {town} to ask for rain. It had worked before. {asker} took a hat.',
          'They knew how it was done by now in {town}. Because of {cause}, {asker} asked for rain in a clear voice, and the children were sent to bring in the washing.',
      ],
      unheard: [
        '{tribe} remembered how it had gone the last time they asked for anything. But {cause} had emptied the last well in {town}, so they asked for rain all the same, in a flat voice.',
        'It had been no use asking before. Because of {cause} the people of {town} asked for rain anyway, and then went on digging, so as not to look foolish.',
          '{asker} was the only one in {town} who still thought that asking was worth the breath. Because of {cause} there was not much else to do, so the others came along, and asked for rain, and looked at their feet.',
          'Because of {cause}, {asker} of {town} wrote the word for rain in the dust, in letters as long as a cow. If nobody up there could hear, perhaps they could read.',
          '{tribe} had a saying by now about asking the sky for things, and it was not a kind one. {asker} of {town} asked for rain because of {cause}, and pretended to have been coughing.',
      ],
    },
    answered: [
      '{town} had asked for rain, and here was rain. People stood in it and did sums. It had taken {since} years, which was thought quick.',
      'First there was {cause}, and then there was {sin}. In {town} they said thank you at once, all together, before anyone could point out that it might have rained anyway.',
      '{asker} was out in the yard in {town} when {sin} came, and stayed there. Somebody brought a stool. Somebody else brought a second one, and it turned into an evening.',
      '{sin} came down on {town} just as {asker} had asked for it. {asker} was very modest about this for almost two days.',
      'It rained on {town}. Nobody ran for cover. {asker} had asked for this, and people came by to shake a wet hand.',
    ],
    amiss: ['The rain that {town} had asked for came when the drought was already over. {tribe} agreed that it was the thought that counted, and moved the hay indoors.'],
    unheard: [
      '{town} had asked for rain, and got a very good view of the sky. {after}, somebody took in the buckets. {tribe} knew that there was somebody up there, and that made it worse.',
      'Nothing ever came of {cause}. In {town} they stopped looking up and went back to looking at the ground, which had at least never promised anything.',
      '{asker} of {town} had waited {since} years for rain. The hat that {asker} had put out to catch it was taken in at last. A mouse had moved into it.',
      'No rain came to {town} for asking. {asker} was not blamed for it, which {asker} found worse, and {tribe} began to say things about the sky at dinner.',
      'In {town} they had saved one dry field to be rained on first. {after} somebody built a shed on it.',
    ],
  },
  revenge: {
    ask: 'for revenge',
    how: 'Harm a town of {foe} by {until}.',
    by: ['lightning', 'quake', 'tide'],
    asked: {
      first: [
        'After {cause} the people of {town} washed their dead, and then asked the sky to do something about {foe}. They were not particular about what.',
        '{town} drew up a list of what {foe} had done, with {cause} at the top, and burned it on the hill so that the smoke would take it up. It was a request.',
          '{asker} of {town} had lost a brother, a barn and a good dog in {cause}. {asker} stood in the ashes and asked the sky for one thing, and it was to do with {foe}.',
          'After {cause}, {asker} went from door to door in {town} and asked what each house had lost. Then {asker} read it all out to the sky, and at the end the name of {foe}, twice.',
          'They did not ask for the dead back in {town}. After {cause}, {asker} said that would be greedy. They only asked that {foe} should find out what it was like.',
      ],
      heard: [
        '{tribe} had been listened to before. After {cause} the people of {town} went up the hill again, spoke slowly, and pointed to where {foe} lived.',
        'Whoever had listened the last time might do it again. After {cause}, {town} asked for something heavy to fall on {foe}, and left the choice to the sky.',
          '{asker} of {town} knew the way up the hill in the dark by now. After {cause}, {asker} told the sky about {foe}, as one tells an older cousin.',
          'After {cause}, {tribe} asked for revenge on {foe}, and were quite calm about it. They had been heard before. {asker} even suggested a day.',
      ],
      unheard: [
        'The last time, nobody had listened. After {cause} the people of {town} asked for revenge on {foe} anyway, and sharpened a few things in the meantime.',
        'They did not expect much in {town}. But after {cause} they told the sky what {foe} had done, all of it, with names, in case it had been looking the other way.',
          '{asker} threw a stone at the sky over {town} after {cause}. It was a prayer, {asker} explained. It was about {foe}, and it was the last one the sky was going to get.',
          'After {cause}, somebody in {town} asked who would come along to the hill, to pray for revenge on {foe}. {asker} came, and a goat. They did it anyway.',
      ],
    },
    answered: [
      'After {sin} the people of {town} looked at each other. They had asked for something to happen to {foe}, and now it had, and they stopped talking about it in front of the children.',
      '{foe} had it coming, they said in {town}, and after {sin} nobody could say that it had not come. A few of them felt sick about it. They had asked, after all.',
      '{asker} had wanted this for {since} years. On the night of {sin} the people of {town} looked across at {foe}, and {asker} went indoors and could not eat.',
      'News of {sin} came to {town} with a pedlar, who told it well. {asker} asked to hear it again, and then asked the pedlar to stop.',
    ],
    unheard: [
      '{foe} were doing well. In {town} they had been watching for {since} years for something to fall on them, and nothing did. {tribe} took it personally.',
      '{town} had been promised nothing, and that was what it got. Since {cause} not one thing had happened to {foe}. {tribe} began to wonder whose side the sky was on.',
      '{asker} of {town} had looked for smoke over {foe} every morning for {since} years. There was some, but it was only breakfast.',
      'The list that {asker} had made of what {foe} had done was still nailed to a door in {town}. Rain had washed off the ink. {tribe} remembered it without.',
    ],
  },
  sign: {
    ask: 'for a sign',
    how: 'Do something they can see by {until}.',
    by: ['rain', 'stranger'],
    asked: {
      first: [
        'After {cause}, {tribe} wanted to know whether there was anyone there at all. In {town} they asked for a sign. A cloud was considered, but it was only a cloud.',
        '{town} put a question to the sky after {cause}, and left a pause for the answer. A sign would do, they said. Any sign.',
          '{asker} of {town} had one question after {cause}, and shouted it at the sky. It was whether anybody was home. {tribe} waited with {asker} until dark. Then they agreed to try again, and to ask for a sign.',
          'After {cause}, {asker} put an apple on the roof in {town}. If it was gone in the morning, there was somebody up there. It was gone in the morning. So was a second one. They asked for a clearer sign.',
          'After {cause} nobody in {town} slept much. {asker} said what the rest were thinking, that it would help to know if anyone was watching. So they asked for a sign, and kept the fires low, to see it better.',
      ],
      heard: [
        'There had been an answer the last time. So after {cause} the people of {town} asked for a sign with some confidence, and brought cushions.',
        'After {cause}, {town} asked for a sign, as one asks a neighbour for an egg. They had been given the last one, after all.',
          'Somebody had looked after {town} before. After {cause}, {asker} asked for a sign that they still did, and set an extra place at the table.',
          '{asker} did not even stand up. After {cause} it was enough, in {town}, to look out of the window and ask for a sign. It had worked before.',
      ],
      unheard: [
        'Nobody had answered the last time. After {cause}, one old man in {town} asked for a sign, by himself, and the others pretended to be passing by.',
        'It was a habit by now, more than a hope. After {cause} they asked for a sign in {town}, waited for as long as was polite, and went in to supper.',
          'After {cause}, {asker} asked for a sign over {town}, and gave the sky until the milk boiled. The milk boiled. {asker} left the door open anyway.',
          'The children of {town} had made a game of asking for signs and not getting any. After {cause}, {asker} asked them to play it once more, and joined in, and was not really playing.',
      ],
    },
    answered: [
      '{town} had asked for a sign. After {sin} there was some discussion about what it meant, but none at all about whether it was one.',
      'It had been {since} years since {what}. Then came {sin}, and a child in {town} said thank you, in case nobody else had thought of it.',
      '{asker} had asked for a sign, and then came {sin}. In {town} people looked at {asker}. {asker} looked at the sky, and said that yes, that would do.',
      'After {sin}, {asker} of {town} went about with a straight back and spoke to everyone. Somebody was there. It hardly mattered who.',
    ],
    amiss: ['{town} had asked for a sign, and got {sin}. The next time, said {tribe}, somebody should ask for a small one.'],
    unheard: [
      '{tribe} had asked for a sign and waited {since} years. In the end {town} agreed that the silence had been the sign, and that they did not care for it.',
      'No sign came to {town}. Since {cause} people had seen it in a potato, a goose and the shape of a stain, and each time it had turned out to be a potato, a goose and a stain.',
      '{asker} of {town} had said that a sign would come. After {since} years people stopped asking {asker} about it, which was kind, and {asker} noticed.',
      'They had left a gap in the roof of the hall in {town}, for the sign to come through. {after} they closed it. {tribe} said that it had been letting in the cold, and nothing else.',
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
