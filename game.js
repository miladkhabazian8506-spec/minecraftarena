// بارگذاری Three.js با پشتیبانی از چند سرور جایگزین
    const THREE_CDNS = [
      'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
      'https://unpkg.com/three@0.128.0/build/three.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
    ];

    function loadScriptWithFallback(urls, index = 0) {
      const statusMsg = document.getElementById('status-msg');
      const startBtn = document.getElementById('start-btn');

      if (index >= urls.length) {
        startBtn.textContent = 'Unable to Load';
        statusMsg.textContent = 'Internet access is required to load Three.js.';
        statusMsg.style.color = '#ff6666';
        return;
      }

      const script = document.createElement('script');
      script.src = urls[index];
      script.onload = () => {
        if (typeof THREE !== 'undefined') {
          startBtn.disabled = false;
          startBtn.textContent = 'Start Game';
          statusMsg.textContent = '';
          initGame();
        } else {
          loadScriptWithFallback(urls, index + 1);
        }
      };
      script.onerror = () => {
        statusMsg.textContent = `Trying backup server (${index + 2})...`;
        loadScriptWithFallback(urls, index + 1);
      };
      document.head.appendChild(script);
    }

    loadScriptWithFallback(THREE_CDNS);

    function initGame() {
      // ==========================================
      // ۱. سیستم صدای ساده با Web Audio API
      // ==========================================
      const AudioSys = {
        ctx: null,
        init() {
          try {
            if (!this.ctx) {
              const AC = window.AudioContext || window.webkitAudioContext;
              if (AC) this.ctx = new AC();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
              this.ctx.resume();
            }
          } catch (e) {}
        },
        playTone(freqStart, freqEnd, duration, type = 'square', volume = 0.14) {
          if (!this.ctx) return;
          try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freqStart, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), this.ctx.currentTime + duration);
            gain.gain.setValueAtTime(volume, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + duration);
          } catch (e) {}
        },
        shootPlayer() { this.playTone(520, 110, 0.12, 'square', 0.14); },
        shootEnemy() { this.playTone(300, 90, 0.18, 'sawtooth', 0.10); },
        hitEnemy() { this.playTone(750, 420, 0.08, 'triangle', 0.18); },
        playerHurt() { this.playTone(160, 45, 0.22, 'sawtooth', 0.24); },
        win() { this.playTone(440, 880, 0.35, 'square', 0.16); }
      };

      // ==========================================
      // ۲. تولید بافت‌های پیکسلی ماینکرفتی
      // ==========================================
      function createPixelTexture(baseColor, noiseColors, size = 16, repeatX = 1, repeatY = 1) {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, size, size);

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            if (Math.random() < 0.45) {
              ctx.fillStyle = noiseColors[Math.floor(Math.random() * noiseColors.length)];
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(repeatX, repeatY);
        return texture;
      }

      function createCrateTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#9c6b3b';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#69431f';
        ctx.fillRect(0, 0, 16, 2);
        ctx.fillRect(0, 14, 16, 2);
        ctx.fillRect(0, 0, 2, 16);
        ctx.fillRect(14, 0, 2, 16);
        for (let i = 2; i < 14; i++) {
          ctx.fillStyle = '#7c5128';
          ctx.fillRect(i, i, 2, 1);
        }
        for (let i = 0; i < 30; i++) {
          ctx.fillStyle = Math.random() > 0.5 ? '#875a2e' : '#ad7946';
          ctx.fillRect(2 + Math.floor(Math.random() * 12), 2 + Math.floor(Math.random() * 12), 1, 1);
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        return tex;
      }

      function createBrickWallTexture(repeatX, repeatY) {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#6e6e6e';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(0, 7, 16, 1);
        ctx.fillRect(0, 15, 16, 1);
        ctx.fillRect(7, 0, 1, 7);
        ctx.fillRect(15, 8, 1, 7);
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            if (Math.random() < 0.25 && y !== 7 && y !== 15) {
              ctx.fillStyle = Math.random() > 0.5 ? '#7d7d7d' : '#5e5e5e';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        return tex;
      }

      function createFaceTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 8;
        canvas.height = 8;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#c89572';
        ctx.fillRect(0, 0, 8, 8);
        ctx.fillStyle = '#3b2414';
        ctx.fillRect(0, 0, 8, 2);
        ctx.fillRect(0, 2, 1, 1);
        ctx.fillRect(7, 2, 1, 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(1, 4, 2, 1);
        ctx.fillRect(5, 4, 2, 1);
        ctx.fillStyle = '#cc1111';
        ctx.fillRect(2, 4, 1, 1);
        ctx.fillRect(5, 4, 1, 1);
        ctx.fillStyle = '#7a3b2e';
        ctx.fillRect(3, 6, 2, 1);
        const tex = new THREE.CanvasTexture(canvas);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        return tex;
      }

      // ==========================================
      // ۳. راه‌اندازی صحنه و رندرر
      // ==========================================
      const container = document.getElementById('game-container');
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x7ec0ee);
      scene.fog = new THREE.Fog(0x7ec0ee, 25, 75);

      const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 150);
      camera.rotation.order = 'YXZ';
      scene.add(camera);

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: false });
      } catch (err) {
        document.getElementById('status-msg').textContent = 'This browser does not support WebGL.';
        return;
      }

      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.BasicShadowMap;
      renderer.domElement.tabIndex = 0;
      container.appendChild(renderer.domElement);

      function resizeRenderer() {
        const width = Math.max(1, container.clientWidth);
        const height = Math.max(1, container.clientHeight);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
      }

      resizeRenderer();

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
      scene.add(ambientLight);

      const dirLight = new THREE.DirectionalLight(0xfff5e0, 0.75);
      dirLight.position.set(18, 30, 14);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = 1024;
      dirLight.shadow.mapSize.height = 1024;
      const d = 28;
      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;
      scene.add(dirLight);

      // ==========================================
      // ۴. میدان نبرد و موانع
      // ==========================================
      const ARENA_HALF = 22;
      const obstacles = [];

      const grassTex = createPixelTexture('#528c36', ['#43782a', '#63a142', '#3d6b25'], 16, 22, 22);
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2),
        new THREE.MeshLambertMaterial({ map: grassTex })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const wallHeight = 5;
      const wallMat = new THREE.MeshLambertMaterial({ map: createBrickWallTexture(22, 2.5) });

      function addWall(x, z, w, depth) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, depth), wallMat);
        mesh.position.set(x, wallHeight / 2, z);
        mesh.receiveShadow = true;
        scene.add(mesh);
      }

      addWall(0, -ARENA_HALF - 0.5, ARENA_HALF * 2 + 2, 1);
      addWall(0, ARENA_HALF + 0.5, ARENA_HALF * 2 + 2, 1);
      addWall(-ARENA_HALF - 0.5, 0, 1, ARENA_HALF * 2);
      addWall(ARENA_HALF + 0.5, 0, 1, ARENA_HALF * 2);

      const crateMat = new THREE.MeshLambertMaterial({ map: createCrateTexture() });
      const stoneMat = new THREE.MeshLambertMaterial({ map: createBrickWallTexture(1, 1) });

      function addObstacle(x, z, sizeX, sizeY, sizeZ, isStone = false) {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(sizeX, sizeY, sizeZ),
          isStone ? stoneMat : crateMat
        );
        mesh.position.set(x, sizeY / 2, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);

        obstacles.push({
          minX: x - sizeX / 2,
          maxX: x + sizeX / 2,
          minZ: z - sizeZ / 2,
          maxZ: z + sizeZ / 2,
          maxY: sizeY
        });
      }

      // چیدمان سنگرها (مرکز کمی کنار گذاشته شده تا حریف از ابتدا دیده شود)
      addObstacle(-6, -5, 2.2, 2, 2.2);
      addObstacle(6, 5, 2.2, 2, 2.2);
      addObstacle(-6, 5, 2.2, 2, 2.2);
      addObstacle(6, -5, 2.2, 2, 2.2);
      addObstacle(-13, 0, 2, 2.8, 4, true);
      addObstacle(13, 0, 2, 2.8, 4, true);
      addObstacle(-4, 11, 3, 2, 2);
      addObstacle(4, -11, 3, 2, 2);

      // ==========================================
      // ۵. تفنگ و دست اول‌شخص
      // ==========================================
      const viewModel = new THREE.Group();
      camera.add(viewModel);

      const skinMat = new THREE.MeshLambertMaterial({ color: 0xc89572 });
      const gunBodyMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
      const gunAccentMat = new THREE.MeshLambertMaterial({ color: 0x55aaee });
      const viewModelMats = [skinMat, gunBodyMat, gunAccentMat];
      const originalColors = [0xc89572, 0x333333, 0x55aaee];

      const playerArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.45), skinMat);
      playerArm.position.set(0.32, -0.32, -0.45);
      viewModel.add(playerArm);

      const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.48), gunBodyMat);
      gunBody.position.set(0.32, -0.22, -0.62);
      viewModel.add(gunBody);

      const gunBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.35), gunAccentMat);
      gunBarrel.position.set(0.32, -0.18, -0.92);
      viewModel.add(gunBarrel);

      const muzzlePoint = new THREE.Object3D();
      muzzlePoint.position.set(0.32, -0.18, -1.1);
      viewModel.add(muzzlePoint);

      // ==========================================
      // ۶. کاراکتر حریف کامپیوتری
      // ==========================================
      const enemyGroup = new THREE.Group();
      scene.add(enemyGroup);

      const enemyHeadMat = [
        new THREE.MeshLambertMaterial({ color: 0x3b2414 }),
        new THREE.MeshLambertMaterial({ color: 0x3b2414 }),
        new THREE.MeshLambertMaterial({ color: 0x3b2414 }),
        new THREE.MeshLambertMaterial({ color: 0xc89572 }),
        new THREE.MeshLambertMaterial({ map: createFaceTexture() }),
        new THREE.MeshLambertMaterial({ color: 0x3b2414 })
      ];
      const enemyShirtMat = new THREE.MeshLambertMaterial({ color: 0xb02e26 });
      const enemyPantsMat = new THREE.MeshLambertMaterial({ color: 0x2b3b8c });
      const enemySkinMat = new THREE.MeshLambertMaterial({ color: 0xc89572 });
      const enemyGunMat = new THREE.MeshLambertMaterial({ color: 0x222222 });

      const enemyHead = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), enemyHeadMat);
      enemyHead.position.y = 1.8;
      enemyHead.castShadow = true;
      enemyGroup.add(enemyHead);

      const enemyTorso = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.8, 0.35), enemyShirtMat);
      enemyTorso.position.y = 1.1;
      enemyTorso.castShadow = true;
      enemyGroup.add(enemyTorso);

      const enemyLeftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), enemyPantsMat);
      enemyLeftLeg.position.set(-0.17, 0.35, 0);
      enemyLeftLeg.castShadow = true;
      enemyGroup.add(enemyLeftLeg);

      const enemyRightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), enemyPantsMat);
      enemyRightLeg.position.set(0.17, 0.35, 0);
      enemyRightLeg.castShadow = true;
      enemyGroup.add(enemyRightLeg);

      const enemyLeftArm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.7, 0.25), enemySkinMat);
      enemyLeftArm.position.set(-0.48, 1.1, 0);
      enemyLeftArm.castShadow = true;
      enemyGroup.add(enemyLeftArm);

      const enemyRightArm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.7), enemySkinMat);
      enemyRightArm.position.set(0.45, 1.25, 0.25);
      enemyRightArm.castShadow = true;
      enemyGroup.add(enemyRightArm);

      const enemyGun = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.55), enemyGunMat);
      enemyGun.position.set(0.45, 1.28, 0.65);
      enemyGroup.add(enemyGun);

      const enemyOriginalMaterials = [];
      enemyGroup.traverse((object) => {
        if (!object.isMesh) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          enemyOriginalMaterials.push({ material, color: material.color.getHex() });
        });
      });

      // ==========================================
      // ۷. وضعیت بازی و رابط کاربری
      // ==========================================
      const PLAYER_HEIGHT = 1.65;
      const PLAYER_RADIUS = 0.55;
      const ENEMY_RADIUS = 0.55;
      const ZOMBIE_KILLS_PER_ROUND = 5;
      const DIFFICULTY_SETTINGS = {
        easy: { damage: 8, fireMin: 2, fireMax: 2.8, bulletSpeed: 15.5, moveSpeed: 3.8 },
        normal: { damage: 15, fireMin: 1.15, fireMax: 2, bulletSpeed: 17.5, moveSpeed: 4.6 },
        hard: { damage: 22, fireMin: 0.75, fireMax: 1.2, bulletSpeed: 20, moveSpeed: 5.3 }
      };

      const state = {
        isPlaying: false,
        gameOver: false,
        seriesOver: false,
        wasPointerLocked: false,
        hasStarted: false,
        difficulty: 'normal',
        mode: 'arena',
        roundLimit: 1,
        roundNumber: 1,
        roundsPlayed: 0,
        roundWins: 0,
        roundLosses: 0,
        zombieKills: 0,
        zombieAttackTimer: 0,
        roundTransitionInterval: null,
        playerHp: 100,
        enemyHp: 100,
        playerHurtTimer: 0,
        enemyHitFlashTimer: 0,
        gunRecoil: 0,
        shootCooldown: 0,
        enemyShootTimer: 1.5,
        enemyDamage: 15,
        enemyFireMin: 1.15,
        enemyFireMax: 2,
        enemyBulletSpeed: 17.5,
        enemyMoveSpeed: 4.6,
        enemyDying: false,
        enemyDeathTimer: 0,
        enemyStrafeDir: 1,
        enemyStrafeTimer: 2,
        walkTime: 0,
        shakeAmount: 0,
        lastMouseX: null,
        lastMouseY: null,
        mouseNormX: 0.5
      };

      const keys = {
        KeyW: false,
        KeyA: false,
        KeyS: false,
        KeyD: false,
        MouseLeft: false
      };

      const tracers = [];
      const enemyBullets = [];
      const particles = [];

      const overlayMenu = document.getElementById('overlay-menu');
      const menuTitle = document.getElementById('menu-title');
      const menuDesc = document.getElementById('menu-desc');
      const setupOptions = document.getElementById('setup-options');
      const roundCountdown = document.getElementById('round-countdown');
      const orientationPrompt = document.getElementById('orientation-prompt');
      const startBtn = document.getElementById('start-btn');
      const hud = document.getElementById('hud');
      const touchControls = document.getElementById('touch-controls');
      const preventTouchControlMenu = (event) => event.preventDefault();
      touchControls.addEventListener('contextmenu', preventTouchControlMenu);
      touchControls.addEventListener('selectstart', preventTouchControlMenu);
      touchControls.addEventListener('dragstart', preventTouchControlMenu);
      const crosshair = document.getElementById('crosshair');
      const damageOverlay = document.getElementById('damage-overlay');
      const playerHpText = document.getElementById('player-hp-text');
      const playerHpBar = document.getElementById('player-hp-bar');
      const enemyHpText = document.getElementById('enemy-hp-text');
      const enemyHpBar = document.getElementById('enemy-hp-bar');
      const enemyType = document.getElementById('enemy-type');
      const roundCountText = document.getElementById('round-count');
      const winsCount = document.getElementById('wins-count');
      const lossesCount = document.getElementById('losses-count');
      const zombieProgress = document.getElementById('zombie-progress');
      const selectedOptions = {};
      const optionButtons = Array.from(document.querySelectorAll('.choice-btn'));

      document.querySelectorAll('.choice-row[data-choice-group]').forEach((group) => {
        const groupName = group.dataset.choiceGroup;
        const buttons = Array.from(group.querySelectorAll('.choice-btn'));
        const selectedButton = buttons.find((button) => button.classList.contains('selected'));
        selectedOptions[groupName] = selectedButton.dataset.value;

        buttons.forEach((button) => {
          button.addEventListener('click', () => {
            if (button.disabled) return;
            buttons.forEach((choice) => {
              const isSelected = choice === button;
              choice.classList.toggle('selected', isSelected);
              choice.setAttribute('aria-pressed', String(isSelected));
            });
            selectedOptions[groupName] = button.dataset.value;
          });
        });
      });

      function setOptionsDisabled(disabled) {
        optionButtons.forEach((button) => { button.disabled = disabled; });
      }

      function updateHUD() {
        const pHp = Math.max(0, Math.round(state.playerHp));
        const eHp = Math.max(0, Math.round(state.enemyHp));
        playerHpText.textContent = pHp;
        playerHpBar.style.width = pHp + '%';
        enemyHpText.textContent = eHp;
        enemyHpBar.style.width = eHp + '%';
        enemyType.textContent = state.mode === 'zombies' ? 'Zombie' : 'Opponent';
        roundCountText.textContent = `ROUND ${state.roundNumber} / ${state.roundLimit}`;
        winsCount.textContent = state.roundWins;
        lossesCount.textContent = state.roundLosses;
        zombieProgress.hidden = state.mode !== 'zombies';
        zombieProgress.textContent = `ZOMBIES ${state.zombieKills} / ${ZOMBIE_KILLS_PER_ROUND}`;
      }

      function clearDynamicObjects() {
        tracers.forEach(t => scene.remove(t.mesh));
        tracers.length = 0;
        enemyBullets.forEach(b => scene.remove(b.group));
        enemyBullets.length = 0;
        particles.forEach(p => scene.remove(p.mesh));
        particles.length = 0;
      }

      function resetRound() {
        clearDynamicObjects();
        const difficultySettings = DIFFICULTY_SETTINGS[state.difficulty];
        state.enemyDamage = difficultySettings.damage;
        state.enemyFireMin = difficultySettings.fireMin;
        state.enemyFireMax = difficultySettings.fireMax;
        state.enemyBulletSpeed = difficultySettings.bulletSpeed;
        state.enemyMoveSpeed = state.mode === 'zombies'
          ? Math.min(4.5, difficultySettings.moveSpeed)
          : difficultySettings.moveSpeed;
        state.playerHp = 100;
        state.enemyHp = 100;
        state.gameOver = false;
        state.enemyDying = false;
        state.enemyDeathTimer = 0;
        state.playerHurtTimer = 0;
        state.enemyHitFlashTimer = 0;
        state.zombieAttackTimer = 0;
        state.zombieKills = 0;
        state.shootCooldown = 0;
        state.enemyShootTimer = state.enemyFireMin;
        state.shakeAmount = 0;

        enemyOriginalMaterials.forEach(({ material, color }) => material.color.setHex(color));
        enemyGun.visible = state.mode !== 'zombies';
        if (state.mode === 'zombies') {
          enemyHeadMat.forEach((material) => material.color.setHex(0x9aa85b));
          enemyShirtMat.color.setHex(0x527b35);
          enemySkinMat.color.setHex(0x68884a);
        }
        camera.position.set(0, PLAYER_HEIGHT, 16);
        camera.rotation.set(0, 0, 0);

        enemyGroup.position.set(0, 0, -15);
        enemyGroup.rotation.set(0, 0, 0);
        enemyLeftLeg.rotation.set(0, 0, 0);
        enemyRightLeg.rotation.set(0, 0, 0);

        damageOverlay.style.opacity = 0;
        updateHUD();
      }

      function tryPointerLock() {
        try {
          if (renderer.domElement.requestPointerLock) {
            const p = renderer.domElement.requestPointerLock();
            if (p && typeof p.catch === 'function') {
              p.catch(() => {});
            }
          }
        } catch (e) {}
      }

      function beginSeries() {
        if (state.roundTransitionInterval !== null) {
          clearInterval(state.roundTransitionInterval);
          state.roundTransitionInterval = null;
        }
        state.difficulty = selectedOptions.difficulty;
        state.mode = selectedOptions.mode;
        state.roundLimit = Number(selectedOptions.rounds);
        state.roundNumber = 1;
        state.roundsPlayed = 0;
        state.roundWins = 0;
        state.roundLosses = 0;
        state.seriesOver = false;
        state.hasStarted = true;
        resetRound();
      }

      function startGame() {
        AudioSys.init();
        if (!state.hasStarted || state.seriesOver) {
          beginSeries();
        } else if (state.gameOver) {
          state.roundNumber = state.roundsPlayed + 1;
          resetRound();
        }
        setOptionsDisabled(true);
        state.isPlaying = true;
        state.lastMouseX = null;
        state.lastMouseY = null;

        overlayMenu.style.display = 'none';
        setupOptions.hidden = true;
        menuDesc.hidden = true;
        roundCountdown.hidden = true;
        startBtn.hidden = false;
        hud.style.display = 'block';
        crosshair.style.display = 'block';
        touchControls.hidden = false;

        renderer.domElement.focus();
        window.focus();
        tryPointerLock();
      }

      function pauseGame() {
        if (!state.isPlaying || state.gameOver || state.enemyDying) return;
        state.isPlaying = false;
        Object.keys(keys).forEach((key) => { keys[key] = false; });
        hud.style.display = 'none';
        crosshair.style.display = 'none';
        touchControls.hidden = true;
        overlayMenu.style.display = 'flex';
        menuTitle.textContent = 'Paused';
        menuTitle.style.color = '#55ff55';
        setupOptions.hidden = true;
        menuDesc.textContent = 'WASD: Move · Mouse: Aim · Left Click: Shoot · P / Esc: Resume';
        menuDesc.hidden = false;
        roundCountdown.hidden = true;
        startBtn.hidden = false;
        startBtn.textContent = 'Resume';
      }

      function updateOrientationPrompt() {
        const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 760;
        const needsLandscape = isMobile && window.innerHeight > window.innerWidth;
        orientationPrompt.hidden = !needsLandscape;
        if (needsLandscape && state.isPlaying) pauseGame();
      }

      startBtn.addEventListener('click', startGame);

      // کلیک روی صفحه بازی نیز اگر قفل موس فعال نباشد، تلاش می‌کند قفل کند
      renderer.domElement.addEventListener('click', () => {
        if (state.isPlaying && document.pointerLockElement !== renderer.domElement) {
          tryPointerLock();
        }
      });

      document.addEventListener('pointerlockchange', () => {
        const locked = document.pointerLockElement === renderer.domElement;
        if (locked) {
          state.wasPointerLocked = true;
        } else if (state.wasPointerLocked) {
          state.wasPointerLocked = false;
          pauseGame();
        }
      });

      // کنترل موس (هم با قفل موس و هم بدون قفل موس)
      document.addEventListener('mousemove', (e) => {
        if (!state.isPlaying || state.gameOver) return;

        let dx = 0;
        let dy = 0;

        if (document.pointerLockElement === renderer.domElement) {
          dx = e.movementX || 0;
          dy = e.movementY || 0;
        } else {
          state.mouseNormX = e.clientX / Math.max(1, window.innerWidth);
          if (state.lastMouseX !== null) {
            dx = e.clientX - state.lastMouseX;
            dy = e.clientY - state.lastMouseY;
          }
          state.lastMouseX = e.clientX;
          state.lastMouseY = e.clientY;
        }

        rotateCamera(dx, dy);
      });

      function rotateCamera(dx, dy, sensitivity = 0.0028) {
        camera.rotation.y -= dx * sensitivity;
        camera.rotation.x -= dy * sensitivity;
        const maxPitch = Math.PI / 2 - 0.1;
        camera.rotation.x = Math.max(-maxPitch, Math.min(maxPitch, camera.rotation.x));
      }

      let touchLookPointerId = null;
      let touchLookX = 0;
      let touchLookY = 0;

      renderer.domElement.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch' || !state.isPlaying) return;
        touchLookPointerId = e.pointerId;
        touchLookX = e.clientX;
        touchLookY = e.clientY;
        renderer.domElement.setPointerCapture(e.pointerId);
      });

      renderer.domElement.addEventListener('pointermove', (e) => {
        if (e.pointerId !== touchLookPointerId || !state.isPlaying) return;
        const dx = e.clientX - touchLookX;
        const dy = e.clientY - touchLookY;
        touchLookX = e.clientX;
        touchLookY = e.clientY;
        rotateCamera(dx, dy, 0.0042);
      });

      const releaseTouchLook = (e) => {
        if (e.pointerId === touchLookPointerId) touchLookPointerId = null;
      };
      renderer.domElement.addEventListener('pointerup', releaseTouchLook);
      renderer.domElement.addEventListener('pointercancel', releaseTouchLook);

      const mobileControlButtons = Array.from(document.querySelectorAll('#touch-controls [data-control]'));
      mobileControlButtons.forEach((button) => {
        const key = button.dataset.control;
        const releaseControl = () => {
          keys[key] = false;
          button.classList.remove('pressed');
        };
        button.addEventListener('pointerdown', (e) => {
          if (!state.isPlaying) return;
          e.preventDefault();
          button.setPointerCapture(e.pointerId);
          keys[key] = true;
          button.classList.add('pressed');
          if (key === 'MouseLeft') playerShoot();
        });
        button.addEventListener('pointerup', releaseControl);
        button.addEventListener('pointercancel', releaseControl);
        button.addEventListener('lostpointercapture', releaseControl);
      });

      document.getElementById('mobile-pause').addEventListener('pointerdown', (e) => {
        e.preventDefault();
        pauseGame();
      });

      renderer.domElement.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || !state.isPlaying) return;
        keys.MouseLeft = true;
        playerShoot();
      });

      document.addEventListener('mouseup', (e) => {
        if (e.button === 0) keys.MouseLeft = false;
      });

      window.addEventListener('keydown', (e) => {
        if (state.isPlaying && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
          e.preventDefault();
        }
        if (e.code === 'KeyP' || e.code === 'Escape') {
          if (state.isPlaying && document.pointerLockElement !== renderer.domElement) {
            pauseGame();
          }
        }
        if (state.isPlaying && e.code in keys) {
          keys[e.code] = true;
        }
      });

      window.addEventListener('keyup', (e) => {
        if (e.code in keys) {
          keys[e.code] = false;
        }
      });

      window.addEventListener('blur', () => {
        Object.keys(keys).forEach((key) => { keys[key] = false; });
      });

      // ==========================================
      // ۸. برخورد و شلیک
      // ==========================================
      function resolveCircleCollision(pos, radius) {
        const limit = ARENA_HALF - radius;
        pos.x = Math.max(-limit, Math.min(limit, pos.x));
        pos.z = Math.max(-limit, Math.min(limit, pos.z));

        for (const box of obstacles) {
          const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
          const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
          const dx = pos.x - closestX;
          const dz = pos.z - closestZ;
          const distSq = dx * dx + dz * dz;

          if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const overlap = radius - dist;
              pos.x += (dx / dist) * overlap;
              pos.z += (dz / dist) * overlap;
            } else {
              pos.z += radius;
            }
          }
        }
      }

      function pointHitsObstacle(p) {
        if (Math.abs(p.x) > ARENA_HALF || Math.abs(p.z) > ARENA_HALF || p.y <= 0) {
          return true;
        }
        for (const box of obstacles) {
          if (p.x >= box.minX && p.x <= box.maxX &&
              p.z >= box.minZ && p.z <= box.maxZ &&
              p.y <= box.maxY) {
            return true;
          }
        }
        return false;
      }

      function raycastSegment(origin, dir, maxDist) {
        const step = 0.25;
        const p = origin.clone();
        for (let dist = 0; dist <= maxDist; dist += step) {
          p.copy(origin).addScaledVector(dir, dist);

          const ex = enemyGroup.position.x;
          const ez = enemyGroup.position.z;
          if (Math.abs(p.x - ex) <= 0.58 && Math.abs(p.z - ez) <= 0.58 && p.y >= 0 && p.y <= 2.15) {
            return { hit: 'enemy', point: p.clone(), dist };
          }

          if (pointHitsObstacle(p)) {
            return { hit: 'wall', point: p.clone(), dist };
          }
        }
        return { hit: 'none', point: origin.clone().addScaledVector(dir, maxDist), dist: maxDist };
      }

      function spawnParticles(pos, color, count = 8) {
        for (let i = 0; i < count; i++) {
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.14, 0.14),
            new THREE.MeshBasicMaterial({ color })
          );
          mesh.position.copy(pos);
          scene.add(mesh);

          const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 6,
            Math.random() * 4 + 1,
            (Math.random() - 0.5) * 6
          );
          particles.push({ mesh, vel, life: 0.45 });
        }
      }

      function createTracer(startPos, endPos) {
        const dist = startPos.distanceTo(endPos);
        if (dist < 0.2) return;

        const geo = new THREE.BoxGeometry(0.06, 0.06, dist);
        const mat = new THREE.MeshBasicMaterial({
          color: 0xffff88,
          transparent: true,
          opacity: 0.85
        });
        const mesh = new THREE.Mesh(geo, mat);

        const mid = new THREE.Vector3().addVectors(startPos, endPos).multiplyScalar(0.5);
        mesh.position.copy(mid);
        mesh.lookAt(endPos);
        scene.add(mesh);

        tracers.push({ mesh, mat, life: 0.22, maxLife: 0.22 });
      }

      function playerShoot() {
        if (state.shootCooldown > 0 || state.gameOver || state.enemyDying) return;
        state.shootCooldown = 0.24;
        state.gunRecoil = 0.14;
        AudioSys.shootPlayer();

        const aimDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        const result = raycastSegment(camera.position, aimDir, 65);

        const muzzleWorld = new THREE.Vector3();
        muzzlePoint.getWorldPosition(muzzleWorld);
        createTracer(muzzleWorld, result.point);

        if (result.hit === 'enemy') {
          AudioSys.hitEnemy();
          spawnParticles(result.point, 0xff3333, 12);
          state.enemyHp = Math.max(0, state.enemyHp - 20);
          state.enemyHitFlashTimer = 0.15;
          updateHUD();

          if (state.enemyHp <= 0) {
            state.enemyDying = true;
            state.enemyDeathTimer = 1;
            enemyOriginalMaterials.forEach(({ material }) => material.color.setHex(0xff2222));
          }
        } else if (result.hit === 'wall') {
          spawnParticles(result.point, 0xddddaa, 6);
        }
      }

      function enemyShoot() {
        AudioSys.shootEnemy();

        const startPos = new THREE.Vector3(
          enemyGroup.position.x,
          1.3,
          enemyGroup.position.z
        );

        const targetPos = new THREE.Vector3(
          camera.position.x + (Math.random() - 0.5) * 0.7,
          camera.position.y - 0.25 + (Math.random() - 0.5) * 0.4,
          camera.position.z + (Math.random() - 0.5) * 0.7
        );

        const dir = new THREE.Vector3().subVectors(targetPos, startPos).normalize();

        const bulletGroup = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.24, 0.45),
          new THREE.MeshBasicMaterial({ color: 0xff2222 })
        );
        const glow = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.36, 0.36),
          new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.55 })
        );
        const tail = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.12, 0.9),
          new THREE.MeshBasicMaterial({ color: 0xff5500, transparent: true, opacity: 0.45 })
        );
        tail.position.z = -0.55;

        bulletGroup.add(core, glow, tail);
        bulletGroup.position.copy(startPos);
        bulletGroup.lookAt(startPos.clone().add(dir));
        scene.add(bulletGroup);

        enemyBullets.push({
          group: bulletGroup,
          pos: startPos.clone(),
          vel: dir.multiplyScalar(state.enemyBulletSpeed),
          life: 4.0
        });
      }

      function damagePlayer(amount) {
        if (state.enemyDying) return;
        state.playerHp -= amount;
        state.playerHurtTimer = 0.35;
        state.shakeAmount = 0.12;
        AudioSys.playerHurt();
        updateHUD();

        if (state.playerHp <= 0) {
          endGame(false);
        }
      }

      function endGame(playerWon) {
        if (state.gameOver) return;
        state.gameOver = true;
        state.isPlaying = false;
        state.wasPointerLocked = false;
        Object.keys(keys).forEach((key) => { keys[key] = false; });
        touchControls.hidden = true;

        if (playerWon) {
          state.roundWins++;
          AudioSys.win();
        } else {
          state.roundLosses++;
        }
        state.roundsPlayed++;
        state.roundNumber = Math.min(state.roundsPlayed, state.roundLimit);
        state.seriesOver = state.roundsPlayed >= state.roundLimit;
        updateHUD();
        setOptionsDisabled(!state.seriesOver);

        try {
          if (document.pointerLockElement) {
            document.exitPointerLock();
          }
        } catch (e) {}

        hud.style.display = 'none';
        crosshair.style.display = 'none';
        overlayMenu.style.display = 'flex';
        setupOptions.hidden = !state.seriesOver;
        startBtn.hidden = !state.seriesOver;
        menuTitle.textContent = state.seriesOver
          ? 'Series Complete'
          : `Round ${state.roundsPlayed} ${playerWon ? 'Won' : 'Lost'}`;
        menuTitle.style.color = playerWon ? '#55ff55' : '#ff5555';
        roundCountdown.hidden = state.seriesOver;
        menuDesc.hidden = !state.seriesOver;
        startBtn.textContent = 'Play Again';

        if (state.seriesOver) {
          menuDesc.textContent = `Final score: ${state.roundWins} wins, ${state.roundLosses} losses.`;
        } else {
          let secondsRemaining = 3;
          roundCountdown.textContent = `Next round in ${secondsRemaining}...`;
          state.roundTransitionInterval = window.setInterval(() => {
            secondsRemaining--;
            if (secondsRemaining <= 0) {
              clearInterval(state.roundTransitionInterval);
              state.roundTransitionInterval = null;
              roundCountdown.hidden = true;
              startGame();
              return;
            }
            roundCountdown.textContent = `Next round in ${secondsRemaining}...`;
          }, 1000);
        }
      }

      function finishEnemyDeath() {
        if (state.mode !== 'zombies') {
          endGame(true);
          return;
        }

        state.zombieKills++;
        if (state.zombieKills >= ZOMBIE_KILLS_PER_ROUND) {
          endGame(true);
          return;
        }

        const spawnPoints = [
          new THREE.Vector3(-16, 0, -16),
          new THREE.Vector3(16, 0, -16),
          new THREE.Vector3(-16, 0, 16),
          new THREE.Vector3(16, 0, 16)
        ];
        const spawnPoint = spawnPoints.reduce((farthest, point) => {
          return point.distanceToSquared(camera.position) > farthest.distanceToSquared(camera.position)
            ? point
            : farthest;
        }, spawnPoints[0]);

        enemyOriginalMaterials.forEach(({ material, color }) => material.color.setHex(color));
        enemyHeadMat.forEach((material) => material.color.setHex(0x9aa85b));
        enemyShirtMat.color.setHex(0x527b35);
        enemySkinMat.color.setHex(0x68884a);
        enemyGroup.position.copy(spawnPoint);
        resolveCircleCollision(enemyGroup.position, ENEMY_RADIUS);
        enemyGroup.rotation.set(0, 0, 0);
        enemyLeftLeg.rotation.set(0, 0, 0);
        enemyRightLeg.rotation.set(0, 0, 0);
        state.enemyHp = 100;
        state.enemyDying = false;
        state.enemyDeathTimer = 0;
        state.enemyHitFlashTimer = 0;
        state.zombieAttackTimer = 0;
        updateHUD();
      }

      // ==========================================
      // ۹. حلقه اصلی بازی
      // ==========================================
      resetRound();
      updateOrientationPrompt();
      let lastTime = performance.now();

      function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (state.isPlaying && !state.gameOver && state.enemyDying) {
          state.enemyDeathTimer = Math.max(0, state.enemyDeathTimer - dt);
          const progress = 1 - state.enemyDeathTimer;
          const easedProgress = progress * progress * (3 - 2 * progress);
          enemyGroup.rotation.z = easedProgress * Math.PI / 2;
          if (state.enemyDeathTimer === 0) finishEnemyDeath();
        }

        if (state.isPlaying && !state.gameOver && !state.enemyDying) {
          // چرخش کمکی در لبه‌های صفحه اگر قفل موس فعال نبود
          if (document.pointerLockElement !== renderer.domElement) {
            if (state.mouseNormX < 0.08) camera.rotation.y += 1.6 * dt;
            else if (state.mouseNormX > 0.92) camera.rotation.y -= 1.6 * dt;
          }

          // حرکت با کلیدهای WASD
          const moveSpeed = 7.5;
          const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);
          const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);

          const moveVec = new THREE.Vector3();
          if (keys.KeyW) moveVec.add(forward);
          if (keys.KeyS) moveVec.sub(forward);
          if (keys.KeyD) moveVec.add(right);
          if (keys.KeyA) moveVec.sub(right);

          if (moveVec.lengthSq() > 0) {
            moveVec.normalize().multiplyScalar(moveSpeed * dt);
            camera.position.add(moveVec);
            resolveCircleCollision(camera.position, PLAYER_RADIUS);
            state.walkTime += dt * 10;
          } else {
            state.walkTime = 0;
          }

          // شلیک با کلیک چپ موس
          if (state.shootCooldown > 0) state.shootCooldown -= dt;
          if (keys.MouseLeft) {
            playerShoot();
          }

          state.gunRecoil = Math.max(0, state.gunRecoil - dt * 0.9);
          const bobX = Math.sin(state.walkTime) * 0.015;
          const bobY = Math.abs(Math.cos(state.walkTime)) * 0.018;
          viewModel.position.set(bobX, -bobY, state.gunRecoil);

          // قرمز شدن صفحه و دست/تفنگ هنگام آسیب
          if (state.playerHurtTimer > 0) {
            state.playerHurtTimer -= dt;
            const intensity = Math.min(1, state.playerHurtTimer / 0.35);
            damageOverlay.style.opacity = intensity * 0.92;
            viewModelMats.forEach(mat => mat.color.setHex(0xff2222));
          } else {
            damageOverlay.style.opacity = 0;
            viewModelMats.forEach((mat, i) => mat.color.setHex(originalColors[i]));
          }

          if (state.shakeAmount > 0) {
            state.shakeAmount = Math.max(0, state.shakeAmount - dt * 0.5);
            camera.position.y = PLAYER_HEIGHT + (Math.random() - 0.5) * state.shakeAmount;
          } else {
            camera.position.y = PLAYER_HEIGHT;
          }

          // حرکت و هوش مصنوعی حریف
          const toPlayer = new THREE.Vector3(
            camera.position.x - enemyGroup.position.x,
            0,
            camera.position.z - enemyGroup.position.z
          );
          const distToPlayer = toPlayer.length();
          const dirToPlayer = toPlayer.clone().normalize();
          enemyGroup.rotation.y = Math.atan2(dirToPlayer.x, dirToPlayer.z);

          const enemyMove = new THREE.Vector3();
          if (state.mode === 'zombies') {
            enemyMove.add(dirToPlayer);
            if (distToPlayer < 1.6) {
              state.zombieAttackTimer -= dt;
              if (state.zombieAttackTimer <= 0) {
                damagePlayer(12);
                state.zombieAttackTimer = 1.2;
              }
            } else {
              state.zombieAttackTimer = 0;
            }
          } else {
            state.enemyStrafeTimer -= dt;
            if (state.enemyStrafeTimer <= 0) {
              state.enemyStrafeDir *= -1;
              state.enemyStrafeTimer = 1.2 + Math.random() * 1.5;
            }
            if (distToPlayer > 11) enemyMove.add(dirToPlayer);
            else if (distToPlayer < 6) enemyMove.sub(dirToPlayer);

            const enemyRight = new THREE.Vector3(-dirToPlayer.z, 0, dirToPlayer.x);
            enemyMove.addScaledVector(enemyRight, state.enemyStrafeDir * 0.85);
          }

          if (enemyMove.lengthSq() > 0) {
            enemyMove.normalize().multiplyScalar(state.enemyMoveSpeed * dt);
            enemyGroup.position.add(enemyMove);
            resolveCircleCollision(enemyGroup.position, ENEMY_RADIUS);

            const legSwing = Math.sin(now * 0.01) * 0.45;
            enemyLeftLeg.rotation.x = legSwing;
            enemyRightLeg.rotation.x = -legSwing;
          }

          if (state.enemyHitFlashTimer > 0) {
            state.enemyHitFlashTimer -= dt;
            enemyShirtMat.color.setHex(0xffffff);
          } else {
            enemyShirtMat.color.setHex(state.mode === 'zombies' ? 0x527b35 : 0xb02e26);
          }

          if (state.mode === 'arena') {
            state.enemyShootTimer -= dt;
            if (state.enemyShootTimer <= 0) {
              enemyShoot();
              state.enemyShootTimer = state.enemyFireMin + Math.random() * (state.enemyFireMax - state.enemyFireMin);
            }
          }

          // تیرهای در حال پرواز حریف
          for (let i = enemyBullets.length - 1; i >= 0; i--) {
            const b = enemyBullets[i];
            b.life -= dt;
            b.pos.addScaledVector(b.vel, dt);
            b.group.position.copy(b.pos);

            const dx = b.pos.x - camera.position.x;
            const dz = b.pos.z - camera.position.z;
            const dy = b.pos.y - (camera.position.y - 0.3);
            if (dx * dx + dz * dz < 0.45 && Math.abs(dy) < 0.95) {
              scene.remove(b.group);
              enemyBullets.splice(i, 1);
              damagePlayer(state.enemyDamage);
              continue;
            }

            if (b.life <= 0 || pointHitsObstacle(b.pos)) {
              spawnParticles(b.pos, 0xff5500, 5);
              scene.remove(b.group);
              enemyBullets.splice(i, 1);
            }
          }

          // رد مسیر تفنگ
          for (let i = tracers.length - 1; i >= 0; i--) {
            const t = tracers[i];
            t.life -= dt;
            t.mat.opacity = Math.max(0, (t.life / t.maxLife) * 0.85);
            if (t.life <= 0) {
              scene.remove(t.mesh);
              tracers.splice(i, 1);
            }
          }

          // ذرات بلوکی
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life -= dt;
            p.vel.y -= 14 * dt;
            p.mesh.position.addScaledVector(p.vel, dt);
            p.mesh.scale.setScalar(Math.max(0.01, p.life / 0.45));
            if (p.life <= 0 || p.mesh.position.y < 0) {
              scene.remove(p.mesh);
              particles.splice(i, 1);
            }
          }
        }

        renderer.render(scene, camera);
      }

      requestAnimationFrame(animate);

      const handleViewportResize = () => {
        resizeRenderer();
        updateOrientationPrompt();
      };
      window.addEventListener('resize', handleViewportResize);
      window.addEventListener('orientationchange', handleViewportResize);

      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', handleViewportResize);
      }

      if (typeof ResizeObserver !== 'undefined') {
        const containerResizeObserver = new ResizeObserver(resizeRenderer);
        containerResizeObserver.observe(container);
      }
    }
