/** Each world gives its two tribes two different styles. Starts and ends combine freely. */
export interface NameStyle {
  tribes: string[]
  people: { starts: string[]; ends: string[] }
  towns: { starts: string[]; ends: string[] }
}

export const NAME_STYLES: NameStyle[] = [
  {
    tribes: ['the Skarrow', 'the Hallin', 'the Vangar', 'the Ostmar'],
    people: {
      starts: ['As', 'Bryn', 'Dag', 'Ey', 'Gud', 'Hal', 'Ing', 'Ket', 'Rag', 'Sig', 'Thor', 'Ulf', 'Yr', 'Sten'],
      ends: ['a', 'hild', 'mar', 'run', 'vard', 'dis', 'rik', 'ny'],
    },
    towns: {
      starts: ['Skar', 'Holl', 'Varn', 'Grim', 'Ost', 'Kald', 'Hest', 'Rav', 'Tind', 'Myr', 'Stein', 'Lang'],
      ends: ['vik', 'ness', 'dal', 'by', 'fell', 'stad'],
    },
  },
  {
    tribes: ['the Caradh', 'the Ennog', 'the Morwen', 'the Tirrel'],
    people: {
      starts: ['Bran', 'Cael', 'Der', 'Eith', 'Fin', 'Gwen', 'Ior', 'Mael', 'Nes', 'Or', 'Rhos', 'Tal', 'Una', 'Wyn'],
      ends: ['ach', 'wen', 'an', 'la', 'och', 'eth', 'is', 'ric'],
    },
    towns: {
      starts: ['Aber', 'Bal', 'Car', 'Dun', 'Inver', 'Kil', 'Lan', 'Pen', 'Ros', 'Tre', 'Glen', 'Strath'],
      ends: ['moy', 'dow', 'garth', 'lo', 'nock', 'ven', 'rie'],
    },
  },
  {
    tribes: ['the Tuoma', 'the Kaivet', 'the Sarju', 'the Ilmari'],
    people: {
      starts: ['Aino', 'Eer', 'Hil', 'Jou', 'Kai', 'Lem', 'Mar', 'Ool', 'Pek', 'Ras', 'Sai', 'Tuu', 'Vell', 'Ansa'],
      ends: ['kki', 'mo', 'na', 'vi', 'ri', 'tta', 'lo', 'ska'],
    },
    towns: {
      starts: ['Haapa', 'Kuusi', 'Lahti', 'Musta', 'Niemi', 'Pohja', 'Suo', 'Tervo', 'Valko', 'Jarvi', 'Koivu'],
      ends: ['la', 'salo', 'ranta', 'koski', 'maa', 'pera'],
    },
  },
  {
    tribes: ['the Azkar', 'the Beloki', 'the Itsaso', 'the Oihan'],
    people: {
      starts: ['Ama', 'Beni', 'Edur', 'Gar', 'Iker', 'Joki', 'Lei', 'Mai', 'Nere', 'Oti', 'Sabi', 'Xabi', 'Zuri', 'Uda'],
      ends: ['ne', 'tz', 'xo', 'ra', 'ko', 'ane', 'gorri'],
    },
    towns: {
      starts: ['Arri', 'Baso', 'Elor', 'Goi', 'Harri', 'Ibar', 'Itur', 'Lar', 'Mendi', 'Ur', 'Zubi', 'Etxe'],
      ends: ['alde', 'eta', 'buru', 'zar', 'ondo', 'gana', 'berri'],
    },
  },
  {
    tribes: ['the Sefu', 'the Amaru', 'the Doreh', 'the Naveen'],
    people: {
      starts: ['Ada', 'Bas', 'Dja', 'Esh', 'Fari', 'Has', 'Imi', 'Kef', 'Lu', 'Neb', 'Ode', 'Rua', 'Sab', 'Tem'],
      ends: ['ra', 'mun', 'sha', 'bek', 'li', 'dou', 'neth', 'ma'],
    },
    towns: {
      starts: ['Amma', 'Bekh', 'Dura', 'Hatt', 'Jeb', 'Khor', 'Mena', 'Qas', 'Sura', 'Tel', 'Wad', 'Zah'],
      ends: ['ran', 'esh', 'ira', 'mut', 'ood', 'ab'],
    },
  },
]

export interface Temperament {
  id: string
  aggression: number
  piety: number
  trade: number
  /** Follows the tribe name at the landing. */
  intro: string
}

