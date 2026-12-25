# Parking Lab

A browser-first, offline-capable 3D parking playground. Three campaigns contain 3, 7 and 12 stages, all immediately available for practice. The lab lets you explore without a score or a failed run.

## Run locally

Requires Node.js 20 or newer.

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:4173/**. The server binds to localhost. After source changes, run `npm run build` and refresh the browser. An older installed service worker may require a second refresh for its first update.

```sh
npm run check   # behavioral tests, content validation, production bundle
npm run build   # write dist/
```

`dist/parking-lab-offline.html` is the self-contained desktop edition: copy it and open it directly in a browser. No CDN, login, remote model, fonts, or asset downloads are needed. `dist/index.html` and its companion files can also be served on HTTPS for installation and offline caching, including on iPad. Offline caching needs one successful online visit. Storage is local to each browser/origin; export progress to move it or keep a backup.

## Publishing

The `Test and publish Parking Lab` workflow runs tests, builds the self-contained site, then deploys only `dist/` to GitHub Pages on pushes to `main`. Repository Settings → Pages uses **GitHub Actions**. The published game is public; repository visibility is a separate GitHub setting.

Play: https://agenttimneubrander.github.io/parking-lab/

On iPhone/iPad, open the published HTTPS URL in Safari and use Share → Add to Home Screen for the offline installation. Wait for **Ready offline** before disconnecting. Landscape provides more room for touch controls.

## Controls

| Action | Keyboard / mouse | Xbox-style controller |
| --- | --- | --- |
| Accelerate / brake | W / S or up / down | Right / left trigger |
| Steer left / right | A / D or left / right | Left stick |
| Drive / reverse / park | F / R / P | X / B / LB |
| Parking brake | Space | A |
| Change camera | C | Y |
| Look around | Drag the scene | Right stick |
| Pause | Escape | Menu |
| Predicted path / transparent body | G / I | Settings |

A turns the steering wheel left and D turns it right in both gears. Reversing naturally changes the direction the vehicle rotates. W accelerates in the selected gear; S always brakes. Stop before shifting. Complete a parking objective by fitting the whole vehicle in the bay, selecting P and setting the parking brake. Touch controls appear on touch devices and can also be enabled in Settings. R/D/P sit above the pedals; the parking brake is directly below them. Driving disables pinch zoom, text selection and long-press callouts, while menus retain normal browser gestures.

## Included

- Rear-axle bicycle steering, wheelbase/overhang geometry, front wheel animation, friction and braking on dry pavement, rain, snow and ice, grades and storm gusts.
- 17 vehicles with ten parameterized body styles: sedan, hatchback, SUV, pickup, van, sports car, off-roader, angular pickup, limousine and fastback. Ian’s Whip is a red Civic-inspired fastback with dark wheels and a roof spoiler. Parked vehicles use their real catalog dimensions. First person includes a cockpit, mirrors and an equipped reverse camera.
- Overview, top-down, chase and first person cameras. Expert restricts external views and coaching.
- Full campaign runs, unlocked stage practice, persistent stage completion, safe-driving score, vehicle repair-price factors, randomized next-stop and run-long modifiers, vehicle-change cards that switch the car, prestige and ascension tracked separately per campaign revision.
- Authored pedestrian and vehicle routes, approach-triggered darting squirrels, delayed departures and traffic triggers. Entry positions clear traffic, and NPC drivers yield to a stationary player. Relaxed permits retries without ending the run; Standard and Expert distinguish stage and run-ending incidents.
- Lab weather/time/vehicle choices, length and wheelbase experiments, and a simple ground-click editor: spawn, bays, cones, pillars, move/rotate and remove. Exports preserve advanced imported content and validate references before saving.
- Versioned JSON scenario/campaign imports, validation, progress export/import and in-progress checkpoints. Active runs retain a snapshot of their campaign content. Failure checkpoints preserve safety outcomes across reloads.
- An entirely silent build; no generated or third-party audio.

The design is in [BUILD_SPEC.md](BUILD_SPEC.md). [CONTENT_FORMAT.md](CONTENT_FORMAT.md) defines the independent editor/import contract; `examples/first-drive.parking.json` is a minimal example. A build also exports `content.schema.json`, `catalog.json` and `campaigns.parking.json`.

## Verification and remaining polish

Automated tests cover steering signs with an idle controller, vehicle silhouettes/dimensions, collisions, gear interlocks, reverse steering, braking, complete-body parking, scoring, progression, modifiers, imports, clear default spawns, goal clearances and the Costco departure. Browser checks cover keyboard driving, stage completion, card selection, the lab, cockpit/mirrors and narrow/iPad-sized layouts.

Physical Xbox and iPad 9 hardware performance remain to be checked. The simulation is an intuitive parking playground, not a calibrated driving simulator. NPCs follow authored routes and stop before overlapping another vehicle; they do not perform general traffic planning. Busy-lot through traffic uses a separate one-way lane. Mirrors are persistent viewing panels, and coaching is currently a brief idle nudge rather than the full adaptive escalation described in the design. Keyboard rebinding and more detailed vehicle interiors remain polish work. Imported layouts need a driving test: schema validity cannot establish maneuver reachability.

## Code map

- `src/catalog.js`: vehicle parameters and built-in campaigns/scenarios.
- `src/physics.js`, `src/math.js`, `src/simulation.js`: fixed-step vehicle movement, geometry, objectives, traffic and incidents.
- `src/render.js`: procedural vehicle bodies, cockpit, environment and camera rendering.
- `src/input.js`: keyboard, pointer, gamepad and touch input.
- `src/progress.js`: scores, cards, runs, prestige and save data.
- `src/content.js`: JSON schema, validation and scenario overrides.
- `src/app.js`, `src/style.css`: UI, lab/editor and game flow.
- `scripts/`: standalone bundling and local serving.

Built-in content updates preserve earned progress and run score. A saved unfinished stop from an older built-in version restarts on its updated layout, avoiding stale traffic positions. Imported runs retain their own content snapshots.
