/**
 * How one people names things. Each world gives its two tribes two different styles.
 *
 * Names are whole and hand-picked: short, easy to say, and with endings that
 * show at a glance whose they are. No name may appear in two styles.
 */
export interface NameStyle {
  id: string
  /** What this people call whoever leads them, with "a" or "an". */
  title: string
  tribes: string[]
  people: string[]
  towns: string[]
}

const list = (names: string) => names.trim().split(/\s+/)

export const NAME_STYLES: NameStyle[] = [
  {
    id: 'norse',
    title: 'a jarl',
    tribes: ['the Skarrow', 'the Hallin', 'the Vangar', 'the Ostmar'],
    people: list(`
      Astrid Bjorn Dagny Erik Freya Gunnar Hilda Ivar Jorunn Knut Leif Magnus Njal Olaf Ragna Sigrid
      Torsten Ulf Yrsa Arne Bodil Einar Frode Greta Halvar Inga Ketil Liv Orm Runa Sven Thora
      Vidar Ylva Asger Brynja Egil Gudrun Harald Solveig Troels Vigdis Rolf Hakon Signe Skadi Tyra Birger`),
    towns: list(`
      Ravnvik Stonness Grimby Holdal Kaldvik Ostby Tindfell Varnby Myrdal Langness Elkstad Birkdal
      Frostvik Hestby Ulvness Skarfell Jorvik Nordal Askby Dunvik`),
  },
  {
    id: 'greek',
    title: 'an archon',
    tribes: ['the Myrene', 'the Danai', 'the Korinth', 'the Ionai'],
    people: list(`
      Alexis Bion Chloe Damon Elektra Filon Galen Hektor Ione Jason Kora Leander Melina Nikias Orion Phoebe
      Rhea Simon Thaleia Xanthe Zeno Ariadne Briseis Cadmus Daphne Evander Ianthe Kleon Lyra Myron Nestor Olympia
      Paris Selene Theron Zoe Andreas Kallias Dione Euclid Hermia Linos Medon Niobe Pallas Straton Timon Xenia`),
    towns: list(`
      Argopolis Lykos Naxos Thessa Delphon Koros Mykale Pyros Samos Zakros Ionopolis Halos
      Eretria Knidos Rhodon Theros Astypolis Megalos Orchos Pharos`),
  },
  {
    id: 'roman',
    title: 'a consul',
    tribes: ['the Albani', 'the Tiberi', 'the Corvini', 'the Valerii'],
    people: list(`
      Aurelia Brutus Cassia Drusus Flavia Gaius Hortensia Julia Lucius Marcella Nero Octavia Petronia Quintus Rufus Sabina
      Titus Urban Valeria Antonia Cato Decima Felix Gallus Junius Livia Marius Nerva Paulus Regulus Severa Tullia
      Varro Albina Camilla Crispus Fabia Galba Lucretia Maximus Porcia Remus Silvia Tacitus Vita Claudia Sergius Hadrian`),
    towns: list(`
      Aquilum Bovium Corvinum Durium Florentia Gravium Hadria Junium Lavinium Mantia Novium Ostium
      Placentia Quirinum Salvium Tarentum Umbria Veronium Castrum Regium`),
  },
  {
    id: 'celtic',
    title: 'a chieftain',
    tribes: ['the Caradh', 'the Ennog', 'the Morwen', 'the Tirrel'],
    people: list(`
      Aidan Brigid Conor Deirdre Ewan Fiona Gwen Kieran Lorcan Maeve Niall Oisin Rhys Shona Tegan Una
      Wynn Bran Catrin Dylan Enid Finn Griff Imogen Keira Llew Moira Nuala Owen Rowan Sorcha Tristan
      Angus Blair Cormac Duncan Elowen Fergus Isla Mabon Nessa Ronan Teague Bridie Declan Gavin Maren Orla`),
    towns: list(`
      Aberlo Balmoy Carrick Dunmore Glenloch Inverlo Kilbride Lanrose Penhallow Rosmoy Strathven Tremoy
      Dunbar Ballynock Glenmoy Ardlo Kilmoy Corrie Pentreath Duncraig`),
  },
  {
    id: 'egyptian',
    title: 'a pharaoh',
    tribes: ['the Amaru', 'the Sekhet', 'the Khemri', 'the Naqada'],
    people: list(`
      Amon Bast Djoser Enis Hapi Isis Kebi Luxa Menes Nefer Osei Ptah Ramla Seti Tiye Userkaf
      Wadjet Anuk Beni Dalila Hatsu Imhotep Khufu Maat Nofret Pepi Rasha Sobek Teti Unas Zahra Ahmose
      Bennu Femi Horem Iset Kamose Masika Neith Oba Pakhet Ramose Sanura Tamit Akila Khepri Nubia Sennu`),
    towns: list(`
      Abydu Behdet Djanet Giseh Henet Iunet Khemet Memfet Nekhen Pesh Rakote Sunet
      Tamiat Waset Zawyet Kebtu Meidum Ombet Shedet Usiret`),
  },
  {
    id: 'persian',
    title: 'a shah',
    tribes: ['the Azarid', 'the Zagran', 'the Mehrani', 'the Sorush'],
    people: list(`
      Arash Bahar Darius Esther Farid Golnar Hormoz Iraj Jaleh Kaveh Laleh Mina Navid Omid Parisa Roxana
      Shirin Tahmin Vashti Xerxes Yasmin Zal Anahita Babak Cyra Dara Feray Gita Homa Javed Kamran Leyla
      Mithra Nasrin Pari Rostam Soraya Taraneh Vahid Yazdan Zaran Atossa Behram Delara Farhad Jamshid Mani Sahar`),
    towns: list(`
      Azabad Bamshar Darabad Ferozan Golabad Hamashar Isfara Kermanshar Laristan Mehrabad Nishapar Pasargan
      Ramshar Shirazan Tabristan Urmia Yazdabad Zaranj Balkhan Susabad`),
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
  /** Follows the ruler's title: "a jarl". */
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

/** What a stranger can teach. Written to follow "learned". Fields feed more people, laws end quarrels. */
export const IDEAS: Record<'fields' | 'laws', string[]> = {
  fields: ['to rest a field every third year', 'to plough with two oxen', 'to graft apple trees', 'to keep bees', 'to dry fish in the wind', 'to spread seaweed on the barley'],
  laws: ['to vote with pebbles', 'to write debts down', 'to let both sides finish speaking', 'to weigh things before arguing', 'to swear in front of witnesses'],
}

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

/** These have to fit any name. */
export const RELATIONS: string[] = [
  'the eldest child',
  'the youngest child',
  'the eldest grandchild',
  'a cousin nobody had considered',
  'the child of a favourite sister',
  'an old friend of the family',
  'a foundling raised in the hall',
]
