# Browser port status

The browser implementation lives in `web/` and uses the original repository assets.

## Implemented

- Responsive browser shell, keyboard and multitouch controls, difficulty/track/league selection, start-gate timing, pause/resume, restart and finish/crash overlays; persisted original-style perspective, shadow, sprite, look-ahead camera and vibration settings, plus confirmation-protected record/progress reset actions.
- Original MRG archive decoding: CP1251 names, big-endian offsets, delta/escape point encoding, and all 30 original tracks.
- Original point packing/filtering and start/finish marker selection.
- Fixed-point 16.16 helpers with Java-style signed 32-bit conversion and the original `Physics._doIII()` length approximation.
- Motorcycle state storage follows the original `Physics.m_Hak[6]` / `k.m_ifan[6]` layout: six body elements, each with six state slots.
- Fixed-point body initialization, per-league motor/steering/braking parameters and original suspension spring/damping constants, structural constraint anchors, two-buffer integration, throttle/brake/lean controls, rear-wheel torque, Loader-range terrain closest-point classification, summed near-contact normals and a first collision impulse-response port and original wheelbase break thresholds.
- Fixed 20 ms (50 Hz) simulation tick with an adaptive fixed-point collision/substep state machine: subdivides hard contacts, iterates near-contact impulses and handles frame break thresholds.
- Original rider/frame anchor geometry, articulated pose interpolation, rotating wheel spokes, animated start/finish flags, perspective track projection, dynamic track shadow, smoothed camera and progress bar.
- Original three-place, per-track/per-league high score tables with three-character player initials, tie ordering, time cap and migration of earlier browser best times; track/league unlock progression and next-track advancement.
- Import of original-format custom MRG packs and a way to switch back to the original archive.
- Installable/offline PWA shell with a root-scope service worker caching the original track and sprite assets.
- 62 Node tests plus a Java reference workflow. The headless harness compiles the original `Physics.java` and compares all six bodies (position, velocity, angle and spin) against JavaScript after 60 ticks in all four leagues, without contact, on flat/sloped/curved terrain, and on the first real MRG track. The first original track is also checked over 120 consecutive ticks in all four leagues. The Java workflow also regenerates and diffs the committed reference snapshots; its Loader test double mirrors the original segment-range and collision-classification routine.

## Remaining work before calling it a faithful full port

- Validate the adaptive `_uII()` state machine and each `_caIV()` collision response against Android reference states; the browser implementation is now adaptive but still needs deterministic parity fixtures.
- Capture deterministic state-by-state fixtures from the original Android engine for each league, representative tracks, inputs, wheel contacts and crashes. Current all-track tests are stability/behavior smoke tests, not parity proofs.
- Validate the exact crash/finish state codes and all edge cases, including rider/vehicle separation and the original auto-balance path when enabled.
- Finish exact camera smoothing and perspective/shadow parity; the browser renderer ports the main geometry but still needs screenshot comparisons for sprite transforms, dimensions, layering and animation timing.
- Recreate the remaining original menu screens and fine-grained settings/progression details. The browser menu implements the core selectors, unlock flow, records, reset actions and custom MRG import, but not every Android menu screen.

The current browser build is an actively tested work in progress. It is not yet a complete or verified one-to-one copy of the Android game.

## Run locally

From the repository root:

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080/` (redirects to the game) or `http://localhost:8080/web/`.

Run tests with:

```sh
npm run test:web
```
