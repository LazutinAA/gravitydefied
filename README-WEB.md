# Gravity Defied — browser port

The browser implementation is under [web/](web/). Start a static server from the repository root:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080/ (redirects to the game) or http://localhost:8080/web/ in a modern browser.

## Controls

- `← / →`: rider lean
- `↑ / W / Space`: throttle
- `↓ / S`: brake
- `R`: restart the current track
- `P / Esc`: pause or resume the current run; use the pause screen to return to the level menu

The on-screen buttons support touch and multitouch. Choose a track group, track and physics league in the menu. The built-in **РЕДАКТОР УРОВНЕЙ** lets you draw and move track points, set start/finish markers, save levels in this browser, and import/export level JSON files. Use **ЗАГРУЗИТЬ MRG-ПАК** to import an original-format custom level archive. The **НАСТРОЙКИ** panel controls perspective, shadows, rider/bike sprites, look-ahead camera and vibration. Three-place per-league records with persistent player initials, Android-style tie ordering and unlocked tracks/leagues are stored locally. Finishing a track unlocks the next one; completing a difficulty group unlocks the next group and physics league. The PWA manifest and service worker allow installation and offline launch after the first successful load.

The port loads the original 30 MRG tracks and original visual assets. It now has the original six-body/six-state fixed-point physics foundation, throttle/brake/lean and wheel torque, terrain contact, an initial adaptive collision time-step solver, perspective track rendering, rider/frame articulation, animated flags and local records. It is still a work in progress: collision edge cases, original menu flows, and deterministic state-by-state Android parity remain unverified.

See [WEB_PORT.md](WEB_PORT.md) for the implementation status and remaining parity checklist. Run tests with `npm run test:web`.
