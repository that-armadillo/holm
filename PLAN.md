# Holm: v1 plan

## The idea
A small pixel-art island grows. Two (or potentially more later) tribes live on it and make their own history. I'm a small god who meddles (think Black & White 2 and SimCity's disasters and terraforming). The hook: the people remember what I did, turn it into myth, and get it a bit more wrong each century.

## Rules for building
- TypeScript, Vite, Canvas 2D. No game engine, backend or AI APIs.
- The simulation is pure code with no drawing in it, so it can run in the terminal.
- All randomness comes from the seed. No `Math.random` or clock time in the simulation.
- Events, names and myth templates are data files, so adding more is cheap.
- Do one step per session and stop after each so I can try it. Keep it simple.

## Step 1: Is the history fun to read? (text only)
- A seed creates a rough island (height, water, fertile land) and two tribes with a name style and temperament.
- Simulate 500 years with about 20 event types: found, grow, harvest, famine, plague, flood, trade, feud, raid, peace, split, migrate, new ruler, build a wonder, abandon a town, and so on.
- Every event has a cause ("because of the famine in 212, ...").
- `npm run chronicle -- <seed>` prints the story.
- `--smite <year> <town>` adds one intervention, so I can compare the two histories.

**Stop here.** Read five worlds. If they read like random lists, fix the events before drawing anything.

## Step 2: The island
- Top-down pixel art drawn in code: sea, land, forests, rivers, towns, ruins, inside a bottle frame.
- Play, pause, speed, and a timeline to scrub. Click a town or ruin to read its story.

## Step 3: God powers
| Power | Effect |
|---|---|
| Rain | Saves harvests, too much floods |
| Lightning | Burns a building or forest, kills a ruler if aimed at one |
| Quake | Ruins towns, can change a river |
| Raise / lower land | Makes land bridges, islands, barriers |
| Send a stranger | Brings an idea, a disease or a new faith |

- **Belief:** acts that people witness earn belief, and powers cost belief. Time slowly refills it.
- **Kind or wrathful:** each tribe tracks how I've treated it. That changes its temples, its behaviour (worship, fear, defiance) and its myths.
- **Myths:** each act becomes a story that drifts over time ("the rain of year 90" becomes "the Weeping Mother").
- Using a power while scrubbed back rewrites everything after that year.

## Sharing and saving
A world is the seed, a rules version, and the list of interventions (year, power, place). The share code holds all three, so a friend sees the same island *and* what I did to it. Changing the rules can change old worlds, so show a warning when versions differ. Save a shelf of worlds in localStorage.

## Not in v1
A god creature, more than two tribes, sound, hand-made art.

## Later ideas
A creature you raise, as in Black & White. More tribes. Rival gods. An illustrated book of each world's myths.

## Done when
I can grow a world, meddle with it, watch the people make a myth out of what I did, and send it to a friend.
