# Gravity Defied — browser port

The browser implementation is under [web/](web/). Start a static server from the repository root:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080/web/.

See [WEB_PORT.md](WEB_PORT.md) for implementation status and fidelity notes. The current branch contains an input/rendering prototype; original physics and MRG level decoding are still to be ported.