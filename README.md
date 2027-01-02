# G0329: GUARD PATTERN

A single-screen 2D Canvas stealth game built with modular HTML, CSS, and vanilla ES Modules. Observe guard patrol patterns, time safe crossings behind cover, navigate shifting security geometry, collect objectives, and extract undetected.

## Features
- **Main Menu & Security-Facility UI**: Animated blueprint canvas backdrop with sweeping camera cones, radar rings, Instructions (accessible from both Menu and Pause without losing progress), Level Selection with progression locking, and persistent `SFX ON` / `MUTED` toggle.
- **4 Progressive Sectors**:
  - `SEC-01` **Training Room** — Beginner-friendly single guard (`G-01`), in-world floor hints, and dynamic tutorial banner.
  - `SEC-02` **Relay Hub** — Narrow corridors, 4 guards with varied speeds/loops, moving barriers (`B-01`, `B-02`), shifting passages (`P-01`, `P-02`), sweeping cameras, and an `85s` countdown challenge.
  - `SEC-03` **Vault Annex** — Tight containment corridors with 4 synchronized guards and 2 cameras.
  - `SEC-04` **Command Core** — High-security core with 5 guards and 3 cameras.
- **Core Mechanics**: Smooth `WASD`/`Arrow` + `Shift` sneak movement, iterative circle-vs-AABB collision (walls, closed doors, moving barriers, closed passages), raycast wall-clipped guard vision cones, live suspicion meter & lock beams, and procedural Web Audio background music & cooldown-throttled SFX.
- **Game States & Persistence**: `PLAYING`, `PAUSED`, `COMPLETED`, `CAUGHT` (`MISSION FAILED`), and `TIMEOUT` (`TIME EXPIRED`) with `localStorage` progression, unlocks, best scores, and cumulative career score.

## Controls
- `W A S D` / `Arrow Keys` — Move operative
- `Shift` — Crouch / Sneak (slower, quieter, slower detection)
- `Space` — Pause / Resume mission
- `R` — Restart current level
- `Esc` — Back / Pause / Menu

## Running Locally
Because the project uses native ES Modules (`<script type="module">`), serve the folder over HTTP:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.
