# Abyssal Garden

**[Play Abyssal Garden on GitHub Pages](https://ale4224.github.io/abyssal-garden/)**

Grow a luminous reef, hatch companions and explore the depths at your own pace. Sound starts muted. Use the speaker button for the underwater score and effects. The settings menu includes reduced motion and a game guide.

For offline play, [download the single HTML file](https://github.com/Ale4224/abyssal-garden/raw/refs/heads/main/docs/index.html) and open it in a modern browser. To move progress between the offline and hosted games, use **Settings → Export** in one and **Settings → Import** in the other.

## Your first dive

1. Tap the glowing jellyfish to collect Lumen. Buy Glowkelp with the price button. Select the species name or illustration for its total output and next milestone.
2. Open **Hatchery** and hatch the free clownfish. All the companions you hatch boost the garden, including those you leave resting.
3. Start **Kelp Crossing** under **Expeditions**. Repeat dives are enabled at first, so you can leave the reef alone. Hatch the eggs when you return, then switch routes to find the other species.
4. Play **Tidal Pulse** whenever it is ready. Stop the moving marker on gold, pop five bubbles, or tap four numbers in order. A challenge is available every 22 seconds. Reduced motion skips the moving marker.
5. Check **Journal → Goals** to collect permanent bonuses. **The Heart** shows the four conditions for restoring the garden. You can keep playing after the ending.

## Progression

- Nine garden species earn Lumen. Each species doubles its own total production at level 10, level 25 and every 25 levels after that. The rate in a shop row shows the increase for the selected purchase.
- Auto-grow checks every minute. It budgets up to 75% of newly earned Lumen for purchases. You can spend the full balance yourself, and part of the income stays available for permanent upgrades. Turning auto-grow off releases the budget.
- Sunlit Reef, Emerald Ruins and Starlit Abyss each have three routes. Change your view with the region selector under the title. Companions rank up at 1, 3, 10, 25 and 50 hatches.
- The first rebirth requires 100 billion Lumen earned in one run. Each fourfold increase in that total adds one more pearl. All pearls count toward a production multiplier of 1 + √pearls. Rebirth resets current Lumen and garden levels. Companions, expeditions, regions, the 15 upgrades and the 24 Journal goals persist.

## Saves

The game saves in this browser every few seconds and on leaving the page. Offline income and repeated expeditions catch up for up to 24 hours per absence. Open one copy at a time. Use **Settings → Export** before moving the file, changing browsers, clearing site data or playing on another device. Use **Import** and confirm to resume from that file. Browser storage for local files can vary by device and browser.

## Balance checks

The automated campaign in [tests/game.test.ts](tests/game.test.ts) manages upgrades, hatching, routes and goals once an hour. It takes the first three available rebirths at those check-ins. Active play also models one tap every five seconds and 80% pulse quality every 22 seconds.

| Simulation | First rebirth available | Rebirths taken at hours | Heart restored |
| --- | --- | --- | --- |
| Active | 2 h 51 min 30 s | 3, 5, 6 | Hour 9 |
| Idle | 3 h 40 min 43 s | 4, 6, 7 | Hour 11 |

These are simulation results. Check-in frequency, timing, upgrades and play decisions all affect the outcome. The idle simulation uses no taps or challenges. Both styles can finish the story. Some optional Journal goals reward active play.

## Development

Use Node.js 22. Install dependencies with `npm ci`. The maintained source lives in [src](src). Run `npm run dev` for local development or `npm run build` to generate the standalone game in `dist/index.html`, `Abyssal Garden.html` and [docs/index.html](docs/index.html).

GitHub Pages serves the `docs` folder on `main`. To publish an update, run `npm run build` and commit the updated `docs/index.html` alongside the source changes before pushing to `main`.

- `npm test` runs the economy, campaign, offline and save tests.
- `npm run smoke` uses installed Chrome to play through the built file with a simulated clock, including mobile layout, backups and recovery. Use `npm run smoke -- --live` to check the published game in a fresh browser session.
- `npm run screenshots` captures the three regions with example progress in a temporary Chrome profile.
- `npm run art` packages the original illustrations for the browser. The [art notes](ART.md) include all six prompts and asset locations. The [notices](NOTICES.txt) include the licenses of the bundled fonts and runtime libraries.
