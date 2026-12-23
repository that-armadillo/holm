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

## Open
- Jonas read world "one" and asked for the weak spots to be fixed. Still open: whether step 1 passes.
- Jonas has not tried step 2 yet.
- A story line can say "the famine" without its year when the chronicle had just named it, though the town's own story had not.

## Next
Step 3: god powers. Only after Jonas has tried step 2.
