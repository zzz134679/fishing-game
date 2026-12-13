[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![make.fun rank](https://make.fun/badge/best-fishing-game-20261213-1200/zzz134679/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![make.fun reward](https://make.fun/badge/best-fishing-game-20261213-1200/zzz134679/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# 金钩湖 — Golden Hook Lake

An original fishing game for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).
One screen, one lake, one 90-second day: cast from the dock, read the
bobber, and fight the fish on a tension line — too slack and it escapes,
too tight and the line snaps. Deeper water holds rarer fish, and the golden
dragonfish only shows at dusk.

## How to play

Serve `game/` with any static HTTP server and open `game/index.html` in a
desktop browser — the game runs fully offline, no network requests:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

- **Cast:** hold Space or the mouse to charge the cast, release to throw —
  farther means deeper water and rarer fish
- **Bite:** watch the bobber — two nibbles, then a big splash and a "!" —
  press Space or click within the window to strike
- **Reel:** hold to reel in, release to ease off; keep the tension out of
  the red zone and off the bottom or the fish snaps the line / escapes
- **Day:** 90 seconds, morning → noon → dusk; reach 400 points to win the
  day; catches build a combo and fill the 8-species collection
- **Shop:** press B for the lakeside tackle shop (the clock pauses) — a
  long rod, carbon line and a spinner lure, bought with coins you earn
- **Keys:** Enter to start, R to fish another day, B shop, M mute

## What's inside

- `game/index.html` + `game/src/*.js` — the whole game, plain canvas, no
  libraries, no assets: `config.js` (species, tuning, palette),
  `fish.js` (swimming, depth bands, bite odds), `input.js` (keyboard +
  mouse), `audio.js` (synthesized WebAudio sounds), `render.js` (sky by
  time of day, layered water, species-drawn fish, HUD, screens),
  `main.js` (cast → bite → reel state machine + game loop)
- `screenshots/` — four real renders of the game in a browser: the cast,
  the bite, the reeling fight, the end-of-day results
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
