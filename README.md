# G0329: GUARD PATTERN

Phase 1 setup for a single-screen 2D Canvas stealth/guard-pattern game using modular HTML, CSS, and vanilla ES Modules.

## Folder Structure

```text
.
├── index.html          # Single-screen game shell and canvas mount
├── css/
│   └── styles.css      # Responsive 16:9 viewport, HUD, and overlay styles
├── assets/
│   ├── images/         # Sprites / visual assets (upcoming phases)
│   └── audio/          # Sound effects / music (upcoming phases)
└── js/
    ├── main.js         # Entry point wiring loop, input, renderer, and HUD
    ├── core/
    │   ├── config.js   # Logical dimensions, game states, color palette
    │   ├── state.js    # Centralized runtime state & transitions
    │   ├── input.js    # Keyboard & pointer input manager
    │   └── loop.js     # Delta-timed requestAnimationFrame loop
    ├── engine/
    │   ├── renderer.js # 2D Canvas context & DPR scaling
    │   └── scene.js    # Tactical arena backdrop & live render scene
    ├── ui/
    │   └── hud.js      # HUD metrics and start/pause overlay controller
    ├── entities/       # Reserved for Player, Guards, Obstacles, Objectives
    └── systems/        # Reserved for Patrol AI, Vision Cones, Collision
```

## Running Locally

Because the project uses native ES Modules (`<script type="module">`), serve the folder over HTTP:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Controls

- `Space` — Start / Pause / Resume game loop
- `R` — Reset state to `READY`
