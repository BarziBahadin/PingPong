# PingPong

A 3D ping pong game built with vanilla JavaScript and Three.js. Play against a CPU opponent with realistic ball physics, procedural sound effects, and atmospheric lighting — no installation required.

## Features

- 3D graphics powered by Three.js
- Three AI difficulty levels: Easy, Medium, Hard
- Procedural sound effects via Web Audio API (no audio files needed)
- Dynamic ball physics with collision detection
- Atmospheric lighting and floating particle effects
- First to 11 points wins

## Getting Started

No build step or dependencies to install. Just serve the project over HTTP:

```bash
python3 -m http.server
```

Then open [http://localhost:8000](http://localhost:8000) in your browser.

You can also use the **Live Server** extension in VS Code.

## Controls

| Input | Action |
|-------|--------|
| Mouse | Move your paddle |
| Click or Space | Serve the ball |
| Esc | Pause |

## Project Structure

```
PingPong/
├── index.html   # Game container, UI overlays, scoreboard
├── game.js      # Game logic, physics, AI, rendering
└── style.css    # Styling, animations, glassmorphism effects
```

## Tech Stack

- Vanilla JavaScript (ES modules)
- [Three.js](https://threejs.org/) v0.160.0 (via CDN)
- Web Audio API
- HTML5 / CSS3
