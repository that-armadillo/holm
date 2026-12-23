# Handoff

The full plan is in `PLAN.md`. Do one step per session.

## Shipped: step 1, the text chronicle (2026-12-23)
- `npm run chronicle -- <seed>` prints 500 years as chapters, a map, and the longest chain of causes.
- `npm run chronicle -- <seed> --smite <year> <town>` strikes one town. `*` marks what people trace back to it. The end lists big events that no longer happen.
- `npm test` and `npm run typecheck`.

## How it works
- `src/data/`: all wording, effects and names. `src/sim/`: the pure simulation. `src/chronicle/`: choosing and printing the story.
- **Ledgers** (`world.ts`): hunger, unrest, grudge, pride and weariness are lists of (event, weight). A rule fires on the total and gives the heaviest entry as its cause.
- **Keyed randomness** (`rng.ts`): each roll depends on seed + year + purpose, so an intervention changes only what it affects. Keep this for step 3.
- **Adding an event**: an entry in `src/data/events.ts`, then a rule in `src/sim/rules.ts`, listed in `simulate.ts`.
- Vivid lines are told once per world, then the `plain` ones are used.

## Open
- Jonas has to read five worlds and decide whether step 1 passes. Do not start step 2 before that.
- The first 50 to 100 years are quiet: mostly foundings.
- Vite is not a direct dependency yet. Step 2 needs it.

## Next
Step 2: draw the island.
