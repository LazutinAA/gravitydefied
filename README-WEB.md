# Gravity Defied — browser port

The browser implementation is under [web/](web/). Start a static server from the repository root:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080/web/.

See [WEB_PORT.md](WEB_PORT.md) for implementation status and fidelity notes. The current branch loads all 30 original MRG tracks and uses original game logo/bike/flag assets. Bike movement is still a provisional simulation; the original Physics.java integrator and exact rendering remain to be ported.