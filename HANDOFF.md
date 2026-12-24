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
- Acts are in the address (`&acts=rain.38.12.8`), so a reload keeps them.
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

## Built: step 3c, first half, the quake and the stranger (2026-12-24)
Jonas has not tried this yet.

**Quake** (45 belief, `quake` in `rules.ts`)
- Shakes every town within 6 tiles: deaths, lost food, fallen walls and wonders. A town within 2 tiles of the middle falls and becomes a ruin, unless it is a capital.
- The nearest river may find a new way to the sea (`moveRiver` in `island.ts`). It goes around towns and hardly uphill, so many quakes move nothing.
- Towns get their `river` and `capacity` again (`liveOff` in `world.ts`). Losing the river can bring famine. If it went to a town of the other tribe, that is a grudge and can be a war.

**Stranger** (20 belief, `stranger` in `rules.ts`)
- Brings an idea (45%), a faith (30%) or a sickness (25%). The page does not say which beforehand.
- An idea is better fields (that town feeds more people for good) or a law (old quarrels are put away). The list is `IDEAS` in `names.ts`.
- A faith makes the tribe like the god, and usually leads to a temple. A sickness is the plague that was there already (`infect`).
- Only the town that is visited notices, so only that tribe tells a story about it.

**Myths:** four new kinds: quake, idea, faith and sickness. A quake that only hits the other tribe is `justice`.

**Land that differs by year**
- An `Island` is never changed in place. A change makes a new one and puts it in `w.island`, and every `Snapshot` keeps the island of its year.
- `island.shape` names what has moved. `Painter` keeps one `Terrain` for each shape, so scrubbing back shows the old river.
- Histories without the new powers are the same as before.

## Built: step 3c, second half, the tide (2026-12-24, branch `step-3c-land`)
Jonas has not tried this yet. The plan's "raise / lower land" is one power, so that it is one button.

**Tide** (35 belief, `tide` in `rules.ts`, `turnTide` in `island.ts`)
- Aimed at water, the sea goes out and leaves land (`ebb`). Aimed at land, the sea comes in (`surge`). About 9 by 5 tiles, with a ragged edge.
- A town whose tile goes under is lost, and its people move to the nearest town of their tribe. The seat of a ruler and the tiles around it always stay dry, so a seat can become its own island.
- The outermost ring of tiles is always sea, so land never touches the glass.
- Rivers end sooner where the sea came in, and run on across new land. If a river cannot get out, its mouth stays water.
- Settlers like new land (`UNCLAIMED`). About half of the new land near a town gets settled.
- Cutting the island in two takes 2 to 4 tides where it is narrow, 6 or 7 where it is wide.

**Water between towns matters now**
- Every tile has a `mass`, the piece of land it is part of. `sameLand` says whether two places hang together.
- With sea in between, towns count as 2.5 times as far apart (`OVERSEA`), so tribes can be kept from each other, and a war ends when nobody can reach anybody. Sickness does not cross water, except by trade.
- The island starts as one piece, so histories without a tide are the same as before. Checked on 60 seeds, with and without the older powers.

**Myths:** two new kinds, `shore` and `sea`. A tide that only hits the other tribe is `justice`.

**On the page:** foam rolls in or out in the year of the tide, sunken towns still stick out of the water, and the waves belong to the `Terrain`, so they follow the coast.

**Known:** if one tide drowns a town and also cuts the island in two, only the drowning is told. `vitest` also runs the tests in `.claude/worktrees`, so its count is too high while a worktree is there.

## Built: step 3d, sharing and the shelf (2026-12-24, branch `claude/step-3d-sharing-858aaa`)
Jonas has not tried this yet.

**The share code** (`readCode` and `writeCode` in `acts.ts`)
- `seed=one&rules=1&acts=rain.38.12.8`. It is the address, the link that is shared, and what the shelf keeps, so there is one format.
- `RULES` in `simulate.ts` is the rules version. **Raise it whenever histories change**: a new event, a changed number, a new name. New wording does not count.
- "the rules version" in `history.test.ts` fails if that is forgotten. It keeps a fingerprint of 20 seeds, each with and without acts. Add a line for a new version, and leave the old lines alone. A change so rare that none of the 20 seeds meets it can slip through.
- **A link without a version counts as version 1.** Those from steps 3b and 3c do open as they were (but see below). Links from step 3a with acts changed when the myths came, and nothing in them shows it, so they get no warning.
- A world from another version opens under today's rules, with a warning above the bottle. Acting on it, saving it or sharing it gives it today's version, since that is what is on screen.

