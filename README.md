# aurora-atoll-kite-courier

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/jayaalmuaziz-jpg/aurora-atoll-kite-courier/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/jayaalmuaziz-jpg/aurora-atoll-kite-courier/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Aurora Atoll — Kite Courier**: a complete, original open-world courier
adventure on one hand-authored island that plays offline in a desktop
browser from its own static files. Entered in the make.fun bounty
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

https://make.fun/bounty/best-open-world-game-20261224-0000

Cross the atoll on foot, by Sun Scooter, Wind Cart or Dune Jeep, or sail
the Lagoon Skiff. Follow the golden quest route through a six-stage
courier chain — Lantern Harbor → Driftwood Market → Aurora Lighthouse →
Aurora Shard hunt → Dawn Temple — meet 7 islanders, discover 10
landmarks, gather coins and shards, and light the Festival of First
Light under a painted aurora sky.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8080
# then visit http://localhost:8080
```

- `WASD` / arrow keys move, `Shift` sprints (stamina), `E` talks to
  islanders and hops on/off vehicles, `M` opens the big map with the
  golden quest route, `P` pauses.
- Minimap with live objective marker, day cycle with aurora at night,
  particles, synthesized WebAudio sound, fireworks finale.
- Every visual is procedural canvas art and every sound is synthesized —
  no assets, no network requests.

## Layout

- `game/index.html` + `game/style.css` — page shell
- `game/src/world.js` — island data: coast, roads, landmarks, islanders,
  vehicles, quest chain, deterministic scatter
- `game/src/audio.js` — synthesized sound effects
- `game/src/main.js` — movement, vehicles, quests, camera, rendering,
  HUD, minimap, big map, title and finale
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game in play

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
