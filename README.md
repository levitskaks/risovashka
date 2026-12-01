# Рисовашка

A free, offline-capable drawing-lessons web app for a child (inspired by the
idea behind Simply Draw, with no subscription, ads, accounts or tracking).

**Play:** https://levitskaks.github.io/risovashka/ — on an iPad open it in Safari, then Share → «На экран Домой». It works offline after the first visit.

## Run locally

```sh
./serve.sh          # http://localhost:5188
./serve.sh lan      # same, reachable from an iPad on the same Wi-Fi: http://<mac-ip>:5188
```

On the iPad: open the URL in Safari, then Share → "Add to Home Screen" for a full-screen app.
Offline caching (service worker) only works on `localhost` or HTTPS, not on a LAN IP.

## Voice

The mascot's phrases are pre-recorded with the macOS voice "Milena (Enhanced)" into
`audio/*.m4a` (+ `audio/manifest.json`). After changing any phrase in
`js/phrases.js` or `js/lessons.js`:

```sh
npm run voice                 # records only new/changed phrases, removes unused clips
npm run voice -- Аня          # also records "Привет, Аня! ..." for the greeting
VOICE="Yuri (Enhanced)" npm run voice   # another installed voice
```

Text without a recording falls back to browser speech.

## What is in it

| Area | Details |
|---|---|
| Lesson map | 75 lessons (the last seven teach artist techniques: «Натюрморт» — hatching, light and shadow; «Пейзаж» — horizon and perspective; «Кубик и шар» — volume; «Букет в вазе» — overlapping; «Дом в объёме» — perspective of a box; «Озеро» — mirror reflection; «Портрет» — a cute cartoon girl built on helper lines, with eye highlights; steps with `light: true` are faint construction lines drawn with a thin grey pencil) in 5 levels (🌱 Совсем просто → 👑 Для мастеров), all open so the child can choose (the order only suggests easy → hard), 1–3 stars each. A big switch above the map: 📱 На экране / 📄 На бумаге |
| Lesson | The pencil mascot draws each step (animated), says it aloud; the child traces a dashed line or repeats it ("watch" mode). A kind score (coverage + precision) gives 1–3 stars, never a fail |
| Colouring | After the outline: fill bucket (bounded by the child's lines and the invisible lesson outline), marker, rainbow, glitter, stickers, eraser |
| Rewards | Confetti, stars, a sticker per lesson, golden sticker for 3 stars |
| Studio | Free drawing with all tools + 75 colouring pages (one per lesson) |
| Gallery | Saved drawings (IndexedDB), download, delete |
| Paper mode | The mascot draws each step slowly on screen (earlier steps stay black, the new one is orange), the child repeats it on paper and taps «Готово». At the end: colour it with pencils and take a photo for the gallery |
| Parents | Behind a multiplication gate: child’s name, voice/sounds, help mode, paper mode, reset |

## Simply Draw — what it does (research 2026-12-01)

Sources: hellosimply.com/simply-draw, App Store listing id1639875485, Simply help centre.

- Video draw-along lessons by artists, **on paper with a pencil**; steps with "Next"; photo of
  the result goes to a Journal. Paths: Animals, Anime, Characters, Cute Objects, Nature.
- Age 4+ (App Store), "5 and up" on their own (help centre). Family plan up to 5 profiles.
- Free intro course, then subscription (App Store IAP up to ~$120–144/year).
- Not confirmed from public pages: stroke checking, colouring, stars/streaks.

What Рисовашка does differently: drawing happens **on screen** with animated step-by-step
guides, tracing, instant feedback, colouring and stickers — more interactive for a young child.
Paper mode keeps the Simply Draw style for later.

## Structure

- `js/lessons.js`, `js/lessons-more.js`, `js/lessons-extra.js` — lesson steps as SVG paths in a 400×400 box; `level` 1–5 sets the map order
- `js/shapes.js` — circle, ellipse, star, drop, scallop and heart path helpers
- `js/board.js` — canvas layers, tools, flood fill, undo (op replay)
- `js/guide.js` — animated step guide overlay
- `js/app.js` — screens and flow
- `js/audio.js` — synthesised sound effects + recorded voice queue
- `js/phrases.js` — everything the mascot says
- `tools/voice.mjs` — records phrases with macOS `say`

## Ideas for later

- More lessons (train, mermaid, castle); seasonal sets
- Record a parent's own voice instead of TTS
- Other UI languages (Czech, Ukrainian)
- Several child profiles
