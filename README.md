# Operation Noodle

**[Play in your browser](https://dills122.github.io/operation-noodle/)** · [Deployment status](https://github.com/dills122/operation-noodle/actions/workflows/pages.yml)

Catherine’s secret code name is Agent Noodle. Serena has only told six people.

[![Catherine onstage at the Vienna Opera House with a worried fox and a very well-dressed pigeon](docs/vienna.png)](https://dills122.github.io/operation-noodle/)

A point-and-click spy adventure for kids, inspired by the illustrated CD-ROM games of the school computer lab. Solve three cases in any order, collect passport stamps, and see how many times you can ring the bell before somebody complains.

## Choose a case

Press **Start game** to learn the ropes at headquarters, or open **Case files** to pick a city.

| Assignment | What you’ll do |
| --- | --- |
| 001 · The Budapest Briefcase | Recover a torn train ticket, interview three witnesses and match each bag to its owner. |
| 002 · The Missing Maestro | Copy the piano’s flashing shapes, then aim the spotlight to find a missing conductor. All cues work with the sound off. |
| 003 · The Midnight Post | Turn the pieces of a postcard to reveal a destination and steer a gondola through Venice to collect two stamps. |

## Your first clue

Answer the red phone and open Serena’s yellow file. Turn on the magnifying glass and tap the gold star on the phone. Stars lead to clues, blue dots mark things to play with, and check marks show what you’ve already found.

Tap or click the floor to walk and people to talk. In Budapest, tap a drink or luggage tag and then its destination, or drag it into place. For a small screen, try landscape orientation.

| Key | Action |
| --- | --- |
| Arrow keys | Walk in city scenes or aim the spotlight when focused |
| L | Toggle the lens |
| H | Ask for a hint in the scene |
| N | Open the field notebook |
| M | Open the map |
| ? | Open the field manual and separate music and effects controls |
| Tab, Enter | Focus and activate controls |

Use the speaker menu to switch cases. Progress and volume save locally when browser storage is available. A different browser, device or offline copy has its own save. Audio starts after your first interaction.

## Build and play offline

Use Node.js 22 and npm. The game needs no API keys or runtime dependencies.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check
```

Open **dist/index.html** in a browser. Copy that file anywhere for offline play. It includes the images, fonts, soundtrack and scripts. Run `npm run build` to regenerate it after edits.

## Project guide

- `src/scene.html` and the stylesheets define the stage, controls and dialogs.
- `src/game.js` handles movement, sound, storage and input. `src/intro.js`, `src/lens.js` and `src/detective.js` guide the first investigation.
- `src/cases.js` contains Budapest. `src/assignments.js` manages case selection and stamps. `src/theater.js` and `src/post.js` contain Vienna and Venice.
- `build.cjs` packages the game. `check.cjs` checks the assembled scripts, assets and license texts.

[GitHub Actions](.github/workflows/pages.yml) checks pull requests to `main`. Pushes to `main` and manual runs on that branch also deploy `dist/` to GitHub Pages.

See [notices and credits](NOTICE.md) for the game artwork, soundtrack, Playroom Arcade and font licenses.
