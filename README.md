# PixelMaker Mobile

Touch-first, offline-first 2D GameMaker-style studio for Android and mobile browsers.

## Features

- Pixel sprite editor with animation, onion skin, and a retro palette
- GameMaker-style objects with visual Event → Action rules
- Multi-room tile/object placement
- Procedural Web Audio sound effects
- Instant Play Mode with on-screen D-pad and A/B buttons
- Single-file HTML5 export for itch.io or GitHub Pages
- Starter templates: Sky Hopper, Dungeon Quest, Outpost Defense

## Develop

```bash
npm install
npm test
npm run dev
```

Production build:

```bash
npm run build
```

The Vite `base` is `./`, so the same build works at `/pixelmaker-mobile/` on GitHub Pages and from a Capacitor Android WebView.

## Privacy

PixelMaker Mobile is offline-first, collects zero personal data, has no ads, and has no accounts. See `public/privacy-policy.html`.
