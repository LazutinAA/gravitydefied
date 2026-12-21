# Browser port status

The browser implementation is under `web/`.

## Implemented

- Responsive Canvas shell, original Gravity Defied logo and original bike/flag PNG sprites.
- Keyboard and multitouch controls, level selector and timer.
- Original MRG archive header and track-record decoder (CP1251 names, big-endian offsets, delta and escape-coded points).
- Original point packing/filtering semantics from `Level.unpackInt()` and `Level.addPoint()`.
- Start/finish marker point selection copied from `Loader.load()`; start/finish world coordinates use the same 1/8192 scale implied by the Android camera transform.
- Fixed 16.16 arithmetic primitives, including the original `Physics._doIII()` length approximation.
- The checked-in `assets/levels.mrg` archive was parsed independently: 3 groups, 10 tracks each, all 30 records end at the expected byte offsets.

## Not yet faithful / release blockers

- Bike movement, balance, suspension, wheel contact, collision response, crashes and finish-state timing are still a provisional browser simulation. They are **not** a translation of `Physics.java`.
- Track rendering currently draws the original track polylines, but does not yet reproduce the Android renderer's perspective, shadow and camera calculations.
- Rider and bike sprites are reused from the original asset set, but their articulation, rotations, layering and animation are not yet matched to `GameView.java`.
- The original menu, leagues, saved progress, level records and user-installed MRG packs are not yet implemented.

## Next implementation steps

1. Port the original `Physics.java` state integrator, all six body/wheel nodes, constraints and collision solver without replacing its fixed-point arithmetic with floating-point approximations.
2. Port `Loader._anvI()` and level geometry queries so wheel contacts use the same collision classification as Android.
3. Match camera/perspective/shadow and sprite articulation from `GameView.java`.
4. Port original input mapping, restart/finish transitions, leagues and progress.
5. Add deterministic fixtures comparing per-tick state against the Android engine before calling the browser port faithful.

## Run

From the repository root:

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080/web/`. Node tests: `npm run test:web`.
