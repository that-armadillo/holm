import { MYTHS } from './myths.ts'
import { prayerText } from './prayers.ts'

/**
 * Everything the chronicle can say, and how hard each event hits.
 *
 * `text` is grouped by what caused the event. The renderer looks for the
 * event's own key first ("burned", "repelled"), then the type of its first
 * cause ("famine", "raid"), then "any". Events with no cause on the island
 * (weather, old age) use "none", which must say why in its own words.
 *
 * Placeholders: {town} where it happened, {tribe} who did it, {foe} the other
 * tribe, {tribeFolk} and {foeFolk} the same without "the", {ruler} the
 * tribe's ruler, {cause} the first cause with its year, plus anything the rule
 * passes in `vars`. {what} is the cause without its year, for sentences that
 * already say how long ago it was. {title} is "a jarl" or "a consul". {after} is "nine years after the famine",
 * {since} is just the nine, and {memory} is how someone would still feel about it.
 *
 * A vivid line is told once per world. After that "plain" is used, or
 * "<key>:plain" for events with their own key, and these may repeat.
 *
 * To add an event: add an entry here, then a rule in src/sim/rules.ts.
 */
export interface EventDef {
  /**
   * Noun phrase used when a later event looks back at this one. The part in
   * [brackets] is dropped when both happened in the same town.
   */
  ref: string
  /** 1 is background (shown only if it led somewhere), 3 always matters. */
  weight: 1 | 2 | 3
  /** Added to the ledgers that drive later events. See `record` in world.ts. */
  effects?: {
    /** Anger of the town against its own ruler. */
    unrest?: number
    /** Same, for every town of the tribe. */
    unrestAll?: number
    /** The tribe's confidence. Builds wonders. */
    pride?: number
    /** What {foe} now holds against {tribe}. */
    grudge?: number
    /** Both tribes tire of war. */
    weariness?: number
  }
  /** Chapter title, if this event is big enough to name an age. */
  chapter?: string
  text: Record<string, string[]>
}

/** Each version of each myth, by its own key: "rain02" is the second version of the first figure. */
const mythText = (): Record<string, string[]> => {
  const text: Record<string, string[]> = {}
  for (const [kind, figures] of Object.entries(MYTHS)) {
    figures.forEach(({ told, again }, i) => {
      told.forEach((words, version) => (text[`${kind}${i}${version + 1}`] = [words]))
      text[`${kind}${i}again`] = [again]
    })
  }
  return text
}

