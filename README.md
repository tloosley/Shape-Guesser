# Shape-Guesser

See a country's outline, name the country. A phone-first geography game that installs like an app, works offline and
needs no account. "Shape Guesser" is a working title.

- **Games:** Daily, Classic, Time Attack, Survival, Put It on the Map, Practice, Duel (by link) and Pass and Play.
- **Twists:** Spin, Peek, Sketch, Jigsaw, Neighbours and Impostor, for Classic and Practice.
- **Progress:** an atlas that colours in as you learn, a globe, stats, achievements, and a backup file.

It is a static site: no server, login, analytics or adverts, and the running app requests nothing from other sites.
Progress is stored in the browser.

## Setup

Needs Node 22.22 or later.

```sh
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run check` | Type checking, lint, unit tests and production build |
| `npm run e2e` | Browser tests of the built app, so run `npm run build` first. Once per machine: `npx playwright install chromium` |
| `npm run size` | Download sizes. Fails if the first load is over 600 KB gzipped |
| `npm run preview` | Serves the built app, including offline support, which `npm run dev` does not have |
| `npm run data` | Regenerates the country data |
| `npm run icons` | Redraws the app icons and the social preview image (needs Playwright's Chromium) |

### Where things are

- `src/game/` – all rules, as pure functions. No React, browser, clock or unseeded randomness (lint enforces this).
- `src/state/` – saved progress, settings, app updates.
- `src/ui/`, `src/screens/` – what you see.
- `src/data/` – generated files. Change `scripts/data/` instead.
- `tests/` – unit tests. `e2e/` – browser tests.

## Changing the data

Edit a file in `scripts/data/`, run `npm run data`, then `npm run check`. The build stops if a country is missing or
listed twice, or if one answer would fit two countries.

| To change | Edit |
| --- | --- |
| **Difficulty** | `difficulty.ts`: move a three-letter code between Easy, Medium, Hard and Expert |
| **Accepted answers** | `answers.ts`: add to `EXTRA_ANSWERS`. Capitals, accents, punctuation, "the" and "and" are ignored, so those variants are not needed |
| **Facts and capitals** | `facts.ts` |
| **Continents** | `continents.ts` |
| **Which parts of a country are drawn** | `shape-overrides.ts` |

After changing shapes, open `docs/contact-sheet.html`, which shows all 193.

**Do not regenerate `daily-order.json` or `duel-v1.json`.** They are frozen: changing them would give players different
Dailies for the same day and break Duel links already sent. `npm run data` leaves them alone, and tests check them.
Changing a country's difficulty does not affect them.

### Adding a twist

Write a `Twist` object in `src/game/twists.ts` and add it to `TWISTS`. It then appears in Classic and Practice. If it
needs a new kind of drawing, add a field to `TwistView` and draw it in `src/ui/Stage.tsx`.

## Deployment

1. On GitHub, open **Settings > Pages** and set **Source** to **GitHub Actions**.
2. Push to the default branch.

`.github/workflows/deploy.yml` checks, tests and builds every push, and publishes the default branch if all is well. The
base path, app scope and preview image address come from the repository's name, so a rename or a fork needs no edits.
Players with the app open are offered "Refresh to update" on the home screen, never during a game.

## Licences

| What | Licence |
| --- | --- |
| Outlines and map: [Natural Earth](https://www.naturalearthdata.com/), through [world-atlas](https://github.com/topojson/world-atlas) | Public domain; package ISC |
| Country facts: [mledoze/countries](https://github.com/mledoze/countries) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| `src/data/countries.json`, adapted from it | ODbL 1.0 |
| Heading font: Young Serif | [SIL OFL 1.1](https://openfontlicense.org/) |

The icons and preview image were drawn for this project. No licence has been chosen for the code; until the owner adds
one, all rights are reserved.

Boundaries are illustrative and imply no political position. They are Natural Earth's, as supplied, which show who
controls an area in practice.

## The Daily is not secret

Everything runs in the player's browser, so a determined player could find the answers, past and future, in the code.
Likewise, a Duel link carries a checksum that catches mistakes and casual edits, but not someone who reads the code.

## Decisions

Choices made where the brief left room.

**Countries**
- The 193 UN member states. Borders with places that are not members (such as Kosovo or Western Sahara) are not counted
  as neighbours.
- Atoll countries are drawn as enlarged dots, or they would be invisible.
- Baikonur is filled in as part of Kazakhstan, and the sea border between Sri Lanka and India is left out.
- Names are the common English ones ("Turkey", "Ivory Coast"); official and other names are accepted.
- Several capitals in the source were out of date or incomplete and are corrected in `facts.ts`.

**Daily**
- No. 1 was 1 December 2026, so the archive has something in it from the start.
- The first 60 days have no Expert countries. No country repeats until all have been used.
- The day changes at midnight on the player's own clock.
- Only wins on the puzzle's own day count towards the streak. A puzzle begun before midnight may be finished after it.
- Autocomplete is always on.

**Scoring**
- Four-choice rounds allow three guesses rather than six; a fourth would be a certainty.
- Classic's multiplier is that of each country's own level. If a continent has too few countries at a level, the nearest
  levels fill the gap, and then other continents.
- Duels have no multiplier, so the most is 1,000 points.
- One twist at a time.

**Other games**
- Time Attack leaves out Expert, and its clock does not pause.
- Survival allows one guess per country and moves up a level after 5, 8 and 10 more.
- Pass and Play does not affect saved progress.
- Put It on the Map measures to the country's nearest land, or its middle if that is nearer. Within 50 km scores full
  marks. Borders are drawn only on Easy. It tests where a country is and not its name, so it does not change mastery.
- Refreshing keeps a Daily, but loses other games in progress. The back button asks first.

**Learning**
- Answers found with hints do not count towards mastering a country. A review only moves on when it is due.
- A Quick Review asks ten different countries. Endless practice can repeat.
- Practice brings a missed country back soon afterwards as well as on its later review date.
- The capital hint is withheld where it would give away the name.

**Technical**
- TypeScript 6, because the lint tools do not yet support 7.
- `playwright-core` is pinned to one version, because the accessibility checker otherwise installs a second.
- Saved data has a version number, and older versions are migrated. Data that cannot be read is set aside, not deleted.
- Each save starts from what is stored at that moment, so a tab left open cannot undo newer progress.
- A content security policy in the built page stops it loading anything from another site.
