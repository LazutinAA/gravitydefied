# Gravity Defied — browser port

The browser implementation is under [web/](web/). Start a static server from the repository root:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080/ (redirects to the game) or http://localhost:8080/web/ in a modern browser.

## Controls

- `← / →`: rider lean
- `↑`: throttle
- `↓`: brake
- `R`: restart the current track
- `Esc`: return to the level menu

The on-screen buttons support touch and multitouch. Choose a track group, track and physics league in the menu. Use **ЗАГРУЗИТЬ MRG-ПАК** to import an original-format custom level archive. Three-place per-league records with player initials and unlocked tracks/leagues are stored locally. Finishing a track unlocks the next one; completing a difficulty group unlocks the next group and physics league. The PWA manifest and service worker allow installation and offline launch after the first successful load.

The port loads the original 30 MRG tracks and original visual assets. It now has the original six-body/six-state fixed-point physics foundation, basic throttle/brake/lean and wheel torque, terrain contact, perspective track rendering, rider/frame articulation, animated flags and local records. It is still a work in progress: the adaptive collision solver, several crash/finish edge cases, complete menu/progression and exact Android state parity remain unfinished.

See [WEB_PORT.md](WEB_PORT.md) for the implementation status and remaining parity checklist. Run tests with `npm run test:web`.
