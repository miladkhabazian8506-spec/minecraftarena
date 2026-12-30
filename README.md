# Minecraft Arena

A browser-based Minecraft-inspired arena game. No build step is required.

## Files

- `index.html` — page structure and styles
- `game.js` — game logic

Keep both files in the same folder.

## Run locally

Open `index.html` in a browser. Internet access is required to load Three.js from a CDN.

## Controls

- Desktop: `W A S D` to move, mouse to aim, left-click to shoot, `P` or `Esc` to pause.
- Mobile: rotate your phone to landscape. Drag inside the framed arena to aim; use the arrow pad to move, FIRE to shoot, and PAUSE in the upper-left.

## Game options

Choose a difficulty, Arena or Zombie Survival, and 1, 3, or 5 rounds. Zombie Survival has no ranged enemy attacks; defeat five respawning zombies per round. Multi-round games automatically start the next round after a three-second result screen.

## Publish with GitHub Pages

Upload `index.html` and `game.js` to the repository root. In **Settings → Pages**, select **Deploy from a branch**, then choose the `main` branch and `/(root)`.