export const TEMPERAMENTS: Temperament[] = [
  { id: 'warlike', aggression: 1.4, piety: 0.9, trade: 0.7, intro: 'who counted a debt of blood as a kind of wealth' },
  { id: 'pious', aggression: 0.9, piety: 1.8, trade: 0.9, intro: 'who asked permission of a spring before drinking from it' },
  { id: 'trading', aggression: 0.8, piety: 0.8, trade: 1.8, intro: 'who could put a price on anything and usually did' },
  { id: 'proud', aggression: 1.2, piety: 1, trade: 0.9, intro: 'who recited their grandparents by name before every meal' },
  { id: 'patient', aggression: 0.7, piety: 1.1, trade: 1.2, intro: 'who planted trees they would not live to sit under' },
]

export interface Trait {
  id: string
  aggression: number
  /** Follows "a ruler". */
  words: string[]
}

export const TRAITS: Trait[] = [
  { id: 'fierce', aggression: 1.6, words: ['quick to anger and slow to sit down', 'who slept badly in peacetime', 'who kept the old war songs going'] },
  { id: 'proud', aggression: 1.25, words: ['who could not bear to be laughed at', 'fond of tall things', 'who never forgot a slight'] },
  { id: 'greedy', aggression: 1.15, words: ['who counted the grain personally', 'who found a tax for everything', 'with an eye on other people\'s cattle'] },
  { id: 'pious', aggression: 0.85, words: ['who listened to birds before deciding anything', 'who fasted when others feasted', 'who saw signs in most things'] },
  { id: 'cautious', aggression: 0.7, words: ['who measured twice and then waited a year', 'who trusted walls more than friends', 'who answered questions with questions'] },
  { id: 'gentle', aggression: 0.45, words: ['who hated the sight of blood', 'who knew the name of every child in the place', 'better loved than feared'] },
]

/** Why the first boats came. */
export const ORIGINS: string[] = [
  'had been put to sea by their own cousins after a quarrel over an inheritance',
  'had left a shore where the herring no longer came',
  'were following a dream that three of them had dreamed on the same night',
  'had been blown nine days off course and decided to call it a destination',
  'were running from a king whose name they afterwards refused to say',
  'had burned their own village behind them so that nobody could vote to go back',
]

export const PLAGUES: string[] = ['the grey cough', 'the sweating', 'the spotted fever', 'the long sleep', 'the red thirst', 'the shaking']

export interface Matter {
  name: string
  needs: 'river' | 'coast' | 'any'
}

/** Things two towns can fall out over. */
export const MATTERS: Matter[] = [
  { name: 'the eel weirs', needs: 'river' },
  { name: 'the ford', needs: 'river' },
  { name: 'the mill water', needs: 'river' },
  { name: 'the stranded whale', needs: 'coast' },
  { name: 'the oyster beds', needs: 'coast' },
  { name: 'the salt pans', needs: 'coast' },
  { name: 'the high pasture', needs: 'any' },
  { name: 'the honey wood', needs: 'any' },
  { name: 'the boundary oak', needs: 'any' },
  { name: 'the white bull', needs: 'any' },
  { name: 'the peat cuttings', needs: 'any' },
]

export const WONDERS: string[] = [
  'the Long Stair',
  'the Bell of Two Tides',
  'the Hall of Oars',
  'the Ring of Standing Stones',
  'the Lantern Tower',
  'the Painted Gate',
  'the Hundred-Pillar House',
  'the Whalebone Arch',
  'the Drowned Garden',
  'the Sky Table',
]

export const PEACE_TERMS: string[] = [
  'A marriage sealed it, and the couple were said to be tolerably happy',
  'Each side gave the other six children to raise',
  'They buried a sword under the boundary stone and planted a thorn on top',
  'They agreed to hold one market a year together, unarmed',
  'The terms were cut into a stone in both languages, with one mistake',
  'Both sides swore on the same loaf and then ate it',
  'They agreed on a border by letting two old women walk towards each other until they met',
  'The dead were exchanged, and in two cases argued over',
  'A tax was agreed, in honey, to be paid by whoever broke it',
  'They sank the ugliest boat each side owned, and felt better',
  'It was agreed that nobody had started it',
  'A bell was hung at the border, for either side to ring before doing anything stupid',
]

export const RELATIONS: string[] = ['a daughter', 'a son', 'a nephew', 'a niece', 'the eldest grandchild', 'a younger sister', 'a cousin nobody had considered']
