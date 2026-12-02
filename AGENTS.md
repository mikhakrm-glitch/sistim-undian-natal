# pengundian-natal — Agent Notes

Door prize draw app for the Christmas event at GPT. Kristus Raja Tewah on 8 December 2026.
User-facing docs: `README.md` (developers) and `PANDUAN-PANITIA.txt` (event operators). Both are in Indonesian.

## Architecture

- `app/`: plain HTML/CSS/JS, no build step. The same files run in two places:
  - the **Electron** desktop app, loaded with `loadFile`;
  - the **GitHub Pages** demo, where the whole `app/` folder is deployed as the site root.
- `app/shared/undian.js`: the **only** randomness and draw logic. It uses `crypto.getRandomValues` with rejection sampling.
  It is published for public audit, so keep it small, readable, and dependency-free. Tests are in `test/undian.test.js`.
- `app/shared/bridge.js`: the message bus between dashboard and projector. It uses Electron IPC (`window.electronBus`)
  or `BroadcastChannel` in the browser. It also handles storage: a JSON file in Electron, `localStorage` on the web.
- `app/control.*`: the dashboard. It owns all state, picks the winner, and sends `sync` / `spin` / `skip` messages.
- `app/display.*`: the projector screen. It only renders what the dashboard sends.
  `display.html?demo=1` is a standalone demo for phones.
- `app/index.html`: the public landing page. It explains how the draw works, runs a fairness test, and shows the source code.
- `electron/main.js`: opens the dashboard on the primary display. It opens the draw window fullscreen on the first
  **non-primary** display, and moves it again on `display-added/removed/metrics-changed`.
  Data is saved to `data/undian-data.json` next to the exe, or in the project's `data/` folder in dev.

## Commands (run inside this folder)

```powershell
npm install        # if electron.exe is missing afterwards: node node_modules\electron\install.js
npm start          # run the app in dev
npm test           # run node:test on the draw logic
npm run build      # portable build -> dist\Pengundian-Natal-win32-x64\ (copy PANDUAN-PANITIA.txt into it)
```

To preview the web demo: `python -m http.server 8765 -d app`.

## Deploy

- Repo: https://github.com/mikhaprive-flows/pengundian-natal-gpt-tewah-2026 (public, branch `main`).
- `.github/workflows/pages.yml` runs the tests and deploys `app/` to Pages on every push that touches `app/**`.
- Live site: https://mikhaprive-flows.github.io/pengundian-natal-gpt-tewah-2026/
- Ask the user before pushing, because a push redeploys the live demo.

## Gotchas

- In CSS that sets `display` on an element, `hidden` does not hide it. Both stylesheets have `[hidden]{display:none!important}`.
- Default texts are fixed by the user: the title "Door Prize Natal 8 Desember 2026", the sub-title "GPT. KRISTUS RAJA TEWAH",
  and the greeting "Selamat Hari Natal — Tuhan Yesus memberkati". Keep them unless asked.
- The dev machine uses 125% display scaling. Electron reports logical bounds, but window rectangles are physical pixels.
