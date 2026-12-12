# Jalopy Jump

A 2D one-button physics car game built for tablets. It's written in **TypeScript + HTML5 Canvas**, bundled with **Vite**, and has no other runtime dependencies.

**Play online:** https://egibson873.github.io/jalopy-jump/ (on a tablet, use "Add to Home Screen" to get a full-screen app). Every push to `main` rebuilds and republishes it through GitHub Actions.

## Controls
- **Hold anywhere on the screen** (or Space / ↑ / → / W / D) to press the gas.
- **Let go** to slow down.
- **Hold while in the air** to backflip. Each landed flip gives points and bonus coins.
- **Land perfectly** (level, all wheels down together) for a nitro boost. Flips give a boost too: more flips, more boost.
- **Tap a power-up button** on the left (or keys 1-6) to use one you bought.
- **Land upside down** and you crash: the level restarts.

## Modes
- **Levels**: 24 levels across 8 themes (Jungle, City and low-gravity Galaxy open after level 3). Volcano gaps are filled with lava. Earn ★ for finishing, ★ for grabbing 70% of the coins, and ★ for hitting the flip target.
- **Endless**: a random, jump-packed track sized to your car that gets harder until you crash. Pays metres ÷ 4 in coins.
- **Monster Chase**: outrun a monster that keeps speeding up. Flips and perfect landings stun it.
- **Race**: 13 races from sprints to epic-length; you against 4 computer drivers. Your car is solid; theirs are see-through. Finishing top 3 unlocks the next race.
- **Challenges**: 20 goals, such as a double flip, coin dodging or a speed run.
- **Shop**: 14 cars (you start with the Red Jalopy), 3 upgradeable stats per car (better cars cost more to upgrade), 15 trail effects, and 6 one-use power-ups.

Progress is saved on the device (localStorage).

## Run it
```bash
npm install
npm run dev        # open the printed "Network" URL on a tablet on the same Wi-Fi
npm run build      # production build in dist/
npm run sim        # headless check: every track is beatable by the starter car and a maxed car
npm run smoke      # headless run of every game mode
npm run rules      # checks lava, power-up, boost and pricing rules
npm run terrain    # stress test: which terrain causes wipeouts on random tracks
```

## Putting it on a tablet
- **Quickest**: deploy `dist/` to any static host, open it in Safari or Chrome on the tablet, then choose *Add to Home Screen*. It launches full-screen in landscape.
- **App Store / Play Store**: wrap it with [Capacitor](https://capacitorjs.com):
  `npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android && npx cap init "Jalopy Jump" com.example.jalopyjump --web-dir dist && npm run build && npx cap add ios && npx cap add android`

## Code map
| Path | What it does |
|---|---|
| `src/game/physics.ts` | Car physics (3-particle rigid body, flips, crash detection) |
| `src/game/track.ts`, `generator.ts` | Track geometry with gaps; seeded level, race and endless generation |
| `src/game/ai.ts` | Computer driver (also used for the menu demo) |
| `src/game/session.ts` | Rules for each mode: scoring, coins, crashes/respawns, finish, challenge goals |
| `src/game/scenery.ts` | Jungle, city and galaxy backdrops, lava pools, the chase monster |
| `src/game/render.ts`, `carArt.ts`, `fx.ts` | Drawing: parallax themes, cars, trails, popups |
| `src/data/*` | Cars, effects, power-ups, levels, races, challenges — tweak the game here |
| `src/ui/*`, `src/app.ts` | Menus, shop, HUD, results, rewards |

## Not done yet
- **Online races with real players**: this needs a server (for example a WebSocket service). The race code already treats every car as a driver with its own controller, so a network-controlled driver can replace a computer one.
- No music yet; sound effects are generated in code.
