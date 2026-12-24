/**
 * Small things that happen in quiet years. Nothing leads to them and nothing
 * comes of them, so they are never in the simulation. The telling puts them in.
 *
 * Each is told once in a world. {town} is where, {who} and {other} are two
 * people there. A tale has more than one part, told a generation or so apart in
 * the same town with the same {who}, who can be dead by then. {since} is how
 * many years it is since the part before.
 *
 * `odd` is what the thing is called in a few words, before "at {town}".
 */
export interface Oddity {
  odd: string
  text: string
}

export const ODDITIES: Oddity[] = [
  { odd: 'the square egg', text: 'A hen in {town} laid a square egg. {who} kept it on a shelf, and charged people to look. The hen was asked to do it again and refused.' },
  { odd: 'the longest wedding', text: '{who} and {other} were married in {town}, and it took eleven days, because nobody would be the first to leave.' },
  { odd: 'the bear in the hall', text: 'A bear walked into the hall at {town}, looked at the furniture, and walked out. It had left the door open, and people talked about that part the most.' },
  { odd: 'the missing hill', text: '{who} of {town} drew the first map of the island and left out a hill. There were complaints from the hill.' },
  { odd: 'the cheese trial', text: 'Two families in {town} went to law over a cheese. By the time it was settled the cheese had moved on its own, and was ruled to be nobody\'s.' },
  { odd: 'the swimming cow', text: '{who} lost a cow at {town} and got it back three days later, from the sea. It has never been explained, and the cow would not go near fish.' },
  { odd: 'the silent week', text: 'For one week in {town} nobody spoke, because of a bet between {who} and {other}. It was {who}\'s mother who lost it for everyone. She had seen the goat on the roof.' },
  { odd: 'the great sneeze', text: '{who} of {town} sneezed forty-one times in a row. People came out to count. At thirty there was singing.' },
  { odd: 'the wrong funeral', text: 'They buried {who} in {town} with a good many kind words. {who} came home from fishing on the same evening, and heard most of them.' },
  { odd: 'the new colour', text: 'A dyer in {town} mixed a colour that nobody had a name for. {who} said that it looked like a Tuesday. They had to ask what a Tuesday was, and {who} could not say.' },
  { odd: 'the honest thief', text: 'Somebody broke into {who}\'s house in {town} and tidied it. Nothing was taken. {who} moved the bed against the door after that, and has never kept it as clean.' },
  { odd: 'the left-handed year', text: 'Every child born in {town} that year was left-handed. The spoons had to be thought through again.' },
  { odd: 'the goose election', text: 'There was a vote in {town} about a fence. A goose got four votes. {who} got three, and has not spoken to {other} since.' },
  { odd: 'the tall turnip', text: '{who} grew a turnip in {town} that came up to a child\'s shoulder. It tasted of nothing at all, and everybody had to have some.' },
  { odd: 'the borrowed ladder', text: '{who} of {town} gave back a ladder that had been borrowed from {other}\'s grandfather. There was an embarrassed silence, and then supper.' },
  { odd: 'the night of the two moons', text: 'On a still night there were two moons over {town}. One of them was a cheese that {who} had hung up to dry, but that came out only afterwards.' },
  { odd: 'the end of the world', text: '{who} announced the end of the world, in {town}, for a Thursday. On the Friday there was a good deal of bread left over, and {who} was made to eat it.' },
  { odd: 'the clever crow', text: 'A crow in {town} learned to say {who}\'s name, in exactly the voice of {who}\'s mother. {who} came home on time for years.' },
  { odd: 'the unfinished bridge', text: 'In {town} they began a bridge from both sides, and met in the middle at different heights. {who} put in a step and called it a feature.' },
  { odd: 'the well of socks', text: 'When the old well at {town} was cleaned out they found ninety-one socks in it, no two alike. {who} went rather red.' },
  { odd: 'the runaway bell', text: 'The bell of {town} came loose, rolled down the hill ringing and went into the sea. On some days {who} still set the clock by it.' },
  { odd: 'the talking match', text: '{who} and {other} of {town} argued from noon to noon about whether fish sleep. They were both asleep at the end of it. So were the fish.' },
  { odd: 'the snow in summer', text: 'It snowed on {town} at midsummer, for as long as it takes to eat an apple. {who} had said that it would, but {who} said that every day.' },
  { odd: 'the very old dog', text: 'A dog died in {town} at an age that nobody could agree on. {who}\'s grandmother remembered it as a big dog. It had been a small dog for some time.' },
  { odd: 'the secret recipe', text: '{who} of {town} took the recipe for the good soup to the grave. That is, it was dropped in by accident. {other} volunteered to go down for it.' },
  { odd: 'the door contest', text: 'Two brothers in {town} each wanted the wider door. By autumn neither house had a front. {who} moved in between them and sold curtains.' },
  { odd: 'the haunted mill', text: 'The mill at {town} was haunted for a month. {who} sat up with a lantern and an axe, and caught {other}, who only wanted somewhere quiet to practise the flute.' },
  { odd: 'the great pie', text: 'They baked a pie in {town} that was too big to get out of the bakery. {who} suggested eating it from the inside. It is remembered as a very happy week.' },
  { odd: 'the polite wolf', text: 'A wolf sat at the edge of {town} every evening for a winter, and did nothing. {who} began to say good evening to it. In spring it left, and {who} was low for weeks.' },
  { odd: 'the wrong baby', text: '{who} and {other} of {town} took the wrong babies home from a feast, and noticed on the third day. Both babies had been better behaved.' },
  { odd: 'the lost word', text: 'In {town} they forgot the word for the thing one uses to lift a pot. For most of a year they pointed. Then {who} woke up shouting it.' },
  { odd: 'the green cat', text: '{who}\'s cat fell into the dye at {town}, and was green until the summer. Two people gave up drink because of it.' },
  { odd: 'the message in a jar', text: 'A jar washed ashore at {town} with a letter in it. {who} spent a year learning to read, and then read it out to everybody. It was about a jar.' },
  { odd: 'the one good joke', text: '{who} of {town} told a joke so good that it reached the other end of the island in a week. When it came back it was about {who}.' },
  { odd: 'the stubborn mule', text: 'A mule sat down on the road into {town} and stayed there for nineteen days. In the end they moved the road.' },
  { odd: 'the dream of numbers', text: '{who} of {town} dreamed of a number so large that it had to be told sitting down. {other} asked what came after it, and {who} went back to bed.' },
]