**One history in every browser**
- Safari and Chrome round `Math.hypot` differently. That gave 1 of 120 test histories another course on an iPhone than on a laptop. `length` in `island.ts` uses `Math.sqrt` instead, and all 120 now match in both engines.
- This changed about 3% of histories (4 of 120) once, before versions began counting. A test keeps such functions out of `src/sim/`.

**The shelf** (`shelf.ts` for the storage, "Sharing and saving" in `main.ts`)
- The Worlds tab, next to Myths. Share opens the phone's own share sheet, or copies the link on a computer. If neither works, it shows the link.
- Saving a world again replaces its earlier state if Undo leads back there. Otherwise both stay.
- Remove leaves "Put back" in its place. Picking a world while the open one has unsaved acts asks first.
- Storage that is missing, full or broken gives an empty shelf or a message, never a broken page.
- **Safari can clear what a site has stored after about a week without a visit.** A shared link is the lasting copy.

## Built: combing through for bugs and life (2026-12-24, branch `alive-and-polish`)
Jonas has not tried this yet.

**Rules version 2.** Every island and history is different from version 1, so saved worlds and old links open with the warning.
- The ground sinks towards the edge of the map (`SHELF`, `RUGGED`, `CORNER` in `island.ts`). Before, most coasts were cut off straight there. Islands are about a fifth smaller, the pacing is the same.
- A town that rises against its conquerors ends its trade pact. Before, it went on trading with its own tribe as if with strangers.

**On the island** (`life.ts`, only drawing, all from the year and the clock)
- Roads from a town to the towns that grew out of it, and between trading towns. Dotted at first, worn through after 60 years, planks over rivers. Travellers follow them (`onWay`).
- Smoke from the houses, except in towns that burn or mourn. A fishing boat for each town near the sea. Gulls. Shadows of clouds, except in a drought.
- Rivers wind. The far view is painted 5 times a second instead of 2.5.

**On the page**
- On a phone the two empty lines under the powers show the last big event. A tap opens that town's story.
- On a phone the powers no longer jump when a tribe forms or loses an opinion.
- Reloading comes back to the same year (`sessionStorage`). Space plays and pauses after a speed was picked.
- The tap on a headline goes to that event in the story and marks it. On a phone the town's name and Close stay in view while the story scrolls.
- Nothing under the bottle may change height from year to year, or the page moves during play. Checked for all 500 years of three worlds, from 320 to 1920 pixels wide. That is why a tribe's line never wraps.
- `Painter.prepare` draws one ground at a time, so a world with many tides does not freeze the page.

## Built: five features (2026-12-24, branch `five-features`)
Jonas has not tried this yet. He picked these five from a list of suggestions.

**Rules version 3.** Most islands are different from version 2, so saved worlds and old links open with the warning.

**Kinds of island** (`PLANS` in `island.ts`)
- About 31% round (made as before), 21% long, 24% a chain, 24% a volcano. The seed decides. Seeds to look at: `holm` round, `two` long, `one` chain, `three` volcano.
- On a chain everybody has boats: the sea makes towns seem 1.4 times as far apart instead of 2.5 (`FERRIED`). Meeting, settling, moving, trading and raiding across water have their own wording (keys with `oversea`).
- `erupt` in `rules.ts`: the volcano wakes at most every 70 years. Ash kills in towns within 12 tiles and burns the woods within 7, which later gives floods and fat years like any burned wood. Nobody founds a town within 7 tiles of the crater.

**Prayers** (`src/data/prayers.ts` for the words, `src/sim/prayers.ts` for the rules)
- A town asks for rain in a drought (8 years to answer), for revenge after a raid (15) or for a sign after a blow or a death (15). One at a time for each tribe.
- An answer gives 12 belief and makes the tribe like the god. A tribe that was heard asks again after 8 years, one that was not after 25, and the wording remembers which it was.
- Silence is only held against a god the tribe already has a story about. It then starts the new myth kind `silence`. On an island left alone, prayers change nothing.
- On the page: the town's tag says what it asks for, the list is above the news, and the town's story has the whole prayer and how many were answered.

