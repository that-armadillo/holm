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

## Open
- Jonas read world "one" and asked for the weak spots to be fixed. Still open: whether step 1 passes.
- Vite is not a direct dependency yet. Step 2 needs it.

## Next
Step 2: draw the island.
