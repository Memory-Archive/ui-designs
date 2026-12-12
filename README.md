# Dawenha — Constellation UI

Interactive prototype of the Dawenha app design. Every memory is a star and every place is a constellation. All 23 screens are playable in the browser, with their real interactions: tap, drag, hold and fling. The screens link to each other like the real app. If you stop for a few seconds, a glowing "ghost finger" shows you what to try.

## Open it

- **Online:** turn on GitHub Pages for this repo (Settings → Pages → Branch: `main`, folder `/ (root)`). The prototype is then at `https://memory-archive.github.io/ui-designs/`.
- **On your laptop:** run a tiny local server in this folder, then open http://localhost:8000.
  ```
  python -m http.server 8000
  ```
  Opening `index.html` by double-click also works, but the screen list won't highlight the current screen.

`index.html` shows the app in a phone frame, with every screen listed beside it. Each screen also works on its own, e.g. `screens/Sky.html`, and fills a phone screen when opened on a phone.

## Screens

| Flow | Screens |
|---|---|
| Welcome | Splash, Onboarding, Login, Register, Forgot |
| Your sky & memories | Sky (home), Timeline, Compose, Throw, Memory, EditMemory, ThenNow |
| Places | Places, Elastic (place details), AddPlace |
| You | Profile, EditProfile, Favourites, Drafts, Settings, AppLock (demo PIN `2026`) |
| Static look | Main (dark), StarsLight (light) |

## How it's built

- `screens/*.html`: one file per screen. Each has its layout in a `<template>`, and its behaviour (canvas physics, gestures, state) in a `Component` class.
- `screens/dc-lite.js`: a small runtime that fills the template from the component's values (`{{holes}}`, `<sc-if>`, `<sc-for>`), wires the `on*` handlers, and re-renders on `setState`.
- `screens/assets/`: the sample photos.
- Fonts: Bricolage Grotesque and Space Grotesk, from Google Fonts.

Palette: background `#060914`, mint `#6EF0C2`, glow `#2FE0A0`, text `#E8F4EF`, muted `#8FA6A0`.

This is the design reference for the Flutter app. The data is sample data (128 memories, 34 places).
