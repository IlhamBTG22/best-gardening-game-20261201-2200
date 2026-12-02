# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/IlhamBTG22/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/IlhamBTG22/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original 2D gardening game for the browser. Plant seeds in raised beds,
keep the soil moist with your watering can, shoo aphids, and harvest crops
for coins before the 10-day season ends. Rain waters everything for free;
sunny days dry the beds faster. Reach 500 coins by the end of Day 10 to win
the season.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static file server). Mouse does the gardening; keys 1–4 pick tools, Q/W/E/R
pick seeds, Space ends the day early, P pauses.

## Hand in

`node main.ts` copies `game/` and `screenshots/` to `/output` (or
`MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the vendored make.fun
library in `vendor/makefun-game.ts`.
