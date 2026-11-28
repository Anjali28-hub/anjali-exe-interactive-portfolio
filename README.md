# ⚡ ANJALI.EXE — Gamified UI/UX & Interactive Arcade Portfolio

**ANJALI.EXE** is an interactive, retro-modern developer and UI/UX designer portfolio that turns browsing a resume into a playable experience. Alongside full-featured design case studies and collectible skill power-ups, the platform houses a **5-game HTML5 Canvas arcade & simulation hub** built with real-time physics and procedural Web Audio sound effects.

---

## ✨ Key Highlights

### 🔋 Skills as Collectible Power-Ups
- **Interactive Skill Badges:** Click any skill card (UI/UX Design, Frontend Engineering, Prototyping, Design Systems, etc.) to inspect mastery stats and equip power-ups.
- **Live UI/UX Showcase Modals:** Includes interactive wireframe-to-high-fidelity comparison sliders, one-click hex color token swatches, and live micro-interaction playgrounds.

### 🎮 5 Playable Arcade & Simulation Games
All games run smoothly at **60 FPS** using HTML5 Canvas, custom physics engines, `localStorage` high-score persistence, desktop/mobile controls, and built-in **Web Audio API** sound synthesizers (with mute toggles):

1. **🏎️ Turbo Kart Rush** — High-speed arcade kart racer with drift boosts, nitro lanes, and dynamic track obstacles.
2. **🚗 Drift & Park Pro** — Precision 2.5D car parking and driving simulator featuring front-wheel steering physics, Drive/Reverse gears, curved trajectory guidelines, and unlockable vehicles.
3. **🏹 Grand Archery Club** — Outdoor physics bow-and-arrow championship with wind resistance, gravity arcs, moving targets, slow-motion bullseye zooms, and AI rival matches.
4. **🚆 Metro Express Simulator** — Railway driving and station control simulator with realistic throttle/air-brake momentum, railway signals, speed limits, and scenic routes.
5. **🏺 Zen Pottery & Glaze Studio** — Tactile 3D-shaded ceramic crafting studio where players sculpt spinning clay on a potter's wheel, fire pieces in a kiln, and paint custom glazes.

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, JavaScript / TypeScript, React (or Vite/Tailwind CSS)
- **Graphics & Physics:** HTML5 Canvas API (`requestAnimationFrame` 60 FPS game loops, custom 2D/2.5D collision & trajectory physics)
- **Audio Engine:** Native Web Audio API (procedural SFX synthesis—zero external audio dependencies)
- **State & Storage:** `localStorage` for high scores, equipped power-ups, and unlocked in-game items

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended) or any modern web browser

### Installation & Local Run
```bash
# 1. Clone the repository
git clone [https://github.com/your-username/anjali-exe-interactive-portfolio.git](https://github.com/your-username/anjali-exe-interactive-portfolio.git)

# 2. Navigate into the project directory
cd anjali-exe-interactive-portfolio

# 3. Install dependencies
npm install

# 4. Start the development server
npm run dev