/** Longer ones, in parts. */
export const TALES: Oddity[][] = [
  [
    { odd: 'the door on the beach', text: '{who} of {town} put up a door on the beach. There was no house. Asked about it, {who} said that one had to begin somewhere.' },
    { odd: 'the door on the beach', text: '{since} years on, the door on the beach at {town} was still standing. People knocked before they went swimming. Nobody remembered agreeing to that.' },
    { odd: 'the end of the door', text: 'A storm took the door on the beach at {town}. The next morning somebody had put up a new one, just like it, and painted it. {who} would have been pleased, or would have asked why it opened outwards.' },
  ],
  [
    { odd: 'the statue of a pig', text: '{who} of {town} carved a horse out of an oak. It was a good carving of a pig. They set it up in the market, so as not to hurt anyone\'s feelings.' },
    { odd: 'the blessing of the pig', text: 'Brides in {town} had taken to patting the wooden pig for luck. Its nose was quite worn off. {since} years ago it had been a horse, and there was one old woman who still said so.' },
    { odd: 'the great restoration', text: 'The wooden pig of {town} was restored, by an expert. It now looks like a horse. There has been trouble about it ever since.' },
  ],
  [
    { odd: 'the bet about the pine', text: '{who} and {other} of {town} made a bet about which would fall first, the crooked pine or {other}\'s house. The stake was a goat.' },
    { odd: 'the matter of the goat', text: 'The crooked pine at {town} was still leaning, and so was the house. {who} and {other} were both dead, but their children had kept up the bet. With interest it was now nine goats.' },
    { odd: 'the fall of the pine', text: 'The crooked pine at {town} fell at last, onto the house. After {since} more years of goats, both sides claimed to have won.' },
  ],
  [
    { odd: 'the invention of the chair', text: '{who} of {town} invented a chair that rocked. It was judged to be either broken or dangerous, and put in a shed.' },
    { odd: 'the chair in the shed', text: 'Children in {town} dared each other to sit in the chair in the shed. {since} years had made it worse, in the telling. It was said to have thrown a man.' },
    { odd: 'the return of the chair', text: 'Someone in {town} brought the old rocking chair out of the shed, sat down in it, and refused to be frightened. By winter every house had one. Nobody thought to mention {who}.' },
  ],
  [
    { odd: 'the buried letter', text: '{who} of {town} buried a box under the hearth, with a letter in it to whoever came after. {who} would not say what was in the letter, but was seen to smile.' },
    { odd: 'the digging-up of the letter', text: 'In {town} they took up an old hearth and found a box, {since} years old. The letter in it said: whoever you are, you have just let the fire go out. It was signed {who}.' },
  ],
  [
    { odd: 'the boat that went backwards', text: '{who} of {town} built a boat with the front at the back. It went well enough, but only home.' },
    { odd: 'the race at sea', text: 'There was a race around the bay at {town}, and it was won by {who}\'s old boat, {since} years after it was built. It had started last and was going the other way.' },
  ],
  [
    { odd: 'the counting of the stars', text: '{who} of {town} began to count the stars, and asked not to be spoken to.' },
    { odd: 'the counting of the stars', text: 'The grandchildren of {who} had taken over the counting of the stars at {town}. They were a third of the way. There had been a sneeze, some {since} years ago, and they had had to start again.' },
    { odd: 'the number of the stars', text: 'The stars over {town} were finished. There was a feast, and the number was read out. A small girl pointed at one, and asked if they had got that one, and it went very quiet.' },
  ],
  [
    { odd: 'the feud of the hedges', text: '{who} of {town} cut a hedge into the shape of {other}. It was not a flattering likeness.' },
    { odd: 'the feud of the hedges', text: 'It was {since} years since {who} had cut the first rude hedge in {town}, and by now there was not a plain one left. Visitors came to see them, and to find their relatives.' },
  ],
]
