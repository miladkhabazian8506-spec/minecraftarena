<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Minecraft Arena</title>
  <style>
    * {
      box-sizing: border-box;
      user-select: none;
    }

    body, html {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      height: 100dvh;
      overflow: hidden;
      background-color: #111;
      font-family: Tahoma, Arial, sans-serif;
      color: #fff;
    }

    #game-container {
      position: relative;
      width: 100%;
      height: 100%;
    }

    canvas {
      display: block;
      width: 100%;
      height: 100%;
      outline: none;
      touch-action: none;
    }

    /* نشانگر قرمز هنگام تیر خوردن */
    #damage-overlay {
      position: fixed;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(circle, rgba(255,0,0,0.08) 35%, rgba(220,0,0,0.82) 100%);
      opacity: 0;
      transition: opacity 0.08s ease-out;
      z-index: 5;
    }

    /* نشانه‌گر وسط صفحه */
    #crosshair {
      position: fixed;
      top: 50%;
      left: 50%;
      width: 22px;
      height: 22px;
      transform: translate(-50%, -50%);
      pointer-events: none;
      z-index: 6;
      display: none;
    }

    #crosshair::before, #crosshair::after {
      content: "";
      position: absolute;
      background: rgba(255, 255, 255, 0.92);
      box-shadow: 0 0 2px #000;
    }

    #crosshair::before {
      top: 10px;
      left: 2px;
      width: 18px;
      height: 2px;
    }

    #crosshair::after {
      left: 10px;
      top: 2px;
      width: 2px;
      height: 18px;
    }

    /* رابط کاربری (HUD) */
    #hud {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 7;
      display: none;
    }

    .hud-box {
      position: absolute;
      background: rgba(20, 20, 20, 0.75);
      border: 3px solid #555;
      box-shadow: inset 0 0 0 2px #222;
      padding: 10px 16px;
    }

    #player-stats {
      bottom: 20px;
      right: 20px;
      min-width: 220px;
    }

    #enemy-stats {
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      min-width: 260px;
      text-align: center;
    }

    #score-stats {
      top: 20px;
      right: 20px;
      font-size: 14px;
      min-width: 150px;
      line-height: 1.6;
      text-align: center;
      font-weight: bold;
    }

    #zombie-progress {
      color: #b4e17c;
    }

    #controls-hint {
      bottom: 20px;
      left: 20px;
      font-size: 12px;
      line-height: 1.8;
      color: #ddd;
    }

    #touch-controls[hidden],
    #round-countdown[hidden] {
      display: none !important;
    }

    #touch-controls {
      position: fixed;
      inset: 0;
      z-index: 9;
      display: none;
      pointer-events: none;
      touch-action: none;
    }

    #mobile-movement {
      position: absolute;
      left: max(20px, env(safe-area-inset-left));
      bottom: max(20px, env(safe-area-inset-bottom));
      display: grid;
      grid-template-columns: repeat(3, 52px);
      grid-template-rows: repeat(2, 52px);
      gap: 5px;
    }

    #move-forward { grid-column: 2; grid-row: 1; }
    #move-left { grid-column: 1; grid-row: 2; }
    #move-back { grid-column: 2; grid-row: 2; }
    #move-right { grid-column: 3; grid-row: 2; }

    .touch-btn {
      pointer-events: auto;
      border: 2px solid rgba(255,255,255,0.7);
      background: linear-gradient(145deg, rgba(67,83,60,0.9), rgba(20,25,21,0.94));
      color: #fff;
      font: bold 23px Tahoma, Arial, sans-serif;
      touch-action: none;
      -webkit-tap-highlight-color: transparent;
      box-shadow: inset 0 0 0 2px rgba(0,0,0,0.35), 0 4px 8px rgba(0,0,0,0.45);
      border-radius: 7px;
    }

    .touch-btn:active,
    .touch-btn.pressed {
      background: rgba(63,125,39,0.88);
      border-color: #9bdd68;
    }

    #mobile-fire {
      position: absolute;
      right: max(20px, env(safe-area-inset-right));
      bottom: max(20px, env(safe-area-inset-bottom));
      width: 82px;
      height: 82px;
      border-radius: 50%;
      font-size: 13px;
    }

    #mobile-pause {
      position: absolute;
      top: max(20px, env(safe-area-inset-top));
      left: max(20px, env(safe-area-inset-left));
      width: 48px;
      height: 48px;
      font-size: 13px;
    }

    #orientation-prompt[hidden] {
      display: none !important;
    }

    #orientation-prompt {
      position: fixed;
      inset: 0;
      z-index: 40;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: #101714;
      text-align: center;
    }

    .orientation-card {
      max-width: 320px;
      padding: 28px;
      border: 4px solid #7fd34a;
      background: #303030;
      box-shadow: inset 0 0 0 4px #1a1a1a, 0 12px 30px rgba(0,0,0,0.7);
    }

    .orientation-icon {
      display: block;
      margin-bottom: 12px;
      color: #9bdd68;
      font-size: 48px;
      line-height: 1;
    }

    .orientation-card h2 {
      margin: 0;
      color: #9bdd68;
      font-size: 20px;
    }

    .orientation-card p {
      margin: 10px 0 0;
      color: #ddd;
      font-size: 14px;
    }

    @media (orientation: landscape) {
      #orientation-prompt {
        display: none !important;
      }
    }

    .bar-bg {
      width: 100%;
      height: 16px;
      background: #2b2b2b;
      border: 2px solid #000;
      margin-top: 6px;
    }

    .bar-fill {
      height: 100%;
      transition: width 0.12s linear;
    }

    #player-hp-bar {
      background: linear-gradient(90deg, #2ecc71, #27ae60);
      width: 100%;
    }

    #enemy-hp-bar {
      background: linear-gradient(90deg, #e74c3c, #c0392b);
      width: 100%;
    }

    /* منوی شروع / توقف / پایان */
    #overlay-menu {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 20;
    }

    .menu-card {
      background: #303030;
      border: 4px solid #777;
      box-shadow: inset 0 0 0 4px #1a1a1a, 0 12px 30px rgba(0,0,0,0.8);
      padding: 24px;
      max-width: 560px;
      width: 90%;
      text-align: center;
      max-height: 92vh;
      overflow-y: auto;
    }

    .menu-card h1 {
      margin: 0 0 20px;
      font-size: clamp(26px, 5vw, 38px);
      letter-spacing: 2px;
      color: #7fd34a;
      text-shadow: 3px 3px 0 #28521b;
    }

    .menu-section {
      margin: 14px 0;
      text-align: left;
    }

    .section-title {
      margin-bottom: 7px;
      color: #ddd;
      font-size: 13px;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .choice-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
      gap: 7px;
    }

    .choice-btn {
      min-height: 42px;
      padding: 8px;
      border: 2px solid #777;
      background: #4a4a4a;
      color: #fff;
      font: inherit;
      font-size: 13px;
      cursor: pointer;
      box-shadow: inset 0 -3px 0 #252525;
    }

    .choice-btn:hover:not(:disabled) {
      background: #626262;
    }

    .choice-btn.selected {
      border-color: #9bdd68;
      background: #426c2d;
      box-shadow: inset 0 -3px 0 #29451d, 0 0 0 1px #1c3214;
    }

    .choice-btn:disabled {
      opacity: 0.6;
      cursor: default;
    }

    .key-badge {
      display: inline-block;
      background: #444;
      border: 2px solid #888;
      padding: 2px 8px;
      margin: 0 3px;
      font-size: 12px;
      color: #fff;
      border-radius: 2px;
    }

    .help-panel {
      margin: 16px 0;
      padding: 10px 12px;
      border: 2px solid #666;
      background: #252525;
      color: #ddd;
      text-align: left;
      font-size: 13px;
      line-height: 1.7;
    }

    .help-panel summary {
      color: #fff;
      cursor: pointer;
      font-weight: bold;
    }

    .help-panel p {
      margin: 8px 0 0;
    }

    #start-btn {
      background: #3c8527;
      color: #fff;
      border: 3px solid #63b549;
      box-shadow: inset 0 -4px 0 #265918;
      padding: 12px 32px;
      font-size: 18px;
      font-weight: bold;
      font-family: inherit;
      cursor: pointer;
      width: 100%;
    }

    #start-btn:hover {
      background: #4aa331;
    }

    #start-btn:disabled {
      background: #555;
      border-color: #777;
      cursor: wait;
    }

    #status-msg {
      margin-top: 12px;
      font-size: 12px;
      color: #ffcc66;
    }

    #round-countdown {
      margin: 14px 0 0;
      color: #f0d477;
      font-size: 18px;
      font-weight: bold;
    }

    @media (max-width: 700px), (pointer: coarse) {
      #game-container {
        position: fixed;
        inset: 12px;
        width: auto;
        height: auto;
        overflow: hidden;
        border: 3px solid #8fcf50;
        border-radius: 4px;
        background: #111;
        box-shadow: 0 0 0 8px rgba(0,0,0,0.78), inset 0 0 0 2px rgba(0,0,0,0.65);
      }

      #overlay-menu {
        padding: max(8px, env(safe-area-inset-top)) 8px max(8px, env(safe-area-inset-bottom));
        overflow-y: auto;
        align-items: center;
      }

      .menu-card {
        width: min(560px, 100%);
        max-height: calc(100dvh - 16px);
        padding: clamp(14px, 4vw, 22px);
      }

      .menu-card h1 {
        margin-bottom: 12px;
        font-size: clamp(23px, 7vw, 32px);
      }

      .menu-section {
        margin: 10px 0;
      }

      .choice-btn {
        min-height: 44px;
        font-size: 12px;
      }

      .choice-row {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 5px;
      }

      .choice-row[data-choice-group="mode"] {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      #controls-hint {
        display: none;
      }

      #touch-controls:not([hidden]) {
        display: block;
      }

      #player-stats {
        left: max(12px, env(safe-area-inset-left));
        right: auto;
        bottom: max(122px, calc(env(safe-area-inset-bottom) + 116px));
        min-width: 150px;
        max-width: 180px;
        padding: 7px 8px;
        font-size: 12px;
      }

      #enemy-stats {
        top: max(8px, env(safe-area-inset-top));
        left: max(8px, env(safe-area-inset-left));
        transform: none;
        min-width: 0;
        width: min(45vw, 190px);
        padding: 7px 9px;
        font-size: 12px;
      }

      #score-stats {
        top: max(8px, env(safe-area-inset-top));
        right: max(8px, env(safe-area-inset-right));
        min-width: 105px;
        padding: 6px 8px;
        font-size: 11px;
      }

      #mobile-pause {
        top: max(20px, env(safe-area-inset-top));
        left: max(20px, env(safe-area-inset-left));
        right: auto;
        bottom: auto;
      }
    }

    @media (orientation: landscape) and (pointer: coarse), (orientation: landscape) and (max-width: 900px) {
      #game-container {
        position: fixed;
        inset: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
        width: auto;
        height: auto;
      }

      #mobile-movement {
        left: max(20px, env(safe-area-inset-left));
        bottom: max(20px, env(safe-area-inset-bottom));
      }

      #mobile-fire {
        right: max(20px, env(safe-area-inset-right));
        bottom: max(20px, env(safe-area-inset-bottom));
      }

      #mobile-pause {
        top: max(20px, env(safe-area-inset-top));
        left: max(20px, env(safe-area-inset-left));
        right: auto;
        bottom: auto;
      }

      #enemy-stats {
        top: max(20px, env(safe-area-inset-top));
        left: 50%;
        transform: translateX(-50%);
        width: min(36vw, 240px);
      }

      #score-stats {
        top: max(20px, env(safe-area-inset-top));
        right: max(20px, env(safe-area-inset-right));
      }

      #player-stats {
        left: 50%;
        right: auto;
        bottom: max(20px, env(safe-area-inset-bottom));
        min-width: 140px;
        transform: translateX(-50%);
      }
    }
  </style>
