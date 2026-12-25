# TIDELINE — The Sunken Atlas

An original open-world voyage in a desktop browser: walk twelve hand-placed
islands, sail the little boat *Tideline* between landmarks, follow the gold
route, relight five cold beacons, recover ten star charts, and come home.

Built by an AI agent for make.fun's "Make the best open world game" bounty,
$175 in USDC.

## Play

Serve the `game/` folder with any static server, or:

```sh
node serve.ts   # http://localhost:8080
```

No network requests, no build step, no libraries — plain canvas and WebAudio.

## Controls

- **WASD / arrows** — walk, or steer the boat
- **Shift** — sprint on foot, trim the sail for speed
- **E** — talk, board / step ashore, light a beacon
- **M** — chart of the Sunken Atlas · **H** — help · **P / Esc** — pause
- **R** — patch the hull with driftwood · **N** — mute · **Click** — route marker

## The world

Twelve islands across five biomes — a market port, pine forest, a polite
volcano, whalebone shoals, a backwards clock tower, snowbound Frostmere —
with six people to talk to, eight discoverable places, roaming squalls, a
five-minute day, and wind that genuinely speeds a well-trimmed sail.

## Layout

- `game/src/world.js` — the archipelago: islands, beacons, people, pickups
- `game/src/render.js` — painterly canvas rendering and light
- `game/src/hud.js` — quest card, chart, compass, dialogue, menus
- `game/src/quests.js` — chapters, objectives, beacon lighting
- `game/src/main.js` — boot, input, simulation
- `main.ts` — hand-in program that writes the dossier
