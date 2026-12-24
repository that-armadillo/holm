/**
 * What people make of an act, and how the story drifts. Wrong in a new way each time.
 *
 * Every kind of act has two figures, one for each tribe, so the tribes never
 * tell it the same way. `told` holds the versions in the order they come:
 *   1. a generation later: true, but bigger
 *   2. nobody left who saw it: it was somebody, with a name
 *   3. two centuries on: the wrong place and the wrong lesson
 *   4. three centuries on: a custom that nobody can explain
 * `again` is for when the god does the same thing once the figure has a name.
 *
 * Placeholders: {tribe} tells it in {town}. It happened at {place} in {when},
 * under {hero}, {age} years ago. {wrong} is a town that had nothing to do with
 * it. {foe} is the other tribe, {tribeFolk} is the tribe without "the".
 */
export interface Figure {
  name: string
  told: [string, string, string, string]
  again: string
}

/**
 * rain, flood and fire fell on the tribe itself, woods on nobody. justice is a
 * disaster that hit the other tribe, envy a kindness that went to the other tribe.
 */
export type MythKind = 'rain' | 'flood' | 'fire' | 'woods' | 'justice' | 'envy'

export const MYTHS: Record<MythKind, [Figure, Figure]> = {
  rain: [
    {
      name: 'the Weeping Mother',
      told: [
        'In {town} the rain of {when} had been growing. It had lasted forty days by now, and fish had come down in it. {hero} was said to have asked for it politely.',
        'Nobody was alive who had stood in the rain of {when}, so {tribe} could tell it properly at last. A woman had sat down on the hill above {place} and wept for her lost child until the barley grew. They called her the Weeping Mother.',
        '{tribe} now said that the Weeping Mother had wept at {wrong}, which had seen no such rain. The lost child had become {hero}. The lesson was to look after your mother.',
        'In {town} nobody would dry their eyes at a funeral, and nobody could say why. It was bad for the barley, they thought. There had been a woman once. It was {age} years since the rain.',
      ],
      again: 'Rain fell again on {town}. The Weeping Mother had remembered her child, said {tribe}, and they stood in it bareheaded, to be counted.',
    },
    {
      name: 'the Cloud Shepherd',
      told: [
        'Children in {town} were told that the cloud of {when} had been shaped like a sheep. Their grandparents had not mentioned a sheep before.',
        'It had not been a cloud at all, {tribe} said now. It had been a flock, and someone had driven it across the sea to {place} with a long stick. They called him the Cloud Shepherd, and argued about the dog.',
        'The Cloud Shepherd was one of {tribe} by now, born in {wrong}, and had lost a bet with {foe}. The rain was how the bet was paid. The old song about {place} was changed to fit.',
        'Every spring one sheep in {town} was let go on the hill and nobody was allowed to look where it went. {age} years ago there had been a reason. The sheep were in favour of it.',
      ],
      again: 'It rained on {town} once more, just when it was needed. The Cloud Shepherd was bringing the flock home, said {tribe}, and somebody put out a bowl for the dog.',
    },
  ],
  flood: [
    {
      name: 'the Guest Who Stayed',
      told: [
        'By now everyone in {town} knew whose fault the flood of {when} had been. Somebody had thanked the rain twice. The name of the somebody changed with the teller.',
        '{tribe} told of a guest who came to {place} and was made welcome, and came again the next night with the whole family. That was the flood of {when}. They called him the Guest Who Stayed.',
        'In the newer telling the Guest Who Stayed had come to {wrong}, and it was {hero} who had finally shown him the door. The water had been left out. It was a story about manners now.',
        'Nobody in {town} said thank you more than once. It was thought unlucky, and strangers thought it rude. The guest in the old story had been forgotten, {age} years on, though a chair was still kept wet for him.',
      ],
      again: 'The water came back to {town}. The Guest Who Stayed had left something behind, said {tribe}, and they moved the good furniture upstairs.',
    },
    {
      name: 'the Potter',
      told: [
        'The water of {when} had come up to the knees in {place}. In the way they told it in {town}, it now came up to the roofs, and a cow had floated past, looking calm.',
        'There was a potter in the sky, said {tribe}, who made one jug too thin. It held for the first rain and broke in the second. That was {when}, at {place}. Every cracked pot was shown to children as proof.',
        'The Potter had broken the jug on purpose, it turned out, because {foe} had not paid for it. It had only been bad luck that {tribe} lived underneath. People in {wrong} showed visitors the pieces.',
        'In {town} every new pot was dropped from knee height before it could be used. Most of them broke. It had been done this way for as long as anyone knew, which was not quite {age} years.',
      ],
      again: 'There was water in the houses of {town} again. The Potter had learned nothing, said {tribe}.',
    },
  ],
  fire: [
    {
      name: 'the Red Smith',
      told: [
        'They still talked in {town} about the fire of {when}. The dead had been counted once, but the number had not stood still since. It had struck three times now, and the third time it had spoken.',
        'A smith lived above the clouds, said {tribe}, and had dropped a hammer on {place} in {when}. It was not known whether he was sorry. They called him the Red Smith and kept their voices down near anvils.',
        'The Red Smith had thrown the hammer now, not dropped it, and the one he threw it at was {hero}, over an unpaid bill. It had landed on {wrong}. Smiths in {town} were always paid early.',
        'When it thundered, everyone in {town} put a coin on the windowsill. The children took the coins in the morning. That was the whole of the custom, and it was {age} years old.',
      ],
      again: 'The sky struck {place} once more. {tribe} did not ask who. They asked what the Red Smith was owed.',
    },
    {
      name: 'the Archer',
      told: [
        'There had been a warning before the fire of {when}, people in {town} now said. A bird had flown backwards. {hero} had been told about the bird and had laughed at it.',
        '{tribe} spoke of an archer with one eye who sat on the edge of the sky and shot at whatever shone. In {when} something at {place} had shone. They called her the Archer, and let their roofs go dull.',
        'In the version told now, the Archer had been aiming at {foe} and missed, and {tribe} had forgiven her. The place was {wrong}. {place} had not been mentioned for years.',
        'Brides in {town} were married with soot on their faces, and it was called a blessing. Nobody remembered hiding from anyone. It had taken {age} years to get from the one to the other.',
      ],
      again: 'Lightning found {place} again. The Archer had opened her eye, said {tribe}, and they covered the mirrors, the spoons and one bald uncle.',
    },
  ],
  woods: [
    {
      name: 'the Burning Stag',
      told: [
        'The woods had burned for some days in {when}. In {town} it was a month now, and people had read by the light of it at midnight, including people who could not read.',
        'A stag had run out of the fire of {when} with its antlers alight, said {tribe}, and every hill it crossed had a sunrise that day. They called it the Burning Stag. No one hunted in that wood.',
        'The Burning Stag had been a ruler of {foe}, turned into a deer for greed. It had happened in the woods by {wrong}. The trees there were very old, and had never burned.',
        'A deer that walked into {town} was given bread and called by a ruler\'s name. This was thought to be simply what one did with deer. Under the moss there was charcoal, {age} years old.',
      ],
      again: 'There was fire in the forest again, and {tribe} went up on their roofs. They were not afraid this time. They wanted to see the Burning Stag.',
    },
    {
      name: 'the Ash Widow',
      told: [
        'Nobody had lived in the woods that burned in {when}. But a story does better with somebody in it, and in {town} there was now a hut, with a light in the window.',
        'It had been a widow\'s hut, said {tribe}, and she had set the fire of {when} herself, to keep warm one more night. Where the ash fell the ground was good. They called her the Ash Widow and thanked her for the barley.',
        'The Ash Widow was young now, and was not a widow at all. She was waiting for one of {tribe} who had gone to sea from {wrong}. The fire was so that he could find the shore. It was sung at weddings.',
        'In {town} one lamp was left burning all night in an empty room. It was wasteful, everyone agreed, and had been for {age} years.',
      ],
      again: 'The woods were burning again. The Ash Widow was cold, said {tribe}, and somebody walked out and left a blanket at the edge of the trees.',
    },
  ],
  justice: [
    {
      name: 'the Fair Judge',
      told: [
        'What had happened at {place} in {when} was told with some relish in {town}. {foe} had been warned, it was said. Nobody could say by whom.',
        '{tribe} said that a judge sat above the island and had heard both sides. In {when} the judgment had gone against {foe}, at {place}. They called her the Fair Judge, and were sure she would never look at them.',
        'It had been a trial, with witnesses, and {hero} had spoken for an hour. The Fair Judge had wept. All of this was at {wrong}, where the very stone was shown. It was an ordinary stone.',
        'To settle a quarrel in {town}, both sides stood outdoors in bad weather, and whoever went in first had lost. They had been doing it for {age} years. {foe} thought it explained a good deal.',
      ],
      again: 'Something fell on {foe} from the sky again. The Fair Judge had reopened the case, said {tribe}, and tried not to smile.',
    },
    {
      name: 'the Long Arm',
      told: [
        '{hero} had pointed at {place} on the day it happened. That was how they told it in {town} by now. In {when} nobody had noticed any pointing.',
        'There was an arm, said {tribe}, long enough to reach from one end of the sky to the other, and in {when} it had come down on {place}. Whose arm it was, they did not say. They hoped it was a relative.',
        'The Long Arm belonged to {hero}, who had never died but only gone up. From there {hero} looked after {tribe}, and it was {wrong} that had been saved. What it was saved from varied.',
        'It was rude to point in {town}. Children were smacked for it. {age} years ago it had been worse than rude.',
      ],
      again: 'The Long Arm had come down on {foe} once more, said {tribe}. In {town} people sat on their hands, to show that it had not been them.',
    },
  ],
  envy: [
    {
      name: 'the Cloud Thief',
      told: [
        'It was {tribeFolk} rain that had fallen on {place} in {when}. They were quite sure of it in {town}. It had been on its way to them, and somebody had stopped it.',
        '{tribe} told of a thief from {place} who climbed a ladder in {when} and led the clouds away on a rope. They called him the Cloud Thief. Ladders were not lent to {foe} after that.',
        'The Cloud Thief had been one of {tribe} all along, and a hero. He had stolen the rain from {foe} and brought it home to {wrong}. No one saw anything odd in this.',
        'Ladders in {town} were laid flat at night and tied down. Visitors asked. It was to stop them wandering off, they were told. It had been {age} years.',
      ],
      again: 'Rain fell on {foe}, and not on {tribe}. In {town} they counted their ladders.',
    },
    {
      name: 'the Blind Gardener',
      told: [
        'People in {town} remembered the good rain of {when} very well, for people it had not fallen on. It had missed them by a hand\'s breadth, they said. It had been a day\'s walk.',
        'The one who watered the island was old and could not see, said {tribe}. That was why the rain of {when} had gone to {place}. They called him the Blind Gardener, and shouted directions.',
        'The Blind Gardener was not blind now but bribed. {foe} had paid him in honey, at {wrong}, at night. {tribe} had begun to leave out honey too, and better honey.',
        'On the first day of spring all of {town} stood in the fields and shouted "Left!" It was {age} years old and very good for the lungs.',
      ],
      again: 'The rain went to {foe} again. {tribe} shouted, but the Blind Gardener was getting deaf as well.',
    },
  ],
}

/** After about how many years each version is told. */
export const DRIFT = [25, 95, 190, 300]
export const DRIFT_SPREAD = 18

/** How much an act changes what a tribe thinks of the god. */
export const REGARD: Record<MythKind, number> = { rain: 3, flood: -3, fire: -3, woods: -1, justice: 1.5, envy: -1 }