const defs = {
  landing: {
    ref: 'the landing[ at {town}]',
    weight: 3,
    effects: { pride: 1 },
    text: {
      none: [
        '{tribe}, {temperament}, came ashore at {town}. They {origin}. {ruler} was first out of the boat, and so {ruler} was in charge.',
        'On the far side of the island, the boats of {tribe} grounded at {town}. These were a people {temperament}. They {origin}. They chose {ruler} to lead them, mostly for being awake.',
      ],
    },
  },
  meeting: {
    ref: 'the first meeting',
    weight: 3,
    text: {
      friendly: [
        '{walker} of {town} followed a column of smoke for four days, expecting a fire, and found {foeTown}. Neither side had known the island was shared. {foe} offered soup. {walker} stayed a week and came home with a spoon as proof.',
        'A child of {foeTown} and a child of {town} were found playing on the same beach, each having assumed the other was new. That was how {tribe} and {foe} learned of each other. The parents were more careful, but there was singing in the end.',
        '{tribe} had thought themselves alone. Then {walker} of {town} met a fisher from {foeTown} at the same rock. They had no words in common, so they compared fish. It went well.',
      ],
      hostile: [
        '{walker} of {town} found snares on the hill that nobody in {town} had set. {walker} took the hares. Two days later {foe} came from {foeTown} to ask about them, and that was how the two peoples met.',
        '{tribe} had thought themselves alone, until {walker} of {town} came over a ridge and saw {foeTown}. Both sides reached for something heavy. A dog was killed. {foe} had been fond of the dog.',
        'A boat from {foeTown} came ashore near {town}, and {walker}, taking the crew for ghosts, threw stones until they left. {foe} had only wanted water. They remembered the welcome.',
      ],
      friendlyOversea: [
        '{walker} of {town} rowed after a runaway net, all the way to the next island, and found {foeTown} on it. {foe} had already hung up the net to dry. They gave it back mended, and that was how {tribe} learned that they had neighbours.',
        '{tribe} had always taken the lights across the water for low stars. Then {walker} of {town} sailed over to look at one, and it was a kitchen in {foeTown}. There was enough for one more.',
      ],
      hostileOversea: [
        '{walker} of {town} sailed to the next island for eggs and came back without the eggs, the oars or one boot. {foe} lived there, in {foeTown}, and had been keeping count of the eggs.',
        'A boat from {foeTown} drifted into the bay of {town} with nobody in it, so {walker} kept it. Three days later {foe} came to fetch it, in another boat, with sticks. That was how the two peoples met.',
      ],
    },
  },
  settle: {
    ref: 'the founding[ of {town}]',
    weight: 2,
    effects: { pride: 0.5 },
    text: {
      smite: ['{founder} would not sleep another night in {from} after {cause}. A third of the town felt the same. They founded {town}, and kept the roofs low.'],
      quake: ['{founder} said that the ground in {from} could not be trusted after {cause}, and went to find some that could. {town} was founded on rock, and everyone jumped on it first.'],
      eruption: ['After {cause} it took {founder} a week to find the house again. {founder} left it there, walked away from {from} until the sky was the right colour, and founded {town}.'],
      ebb: [
        '{cause} had left good black mud behind, and nobody owned it yet. {founder} got there first, from {from}, with a spade and forty friends. That was {town}.',
        'People in {from} had watched the new land dry since {cause}. {founder} tested it by jumping, and did not sink. {town} was founded on the spot.',
      ],
      surge: ['{founder} had watched the water come up the path in {cause}, and left {from} without waiting to see it go down. {town} was founded after a long talk about how high was high enough.'],
      plain: [
        '{after}, {founder} led settlers out of {from} and founded {town}.',
        '{town} was founded by {founder} and some forty others from {from}.',
        'Smoke went up from a new hearth. It was {founder}, from {from}, and the place was called {town}.',
        '{founder} left {from} with a cart, a cow and a list. The last thing on the list was a name, and it was {town}.',
        'The young ones of {from} went with {founder} and built {town}. Their mothers walked with them half the way.',
        'Where {founder} from {from} put down the pot, there was {town}. It was a heavy pot.',
      ],
      oversea: [
        '{founder} had looked at the same island across the water every morning in {from}, and one morning took a boat, two goats and some cousins. They called it {town}. From there one could see {from}, and wave.',
        'It was a short crossing, but nobody from {from} had ever stayed the night over there. {founder} did, and found it quiet. By autumn there were forty people in {town}, and it was not.',
        '{founder} was blown off course on the way home to {from}, landed on the wrong island and could not see what was wrong with it. {town} was founded on that beach.',
        'A pig swam from {from} to the next island and grew fat there. {founder} followed it with forty people, and they founded {town}. The pig was made welcome, and then it was dinner.',
      ],
      'oversea:plain': [
        '{founder} sailed from {from} with some forty others and founded {town} on another shore.',
        'Boats from {from} landed across the water, and {founder} founded {town}.',
      ],
      'ruins:plain': [
        '{founder} of {from} settled the ruins of {oldtown}, empty since {cause}.',
      ],
      famine: [
        '{founder} led the hungry out of {from} and stopped where the soil was dark. They called it {town}. Nobody who had lived through {cause} wanted to be far from a field again.',
        'After {cause}, {from} could not feed everyone and said so. Those who drew the short straws founded {town}.',
      ],
      rain: ['With the barns still full from {cause}, {from} could spare the seed, the oxen and, frankly, {founder}. {town} was founded that spring.'],
      boom: [
        'Fat years make crowded houses. Because of {cause}, {from} had more children than beds, and {founder} took the younger ones to found {town}.',
        '{from} had grown rich and loud since {cause}. {founder} wanted quiet, walked until there was some, and founded {town}.',
      ],
      flood: ['{founder} had lost a house to {cause} and would not build on that bank again. {town} was founded on better ground.'],
      plague: ['Some would not go back into the houses after {cause}. {founder} led them away from {from}, and they founded {town} where nobody had died yet.'],
      raid: ['{founder} had watched {cause} and wanted a place with a view of whoever was coming. That place was {town}.'],
      peace: ['With {cause} still holding, it was safe to live out of earshot. {founder} left {from} and founded {town}.'],
      ruler: [
        '{founder} had expected to rule after {cause}, and did not. {founder} left {from} with forty followers and founded {town} instead.',
        'After {cause} the lands were divided, and {founder} got the part nobody had seen yet. It turned out to be good. {founder} called it {town}.',
      ],
      depose: ['After {cause}, not everyone could look their neighbours in the eye. {founder} took the ones who could not and founded {town}.'],
      ruins: [
        'People from {from} came upon the place where {oldtown} had stood, silent since {cause}. The hearthstones were still there. {founder} lit the first fire, and they used the old name.',
        '{founder} of {from} cleared the brambles from {oldtown}, empty since {cause}, and found the wells still sweet. It was {town} again.',
      ],
      any: [
        '{from} had filled its valley. {founder} walked a few days on and founded {town}. It had taken {since} years since {what}.',
        '{founder} left {from} with two cows and a grievance about hedges, and founded {town}. In the {since} years since {what}, all the good plots had been taken.',
        '{founder} lost a bet in {from} and had to spend a winter alone on the far side of the hills. In spring {founder} refused to come back. Others followed, and that was {town}.',
        'Two families in {from} had not spoken since {what}, and nobody could say why. One of them finally moved. {founder} led them, and they named the new place {town}.',
        '{founder} followed a strayed ewe for two days and found it standing in the best grass on the island. {town} was founded around it. {from} had been filling up for {since} years, and was glad of the room.',
      ],
    },
  },
  boom: {
    ref: 'the fat years[ at {town}]',
    weight: 1,
    effects: { pride: 2 },
    text: {
      plain: [
        '{town} had {years} fat years.',
        'For {years} years the barns of {town} would not close.',
        '{town} was lucky for {years} years, and called it skill.',
      ],
      none: ['Mild winters and rain at the right hour: for {years} years {town} could do no wrong. {tribe} began to think this was their own doing.'],
      flood: ['The river had left black silt on every field in {cause}. {town} now grew barley taller than its children, {years} years running.'],
      wildfire: ['Ash is good for barley. Where the woods had stood before {cause}, {town} ploughed, and had {years} fat years. Nobody liked to say so aloud.'],
      eruption: ['Nothing had grown in the ash of {cause}, and then everything did. {town} had {years} fat years. The mountain was thanked, from some way off.'],
      peace: ['Because of {cause}, nobody trampled the fields. {town} had {years} fat years, and {tribe} got used to them.'],
      any: ['{town} had {years} fat years, and {tribe} got used to them.'],
    },
  },
  drought: {
    ref: 'the drought',
    weight: 1,
    chapter: 'The Dry Years',
    text: {
      plain: [
        'The rains failed again, for {years} years.',
        '{years} years of drought began.',
        'It stopped raining, and for {years} years it did not start.',
        '{years} dry years came, one behind the other.',
      ],
      none: [
        'The wind sat in the east and would not move. It brought no rain for {years} summers.',
        'The swallows left in June. {years} dry years followed.',
        'The sky was blue for so long that people came to hate the colour. It lasted {years} years.',
        'The snow failed on the high ground, so the streams failed too. The drought lasted {years} years.',
        'A dry spring, then a dry year, then {years} of them. Wells that had never been measured were measured daily.',
      ],
      wonder: ['The hills had been stripped of timber for {work}, and the clouds no longer stopped there. The rains failed for {years} years.'],
    },
  },
  famine: {
    ref: 'the famine[ at {town}]',
    weight: 2,
    effects: { unrest: 3, pride: -1 },
    chapter: 'The Hunger at {town}',
    text: {
      plain: [
        'Because of {cause}, {dead} starved in {places}.',
        '{cause} brought famine to {places}. {dead} died.',
        '{dead} died of hunger in {places} after {cause}.',
        'There was no bread in {places} after {cause}. {dead} people did not see the spring.',
        'In {places} they counted the sacks, then the people, then the sacks again. It was {cause} that had done it. {dead} starved.',
        '{cause} came to the table in {places} and stayed all winter. {dead} died.',
      ],
      drought: [
        '{cause} emptied the barns. In {places} they ate the seed corn, and {dead} people died.',
        'Famine in {places}, because of {cause}. {dead} died. The old went without so that the young need not, and then the young went without.',
        'They boiled harness leather in {places} because of {cause}. {dead} died, and no dog was seen for years.',
        '{places} went hungry after {cause}. People were polite about it until midwinter. {dead} died.',
        'After {cause} the mothers of {places} gave out the grain by the spoon. {dead} died all the same, and the spoons were kept.',
        'The third bad harvest is the one that kills. After {cause}, {dead} were buried in {places}.',
        'In {places} they put stones in the soup because of {cause}, so that there was something to stir. {dead} died before the next harvest.',
        'Because of {cause} a turnip was stolen in {places}, and there was a trial. The judge had stolen one too. {dead} died that winter.',
        '{cause} had left {places} with one cow. She was given a name, and then a guard, and then an apology. {dead} died.',
      ],
      raid: [
        'The grain had gone up in smoke in {cause}. That winter {places} starved, and {dead} died of a fire already out.',
        'What the raiders had not carried off they had burned. Because of {cause}, {dead} people starved in {places}.',
      ],
      flood: ['The barns had stood in water since {cause}, and the grain sprouted in the sacks. {dead} starved in {places}.'],
      smite: ['The winter stores had burned with everything else. Because of {cause}, {dead} people starved in {places}. Some of them had thanked the sky for missing them.'],
      quake: ['The barns of {places} had folded up like hats in {cause}. What was under them could not be dug out before the frost. {dead} starved.'],
      surge: ['Barley does not grow in salt. After {cause} there was not enough dry field left around {places}, and {dead} starved. There was fish, but there had always been fish, and it had never been enough.'],
      eruption: ['The ash of {cause} lay knee-deep on the barley. In {places} they swept the fields with brooms. {dead} starved before anything green came through.'],
      river: ['The fields of {places} had been planted beside a river, and since {cause} there was no river. {dead} starved, within sight of the stones it used to run over.'],
      migrate: ['{town} had opened its doors after {cause}, and there was not enough for guests and family both. {dead} died.'],
      boom: ['The good years ended, as they do. {town} had fed itself on {cause} and built houses to match. Now {dead} starved.'],
      any: ['{town} had been growing ever since {cause}, and its fields had not. One poor harvest was enough. {dead} died.'],
    },
  },
  plague: {
    ref: '{plague}[ at {town}]',
    weight: 2,
    effects: { unrest: 2, pride: -1, weariness: 1.5 },
    chapter: 'The Years of {plague}',
    text: {
      none: [
        'A ship with no one alive on board drifted ashore at {town}. They buried the crew and kept the blankets. {plague} took {dead} in {places}.',
        'A pedlar came to {town} with needles, ribbons and a cough. The pedlar left. {plague} stayed, and {dead} died in {places}.',
        'The well at {town} had tasted strange since spring. By autumn {plague} was in {places}, and {dead} were dead.',
        'Rats came down from the hills in daylight, and everyone in {town} agreed that it meant something. It meant {plague}. {dead} died in {places}.',
      ],
      'none:plain': [
        '{plague} came to {places} out of nowhere that anyone could name. {dead} died.',
      ],
      raid: ['Nobody had buried the dead properly after {cause}. {plague} came up out of the ditch, and {dead} died in {places}.'],
      repelled: ['{town} had won, and left the enemy lying where they fell. {plague} followed {cause}. {dead} died in {places}, more than the battle had killed.'],
      conquest: ['An army is a good way to move a fever. {plague} came with {cause}, and killed {dead} in {places} without asking whose side they were on.'],
      flood: ['The water had gone down, but the wells were never right after {cause}. {plague} took {dead} in {places}.'],
      stranger: [
        'It began in the house where the stranger had slept. Then it was the house next door. After {cause}, {plague} took {dead} in {places}.',
        'The stranger had been cheerful and rather pale. After {cause}, {plague} was in {places}, and {dead} died. The blanket was burned, much too late.',
      ],
      quake: ['The wells ran brown after {cause}, and people drank from them because there was nothing else. {plague} took {dead} in {places}.'],
      eruption: ['Everyone in {places} had been coughing since {cause}, so nobody noticed when it turned into {plague}. {dead} died.'],
      surge: ['The sea had got into the wells in {cause}. People drank what they could find instead, and {plague} took {dead} in {places}.'],
      plain: [
        '{plague} came to {places} and took {dead}. People traced it to {cause}.',
        '{dead} died of {plague} in {places}. It began with {cause}.',
      ],
      trade: [
        '{plague} came to {town} in a bale of {foeFolk} wool, by the road opened with {cause}. {dead} died in {places}. {tribe} drew the obvious conclusion about {foe}.',
        'Trade carries more than goods. {plague} followed the carts, thanks to {cause}, and killed {dead} in {places}. People said {foe} had known.',
      ],
      famine: [
        'Hunger opens the door and sickness walks in. {town} was still thin from {cause} when {plague} arrived. {dead} died in {places}.',
        '{plague} found {town} weakened by {cause}. {dead} died in {places}. There was no one strong enough to dig, so they used the root cellars.',
      ],
      migrate: ['{cause} had put nine sleepers in every room. By autumn {plague} had moved in as well, and {dead} were dead in {places}.'],
      any: ['{town} had been getting more crowded and less clean since {cause}. {plague} took {dead} in {places}.'],
    },
  },
  flood: {
    ref: 'the flood[ at {town}]',
    weight: 1,
    effects: { unrest: 1 },
    text: {
      plain: [
        'The river flooded {town} and drowned {dead}.',
        '{town} was flooded. {dead} died.',
      ],
      rain: [
        'The ground at {town} could not drink any more. The water came up through the floors first, then through the doors. {dead} drowned in {cause}.',
        '{cause} filled {town} like a bowl. {dead} drowned, some of them still holding the cups they had put out to catch it.',
      ],
      wildfire: ['Nothing had grown back on the slopes since {cause}, and nothing held the rain. The hillside came through {town} at night, black with old ash, and took {dead} people.'],
      eruption: ['The slopes had been bare since {cause}, and one wet night all of the ash came down at once. It went through {town} like porridge, and took {dead} people.'],
      wonder: [
        'With the slopes above it felled for {work}, nothing held the rain. The river came through {town} at night and took {dead} people and the lower street.',
      ],
      none: [
        'Snow lay late and melted in a week. The river came through {town} and took {dead} people, along with every bridge.',
        'Eleven days of rain, and then the river moved. It went through the middle of {town}. {dead} drowned.',
      ],
    },
  },
  migrate: {
    ref: 'the coming of the {from} people[ to {town}]',
    weight: 1,
    effects: { unrest: 1 },
    text: {
      plain: [
        '{number} people left {from} for {town} because of {cause}.',
      ],
      'welcome:plain': [
        '{foe} let {number} people from {from} settle in {town} after {cause}.',
      ],
      oversea: ['{number} people left {from} because of {cause}, and crossed to {town} in anything that floated. {town} took them in, and burned the worst of the boats for warmth.'],
      'oversea:plain': ['{number} people sailed from {from} to {town} because of {cause}.'],
      welcomeOversea: ['After {cause}, {number} people rowed from {from} to {town}, though it belonged to {foe}, and waited in the boats to see what would happen. {foe} brought blankets. It was remembered to their credit.'],
      'welcomeOversea:plain': ['{foe} let {number} people from {from} come ashore in {town} after {cause}.'],
      welcome: ['{number} people left {from} because of {cause}, and walked to {town}, though it belonged to {foe}. {foe} let them in. It was remembered to their credit.'],
      any: [
        '{number} people left {from} because of {cause}. {town} took them in and complained about it.',
        'After {cause}, {number} walked from {from} to {town} with their doors on their backs. Timber was dear.',
      ],
    },
  },
  abandon: {
    ref: 'the emptying[ of {town}]',
    weight: 3,
    effects: { pride: -2 },
    text: {
      plain: [
        '{town} was abandoned after {age} years because of {cause}. The last {number} went to {to}.',
      ],
      razed: ['{tribe} left nothing standing in {town}. It was settled business from {cause}, they said. Those who got away did not go back.'],
      quake: [
        'There was nothing left of {town} to repair after {cause}. The {number} who had dug themselves out walked to {to}. One of them had saved a door key, and kept it.',
        '{town} had stood for {age} years, and fell in the time it takes to drop a cup. After {cause}, {number} people came to {to} with dust in their hair and asked to sit outdoors.',
      ],
      surge: [
        'What could still be seen of {town} after {cause} was mostly chimneys. The {number} who had got out in time came to {to}, and for years they complained about how dry it was.',
        '{town} had stood beside the sea for {age} years, and now it stood under it. After {cause}, {number} people arrived in {to} on whatever floated. One family came on a door.',
      ],
      any: [
        'By the end there were {number} people in {town}. They put out their fires and left for {to}. {cause} had finished the place, and everyone but these had admitted it sooner.',
        '{town} was given up, {age} years after it was founded. There had been too few hands since {cause}. The last {number} carried the door of the hall to {to} and hung it there.',
      ],
    },
  },
  dispute: {
    ref: 'the quarrel over {matter}',
    weight: 2,
    effects: { grudge: 3 },
    chapter: 'The Quarrel over {matter}',
    text: {
      meeting: [
        '{tribe} and {foe} had been uneasy ever since {what}. {after}, {town} and {foeTown} fell out over {matter}, which at least gave them something to be uneasy about. {tribe} got it.',
      ],
      boom: [
        'Because of {cause} there were more cattle than grass, and the cattle did not know where the border was. {town} and {foeTown} quarrelled over {matter}. {tribe} kept it.',
      ],
      peace: [
        '{cause} had settled everything except {matter}. {town} and {foeTown} both remembered being promised it. {tribe} took it.',
      ],
      dispute: [
        '{town} and {foeTown} had hardly finished with {what} when they started on {matter}. {tribe} won this one. {foe} had begun to keep a list.',
        'Someone from {foeTown} made a joke about {what}. Someone from {town} replied by taking {matter}. {foe} did not find it funny.',
      ],
      plain: [
        '{town} and {foeTown} quarrelled over {matter}. {tribe} got the better of it. It was {after}.',
        'The quarrel this time was over {matter}. {town} won it, {foeTown} lost it, and {foe} did not forget.',
        '{foeTown} said that {matter} had always been theirs. {town} said the same, louder, and {tribe} kept it.',
        'Somebody moved a stone in the night, and by noon {town} and {foeTown} were shouting about {matter}. {foe} lost it.',
        'It was {matter} that {tribe} and {foe} fell out over now. {town} had more cousins to bring, and won.',
      ],
      ebb: [
        'There was new land since {cause}, so there had to be a quarrel about whose it was. {town} and {foeTown} began with the land and ended up with {matter}. {tribe} got it.',
      ],
      drought: [
        '{town} and {foeTown} had always shared {matter}. Because of {cause} there was no longer enough to share. {tribe} took it all and posted a guard.',
      ],
      settle: [
        '{tribe} and {foe} had left each other alone until {cause} put their goats on the same hill. Now {town} and {foeTown} both claimed {matter}. A herder of {foe} lost a hand over it.',
        'Since {cause}, {town} and {foeTown} could see each other\'s smoke. They fell out over {matter}. {tribe} got it. {foe} counted the days.',
      ],
      any: [
        '{town} and {foeTown} fell out over {matter}. It went back to {cause}, or so {tribe} argued while moving the markers at night.',
      ],
    },
  },
  trade: {
    ref: 'the pact between {town} and {foeTown}',
    weight: 2,
    effects: { pride: 0.5 },
    text: {
      plain: [
        '{after}, {town} and {foeTown} opened a road and began to trade.',
        '{tribe} and {foe} made a pact, and carts went between {town} and {foeTown}. It was {after}.',
        '{town} had wool and {foeTown} had salt, and {after} somebody finally said so aloud. {tribe} and {foe} made a pact.',
        'It was {after}. {town} and {foeTown} began to trade, and to complain about each other\'s weights.',
      ],
      famine: [
        '{town} was hungry after {cause}, and {foeTown} had grain. {ruler} went in person to ask. {foe} said yes, and wrote down how much.',
      ],
      oversea: [
        'A boat from {town} went to {foeTown} with one barrel of apples, to see what would happen. It came back with salt, and with {foeFolk} children waving at it. {tribe} and {foe} made a pact. It was {after}.',
      ],
      'oversea:plain': ['{tribe} and {foe} made a pact, and boats went between {town} and {foeTown}. It was {after}.'],
      ebb: ['After {cause} everyone came to look, and people from {town} and {foeTown} met while looking. {tribe} and {foe} made a pact that summer. The carts had to go around the crabs.'],
      boom: ['{town} had more than it could eat after {cause}. {tribe} carted the rest to {foeTown} and came home with iron, salt and new swear words.'],
      peace: ['{cause} had lasted long enough to be believed. {town} and {foeTown} opened a road between them and charged each other for using it.'],
      any: [
        'A trader from {town} got lost, was fed in {foeTown}, and went back the next year on purpose. {tribe} and {foe} made a pact. It was {after}, and there had never been a road that way.',
      ],
    },
  },
  debt: {
    ref: 'the unpaid grain[ of {town}]',
    weight: 2,
    effects: { grudge: 3.5 },
    chapter: 'The Unpaid Grain',
    text: {
      plain: [
        '{foe} asked {town} to pay what it had owed since {cause}. {ruler} refused.',
      ],
      famine: [
        '{foe} had lent {tribe} grain after {cause}, and now asked for it back. {ruler} remembered it as a gift.',
      ],
      any: [
        '{foe} brought their tally sticks to {town}. By their count {tribe} had been in debt ever since {cause}. {ruler} burned the sticks to warm the guests.',
      ],
    },
  },
  feud: {
    ref: 'the war begun over {over}',
    weight: 3,
    effects: { unrestAll: 0.3 },
    chapter: 'The War over {over}',
    text: {
      smite: ['Someone had to be to blame for {cause}, and the sky was out of reach. {ruler} said that {foe} had called it down, and led {tribe} to war.'],
      river: ['{tribe} had lost a river, and {foe} were washing their feet in it. {ruler} said that {cause} was theft, whoever had done it, and went to war to get the water back.'],
      plain: [
        '{ruler} led {tribe} to war against {foe}. The reason was {cause}.',
        'There was war again. {tribe} began it, under {ruler}, because of {cause}.',
        '{ruler} had a speech ready about {cause}. {tribe} did not wait for the end of it. It was war with {foe}.',
        '{cause} had gone unanswered for long enough, said {ruler}, and {tribe} took the spears down from the walls. {foe} had already done the same.',
        'The messenger that {ruler} sent to {foe} only had to remember one word. The reason for it was {cause}.',
      ],
      dispute: ['{ruler} called up every {tribeFolk} who could carry a spear. The reason given was {cause}, which had not improved with keeping. It was war with {foe}.'],
      conquest: ['{tribe} had set a place at every feast for {cause}, and left it empty. Now {ruler} declared war on {foe} to fill it.'],
      raid: ['{tribe} had not forgotten {cause}. {ruler} read out the names of the dead, all of them, and by the end it was war with {foe}.'],
      debt: ['{ruler} said that a debt could be collected in more than one way. Because of {cause}, {tribe} went to war with {foe}.'],
      plague: ['{tribe} still blamed {foe} for {cause}. {ruler} did not need proof, only spears, and there were enough of those.'],
      wonderlost: ['There was a bare patch of ground where {tribe} still took off their hats. {ruler} pointed at it and declared war on {foe} for {cause}.'],
      any: [
        '{ruler} had the drums brought out for {cause}. Nobody had thought {ruler} would really use them. {tribe} marched on {foe}.',
        'Because of {cause}, {ruler} led {tribe} to war against {foe}.', '{ruler} of {tribe} declared war on {foe}. Ask anyone why and they said the same thing: {cause}.',
        'Somebody at a feast raised a cup to {cause}, and the room went quiet. {ruler} stood up. When everyone sat down again, {tribe} were at war with {foe}.',
        '{ruler} of {tribe} could not sleep for thinking of {cause}, and saw no reason why {foe} should. The war began before breakfast.',
      ],
    },
  },
  raid: {
    ref: 'the raid[ on {town}]',
    weight: 2,
    effects: { unrest: 1.5, pride: 1, grudge: 2.5, weariness: 1 },
    text: {
      plain: [
        '{captain} of {from} raided {town} for {cause}. {dead} died.',
        '{tribe} raided {town}. {dead} died. It was for {cause}.',
        '{town} was raided again, by {captain} and the men and women of {from}. {dead} died. It was {after}.',
        '{captain} came to {town} with torches and left with sheep. {dead} died. {foe} knew what it was about. It was about {cause}.',
        'Smoke over {town} again. {captain} of {from} had come for {cause}, and {dead} died of it.',
        '{dead} died at {town} when {tribe} came over the fields at first light. {captain} said {cause}, as if that were a greeting.',
        'In {town} they had just finished mending the gate. {captain} of {from} broke it again, for {cause}. {dead} died.',
      ],
      'wedding:plain': [
        '{captain} of {from} burned {town} on a feast day, for {cause}. {dead} died.',
      ],
      'captive:plain': [
        '{captain} of {from} raided {town} for {cause}. {dead} died, and {foeRuler}\'s child {captive} was carried off.',
      ],
      'hungry:plain': [
        '{tribe} raided {town} for its grain, being hungry after {cause}. {dead} died.',
      ],
      hungry: [
        '{tribe} had nothing in the barns after {cause}, so they went to look in other people\'s. {captain} led the raid on {town}. They took the grain first and the silver second. {dead} died.',
      ],
      captive: [
        '{captain} of {from} came over the wall of {town} before dawn, in return for {cause}. {dead} died. They carried off {captive}, {foeRuler}\'s youngest, who had been sent there for the sea air.',
      ],
      oversea: [
        '{tribe} crossed the water by night with cloth around the oars, and set fire to {town}. {dead} died. {captain}, who led them, {memory}.',
        '{captain} of {from} landed under {town} in the fog. {dead} died on the beach. It was for {cause}, and the fishing nets were burned as well, which was felt to be petty.',
        'The boats of {tribe} came to {town} on the evening tide, like any other boats. {dead} died before anyone had counted them. {captain} said that it was an answer to {cause}.',
      ],
      'oversea:plain': [
        '{captain} sailed from {from} and raided {town} for {cause}. {dead} died.',
        'Boats came from {from} and burned {town}. {dead} died. It was {after}.',
      ],
      wedding: ['{town} was holding a wedding when {captain} came from {from} with torches. {dead} died. {tribe} said it was for {cause}. {foe} said there had been children there.'],
      any: [
        '{captain} of {from} burned the barns of {town} and killed {dead}. It was for {cause}, and they shouted it, so that nobody would be confused.',
        '{tribe} crossed the hills by night and set fire to {town}. {dead} died. {captain}, who led them, {memory}.',
        '{captain} led {tribe} against {town} and took the cattle, the bell and the good rope. {dead} died trying to keep them. {cause} was not mentioned until afterwards, but everyone knew.',
        '{town} was burned on a windless night, so the smoke stood over it for days like a finger. {dead} died. {captain} of {from} had sworn to do it since {cause}.',
        '{captain} brought {tribe} to {town} in the rain, so that the fires had to be lit three times. {dead} died while they were at it. All of it was for {cause}.',
        'The dogs of {town} had been bribed with sausage. {captain} of {from} had thought of everything, except what to say to the people who were awake. {dead} died. It was for {cause}.',
        '{captain} raided {town} on the longest night of the year, for {cause}. {dead} died. In the morning a raider was found asleep in the hay, and nobody knew what to do about it.',
        '{tribe} carried off everything in {town} that was not nailed down, and then went back for the nails. {dead} died. {captain} called it a fair price for {cause}.',
        'At harvest, when every hand was in the fields, {captain} struck {town}. {dead} died with sickles in their hands. {tribe} called it an answer to {cause}.',
      ],
    },
  },
  repelled: {
    ref: 'the defeat[ at {town}]',
    weight: 2,
    effects: { pride: -1.5, grudge: 0.8, weariness: 1.5 },
    text: {
      plain: [
        '{captain} attacked {town} for {tribe} and was beaten back, with {dead} dead.',
        '{town} held against {tribe}. {captain} lost {dead} people there.',
        '{captain} brought {tribe} to {town} and could not get in. {dead} died of trying.',
        '{town} threw {captain} back, along with a good many roof tiles. {tribe} buried {dead}.',
        'It went badly for {captain} at {town}. {dead} of {tribe} did not come home, and those who did would not discuss it.',
      ],
      'walls:plain': [
        '{captain} led {tribe} against the walls of {town} and left {dead} dead below them.',
        'The walls of {town} held against {tribe}. {dead} died, {captain} among them.',
      ],
      oversea: [
        '{captain} sailed against {town} to avenge {cause}, and had not asked anyone about the rocks. {dead} drowned within sight of the beach. {foe} pulled some of them out, and then had to decide what to do with them.',
        '{town} saw the sails of {tribe} at noon and had all afternoon to get ready. {captain} fell in the shallows, with {dead} more. {cause} was still not avenged.',
      ],
      'oversea:plain': ['{captain} landed at {town} for {tribe} and was driven back into the sea, with {dead} dead.'],
      walls: [
        '{captain} of {from} led {tribe} against {town}, and met the wall built after {wallcause}. They had brought no ladders. {dead} of them were buried in the ditch.',
      ],
      any: [
        '{tribe} marched on {town} to avenge {cause}. A goose gave them away. {captain} was killed in the gateway with {dead} others, and {foe} have kept geese ever since.',
        '{captain} led {tribe} against {town} because of {cause}, took the wrong valley in fog, and arrived tired. {dead} did not come home.',
        '{town} saw {tribe} coming and did not run. {captain} fell, with {dead} more. {cause} was still not avenged, and now there was more to avenge.',
      ],
    },
  },
  walls: {
    ref: 'the walling of {town}',
    weight: 1,
    text: {
      plain: [
        '{town} walled itself in after {cause}.',
      ],
      any: ['{town} built a wall because of {cause}. Every household gave a stone from its own hearth.', 'After {cause}, {town} dug a ditch, then put a wall behind it, then a second gate behind the first.'],
    },
  },
  conquest: {
    ref: 'the taking[ of {town}]',
    weight: 3,
    effects: { unrest: 6, pride: 4, grudge: 6, weariness: 1.5 },
    chapter: 'The Taking of {town}',
    text: {
      plain: [
        '{captain} took {town} for {tribe}, in answer to {cause}.',
        '{town} fell to {tribe}. {captain} said it was for {cause}.',
        '{captain} came for {town} and kept it. That was for {cause}, and {tribe} thought it about even.',
      ],
      any: [
        '{captain} walked into {town} with {tribe} at noon and sat down in the headman\'s chair. {cause} had been answered, {captain} said, and the town was theirs. The headman was allowed to keep the cushion.',
        '{captain} did not burn {town} this time, but stayed. The town now belonged to {tribe}, in payment for {cause}. {foe} there learned to say good morning in another language, and did not mean it.',
        '{town} opened its gates to {tribe} after a siege of {days} days. {captain} said {cause} was now paid for. Nobody in {town} had agreed the price.',
      ],
    },
  },
  peace: {
    ref: 'the peace of {town}',
    weight: 3,
    effects: { pride: 1 },
    chapter: 'The Peace of {town}',
    text: {
      'captive:plain': ['{captive}, taken as a child in {cause}, had family on both sides now, and talked {tribe} and {foe} into peace at {town}. {term}.'],
      smite: ['Both sides had seen {cause}, and neither wanted to be next. {ruler} and {foeRuler} met at {town} and made peace, looking up often. {term}.'],
      plain: [
        '{tribe} and {foe} made peace at {town} after {cause}. {term}.',
        '{length} years of war ended at {town}, {after}. {term}.',
        'Nobody had won. {tribe} and {foe} said so at {town} after {cause}, both at the same time, and that was the peace. {term}.',
      ],
      captive: [
        '{captive}, carried off as a child in {cause}, was now grown and spoke both languages. {captive} walked between the two camps at {town} and called them all idiots, twice, so that everyone would understand. {tribe} and {foe} made peace. {term}.',
        '{foe} had wept for {captive} since {cause}. Now {captive} came back at the head of an embassy, dressed like the enemy, and asked for a chair. By evening there was peace at {town}. {term}.',
        'Both armies were drawn up at {town} when {captive}, taken in {cause}, sat down in the grass between them and began to eat lunch. Nobody wanted to be first to step over {captive}, so they made peace instead. {term}.',
      ],
      quake: ['It is hard to hold a grudge and a wall at the same time. After {cause}, {ruler} and {foeRuler} met at {town}, in the open, well away from the houses, and made peace. {term}.'],
      surge: ['Both armies had got their feet wet in {cause}, and it is hard to hate anyone in wet socks. {ruler} and {foeRuler} met at {town}, on the driest hill there was, and made peace. {term}.'],
      plague: ['There were too few left to fight. After {cause}, {ruler} and {foeRuler} met at {town}, stood well apart, and made peace. {term}.'],
      eruption: ['After {cause} nobody could see the other army, and after a while nobody could remember where they had left it. {ruler} and {foeRuler} met at {town}, both of them grey from head to foot, and made peace. {term}.'],
      famine: ['Nobody can march on an empty stomach. Because of {cause}, {tribe} and {foe} made peace at {town}. {term}.'],
      ruler: [
        'The war had been the old ruler\'s. With {cause}, {ruler} was free to stop it, and did, at {town}. {term}.',
      ],
      wonderlost: ['Even {tribe} were ashamed of {cause}. {ruler} came to {town} without a sword and asked what it would cost. {term}.'],
      any: [
        'After {cause}, both sides counted who was left. {ruler} and {foeRuler} met at {town}, and the war was over. {term}.',
        'The war ended at {town}, after {length} years. {cause} had been the last of it that anyone had the heart for. {term}.',
      ],
    },
  },
  split: {
    ref: 'the breaking-away[ of {town}]',
    weight: 3,
    effects: { pride: -1.5 },
    chapter: 'Free {town}',
    text: {
      smite: ['After {cause}, {leader} told the people of {town} that the sky had cut the rope for them. {town} declared itself free of {ruler}.'],
      plain: [
        '{leader} led {town} out of {tribe} because of {cause}.',
        '{town} had had enough. {cause} was only the last of it, said {leader}, and the tithe cart went home to {capital} empty.',
        '{leader} changed the locks in {town} because of {cause}. That was how {ruler} learned that the town was free.',
      ],
      famine: ['{town} had gone hungry after {cause} while {capital} ate. {leader} stopped sending the tithe, then stopped sending excuses. {town} declared itself free of {ruler}.'],
      raid: ['Nobody had come from {capital} during {cause}. {leader} asked aloud what the tithe was for. {town} declared itself free.'],
      wonder: ['{town} had paid for {work} and been given a view of the back of it. {leader} led the town out of {tribe}.'],
      any: ['Because of {cause}, {town} would no longer answer to {ruler}. {leader} was chosen to lead it, and the road to {capital} was dug up.'],
    },
  },
  revolt: {
    ref: 'the rising[ at {town}]',
    weight: 3,
    effects: { pride: 3, grudge: 3 },
    chapter: 'The Rising at {town}',
    text: {
      plain: [
        '{town} rose under {leader} and went back to {tribe}, {age} years after {what}.',
      ],
      any: [
        '{age} years after {what}, {town} still sang the old songs, quietly. One night {leader} sang loudly. By morning the garrison was gone and {town} belonged to {tribe} again.',
        '{leader} of {town} had kept a list of insults since {cause}. On the day it was full, the town rose, the garrison ran, and {tribe} had their own back.',
      ],
    },
  },
  rejoin: {
    ref: 'the return of {town}',
    weight: 2,
    effects: { pride: 1.5 },
    text: {
      plain: [
        '{town} came back to {tribe} after {age} years, because of {cause}.',
      ],
      'defect:plain': [
        '{town}, free for {age} years, joined {tribe} instead of {foe}.',
      ],
      ruler: ['{town} had quarrelled with a ruler, and with {cause} there was no one left to quarrel with. After {age} years alone, it came back to {tribe}.'],
      famine: ['Freedom is thin soup. Because of {cause}, {town} came back to {tribe} after {age} years. {ruler} sent bread and was wise enough not to send a speech.'],
      defect: ['{town} had been free for {age} years, ever since {what}, and was tired of it. It joined {tribe}, not {foe}, who had been so sure of it that they had already painted the shields.'],
      any: ['{town} had stood alone for {age} years. Because of {cause}, standing alone looked foolish, and it came back to {tribe}.'],
    },
  },
  ruler: {
    ref: 'the death of {old}',
    weight: 1,
    text: {
      plain: [
        '{old} died. {ruler}, {relation}, now led {tribe}, {title} {trait}.',
        '{tribe} buried {old} after {reign} years and followed {ruler}, {relation}, {trait}.',
        '{old} was dead. Before the soup was cold {tribe} had chosen {ruler}, {relation}, {title} {trait}.',
        '{reign} years of {old} came to an end, and {tribe} got {ruler} instead: {relation}, {trait}.',
        'They rang for {old} at dusk and for {ruler} at dawn. {ruler} was {relation}, {title} {trait}.',
        'After {old}, {tribe} were led by {ruler}, {relation}, {trait}. The chair had to be adjusted.',
        '{old} left {tribe} to {ruler}, {relation}, with some advice, which was not taken. {ruler} was {title} {trait}.',
      ],
      'young:plain': [
        '{old} died young, of a fever. {ruler}, {relation}, now led {tribe}, {title} {trait}.',
      ],
      none: [
        '{old} died of old age, having led {tribe} for {reign} years. {ruler}, {relation}, came next, {title} {trait}.',
        'After {reign} years {old} died in bed, which surprised everyone. {tribe} passed to {ruler}, {relation}, {trait}.',
        '{old} died after ruling for {reign} years, in the middle of a sentence. {ruler}, {relation}, {title} {trait}, finished it differently.',
        '{old} asked to be carried to the shore, looked at it for an afternoon, and died. {tribe} were led by {ruler} after that: {relation}, {trait}.',
        '{old} grew old, then forgetful, then died. {ruler}, {relation}, led {tribe} now, {title} {trait}.',
        '{old} died at the table, having just won an argument. {tribe} let it stand. {ruler}, {relation}, came next, {title} {trait}.',
        'In the last winter {old} forgave everyone, one by one, and it took until March. Then {tribe} passed to {ruler}, {relation}, {trait}.',
        '{old} had led {tribe} for {reign} years and was tired of it. {ruler}, {relation}, was told to sit down in the chair and see how it felt. {old} watched for a while, and died content.',
        '{old} had ordered a gravestone early, to be sure of the spelling. It was used after {reign} years. {ruler}, {relation}, led {tribe} from then on, {title} {trait}.',
      ],
      young: [
        '{old} was thrown by a horse that had never thrown anyone. {ruler}, {relation}, led {tribe} next, {title} {trait}. The horse was kept.',
        'A scratch from a fishhook killed {old} after {reign} years. {tribe} passed to {ruler}, {relation}, {trait}.',
        '{old} went out on thin ice after a dog. The dog came back. {ruler}, {relation}, led {tribe} now, {title} {trait}.',
        '{old} was told not to eat the berries. {ruler}, {relation}, led {tribe} after that, {title} {trait}, and had the bush dug up.',
        '{old} laughed so hard at a joke that something gave way. Nobody in {tribe} ever told it again, and so it is lost. {ruler}, {relation}, was next, {title} {trait}.',
      ],
      plague: ['{cause} did not stop at the door of the hall. {old} died of it. {ruler}, {relation}, took over {tribe}, {title} {trait}.'],
      repelled: ['{old} had marched with the rest, and did not come back from {cause}. {ruler}, {relation}, now led {tribe}, {title} {trait}.'],
      smite: ['{old} had been standing in the open when it happened. After {cause} there was very little to bury. {ruler}, {relation}, took over, {title} {trait}. {ruler} stayed indoors when it rained.'],
      quake: ['{old} went back in for the good chair during {cause}. {ruler}, {relation}, now led {tribe}, {title} {trait}. The chair was not damaged.'],
      flood: ['{old} drowned in {cause}, going back for the tithe book. {ruler}, {relation}, now led {tribe}, {title} {trait}.'],
    },
  },
  depose: {
    ref: 'the casting-out of {old}',
    weight: 3,
    effects: { pride: -1 },
    chapter: 'The Fall of {old}',
    text: {
      smite: ['The sky does not strike at nothing, people said, and after {cause} they decided it had been aiming at {old}. {ruler} took the seat at {town}. {heir}, the old ruler\'s child, fled {refuge}.'],
      plain: [
        '{town} cast out {old} because of {cause} and chose {ruler}. {heir}, the old ruler\'s child, fled {refuge}.',
      ],
      famine: ['{cause} had reached every table in {town} except one, and that was {old}\'s. They put {old} in a boat without oars. {ruler} took the seat. {heir}, the old ruler\'s child, got away {refuge}.'],
      omen: ['Because of {cause}, nobody would eat at the same table as {old}. Then nobody would obey. {ruler} took the seat at {town}. {heir}, the old ruler\'s child, fled {refuge}.'],
      wonder: ['{old} had built {work}, and {town} had paid for it. They used the leftover rope. {ruler} took the seat, and {heir}, the old ruler\'s child, fled {refuge}.'],
      raid: ['{town} had asked for walls and been given speeches. After {cause} they threw {old} out and chose {ruler}. {heir}, the old ruler\'s child, fled {refuge}.'],
      any: ['{town} rose against {old} because of {cause}. {ruler} took the seat. {heir}, the old ruler\'s child, fled {refuge} and was not looked for hard enough.'],
    },
  },
  exile: {
    ref: 'the homecoming of {heir}',
    weight: 3,
    text: {
      'success:plain': [
        '{heir} came home {age} years after {what}, drove out {old}, and ruled {tribe}.',
      ],
      'failure:plain': [
        '{heir} came home {age} years after {what} to claim the seat, and was killed.',
      ],
      success: [
        '{heir} came back. It was {age} years since {what}, and {heir} had spent all of them {place}, practising what to say. In the end nobody in {town} asked for a speech. {old} left by the back door, and the old house ruled {tribe} again.',
      ],
      failure: [
        '{age} years after {what}, {heir} came home to {town} with thirty friends to claim the seat. {old} was ready for them. The thirty were hanged. {heir} was given a last meal and complained about it.',
      ],
    },
  },
  wonder: {
    ref: 'the raising of {work}',
    weight: 3,
    effects: { pride: 1, unrestAll: 1.5 },
    chapter: 'The Building of {work}',
    text: {
      smite: ['Nobody in {town} knew what the sky wanted, so after {cause} they built it something. {work} took {length} years. {tribe} watched the clouds the whole time.'],
      plain: [
        '{tribe} finished {work} at {town} after {length} years.',
      ],
      rain: ['{tribe} had not forgotten {cause}, and wanted whoever sent it to know. {work} was finished at {town} after {length} years. It has a basin on top, to catch the next one.'],
      conquest: ['{tribe} finished {work} at {town}, {length} years in the making. It was paid for with the spoils of {cause}, and the carvings leave out nothing.'],
      revolt: ['{tribe} finished {work} at {town}, {length} years in the making, to give thanks for {cause}. The names of the rebels run all the way round it.'],
      raid: ['{work} was finished at {town} after {length} years. {builder} had begun it to celebrate {cause}. {foeName} are shown on it, very small.'],
      peace: ['Hands that would have held spears held chisels, thanks to {cause}. {work} was finished at {town} after {length} years.'],
      boom: ['{tribe} had been unbearable since {cause}, and now had something to show for it. {work} was finished at {town}, after {length} years and most of the oaks.'],
      any: ['{tribe} finished {work} at {town} after {length} years. {builder} had promised it after {cause}.'],
    },
  },
  halted: {
    ref: 'the abandoning of {work}',
    weight: 2,
    effects: { pride: -2, unrest: 1 },
    text: {
      any: [
        '{builder} had promised {town} a marvel: {work}. After {length} years of work came {cause}, and the masons went home. Sheep shelter in what there is of it.',
        'Work on {work} at {town} stopped because of {cause}. It had been {length} years, and it reached roughly to the knee.',
      ],
    },
  },
  wonderlost: {
    ref: 'the ruin of {work}',
    weight: 3,
    effects: { pride: -3, grudge: 4 },
    chapter: 'The Ruin of {work}',
    text: {
      smite: ['{cause} came down on {work}. It had stood at {town} for {age} years. {tribe} searched the rubble for a reason.'],
      flood: ['{work}, {age} years old, went down in {cause}. For years afterwards the carved stones of {town} turned up in fishing nets.'],
      quake: ['{work} had stood at {town} for {age} years, and it was said that nothing could move it. {cause} moved it, mostly downwards.'],
      any: ['In {cause}, {tribe} pulled down {work}, the pride of {town} for {age} years. It took them two days. {foe} wept more for it than for the dead.'],
    },
  },
  omen: {
    ref: 'the verdict of the seers[ at {town}]',
    weight: 2,
    text: {
      'amends:plain': [
        'The seers of {town} blamed {cause} on {sin}. {ruler} made amends to {foe}.',
        '{ruler} paid {foe} for {sin}, because the seers of {town} said that it had brought {cause}.',
      ],
      'blame:plain': [
        'The seers of {town} blamed {cause} on {sin}, and people looked at {ruler}.',
      ],
      amends: [
        'The seers of {town} said that {cause} was a punishment for {sin}. {tribe} thought it over all winter. In spring {ruler} sent {foe} forty cattle and no explanation.',
        'After {cause}, the seers of {town} opened a sheep and found {sin} in it, plain as writing. {tribe} gave back what they could. {foe} took it, suspiciously.',
        '{cause} was for {sin}, said the seers of {town}, and it would come again until somebody apologised. {ruler} walked to the border barefoot and did so.',
      ],
      blame: [
        '{tribe} asked their seers why {cause} had come. The seers said {sin}. They looked at {ruler} when they said it, and so did everyone else.',
        'A seer of {town} stood up at the feast and said that {cause} was the price of {sin}. {ruler} laughed. Nobody else did.',
      ],
      nosin: [
        'Nobody in {town} could say what {cause} had been for. They searched their consciences, found nothing worth that much, and began leaving bread out at night, in case.',
      ],
    },
  },
  smite: {
    ref: 'the fire from the sky[ at {town}]',
    weight: 3,
    effects: { unrest: 2.5, pride: 4, weariness: 2 },
    chapter: 'The Fire from the Sky',
    text: {
      none: [
        'Out of a clear evening, lightning struck {town}. It hit {struck}, and burned until morning. {dead} died. There was no storm before it and none after.',
      ],
    },
  },
  wildfire: {
    ref: 'the burning of the woods[ near {town}]',
    weight: 3,
    text: {
      near: [
        'Lightning struck the woods near {town}, and struck them again, as if to be sure. They burned for {days} days. {tribe} stood on their roofs with wet blankets and watched the wind.',
        'The forest above {town} caught fire under a clear sky. It burned for {days} days. Deer walked down the middle of the street and nobody touched them.',
      ],
      'near:plain': ['Lightning burned the woods near {town} for {days} days.'],
      far: ['Far from any road, lightning set the forest alight. For {days} days there was a red line on the horizon at {town}, and people argued about what it was.'],
      'far:plain': ['Lightning burned a forest a long way from {town}.'],
    },
  },
  rain: {
    ref: 'the great rain[ at {town}]',
    weight: 3,
    effects: { pride: 1 },
    text: {
      saved: [
        'In the middle of {what}, one cloud came in from the sea against the wind and stopped over {places}. It rained for nine days there and nowhere else. The barley stood up again. People went out in it with their mouths open.',
        'Everyone had prayed to something since {what} began. So when rain fell on {places}, and only there, there was some argument about who should be thanked.',
      ],
      'saved:plain': ['Rain fell on {places} and nowhere else, in spite of {what}. The harvest was saved.'],
      gift: [
        'A soft rain fell on {places} every night for a month, and every morning was fine. Nothing had ever grown like it. Old farmers distrusted it and said so with their mouths full.',
        'It rained on {places} at exactly the right time, three years running. {tribe} began to leave a cup out for whoever was doing it.',
      ],
      'gift:plain': ['Good rain fell on {places}, and the barns were full for years.'],
      again: [
        'The people of {town} had given thanks for the rain. Now it came back, to the same fields, and did not stop. They gave thanks more quietly, and then not at all.',
      ],
      'again:plain': ['The rain came back to {town} before the ground had dried.'],
    },
  },
  quake: {
    ref: 'the earthquake[ at {town}]',
    weight: 3,
    effects: { unrest: 2, weariness: 2 },
    chapter: 'The Shaking of {town}',
    text: {
      falls: [
        'The birds went quiet first. Then the ground under {town} moved like a horse getting up, and the town came down. {dead} died in {places}.',
        'It was over before anyone had the word for it. {town} fell flat, and the dust stood over it until evening. {dead} died in {places}.',
      ],
      'falls:plain': ['The ground shook again, and {town} came down. {dead} died in {places}.'],
      stands: [
        'Every cup in {town} walked to the edge of its shelf and jumped. The walls followed. {dead} died in {places}, and the rest slept in the fields until winter made them stop.',
        'The ground shook for as long as it takes to say a prayer, and in {town} they had time to say it twice. {dead} died in {places}. No wall was left standing that could keep anybody out.',
      ],
      'stands:plain': ['The ground shook under {places}. {dead} died, and the walls came down.'],
      far: [
        'The hills shook, a long way from anyone. In {town} the soup went round in the bowls by itself, and people watched it and did not say anything.',
      ],
      'far:plain': ['The ground shook in the hills, far from {town}.'],
    },
  },
  eruption: {
    ref: 'the waking of the mountain[ above {town}]',
    weight: 3,
    effects: { unrest: 1.5, weariness: 1.5 },
    chapter: 'The Waking of the Mountain',
    text: {
      ash: [
        'The mountain had smoked for so long that people in {town} used it to tell the wind. One morning it cleared its throat. It was dark for four days in {places}, and {dead} died under the ash.',
        'First the goats came down from the mountain, then the birds, and then the mountain. {dead} died in {places}. The rest walked about with bowls on their heads, and did not look silly to anyone.',
        'Stones fell on {places}, light as bread and very hot. {dead} died. A cook in {town} kept one of the stones, and swore that it was still warm a year later.',
      ],
      'ash:plain': ['The mountain woke again. Ash fell on {places}, and {dead} died.'],
      far: [
        'The mountain burned for nine nights, and nobody lived near enough to be hurt by it. In {town} they carried out the benches and watched. It was agreed that it had been better than last year\'s wedding.',
      ],
      'far:plain': ['The mountain burned for some nights, a long way from {town}.'],
    },
  },
  river: {
    ref: 'the moving of the river[ at {town}]',
    weight: 2,
    text: {
      taken: [
        'In the morning there was no river at {town}, only wet stones and some surprised fish. It had gone to {foeTown}. {tribe} walked over to ask for it back, and {foe} said that they had not touched it.',
      ],
      'taken:plain': ['After {cause} the river left {town} and ran past {foeTown} instead. {tribe} called it theft.'],
      lost: [
        'After {cause} the river found another way to the sea, one that did not pass {places}. The bridge was kept, for the look of it.',
        'The river had always been there, so nobody in {town} had thought to be grateful for it. After {cause} it was gone from {places}.',
      ],
      'lost:plain': ['The river left {places} after {cause}.'],
      found: [
        'After {cause} a river came down through the fields of {places} and stayed. It took two sheds and a pig, and the barley has been better ever since.',
      ],
      'found:plain': ['After {cause} the river ran past {places}.'],
      sea: [
        'Since {cause} the river ended sooner, and the part of it that had run past {places} was gone. The mill was still there. The miller sat in front of it and explained to people how it had worked.',
      ],
      'sea:plain': ['After {cause} the river no longer came as far as {places}.'],
      far: [
        'After {cause} the river ran a different way to the sea. Nobody lived on either bank, so it was some years before anyone was lost because of it.',
      ],
      'far:plain': ['The river changed its bed after {cause}, a long way from anyone.'],
    },
  },
  ebb: {
    ref: 'the long ebb[ at {town}]',
    weight: 3,
    effects: { pride: 1 },
    chapter: 'The Long Ebb',
    text: {
      bridge: [
        'The sea went out in the night and did not come back. In the morning there was dry land all the way from {town} to {to}. A dog went over first, then the children, then everyone who had said that it was not safe.',
      ],
      'bridge:plain': ['The sea drew back, and people could walk from {town} to {to}.'],
      isle: [
        'Something came up out of the sea off {town}, shook the water off and turned out to be an island. The seals had it for a week. Then {tribe} rowed out and gave it a name, and after an argument they gave it another.',
      ],
      'isle:plain': ['A new island came up out of the sea off {town}.'],
      shore: [
        'The tide went out at {town} and kept going. {tribe} stood on the old beach for three days and waited for the trick. Then somebody planted a turnip.',
        'Where there had been sea near {town} there was mud, and then there was grass, with fish in some odd places. {tribe} had never heard of a beach going anywhere. They moved the boats.',
      ],
      'shore:plain': ['The sea drew back near {town} and left new land behind.'],
    },
  },
  surge: {
    ref: 'the great tide[ at {town}]',
    weight: 3,
    effects: { weariness: 1 },
    chapter: 'The Great Tide',
    text: {
      drowned: [
        'The sea came up the main street of {town} one morning, quite slowly, like someone looking for an address. It did not leave again. {dead} drowned, most of them going back for something.',
        'At {town} the tide came in past the boats, past the nets and past the doorsteps. {dead} drowned. On a clear day the roofs can still be seen.',
      ],
      'drowned:plain': ['The sea came in over {town} and stayed. {dead} drowned.'],
      cut: [
        'There had always been a road from {town} to {to}. Now there was a sea in the middle of it. People stood on both shores and waved, and then, since there was nothing more to say in waving, they went home.',
      ],
      'cut:plain': ['The sea came in between {town} and {to}.'],
      fields: [
        'The sea came in over the low fields of {places} and lay down there. People waited for it to go. They had already bought the seed.',
      ],
      'fields:plain': ['The sea took fields from {places}, and kept them.'],
      far: [
        'A piece of the island went under, out where nobody lived. In {town} they heard of it from a shepherd, who had come home early and would not sit near the soup.',
      ],
      'far:plain': ['The sea took a piece of the island, a long way from anyone in {town}.'],
    },
  },
  stranger: {
    ref: 'the coming of the stranger[ to {town}]',
    weight: 3,
    text: {
      fields: [
        'A stranger came to {town} with no boat and no luggage, watched the farmers for a day and could not bear it. That is how {tribe} learned {idea}. By harvest the barns were too small.',
        'Someone nobody knew sat down at a table in {town}, ate well, and paid for it with advice. The advice was {idea}. It worked, which annoyed the older farmers.',
      ],
      'fields:plain': ['A stranger came to {town} and taught {tribe} {idea}. The fields there gave more after that.'],
      laws: [
        'A stranger stopped in {town} to ask the way and got two answers and a fight. Before leaving, the stranger taught {tribe} {idea}. Quarrels became shorter, and much duller to watch.',
        'There was an argument in {town} about a goat. A stranger listened to all of it, and then showed them how to do better. {tribe} learned {idea}. The goat was let go.',
      ],
      'laws:plain': ['A stranger came to {town} and taught {tribe} {idea}. Old quarrels were put away.'],
      faith: [
        'A stranger stood on a barrel in {town} and said that somebody up there was watching, and meant well. {tribe} had often wondered about that. Several people looked up and waved.',
        'A stranger came to {town} and asked who they thought had been doing all this. {tribe} had no good answer. The stranger had one, and stayed three weeks to explain it.',
      ],
      'faith:plain': ['A stranger came to {town} and told {tribe} that whoever was up there meant well. Many of them believed it.'],
      sickness: [
        'A stranger came to {town} in the rain and was given soup, a blanket and the bed by the fire. The stranger thanked everyone, and coughed.',
        'A stranger shook hands with everybody in {town}, which was thought charming at the time.',
      ],
      'sickness:plain': ['A stranger came to {town}, already ill.'],
    },
  },
  myth: {
    ref: '{story}',
    weight: 2,
    text: mythText(),
  },
  prayer: {
    ref: 'the prayer {ask}[ at {town}]',
    weight: 2,
    text: prayerText('asked'),
  },
  answer: {
    ref: 'the answer[ to {town}]',
    weight: 2,
    effects: { pride: 0.5 },
    text: prayerText('answered'),
  },
  unheard: {
    ref: 'the silence[ over {town}]',
    weight: 2,
    text: prayerText('unheard'),
  },
  temple: {
    ref: 'the raising of the temple[ at {town}]',
    weight: 3,
    effects: { pride: 0.5 },
    text: {
      worship: [
        'After {cause}, {tribe} raised a temple at {town}. They did not know what to call whoever it was for, so they left the space over the door blank, and swept it daily.',
        '{tribe} built a temple at {town} because of {cause}. It had no roof. They wanted to be easy to find.',
      ],
      fear: [
        'After {cause}, {tribe} built a temple at {town}, low and without windows. The prayers were short. Mostly they asked for nothing, and meant it.',
        '{tribe} built a temple at {town} because of {cause}. It was made of the best stone they had, and nobody stayed in it longer than they had to.',
      ],
      worshipNamed: ['{tribe} built a temple at {town} to {figure}, in thanks for {cause}. The statue was not a good likeness, but then nobody could say of what.'],
      fearNamed: ['{tribe} built a temple at {town} to {figure}, because of {cause}. They made the statue without eyes, to be on the safe side.'],
      worshipAgain: ['{tribe} knocked windows into the temple at {town}. After {cause} there seemed less need to hide. The priests learned some cheerful songs, slowly.'],
      fearAgain: ['After {cause}, {tribe} walled up the windows of the temple at {town}. The songs were kept, but they were sung more quietly, and nobody took the high part.'],
    },
  },
  defiance: {
    ref: 'the day {ruler} shouted at the sky',
    weight: 3,
    effects: { pride: 2 },
    chapter: 'The Quarrel with the Sky',
    text: {
      temple: ['{ruler} had the temple at {town} pulled down for {cause}, climbed onto the rubble and shouted at the sky for most of an afternoon. Nothing happened. {tribe} walked taller after that.'],
      bare: ['{ruler} was tired of looking up. Because of {cause}, {tribe} were forbidden to whisper, bow or carry charms, and {ruler} threw a spear at a cloud. It came down some way off. Everyone cheered.'],
    },
  },
  humbled: {
    ref: 'the humbling of {tribe}',
    weight: 2,
    effects: { pride: -2 },
    text: {
      any: ['{tribe} had been telling the sky what they thought of it. After {cause} they stopped. {ruler} was seen putting out a bowl of milk, and said that it was for the cat.'],
    },
  },
  heresy: {
    ref: 'the quarrel over {figure}',
    weight: 3,
    effects: { grudge: 3 },
    chapter: 'The Quarrel over {figure}',
    text: {
      any: ['{tribe} and {foe} both remembered {cause}, and that was the trouble. In {town} it had been {figure}. In {foeTown} it had been {foeFigure}. Someone from {town} laughed at the wrong moment, and {foe} did not forgive it. Both of them were wrong.'],
    },
  },
  /** Never in the simulation. The telling puts these in quiet years, see oddities.ts. */
  oddity: {
    ref: '{odd}[ at {town}]',
    weight: 1,
    text: {},
  },
} satisfies Record<string, EventDef>

export type EventType = keyof typeof defs
export const EVENTS: Record<EventType, EventDef> = defs
