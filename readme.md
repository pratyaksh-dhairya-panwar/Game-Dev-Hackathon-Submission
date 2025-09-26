# Dual-Screen Platformer

A tight, minimalist **two-screen**, single-input platformer. You control **two characters at once** on side-by-side canvases with shared controls. Reach both exits **in sync** to clear a level. Built for browser (HTML5) with custom JS—no external engines or assets.

---

## 📌 Project Summary

- **Game Title:** Dual-Screen Platformer  
- **Engine / Tech:** Custom HTML5 (Canvas + JS)  
- **Target Platforms:** Web (desktop browser), Windows (via packaged web build), Android (via WebView wrapper, optional)  
- **Themes Used:**  
  - **Symmetry** — mirrored dual playfields and synchronized controls; both must succeed together  
  - **Changing Rules** — level triggers alter ground segments (retract/slide) as you approach, subtly changing navigation  
  - **Fragile** — Touch the true boundary and that side fails only that canvas flashes red so you learn where it broke.  
  - **Rewind** — Coyote time & jump buffering feel like a micro-rewind: late inputs still connect, so mastery is about rhythm.
- **Short Description (≤200 words):**  
  Move both characters **simultaneously** through asymmetric mirrored levels. Each side responds to the same input, but the terrain and triggers differ—forcing you to **think in pairs**. A clean pixel-style look, responsive platforming, coyote time, jump buffering, and satisfying micro-FX keep it snappy. Levels introduce sliding ground and visibility triggers, making the world subtly **change** as you approach. Win only when **both** characters lock into their doors. Mistakes tint only the affected side red; success tints green. A small settings modal lets you tweak colors and movement feel. Designed as a jam-friendly, web-deployable prototype and foundation for more devious level ideas.

---

## 🎮 Controls

- **← / →** — move  
- **↑** — jump (coyote time + jump buffer)  
- **R** — restart level  
- **Settings** — adjust player colors & movement tuning, audio volume/mute  
- **Guide** — quick help

> Audio uses Web Audio API beeps (no external files). Most browsers require a user interaction before audio plays.

---

## 🧪 System Requirements

- **Browser:** Chrome, Edge, or Firefox (latest); Safari 16+  
- **CPU/GPU:** Any modern desktop/laptop; 60 FPS targeted, degrades gracefully  
- **Input:** Keyboard required (touch controls not implemented yet)  
- **Display:** ~1440×810 ideal. Game auto-scales down on smaller screens.

---

## 📦 Install / Run

### Option A — Quick local run
1. Download/unzip the release.  
2. Open **`index.html`** (home) in a modern desktop browser.  
   - Click **Play** to start (**`game.html`**).  
   - If your browser blocks audio on `file://`, just press any key/click once to unlock audio.

> Some browsers have stricter `file://` policies. If anything fails, use Option B.

### Option B — Local static server (recommended)
From the project folder:

```bash
# Python 3
python -m http.server 8080
# or Node (if you have serve installed)
npx serve -l 8080
