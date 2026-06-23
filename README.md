# Roadmap Tracker — PWA

Generic version. Build your own roadmap — any number of tracks, any names, any colors.
Not tied to any specific goals. Offline-first, no backend, no account.

## What's inside
- `index.html` — app shell, 5 tabs (Dashboard, Tasks, Progress, Log, Tracks)
- `styles.css` — dark premium theme
- `app.js` — all logic, localStorage persistence
- `manifest.json` — PWA config
- `sw.js` — service worker, offline caching
- `icons/` — app icons

## How it works
1. Open app → Tracks tab → create a track (name + pick a color) — e.g. "Career", "Fitness", anything
2. Add roadmap steps inside that track card — your own plan, your own words
3. Tasks tab → add daily tasks, tag each to a track
4. Progress tab → update % complete per track anytime, optionally log what you did
5. Dashboard → daily overview + all track progress bars
6. Set a deadline countdown for whatever's next — exam, launch, deadline, anything

No tracks ship by default — first thing every new user does is build their own.

## Deploy — GitHub Pages

1. github.com → New repository → name it → Public → Create
2. Upload all files in this folder (keep `icons/` as a subfolder)
3. Repo → Settings → Pages → Source: branch `main`, folder `/ (root)` → Save
4. Live in ~1 min at `https://USERNAME.github.io/REPO-NAME/`

## Install on phone

- Android (Chrome): open URL → ⋮ menu → "Add to Home screen"
- iPhone (Safari): open URL → Share icon → "Add to Home Screen"

## Use on PC

Open same URL in any browser. Optional: click install icon in address bar (Chrome/Edge) for standalone window.

## Important

Offline-only storage. Phone and PC have separate data — not synced.
Backup: DevTools console → `copy(localStorage.getItem('roadmap_tracker_data_v1'))`
