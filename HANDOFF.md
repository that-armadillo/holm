# Handoff

The full plan is in `PLAN.md`. Do one step per session.

## Shipped: step 1, the text chronicle (2026-12-23)
- `npm run chronicle -- <seed>` prints 500 years as chapters, a map, and the longest chain of causes.
- `npm run chronicle -- <seed> --smite <year> <town>` strikes one town. `*` marks what people trace back to it. The end lists big events that no longer happen.
- `npm test` and `npm run typecheck`.

## Rebalanced after the first read (2026-12-23, branch `step-1-pacing`)
- The tribes land closer, settle faster, and find each other in a new `meeting` event, friendly or hostile. The distance at which towns deal with each other grows with time.
- Typical first dealings moved from about year 134 to 53, and first war from about 171 to 91.
- Sickness, quarrels and trade no longer blame a founding from centuries ago. `borderReason` in `rules.ts` picks something recent.
- Wording can use {after}, {since} and {memory}, which depend on how long ago the cause was.

## How it works
- `src/data/`: all wording, effects and names. `src/sim/`: the pure simulation. `src/chronicle/`: choosing and printing the story.
- **Ledgers** (`world.ts`): hunger, unrest, grudge, pride and weariness are lists of (event, weight). A rule fires on the total and gives the heaviest entry as its cause.
- **Keyed randomness** (`rng.ts`): each roll depends on seed + year + purpose, so an intervention changes only what it affects. Keep this for step 3.
- **Adding an event**: an entry in `src/data/events.ts`, then a rule in `src/sim/rules.ts`, listed in `simulate.ts`.
- Vivid lines are told once per world, then the `plain` ones are used.

## Shipped: step 2, the island (2026-12-23, branch `step-2-island`)
- `npm run dev` opens the page. The seed is in the address (`?seed=one`) and in the box at the top. "Surprise me" makes one up.
- The island in a bottle, drawn in code: sea, land, rivers, forests, towns, fields, walls, wonders, ruins. Drought yellows the land. Raids burn, floods leave water, plagues leave graves.
- Play, pause, three speeds (1, 4 and 16 years a second) and a timeline. A caption explains its marks. Arrow keys on the timeline step a year, space plays.
- A town or ruin opens its story up to the year shown. A town rebuilt on a ruin continues the same story. With nothing open, the page lists what happened lately.
- Zoom with the wheel, a pinch, the + and − buttons or keys. Drag or use the arrow keys to move. The bottle stays, the island gets closer.
- From close by the island is drawn three times finer, with people: farmers, neighbours, builders at a wonder, mourners after a plague, ox carts between trading towns, and raiders, settlers and migrants on the road for three years after the event. By sea they take a boat.
- The text chronicle prints exactly what it did before.

## How the page works (`src/view/`)
- `history.ts` runs the simulation once and keeps a small `Snapshot` of every year, so scrubbing only looks one up. It also sorts the told events by place. No drawing in it.
- `simulate` takes an `eachYear` callback for this. A full history takes about 60 ms, so step 3 can rerun it after each act.
- `bottle.ts` has the sizes and the glass, `terrain.ts` the ground, `sprites.ts` small pictures written as text, `draw.ts` paints one year, `main.ts` runs the page.
- `camera.ts` is the zoom arithmetic. `people.ts` decides who is where, from the snapshot, the events and a clock. It only shows what the simulation knows and never changes it.
- `sprites.ts` has `FAR` and `NEAR` pictures. One missing from `NEAR` is enlarged automatically.
- Tiles now also have `forest` and `flowsTo` (next river tile). The rules do not use them yet. Step 3 can, for burning forests and moving rivers.
- Towns are real buttons laid over the canvas, so keyboard and touch work.

## Shipped: names and step 3a, lightning and rain (2026-12-24)
Jonas has tried steps 1 and 2 and likes both. He asked for names that are easier to follow, and for step 3 to be split up.

**Names** (`src/data/names.ts`)
- Six peoples: Norse, Greek, Roman, Celtic, Egyptian, Persian. Whole hand-picked names, each with its own word for ruler (jarl, archon, consul...).
- `freshName` avoids first letters that were used lately, and repeats a name only when all have been used.
- A raid captain who comes home leads the next raids too, so there are fewer strangers.
- On the page, every name has the colour of its people. This relies on no name being in two styles, which a test checks.

