# Browser port status

This branch starts the browser implementation in `web/`.

## Current state

- Responsive Canvas shell and classic-style title/menu.
- Keyboard and multitouch input plumbing.
- Fixed 16.16 arithmetic helpers based on the original `FPMath.java` representation.
- Original MRG header and track-record parser, including CP1251 names and delta/escape-coded points.
- Track selection and rendering from the original `assets/levels.mrg` archive.
- Fixed 16.16 arithmetic helper module and Node tests.
- Verified the repository's original 5,123-byte MRG archive: 3 groups, 10 tracks per group, all 30 records parse to their expected byte boundaries, preserving the original monotonic-point filtering.
- Provisional bike simulation and responsive keyboard/touch controls.

## Fidelity warning

This is **not yet a faithful playable port**. The current chassis motion is a temporary preview, not a translation of `Physics.java`; the sample terrain is not decoded from `assets/levels.mrg`. Do not describe this build as an exact Gravity Defied clone yet.

## Next implementation steps

1. Port `FPMath.java` exactly, including Java 32-bit overflow semantics.
2. Translate the complete `Physics.java` integrator and collision handling, preserving fixed timestep and state transitions.
3. Port `Reader.java`, `LevelHeader.java`, `Level.java`, and `Loader.java`; decode the original MRG level archive.
4. Recreate original rendering/assets and menu flow.
5. Build deterministic comparison fixtures against the Android implementation and tune browser input latency.

Run locally with any static HTTP server, e.g. `python3 -m http.server 8080` from the repository root, then open `/web/`.
