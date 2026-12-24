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
 * quake is for everyone who felt the ground move. shore is for land that came out
 * of the sea, and sea for land that went into it. idea, faith and sickness are
 * what a stranger brought, and only the tribe that opened the door tells those.
 * silence is for a prayer that nobody answered.
 */
export type MythKind = 'rain' | 'flood' | 'fire' | 'woods' | 'justice' | 'envy' | 'quake' | 'shore' | 'sea' | 'idea' | 'faith' | 'sickness' | 'silence'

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
      again: 'Something happened to {foe} again. The Fair Judge had reopened the case, said {tribe}, and tried not to smile.',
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
  quake: [
    {
      name: 'the Sleeper',
      told: [
        'The shaking of {when} had lasted about as long as a sneeze. In {town} they now said that it had lasted all night, and that {hero} had stood up straight through the whole of it.',
        'There was somebody asleep under the island, said {tribe}, and in {when} he had turned over, near {place}. They called him the Sleeper. Nobody in {town} danced in heavy shoes after that.',
        'The Sleeper lay under {wrong} now, and was one of {tribe}, worn out from building the island for them. {foe} had woken him by shouting. The lesson was to keep your voice down.',
        'In {town} people took off their shoes before they argued. It kept the arguments short, and was thought to be good for the floors. It had been done for {age} years.',
      ],
      again: 'The ground moved again. He was only turning over, said {tribe}, and all of {town} lay down and sang a lullaby to the Sleeper, through the floor.',
    },
    {
      name: 'the Bull Below',
      told: [
        'One dog had barked before the shaking of {when}. In {town} it was all the dogs by now, and the hens, and a fish.',
        'It was a bull, said {tribe}. It lived under the hills and scratched its back on them, and in {when} it had had an itch near {place}. They called it the Bull Below, and left hay in the caves.',
        'The Bull Below had been stolen from {tribe}, in the version told now, and hidden under {wrong} by {foe}. It was only trying to get home. People felt sorry for it.',
        'Every spring the people of {town} dragged a rake over a hill where nothing was planted. They called it combing. Nobody asked what was being combed. It had been {age} years.',
      ],
      again: 'The ground shook once more near {place}. The Bull Below had its itch again, said {tribe}, and they wanted to know who had forgotten the hay.',
    },
  ],
  shore: [
    {
      name: 'the Thirsty Giant',
      told: [
        'The sea had gone back a few hundred steps at {place} in {when}. In {town} it had gone over the horizon by now, and {hero} had walked out after it and come home with a whale.',
        'Somebody had drunk it, said {tribe}. He had been walking since the start of the world, and in {when} he had knelt down by {place} and had a drink. They called him the Thirsty Giant. The two hollows were his knees.',
        'The Thirsty Giant had drunk at {wrong}, in the version told now, to win a bet for {hero}. {foe} had put salt in the water to spoil it. That was why the sea was salt, and whose fault it was.',
        'Nobody in {town} finished a cup. The last of it was poured on the ground, and a guest who forgot was stared at. It had been {age} years, and the ground was doing well out of it.',
      ],
      again: 'The sea went out once more, and new land lay there and steamed. The Thirsty Giant was back, said {tribe}, and somebody rolled out a barrel, to be friendly.',
    },
    {
      name: 'the Tidy Aunt',
      told: [
        'What the sea had left behind in {when} was mud. In {town} they now said that it had been grass from the first morning, with a cow on it.',
        'There was an aunt, said {tribe}, who could not bear to see things lying about. In {when} she had come to {place}, folded up a piece of the sea and put it away. They called her the Tidy Aunt, and swept the floor before they told it.',
        'The Tidy Aunt had come to {wrong} because {hero} had asked for more room, politely and in a clean shirt. She had looked in on {foe} as well. She had not stayed.',
        'Before the spring sowing everyone in {town} folded a blanket, put it in a chest, and took it out again. It had been {age} years, and nobody knew what it did. The blankets were beautifully flat.',
      ],
      again: 'There was land again where there had been water. The Tidy Aunt had found another corner, said {tribe}, and all of {town} washed behind the ears.',
    },
  ],
  sea: [
    {
      name: 'the Salt King',
      told: [
        'The sea had come in over a piece of land in {when}. In {town} it was nine villages and a forest by now, and on a still day you could hear the geese.',
        'There was a king down there, said {tribe}, and he had never agreed to where the shore was. In {when} he had come up near {place} to correct it. They called him the Salt King, and paid him in old spoons.',
        'The Salt King had wanted to marry, it was told now, and {hero} had said no. That was at {wrong}. He had taken the land instead, and {foe} had held the gate open for him.',
        'Once a year the oldest person in {town} stood on the beach and told the tide to stop there. About half the time it did. They had kept it up for {age} years.',
      ],
      again: 'The sea came in again. The Salt King had found another mistake in the map, said {tribe}, and this time they threw in the good spoons.',
    },
    {
      name: 'the Girl with the Bucket',
      told: [
        'It had been a calm day in {when} when the sea came in. In {town} there was a storm in it by now, and a wave as high as the hall, and {hero} swimming with a child under each arm.',
        'A girl had been sent for water, said {tribe}, and told to hurry, and in {when} she had brought all of it. They called her the Girl with the Bucket. Nobody near {place} ever told a child to hurry again.',
        'The Girl with the Bucket was one of {foe}, it now turned out, and she had been aiming. She had missed {wrong} by very little. {tribe} thought that it showed how children were brought up over there.',
        'In {town} nobody carried a bucket full. They walked twice, and said that it was better for the back. It had been {age} years, and nobody had asked the back.',
      ],
      again: 'There was sea once more where there had been land. Somebody had told the Girl with the Bucket to hurry, said {tribe}, and in {town} everyone looked at the parents.',
    },
  ],
  idea: [
    {
      name: 'the Barefoot Teacher',
      told: [
        'The stranger who came to {place} in {when} had stayed for supper. In {town} it was a year by now, and nobody had ever seen the stranger eat.',
        'Nobody was alive who had met the stranger of {when}, so {tribe} could give him a face. He had come over the sea on foot, they said, because nobody had told him that he could not. They called him the Barefoot Teacher.',
        'The Barefoot Teacher had been born in {wrong}, it now turned out. {hero} had taught him everything, and he had only gone away to check it. {foe} had thrown stones at him. That explained {foe}.',
        'Children in {town} went to their first lesson without shoes, in any weather. It was said to help with sums. There had been a better reason, {age} years ago.',
      ],
      again: 'Another stranger came to {town} with something to teach. {tribe} looked at the feet first. It was the Barefoot Teacher, they decided, in boots.',
    },
    {
      name: 'the Woman with the Sack',
      told: [
        'Everyone in {town} had a grandmother who had given the stranger of {when} a bed for the night. There must have been a great many beds.',
        'She had carried a sack, said {tribe}, with everything in it that anyone would ever know. In {when} she had put it down at {place} to rest her arm, and one thing had fallen out. They called her the Woman with the Sack.',
        '{hero} had asked the Woman with the Sack for wisdom, in the newer telling. She had been sorry to say that {foe} had sat on it. This was at {wrong}. It was mostly told when {foe} were visiting.',
        'No sack in {town} was ever quite emptied. One bean was left at the bottom for luck, and the mice had come to rely on it. That made {age} years of beans.',
      ],
      again: 'A stranger knocked in {town} once more, and knew something useful. The Woman with the Sack had come back for what she dropped, said {tribe}. They pretended not to have seen it.',
    },
  ],
  faith: [
    {
      name: 'the Lamp Bearer',
      told: [
        'The stranger had spoken to a few dozen people at {place} in {when}. By now nobody in {town} had a grandparent who had not been there. It must have been standing room only.',
        'It had been dark for a week, said {tribe}, until somebody walked into {place} in {when} with a lamp that needed no oil. They called her the Lamp Bearer. What she had said was written down, by people who had it from others.',
        'The Lamp Bearer had spoken at {wrong}, it now turned out, and mostly against {foe}. Her lamp was on show there. It needed oil.',
        'At midwinter everyone in {town} blew at a lamp, one after the other, and nobody was allowed to laugh. That was what was left of a whole faith. It was {age} years old.',
      ],
      again: 'A new stranger came to {town} and spoke about the sky. {tribe} looked for the lamp. There was none, but it was the middle of the day, and the Lamp Bearer had always been careful with oil.',
    },
    {
      name: 'the Man Who Listened',
      told: [
        'People in {town} could still repeat what the stranger had said in {when}, word for word. No two of them had the same words, and there had been some shouting about it.',
        'He had not preached at all, said {tribe}. He had sat down at {place} in {when} and said nothing until people heard themselves. They called him the Man Who Listened, and carved him with very large ears.',
        'By now it was {hero} who had done the talking, for nine days, and the Man Who Listened had agreed with all of it. That was at {wrong}. {foe} had been there too, but asleep.',
        'When a child was named in {town}, everyone held their breath until it cried. Now and then an uncle fainted. They were being quiet for somebody, it was thought. It had been {age} years.',
      ],
      again: 'Another stranger came to {town} and had a good deal to say. The Man Who Listened had finally thought of an answer, said {tribe}, and they brought out chairs.',
    },
  ],
  sickness: [
    {
      name: 'the Grey Walker',
      told: [
        'It was agreed in {town} that the stranger of {when} had looked ill. The people who had opened the door had not mentioned it at the time, and could not be asked.',
        'There was a walker in grey, said {tribe}, who went from door to door and counted the people behind it. In {when} the counting had come to {place}. They called him the Grey Walker, and never told anyone how many children they had.',
        'The Grey Walker had played dice with {hero}, in the version told now, and lost, and had to leave {tribe} alone for ever. The dice were kept at {wrong}. They had only sixes on them, which was put down to {foe}.',
        'If you asked in {town} how many lived in a house, they said "enough". It made the tithe hard to collect. That was not how it had begun, {age} years ago, but it was why it had lasted.',
      ],
      again: 'A stranger came to {town}, and then the coughing did. The Grey Walker had lost count, said {tribe}, and was starting again from one.',
    },
    {
      name: 'the Cold Bride',
      told: [
        'The stranger of {when} had shaken one hand at {place}. In {town} it was every hand by now, and it had been like holding a fish.',
        'She had been a bride, said {tribe}, left standing at some other door, and in {when} she had tried the doors of {place} instead. They called her the Cold Bride. Whoever she danced with went home with her.',
        'The Cold Bride had been promised to a ruler of {foe}, who hid in a barrel. She had only stopped at {wrong} to ask the way. {tribe} had been polite to her, and that was why there were any of them left.',
        'At every wedding in {town} one chair stood empty with a blanket over it. Guests were told that it was for the coats. It had not been for the coats, {age} years ago.',
      ],
      again: 'There was sickness in {town} again, and again somebody had let it in. {tribe} put a ring on the doorstep, in the hope that the Cold Bride would take it and stop looking.',
    },
  ],
  silence: [
    {
      name: 'the Deaf Uncle',
      told: [
        'Nobody had answered {town} in {when}, and what they had asked for got bigger every time it was told. By now they had asked on their knees, in snow, for nine days.',
        'There was an uncle up there, said {tribe}, who was fond of everybody and could not hear a word. The people of {place} had shouted at him until {when}. They called him the Deaf Uncle, and forgave him, more or less.',
        '{foe} had got to the Deaf Uncle first, it now turned out, and had shouted into the good ear. {hero} had walked to {wrong} to try the other one. That was why people there spoke so loudly.',
        'In {town} every prayer was said twice, the second time much louder and with gestures. Visitors took it for a quarrel. It had been {age} years, and nobody had turned round yet.',
      ],
      again: '{town} had asked again, and again there was nothing. The Deaf Uncle was nodding and smiling, said {tribe}, as he always did.',
    },
    {
      name: 'the Woman at the Window',
      told: [
        'Everyone in {town} knew that nobody had answered in {when}. Some of them now said that they had seen a curtain move.',
        'Somebody had been at home, said {tribe}. The people of {place} had knocked and knocked, and in {when} they had gone away, and she had stood there and watched them go. They called her the Woman at the Window, and waved at her, rather stiffly.',
        'The Woman at the Window had only been shy, in the version they told now. {hero} had talked to her for a whole night at {wrong}, through the glass, and she had been about to open when {foe} laughed.',
        'No house in {town} had a window on the side that faced the hill. People said that it was because of the wind. The wind had come from the other side for {age} years.',
      ],
      again: 'Nobody answered in {town} this time either. The Woman at the Window had drawn the curtains, said {tribe}, and they left her a note.',
    },
  ],
}

/** After about how many years each version is told. */
export const DRIFT = [25, 95, 190, 300]
export const DRIFT_SPREAD = 18

/** How much an act changes what a tribe thinks of the god. */
export const REGARD: Record<MythKind, number> = { rain: 3, flood: -3, fire: -3, woods: -1, justice: 1.5, envy: -1, quake: -3, shore: 2, sea: -3, idea: 2, faith: 4, sickness: -2, silence: -0.8 }