**One family** (`src/data/family.ts` for the words, `src/view/family.ts`)
- Open a town and pick one of three households. The simulation has no single people, so this reads its events and works out who of the family they hit, by the real share of the dead. It never changes the history.
- About four in five families last until year 500 if nobody interferes.
- `kin` in the address says who is followed, so links and the shelf keep it. It is not part of what makes two worlds the same.
- Their house and flag are blue on the island. On a phone the headline tells of their deaths and moves first.

**Hidden future:** the timeline shows wars and chapters up to the furthest year seen (`reached`). An act or Undo hides what comes after it again. What the god did is always shown.

**Slower for big moments** (`moments` in `history.ts`, `advance` in `main.ts`)
- When a war, an eruption or a disaster by the god begins, or when hunger or sickness kills a tenth of everyone, two years pass at 1.25 a second.
- That is about 12 times in a history. Fast takes about 50 seconds instead of 31.

**Fixed:** on phones about 390 wide, the seed field no longer leaves "Grow island" alone on a third row.

**Testing:** timing in the browser pane is only right while the pane is on screen. Hidden, it runs at 3 frames a second.

## Built: the book of the world (2026-12-24, branch `book-of-the-world`)
Jonas has not tried this yet. The rules are the same (version 3), so saved worlds and links stay as they are.

- When play reaches year 500, a book opens: who is left and what they think of the god, every myth beside what really happened, the longest thread that the god began, and what became of the family that is followed.
- Scrubbing to 500 does not open it. "Read the book" takes the place of the speeds in the last year, at the same height.
- `src/data/book.ts` has the words, `src/view/book.ts` what goes in it (no drawing), `openBook` in `main.ts` the page. It is a native `<dialog>`, full screen on a phone.
- `Painter.sketch` draws a piece of the island in any year. Each myth has one, from the year it really happened. When both tribes tell of the same event, their stories share one picture and one truth.
- `longestThread` in `tell.ts` can now be asked for a thread that starts at given events.
- `npm test` only runs `test/`, so worktrees no longer count.

## Built: easier to follow on a phone (2026-12-24, branch `claude/sharp-maxwell-455idf`)
From what Jonas said after 80 years on his phone. He has not tried this yet. The rules are the same (version 3), so saved worlds and links stay as they are.

**Why zooming broke:** from close by, `#bottle` got the class `close`, which is also the class of the Close buttons. So it floated and lay over the powers. It is `near` now, and `#places` clips the town buttons to the bottle.

**The years stop for big news** (`stopsOf` in `history.ts`, "What the years stop for" in `main.ts`)
- A card says what happened, in full, and the map has a ring around where. It covers the time, which stands still. "Stop for news" turns it off, and then the years slow down for `moments` as before.
- About 41 stops in a history, 5 or 6 in the first 80 years. Prayers, wars, peace, eruptions, great hunger and sickness and the god's own acts always stop it. `MILESTONES` only do so if nothing else did within 6 years.
- Small things go by as headlines under the powers. Years with news go by at less than half speed, except on Fast. A tap leads to that line in the history.
- The History tab has everything so far, with chapter titles, instead of the last seven lines.

**Prayers** say who asks (`askerOf` in `tell.ts`, a name that only the telling knows), where, and until when. The card has the powers that can answer (`by` in `prayers.ts`). While aiming, gold rings show where they would.

**Towns and people:** a town is written like its sign on the map, with a roof, and leads to its story. People are plain text.

**On a phone:** everything needed to play fits on one screen of 390 by 664. The seed moved to the Worlds tab. The tabs stay in reach and have a way back to the map. The years wait while the map is scrolled away. Two fingers always zoom the island, it glides when let go, and two taps look closer.

**Less repetition** (only wording, so no new rules version)
- 100 or so new lines, most of them for prayers, rulers, raids and hunger. Lines that reuse a wording in the fifth century went from 45% to 16%.
- `src/data/oddities.ts`: small things in quiet years, and tales told in parts a generation apart. They are not in the simulation, and their events have negative ids.
- `src/data/asides.ts`: a sentence about what came before, such as the third raid on the same town.

**More than 500 years?** Measured on 40 seeds over 1500 years, with three acts before 260. Speed is no problem (about 0.25 s). The content runs out:
- Lines that reuse a wording: 12% in the third century, 45% in the fifth, 72% in the seventh, over 80% from the ninth.
- New towns stop around 300, and by 600 no new myths come, since a story has four versions and the last comes after 300 years.
- So `YEARS` should only go up together with something new for the later centuries. Raising it does not change the first 500 years.