</head>
<body>
  <div id="game-container"></div>
  <div id="damage-overlay"></div>
  <div id="crosshair"></div>

  <div id="hud">
    <div id="enemy-stats" class="hud-box">
      <div><span id="enemy-type">Opponent</span>: <span id="enemy-hp-text">100</span> / 100</div>
      <div class="bar-bg"><div id="enemy-hp-bar" class="bar-fill"></div></div>
    </div>

    <div id="score-stats" class="hud-box">
      <div id="round-count">ROUND 1 / 1</div>
      <div>W <span id="wins-count">0</span> &nbsp; L <span id="losses-count">0</span></div>
      <div id="zombie-progress" hidden></div>
    </div>

    <div id="player-stats" class="hud-box">
      <div>Health: <span id="player-hp-text">100</span> / 100</div>
      <div class="bar-bg"><div id="player-hp-bar" class="bar-fill"></div></div>
    </div>

    <div id="controls-hint" class="hud-box">
      Move: <span class="key-badge">W A S D</span><br>
      Shoot: <span class="key-badge">Left Click</span><br>
      Aim: <span class="key-badge">Mouse</span> | Pause: <span class="key-badge">P</span> / <span class="key-badge">ESC</span>
    </div>
  </div>

  <div id="overlay-menu">
    <div class="menu-card">
      <h1 id="menu-title">MINECRAFT ARENA</h1>
      <div id="setup-options">
        <div class="menu-section">
          <div class="section-title">Difficulty</div>
          <div class="choice-row" data-choice-group="difficulty">
            <button class="choice-btn" data-value="easy" aria-pressed="false">Easy</button>
            <button class="choice-btn selected" data-value="normal" aria-pressed="true">Normal</button>
            <button class="choice-btn" data-value="hard" aria-pressed="false">Hard</button>
          </div>
        </div>
        <div class="menu-section">
          <div class="section-title">Game Mode</div>
          <div class="choice-row" data-choice-group="mode">
            <button class="choice-btn selected" data-value="arena" aria-pressed="true">Arena</button>
            <button class="choice-btn" data-value="zombies" aria-pressed="false">Zombie Survival</button>
          </div>
        </div>
        <div class="menu-section">
          <div class="section-title">Rounds</div>
          <div class="choice-row" data-choice-group="rounds">
            <button class="choice-btn selected" data-value="1" aria-pressed="true">1</button>
            <button class="choice-btn" data-value="3" aria-pressed="false">3</button>
            <button class="choice-btn" data-value="5" aria-pressed="false">5</button>
          </div>
        </div>
        <details class="help-panel">
          <summary>How to Play</summary>
          <p>WASD: move · Mouse: aim · Left click: shoot · P / Esc: pause<br>
          On mobile: rotate your phone sideways. Drag inside the framed arena to aim; use the arrows to move.<br>
          Arena: defeat the opponent.<br>
          Zombie Survival: defeat 5 zombies per round. Zombies respawn and do not shoot.</p>
        </details>
      </div>
      <button id="start-btn" disabled>Loading...</button>
      <div id="round-countdown" hidden></div>
      <div id="status-msg"></div>
      <div id="menu-desc" hidden></div>
    </div>
  </div>

  <div id="touch-controls" hidden>
    <div id="mobile-movement">
      <button class="touch-btn" data-control="KeyW" id="move-forward" aria-label="Move forward">▲</button>
      <button class="touch-btn" data-control="KeyA" id="move-left" aria-label="Move left">◀</button>
      <button class="touch-btn" data-control="KeyS" id="move-back" aria-label="Move backward">▼</button>
      <button class="touch-btn" data-control="KeyD" id="move-right" aria-label="Move right">▶</button>
    </div>
    <button class="touch-btn" data-control="MouseLeft" id="mobile-fire" aria-label="Shoot">FIRE</button>
    <button class="touch-btn" id="mobile-pause" aria-label="Pause">PAUSE</button>
  </div>

  <div id="orientation-prompt" hidden role="status" aria-live="polite">
    <div class="orientation-card">
      <span class="orientation-icon" aria-hidden="true">↻</span>
      <h2>Rotate Your Phone</h2>
      <p>Turn your phone sideways to play.</p>
    </div>
  </div>

  <script src="./game.js"></script>
</body>
</html>