**Powers** (`src/data/powers.ts` for the numbers, `intervene` in `rules.ts`)
- An act is a year, a power and a tile. It happens at the start of its year, so on the page an act goes into the year after the one shown.
- Lightning hits the nearest town, else the nearest forest. Burned woods grow back over 40 years. Until then floods are likelier, and the ash can bring fat years.
- Rain ends a drought for the towns in reach, or gives good years. Again within four years it floods them.
- Belief starts at 50 and grows by 1 a year. Acts cost it, and earn some back depending on how many people saw. Rain in a drought earns double.
- An act that cannot be paid for, or has nothing to hit, does nothing. `world.outcomes` says which. Later acts are kept when an earlier year is changed, and the page says if one no longer happens.
- Acts are in the address (`&acts=rain.38.12.8`), so a reload keeps them. There is no rules version in it yet, that is step 3d.
- A gold dot marks what people trace back to the god. Undo takes back the latest act.
- `npm run chronicle -- <seed> --smite <year> <town> --rain <year> <town>`, both as often as wanted.

**Fixed**
- A town's story now gives the year of a cause the first time it comes up there (`Reader` in `tell.ts`).
- The page no longer scrolls sideways on a phone when zoomed in.

## Shipped: step 3b, the myths (2026-12-24)
**The stories** (`src/data/myths.ts` for all the words, `src/sim/faith.ts` for the rules)
- Every tribe that sees an act starts a story about it. It is told again after about 25, 95, 190 and 300 years, more wrong each time: bigger, then a named figure, then the wrong place, then a custom nobody can explain.
- One story per tribe and kind of act. Later acts of the same kind feed it. Six kinds: rain, flood, fire, woods, justice (the other tribe was hit) and envy (the other tribe got the rain).
- Each kind has two figures and each tribe gets a different one, so they never tell it the same way.
- To change a story, edit its five lines. A new figure needs all five.

**What people think of the god**
- `favour` and `wrath` are ledgers, like grudge and pride. The difference makes a tribe worship, fear or defy.
- Worship: calmer towns. Fear: less war. Defiance: more war, no belief from what they see, and no temple, until the god hits them again or a gentle ruler comes.
- Temples add belief every year. They look different for love and for fear.
- `heresy`: when both tribes have named figures for the same act, they can fall out over it, and that can lead to war.
- An island nobody meddles with has exactly the history it had before. A test checks that it has no myths.

**On the page:** a Myths tab with the current version beside what really happened, and the older versions under it. What each tribe thinks of you is next to the powers.

**After Jonas tried it**
- Scrolling on a phone hides the address bar, which fires `resize`. So `fit()` must not reset anything the reader has opened or scrolled to.
- On a phone `#reading` is at least a screen tall, so changing tabs never moves the page. On a wide screen each tab remembers its own scroll position.

## Working with Jonas
- He tries everything on his phone, in portrait. Check that size first, touch and scrolling included.
- Vercel builds a preview for every pull request and puts `main` live. Give him the preview link, and merge when he says so.

## Next: step 3c, the other powers
Jonas has tried 3a and 3b, likes both, and wants this in a new session. The plan has them as:

| Power | Effect |
|---|---|
| Quake | Ruins towns, can change a river |
| Raise / lower land | Makes land bridges, islands, barriers |
| Send a stranger | Brings an idea, a disease or a new faith |

What to know before starting:
- **A power** is an entry in `powers.ts`, a branch in `intervene` (`rules.ts`), an event with words in `events.ts`, and something to see in `draw.ts`. The page makes the button by itself. A fourth and fifth button need room on a phone.
- **Myths:** `witness` in `faith.ts` turns an act into a kind of myth, and only knows rain and lightning. Each new power needs a kind in `myths.ts` with two figures, and a `REGARD`.
- **Land that changes is the hard part.** `island.tiles` never changes now. `Painter` makes the terrain once, `follow` keeps it, and the ground pictures are cached. Raising land, lowering land and moving a river need the island as it was in each year, or scrubbing back will show the wrong coast. `burnt` in `world.ts` shows one way: a list of changes with years.
- `createIsland` works out rivers, coast and fertile soil once. After a change they have to be worked out again, along with each town's `river` and `capacity`.
- A town can lose its land. Decide what happens to it, also when it is a capital, which is never abandoned now.
- `distance` goes straight across water, so a land bridge or a channel means nothing to the tribes yet.
- The stranger touches no land and is the easiest. If 3c is too much for one session, do the stranger and the quake first, and the land after.

Then **3d:** share codes with a rules version, and the shelf of saved worlds.
