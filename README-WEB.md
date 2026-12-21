# Gravity Defied — browser port

The browser implementation is under [web/](web/). Start a static server from the repository root:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080/web/.

See [WEB_PORT.md](WEB_PORT.md) for implementation status and fidelity notes. The current branch parses the original MRG archive (all 30 included tracks) and displays its track list and geometry. Bike movement is a provisional browser simulation; the original Physics.java integrator and sprite rendering are still to be ported.