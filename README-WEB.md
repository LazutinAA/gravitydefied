# Gravity Defied — browser port

The browser implementation is under [web/](web/). Start a static server from the repository root:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080/web/.

The port loads the original 30 MRG tracks and original visual assets. The browser physics now uses the original six-body/six-state layout and fixed-point integration as its foundation, but input, collision edge cases, rendering and progression are still being ported and verified. It is not yet a complete Android-equivalent release.

See [WEB_PORT.md](WEB_PORT.md) for implementation status and the remaining parity checklist. Tests: `npm run test:web`.