## Built: the woven look (2026-12-24, branch `claude/inspiring-sagan-92v9c6`)
Jonas found the page too much like any other app. He picked this from three directions, and asked for it to be easier to read. The rules are the same (version 3), so saved worlds and links stay as they are.

**The idea:** the people of Holm weave their history. The island stays as it was, and everything around it is cloth.
- **Three grounds, so that things can be told apart.** Red behind the island. Undyed wool with dark letters for whatever can be tapped or must be read quickly. Indigo for time and for stories. Gold is the god: Play, belief, his own acts.
- Text that means the same thing has another shade on wool than on a dark ground. The first rules in `style.css` set both, so use the variables (`--text`, `--quiet`, `--people0`...) and not colours. All of them have a contrast of at least 5.7 to 1.
- Alegreya Sans for signs and buttons, Alegreya to read, Jacquard 24 (blackletter) only for the name of the game and of a myth. Never use it for anything that has to be read quickly.
- A button is a plain patch of wool. Only the gold way on (Play, Go on, Read the book) has a seam. All of them have a real border, so they are still there with forced colours.

**How the weaving works** (all of it is code, there are no image files)
- `motifs.ts`: pictures written as text, one letter for each dye. `weave.ts`: cloth, the dyes, and the drawing on a canvas.
- **The timeline** is one band of cloth (`weaveYears`). War is red with spears, a chapter is a dotted line, an act of the god is gold. Other events get a picture if there is room, in the order of `TOLD`. The years to come are bare thread (`wovenUpTo`).
- **Every version of a myth has a tapestry** (`weaveMyth` in `tapestry.ts`), as wrong as the story is by then: nobody in it, then the figure, then the wrong way round with a ruler beside, then a hole where the figure was.
- A new figure in `myths.ts` needs an entry in `FIGURES`, and a new power needs one in `POWER_WEAVES` and `DEED_WEAVES`. A test fails if a figure has none.

**After Jonas tried it on his phone:** it looks good, but it was cramped and too busy. So a phone shows less, with more room around it. He has not tried this yet.
- Everything stays `--side` away from the edges, the bottle too. Before you add something here, take something else away: Play must still end above 664.
- One headline under the powers. Longer words, as while aiming, lie over the year until they are done.
- Undo and − are not seen while they can do nothing, but keep their place. There is no + on a touch screen, since two fingers or two taps do the same.
- One line for each tribe, without its ruler. A town's story still names the ruler.
- Prices are quiet, and the years to come are only faint threads.

**Fixed:** some lines in the history could make the page a little wider than a phone, so that it slid sideways.

## Built: fixes before playing a whole world (2026-12-24, branch `claude/friendly-allen-h62oru`)
Jonas has not tried this yet. The rules are the same (version 3), so saved worlds and links stay as they are.

- **News in the year of an act was lost.** An act moves the island on by a year, and only its own card was shown. A prayer, a war or a town that emptied in that same year went by unseen, after about 4 in 10 acts. Those cards now follow the one about the act, unless "Stop for news" is off.
- **Names on the map keep clear of each other** (`look` in `main.ts`). They were only placed when the camera moved, so they were out of date while the years went by. Now it happens every year, only names on show count, and what a town asks for goes first. On a phone 390 wide, names overlapped in 38 of 400 years looked at, and now in 9, where towns are too close together.
- **What a tribe thinks of the god was cut off on phones.** It wrapped to four lines at 390 wide, in every year that there was an opinion. A phone now leaves out the belief bar, since the number says the same, and the "The" before a tribe. Every tribe name fits from 360 wide.

**To watch for:** belief is full for much of the game. Someone who acts every 40 years is at 100 about half of the time, so prices may hardly matter. Changing that needs a new rules version.

## Working with Jonas
- He tries everything on his phone, in portrait. Check that size first, touch and scrolling included.
- Vercel builds a preview for every pull request and puts `main` live. Give him the preview link, and merge when he says so.

## Next
The plan for v1, the five features and the book are built. Jonas still has to try the woven look, `claude/sharp-maxwell-455idf`, the quake, the stranger, the tide, sharing and saving, `alive-and-polish`, `five-features` and the book on his phone. What comes after that is his choice; `PLAN.md` has "Later ideas". If he wants longer histories, begin with what the later centuries are about (see "More than 500 years?").
