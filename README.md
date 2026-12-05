# LEND
Peer-to-peer rental marketplace for Azerbaijan

## Run locally

```bash
npm install
npm run dev      # dev server at http://localhost:5173
npm run build    # single self-contained file at dist/index.html
```

The whole app lives in `src/App.tsx` and runs on sample data (no backend yet).

## Features

- Azerbaijani, Russian and English (`src/i18n/`), light and dark mode
- Listings with real photos, date calendar, rent-vs-buy, delivery option
- Ready kits for occasions (incl. seasonal: New Year, Baku F1, Iftar)
- Baku Metro map and metro filter, "Ask Baku" request board
- Chat with owners (demo auto-replies), owner profiles, saved items
- QR code handover at pickup and return, rental timeline, points and levels
- Split the cost with friends, pickup photo/video check
- Discover: full-screen swipe feed
- Installable on phones (web app manifest + service worker in `public/`)

All data is sample data in the browser; nothing is saved to a server yet.

## Photos

Product photos in `src/photos/` come from [Unsplash](https://unsplash.com) and are used under the
[Unsplash License](https://unsplash.com/license) (free for commercial use, no attribution required).
