# Browser port status

The browser implementation lives in `web/` and runs against the original repository assets.

## Implemented

- Responsive browser shell, keyboard and multitouch controls, level selection, timer, restart and finish/crash overlays.
- Original MRG archive decoding: CP1251 names, big-endian offsets, delta/escape point encoding, and all 30 original tracks.
- Original point packing/filtering and start/finish marker selection.
- Fixed-point 16.16 helpers with Java-style signed 32-bit conversion and the original `Physics._doIII()` length approximation.
- Motorcycle state storage follows the original `Physics.m_Hak[6]` / `k.m_ifan[6]` layout: six body elements, each with six state slots.
- Fixed-point body initialization, per-league mass/anchor/braking parameters, structural constraint anchors, two-buffer integration, original throttle/brake/lean logic, rear-wheel torque, terrain closest-point classification, collision impulse response and original wheelbase break thresholds.
- The browser runs a fixed 20 ms (50 Hz) simulation tick, split into two smaller fixed-point integration substeps with repeated near-contact resolution while the original adaptive collision loop is being completed.
- Original rider/frame anchor geometry, articulated sprite placement, rotating wheel spokes, animated start/finish flags, perspective track projection, smoothed camera and progress bar.\n- Per-track best times and original-style track/league unlock progression are saved locally in the browser; the next-track action advances through unlocked tracks. Original-format custom MRG packs can also be imported.\n- Installable/offline PWA shell with a service worker and cached original track/sprite assets.
- GitHub Actions runs syntax checks and Node tests against the original MRG archive and physics fixtures.

## Remaining work before calling it a faithful full port

- Finish the exact input/lean/brake/wheel-torque logic (`_pvV`, `_qvV`) and adaptive collision/substep solver (`_uII`), including all collision edge cases.
- Complete and validate the `Loader._anvI()` collision classification over all nearby track segments and the exact `_caIV()` collision response against Android reference states.
- Port finish/crash state transitions, camera follow and perspective/shadow calculations.
- Replace the temporary bike drawing with the complete `Physics._ifiV()` / `GameView` sprite articulation, rotations, layering and wheel animation.
- Recreate the original menu, league selection, saved progress/records and custom MRG pack handling.
- Add deterministic state-by-state fixtures captured from the original Android engine across multiple tracks, inputs and collisions. Current tests simulate up to 120 ticks on all 30 tracks with throttle/lean/brake inputs, verify flat-ground wheel traction, validate the offline PWA cache and check collision-state finiteness, but do not establish full Android parity.

The current browser build is an actively tested work-in-progress. It is not yet a complete or verified one-to-one copy of the Android game.

## Run locally

From the repository root:

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080/web/`.

Run tests with:

```sh
npm run test:web
```
