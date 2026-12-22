(() => {
  'use strict';

  // ==================== CONSTANTS & CONFIG ====================
  const GAME_W = 480;
  const GAME_H = 740;
  const TRACK_LEFT = 44;
  const TRACK_RIGHT = GAME_W - 44;
  const TRACK_W = TRACK_RIGHT - TRACK_LEFT;

  const STORAGE_KEY = 'hovercraft_rush_best_v1';

  const LEVELS = {
    1: {
      id: 1,
      badge: 'LVL 1 · TRAINING',
      name: 'Training Sector',
      modeHint: 'NO TIME LIMIT',
      hasTimerLimit: false,
      timeLimit: 0,
      totalDistance: 9200,
      baseSpeed: 305,
      boostSpeed: 435,
      brakeSpeed: 200,
      gapMin: 102,
      gapMax: 122,
      waveSpacing: 340,
      allowMovers: false,
      accent: '#38e8ff',
      trackTint: '#0b1830'
    },
    2: {
      id: 2,
      badge: 'LVL 2 · GAUNTLET',
      name: 'Velocity Gauntlet',
      modeHint: 'BEAT THE CLOCK',
      hasTimerLimit: true,
      timeLimit: 55.0,
      totalDistance: 14600,
      baseSpeed: 385,
      boostSpeed: 535,
      brakeSpeed: 245,
      gapMin: 82,
      gapMax: 98,
      waveSpacing: 295,
      allowMovers: true,
      accent: '#ff476f',
      trackTint: '#16112a'
    }
  };

  // ==================== DOM ELEMENTS ====================
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const canvasStage = document.getElementById('canvasStage');

  const hudLevel = document.getElementById('hudLevel');
  const hudScore = document.getElementById('hudScore');
  const hudCombo = document.getElementById('hudCombo');
  const hudTimerLabel = document.getElementById('hudTimerLabel');
  const hudTimer = document.getElementById('hudTimer');
  const timerBox = document.getElementById('timerBox');
  const hudShields = document.getElementById('hudShields');
  const hudModeHint = document.getElementById('hudModeHint');
  const hudProgressPct = document.getElementById('hudProgressPct');
  const hudProgressBar = document.getElementById('hudProgressBar');

  const startScreen = document.getElementById('startScreen');
  const pauseScreen = document.getElementById('pauseScreen');
  const winScreen = document.getElementById('winScreen');
  const loseScreen = document.getElementById('loseScreen');

  const selectLevel1 = document.getElementById('selectLevel1');
  const selectLevel2 = document.getElementById('selectLevel2');
  const startBestScore = document.getElementById('startBestScore');

  const winKicker = document.getElementById('winKicker');
  const winTitle = document.getElementById('winTitle');
  const winSubtitle = document.getElementById('winSubtitle');
  const winScore = document.getElementById('winScore');
  const winTime = document.getElementById('winTime');
  const winOrbs = document.getElementById('winOrbs');
  const winShieldBonus = document.getElementById('winShieldBonus');
  const winRecordBanner = document.getElementById('winRecordBanner');
  const btnNextLevel = document.getElementById('btnNextLevel');

  const loseTitle = document.getElementById('loseTitle');
  const loseSubtitle = document.getElementById('loseSubtitle');
  const loseScore = document.getElementById('loseScore');
  const loseProgress = document.getElementById('loseProgress');
  const loseTime = document.getElementById('loseTime');
  const loseBestScore = document.getElementById('loseBestScore');

  const btnStart = document.getElementById('btnStart');
  const btnPause = document.getElementById('btnPause');
  const btnMute = document.getElementById('btnMute');
  const muteIcon = document.getElementById('muteIcon');

  const btnResume = document.getElementById('btnResume');
  const btnPauseRestart = document.getElementById('btnPauseRestart');
  const btnPauseMenu = document.getElementById('btnPauseMenu');

  const btnWinRestart = document.getElementById('btnWinRestart');
  const btnWinMenu = document.getElementById('btnWinMenu');
  const btnLoseRestart = document.getElementById('btnLoseRestart');
  const btnLoseMenu = document.getElementById('btnLoseMenu');

  const touchLeft = document.getElementById('touchLeft');
  const touchRight = document.getElementById('touchRight');
  const touchBoost = document.getElementById('touchBoost');
  const touchBrake = document.getElementById('touchBrake');

  // ==================== AUDIO SYNTHESIZER ====================
  const SoundFX = (() => {
    let audioCtx = null;
    let muted = false;

    function ensureCtx() {
      if (muted) return null;
      if (!audioCtx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioCtor) {
          audioCtx = new AudioCtor();
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function playTone(freq, endFreq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      isMuted: () => muted,
      toggleMute() {
        muted = !muted;
        muteIcon.textContent = muted ? '🔇' : '🔊';
        return muted;
      },
      unlock: ensureCtx,
      start() {
        playTone(420, 640, 0.12, 'triangle', 0.09, 0);
        playTone(640, 880, 0.16, 'triangle', 0.09, 0.08);
      },
      pickup() {
        playTone(660, 990, 0.09, 'sine', 0.08, 0);
        playTone(990, 1320, 0.12, 'sine', 0.07, 0.06);
      },
      boost() {
        playTone(220, 620, 0.22, 'sawtooth', 0.05, 0);
      },
      wall() {
        playTone(180, 95, 0.08, 'square', 0.04, 0);
      },
      hit() {
        playTone(170, 48, 0.28, 'sawtooth', 0.12, 0);
        playTone(110, 40, 0.24, 'square', 0.09, 0.02);
      },
      win() {
        playTone(523.25, 523.25, 0.12, 'triangle', 0.09, 0);
        playTone(659.25, 659.25, 0.12, 'triangle', 0.09, 0.1);
        playTone(783.99, 783.99, 0.14, 'triangle', 0.09, 0.2);
        playTone(1046.5, 1046.5, 0.3, 'triangle', 0.11, 0.31);
      },
      lose() {
        playTone(340, 240, 0.18, 'sawtooth', 0.08, 0);
        playTone(230, 120, 0.32, 'sawtooth', 0.09, 0.16);
      }
    };
  })();

  // ==================== STORAGE ====================
  function loadBestScore() {
    try {
      const val = Number(localStorage.getItem(STORAGE_KEY) || 0);
      return Number.isFinite(val) ? val : 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore(score) {
    try {
      localStorage.setItem(STORAGE_KEY, String(Math.floor(score)));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  // ==================== GAME STATE ====================
  let gameState = 'start'; // 'start' | 'playing' | 'paused' | 'win' | 'lose'
  let selectedLevel = 1;
  let bestScore = loadBestScore();

  const keys = {
    left: false,
    right: false,
    up: false,
    down: false
  };

  const touchState = {
    left: false,
    right: false,
    boost: false,
    brake: false
  };

  let canvasPointerDrag = {
    active: false,
    pointerId: null,
    targetX: null
  };

  const viewTransform = {
    width: GAME_W,
    height: GAME_H,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    dpr: 1
  };

  let run = null;
  let lastFrameTime = 0;

  // Ambient background stars for visual richness even on start screen
  const stars = Array.from({ length: 58 }, () => ({
    x: Math.random() * GAME_W,
    y: Math.random() * GAME_H,
    size: 0.8 + Math.random() * 1.8,
    speed: 25 + Math.random() * 85,
    alpha: 0.2 + Math.random() * 0.6
  }));

  function createRunState(levelNum) {
    const cfg = LEVELS[levelNum];
    return {
      level: levelNum,
      cfg,
      score: 0,
      combo: 1,
      orbsCollected: 0,
      shields: 3,
      maxShields: 3,
      elapsed: 0,
      timeLeft: cfg.hasTimerLimit ? cfg.timeLimit : 0,
      distance: 0,
      speed: cfg.baseSpeed,
      boostPadTimer: 0,
      wallCooldown: 0,
      invulnTimer: 0,
      shakeTimer: 0,
      flashTimer: 0,
      nextWaveDist: 380,
      waveIndex: 0,
      finishSpawned: false,
      finishY: -999,
      craft: {
        x: GAME_W / 2,
        y: GAME_H - 126,
        vx: 0,
        tilt: 0,
        hoverPhase: 0
      },
      obstacles: [],
      orbs: [],
      boostPads: [],
      particles: [],
      popups: []
    };
  }

  // ==================== RESIZE & COORDINATE MAPPING ====================
  function resizeCanvas() {
    const rect = canvasStage.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);

    const scale = Math.min(w / GAME_W, h / GAME_H);
    const offsetX = (w - GAME_W * scale) * 0.5;
    const offsetY = (h - GAME_H * scale) * 0.5;

    viewTransform.width = w;
    viewTransform.height = h;
    viewTransform.scale = scale;
    viewTransform.offsetX = offsetX;
    viewTransform.offsetY = offsetY;
    viewTransform.dpr = dpr;
  }

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(canvasStage);
  }
  window.addEventListener('resize', resizeCanvas);

  function clientToGameX(clientX) {
    const rect = canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    return (localX - viewTransform.offsetX) / viewTransform.scale;
  }

  // ==================== LEVEL PATTERN GENERATOR ====================
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function spawnOrb(x, y, value = 100) {
    run.orbs.push({
      x,
      y,
      radius: 10,
      value,
      phase: Math.random() * Math.PI * 2,
      collected: false
    });
  }

  function spawnBoostPad(x, y) {
    run.boostPads.push({
      x,
      y,
      w: 54,
      h: 72,
      triggered: false
    });
  }

  function spawnWave() {
    const cfg = run.cfg;
    const idx = run.waveIndex++;
    const progress = clamp(run.distance / cfg.totalDistance, 0, 1);

    // Narrow gap shrinks slightly as level progresses
    const gapW = cfg.gapMax - (cfg.gapMax - cfg.gapMin) * progress;
    const spawnY = -90;
    const waveId = idx + 1;

    // Build varied wave pool
    const types = cfg.allowMovers
      ? ['gate', 'chicane', 'mover', 'split', 'pinch', 'slalom', 'mover']
      : ['gate', 'chicane', 'split', 'slalom', 'gate'];

    const pattern = idx === 0 ? 'gate' : types[idx % types.length];

    if (pattern === 'gate') {
      const margin = 16;
      const gapX = randRange(TRACK_LEFT + margin, TRACK_RIGHT - margin - gapW);
      const leftW = gapX - TRACK_LEFT;
      const rightX = gapX + gapW;
      const rightW = TRACK_RIGHT - rightX;

      if (leftW > 8) {
        run.obstacles.push({
          kind: 'rect',
          waveId,
          x: TRACK_LEFT,
          y: spawnY,
          w: leftW,
          h: 28,
          moving: false,
          passed: false
        });
      }
      if (rightW > 8) {
        run.obstacles.push({
          kind: 'rect',
          waveId,
          x: rightX,
          y: spawnY,
          w: rightW,
          h: 28,
          moving: false,
          passed: false
        });
      }
      spawnOrb(gapX + gapW * 0.5, spawnY + 14);
      if (idx % 3 === 1) {
        spawnBoostPad(gapX + gapW * 0.5 - 27, spawnY - 125);
      }
    } else if (pattern === 'chicane') {
      const goLeftFirst = idx % 2 === 0;
      const firstGapX = goLeftFirst
        ? TRACK_LEFT + 18
        : TRACK_RIGHT - 18 - gapW;
      const secondGapX = goLeftFirst
        ? TRACK_RIGHT - 18 - gapW
        : TRACK_LEFT + 18;

      const addGateAt = (gx, gy, subId) => {
        const lw = gx - TRACK_LEFT;
        const rx = gx + gapW;
        const rw = TRACK_RIGHT - rx;
        if (lw > 8) {
          run.obstacles.push({ kind: 'rect', waveId: subId, x: TRACK_LEFT, y: gy, w: lw, h: 26, moving: false, passed: false });
        }
        if (rw > 8) {
          run.obstacles.push({ kind: 'rect', waveId: subId, x: rx, y: gy, w: rw, h: 26, moving: false, passed: false });
        }
        spawnOrb(gx + gapW * 0.5, gy + 13);
      };

      addGateAt(firstGapX, spawnY, waveId * 10 + 1);
      addGateAt(secondGapX, spawnY - 210, waveId * 10 + 2);
      run.nextWaveDist += 170;
    } else if (pattern === 'split') {
      const centerW = cfg.id === 1 ? 84 : 104;
      const centerX = TRACK_LEFT + (TRACK_W - centerW) * 0.5 + randRange(-22, 22);
      run.obstacles.push({
        kind: 'rect',
        waveId,
        x: centerX,
        y: spawnY - 30,
        w: centerW,
        h: 74,
        moving: false,
        passed: false,
        isIsland: true
      });
      const leftLaneCenter = (TRACK_LEFT + centerX) * 0.5;
      const rightLaneCenter = (centerX + centerW + TRACK_RIGHT) * 0.5;
      spawnOrb(leftLaneCenter, spawnY + 6);
      spawnBoostPad(rightLaneCenter - 27, spawnY - 28);
    } else if (pattern === 'slalom') {
      const dir = idx % 2 === 0 ? 1 : -1;
      for (let i = 0; i < 3; i++) {
        const t = i / 2;
        const px = dir > 0
          ? TRACK_LEFT + 72 + t * (TRACK_W - 144)
          : TRACK_RIGHT - 72 - t * (TRACK_W - 144);
        const py = spawnY - i * 115;
        run.obstacles.push({
          kind: 'circle',
          waveId: waveId * 10 + i,
          x: px,
          y: py,
          r: cfg.id === 1 ? 22 : 25,
          passed: false
        });
        const orbX = px < GAME_W * 0.5 ? px + 76 : px - 76;
        spawnOrb(clamp(orbX, TRACK_LEFT + 28, TRACK_RIGHT - 28), py);
      }
      run.nextWaveDist += 180;
    } else if (pattern === 'mover') {
      const droneW = randRange(126, 158);
      const minX = TRACK_LEFT + 10;
      const maxX = TRACK_RIGHT - 10 - droneW;
      const amp = (maxX - minX) * 0.5;
      const center = (minX + maxX) * 0.5;
      run.obstacles.push({
        kind: 'rect',
        waveId,
        x: center,
        baseX: center,
        amp,
        freq: 2.0 + progress * 1.15,
        phase: Math.random() * Math.PI * 2,
        y: spawnY,
        w: droneW,
        h: 30,
        moving: true,
        passed: false
      });
      spawnOrb(TRACK_LEFT + TRACK_W * 0.5, spawnY - 56);
    } else if (pattern === 'pinch') {
      // Rhythmic airlock doors: minimum center gap stays >= 88px so it is always passable
      const maxDoorW = (TRACK_W - 88) * 0.5;
      const minDoorW = 54;
      run.obstacles.push({
        kind: 'pinchLeft',
        waveId,
        x: TRACK_LEFT,
        y: spawnY,
        w: minDoorW,
        minW: minDoorW,
        maxW: maxDoorW,
        h: 30,
        freq: 2.3 + progress * 0.8,
        phase: idx * 0.9,
        moving: true,
        passed: false
      });
      run.obstacles.push({
        kind: 'pinchRight',
        waveId,
        x: TRACK_RIGHT - minDoorW,
        y: spawnY,
        w: minDoorW,
        minW: minDoorW,
        maxW: maxDoorW,
        h: 30,
        freq: 2.3 + progress * 0.8,
        phase: idx * 0.9,
        moving: true,
        passed: false
      });
      spawnOrb(GAME_W * 0.5, spawnY + 15);
    }
  }

  // ==================== PARTICLES & POPUPS ====================
  function emitParticles(x, y, count, color, speedMin, speedMax, life = 0.45, size = 3.2) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = randRange(speedMin, speedMax);
      run.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life,
        maxLife: life,
        color,
        size: size * randRange(0.7, 1.3)
      });
    }
  }

  function addPopup(x, y, text, color = '#38e8ff') {
    run.popups.push({
      x: clamp(x, TRACK_LEFT + 44, TRACK_RIGHT - 44),
      y,
      text,
      color,
      life: 0.85,
      maxLife: 0.85
    });
  }

  // ==================== FORMATTING & HUD ====================
  function formatTime(sec) {
    const clamped = Math.max(0, sec);
    const mins = Math.floor(clamped / 60);
    const secs = Math.floor(clamped % 60);
    const tenths = Math.floor((clamped * 10) % 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }

  function updateHUD() {
    if (!run) return;
    hudLevel.textContent = run.cfg.badge;
    hudLevel.classList.toggle('level-2', run.level === 2);

    hudScore.textContent = Math.floor(run.score).toLocaleString();
    if (run.combo > 1) {
      hudCombo.textContent = `x${run.combo}`;
      hudCombo.classList.remove('hidden');
    } else {
      hudCombo.classList.add('hidden');
    }

    if (run.cfg.hasTimerLimit) {
      hudTimerLabel.textContent = 'LEFT';
      hudTimer.textContent = formatTime(run.timeLeft);
      timerBox.classList.toggle('warning', run.timeLeft <= 15 && run.timeLeft > 8);
      timerBox.classList.toggle('critical', run.timeLeft <= 8);
    } else {
      hudTimerLabel.textContent = 'TIME';
      hudTimer.textContent = formatTime(run.elapsed);
      timerBox.classList.remove('warning', 'critical');
    }

    hudModeHint.textContent = run.cfg.modeHint;
    const pct = Math.min(100, Math.floor((run.distance / run.cfg.totalDistance) * 100));
    hudProgressPct.textContent = `${pct}%`;
    hudProgressBar.style.width = `${pct}%`;

    const pips = hudShields.querySelectorAll('.shield-pip');
    pips.forEach((pip, i) => {
      pip.classList.toggle('active', i < run.shields);
      pip.classList.toggle('low', run.shields === 1);
    });
  }

  // ==================== OVERLAY & STATE TRANSITIONS ====================
  function hideAllOverlays() {
    startScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    winScreen.classList.add('hidden');
    loseScreen.classList.add('hidden');
  }

  function selectMenuLevel(lvl) {
    selectedLevel = lvl;
    selectLevel1.classList.toggle('selected', lvl === 1);
    selectLevel2.classList.toggle('selected', lvl === 2);
  }

  function showStartMenu() {
    gameState = 'start';
    bestScore = loadBestScore();
    startBestScore.textContent = bestScore.toLocaleString();
    run = createRunState(selectedLevel);
    updateHUD();
    hideAllOverlays();
    startScreen.classList.remove('hidden');
  }

  function startLevel(levelNum) {
    SoundFX.unlock();
    SoundFX.start();
    selectedLevel = levelNum;
    selectMenuLevel(levelNum);
    run = createRunState(levelNum);
    gameState = 'playing';
    hideAllOverlays();
    updateHUD();
  }

  function pauseGame() {
    if (gameState !== 'playing') return;
    gameState = 'paused';
    pauseScreen.classList.remove('hidden');
  }

  function resumeGame() {
    if (gameState !== 'paused') return;
    SoundFX.unlock();
    hideAllOverlays();
    gameState = 'playing';
  }

  function triggerWin() {
    if (gameState !== 'playing') return;
    gameState = 'win';
    SoundFX.win();

    const shieldBonus = run.shields * 350;
    const timeBonus = run.cfg.hasTimerLimit ? Math.floor(run.timeLeft * 30) : 0;
    run.score += shieldBonus + timeBonus;

    let isNewRecord = false;
    if (run.score > bestScore) {
      bestScore = Math.floor(run.score);
      saveBestScore(bestScore);
      isNewRecord = true;
    }

    updateHUD();

    if (run.level === 1) {
      winKicker.textContent = 'SECTOR 1 CLEARED';
      winTitle.textContent = 'TRAINING COMPLETE!';
      winSubtitle.textContent = 'Ready for moving drones and the race clock in Level 2.';
      btnNextLevel.classList.remove('hidden');
    } else {
      winKicker.textContent = 'CHAMPIONSHIP VICTORY';
      winTitle.textContent = 'GAUNTLET CONQUERED!';
      winSubtitle.textContent = timeBonus > 0
        ? `Finished with ${run.timeLeft.toFixed(1)}s left (+${timeBonus} time bonus).`
        : 'Masterful piloting through every moving gate!';
      btnNextLevel.classList.add('hidden');
    }

    winScore.textContent = Math.floor(run.score).toLocaleString();
    winTime.textContent = formatTime(run.elapsed);
    winOrbs.textContent = String(run.orbsCollected);
    winShieldBonus.textContent = `+${shieldBonus + timeBonus}`;
    winRecordBanner.classList.toggle('hidden', !isNewRecord);

    hideAllOverlays();
    winScreen.classList.remove('hidden');
  }

  function triggerLose(title, subtitle) {
    if (gameState !== 'playing') return;
    gameState = 'lose';
    SoundFX.lose();

    if (run.score > bestScore) {
      bestScore = Math.floor(run.score);
      saveBestScore(bestScore);
    }

    const pct = Math.min(100, Math.floor((run.distance / run.cfg.totalDistance) * 100));
    loseTitle.textContent = title;
    loseSubtitle.textContent = subtitle;
    loseScore.textContent = Math.floor(run.score).toLocaleString();
    loseProgress.textContent = `${pct}%`;
    loseTime.textContent = formatTime(run.elapsed);
    loseBestScore.textContent = bestScore.toLocaleString();

    hideAllOverlays();
    loseScreen.classList.remove('hidden');
  }

  // ==================== COLLISION HELPERS ====================
  function rectIntersects(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function circleIntersectsRect(cx, cy, r, rx, ry, rw, rh) {
    const closestX = clamp(cx, rx, rx + rw);
    const closestY = clamp(cy, ry, ry + rh);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= r * r;
  }

  function damageCraft(hitX, hitY) {
    if (run.invulnTimer > 0) return;
    run.shields = Math.max(0, run.shields - 1);
    run.invulnTimer = 1.15;
    run.shakeTimer = 0.3;
    run.flashTimer = 0.2;
    run.combo = 1;
    run.boostPadTimer = 0;
    run.speed = run.cfg.baseSpeed * 0.55;

    SoundFX.hit();
    emitParticles(hitX, hitY, 24, '#ff476f', 70, 260, 0.55, 4);
    emitParticles(hitX, hitY, 12, '#ffb830', 40, 170, 0.45, 3);
    addPopup(run.craft.x, run.craft.y - 34, 'SHIELD HIT!', '#ff6b8b');

    if (run.shields <= 0) {
      triggerLose('HULL BREACHED', 'Your hovercraft absorbed too many obstacle impacts.');
    }
  }

  // ==================== UPDATE LOOP ====================
  function updatePlaying(dt) {
    const cfg = run.cfg;
    const craft = run.craft;

    // Timers
    run.elapsed += dt;
    if (cfg.hasTimerLimit) {
      run.timeLeft -= dt;
      if (run.timeLeft <= 0) {
        run.timeLeft = 0;
        updateHUD();
        triggerLose('TIME EXPIRED', 'The countdown reached zero before the finish gate.');
        return;
      }
    }

    if (run.invulnTimer > 0) run.invulnTimer = Math.max(0, run.invulnTimer - dt);
    if (run.shakeTimer > 0) run.shakeTimer = Math.max(0, run.shakeTimer - dt);
    if (run.flashTimer > 0) run.flashTimer = Math.max(0, run.flashTimer - dt);
    if (run.boostPadTimer > 0) run.boostPadTimer = Math.max(0, run.boostPadTimer - dt);
    if (run.wallCooldown > 0) run.wallCooldown = Math.max(0, run.wallCooldown - dt);

    // Input aggregation
    const steerLeft = keys.left || touchState.left;
    const steerRight = keys.right || touchState.right;
    const wantBoost = keys.up || touchState.boost || run.boostPadTimer > 0;
    const wantBrake = (keys.down || touchState.brake) && run.boostPadTimer <= 0;

    let steerDir = 0;
    if (steerLeft && !steerRight) steerDir = -1;
    else if (steerRight && !steerLeft) steerDir = 1;

    // Hovercraft lateral steering physics
    const maxLatSpeed = run.level === 2 ? 395 : 355;
    const steerAccel = run.level === 2 ? 2350 : 2100;

    if (canvasPointerDrag.active && canvasPointerDrag.targetX !== null && steerDir === 0) {
      const diff = clamp(canvasPointerDrag.targetX, TRACK_LEFT + 20, TRACK_RIGHT - 20) - craft.x;
      const desiredVx = clamp(diff * 10.5, -maxLatSpeed, maxLatSpeed);
      craft.vx += (desiredVx - craft.vx) * Math.min(1, dt * 16);
    } else if (steerDir !== 0) {
      // Snappier counter-steer when reversing momentum
      const reversing = (steerDir < 0 && craft.vx > 0) || (steerDir > 0 && craft.vx < 0);
      const accel = reversing ? steerAccel * 1.65 : steerAccel;
      craft.vx += steerDir * accel * dt;
      craft.vx = clamp(craft.vx, -maxLatSpeed, maxLatSpeed);
    } else {
      // Smooth hover damping
      const damping = Math.exp(-9.5 * dt);
      craft.vx *= damping;
      if (Math.abs(craft.vx) < 4) craft.vx = 0;
    }

    craft.x += craft.vx * dt;
    craft.hoverPhase += dt * 7.5;

    // Forward speed & smooth transition
    let targetSpeed = cfg.baseSpeed;
    if (wantBoost) targetSpeed = cfg.boostSpeed + (run.boostPadTimer > 0 ? 70 : 0);
    else if (wantBrake) targetSpeed = cfg.brakeSpeed;

    run.speed += (targetSpeed - run.speed) * Math.min(1, dt * 6.5);

    // Subtle vertical craft shift when boosting or braking
    const targetCraftY = GAME_H - 126 + (wantBoost ? -14 : wantBrake ? 12 : 0);
    craft.y += (targetCraftY - craft.y) * Math.min(1, dt * 8);

    // Bank tilt angle
    const targetTilt = (craft.vx / maxLatSpeed) * 0.27;
    craft.tilt += (targetTilt - craft.tilt) * Math.min(1, dt * 14);

    // Side guardrail bounce & sparks
    const halfVisualW = 18;
    if (craft.x - halfVisualW < TRACK_LEFT) {
      craft.x = TRACK_LEFT + halfVisualW;
      craft.vx = Math.abs(craft.vx) * 0.45 + 75;
      if (run.wallCooldown <= 0) {
        run.wallCooldown = 0.22;
        SoundFX.wall();
        emitParticles(TRACK_LEFT + 3, craft.y, 8, '#38e8ff', 40, 140, 0.28, 2.5);
      }
    } else if (craft.x + halfVisualW > TRACK_RIGHT) {
      craft.x = TRACK_RIGHT - halfVisualW;
      craft.vx = -Math.abs(craft.vx) * 0.45 - 75;
      if (run.wallCooldown <= 0) {
        run.wallCooldown = 0.22;
        SoundFX.wall();
        emitParticles(TRACK_RIGHT - 3, craft.y, 8, '#38e8ff', 40, 140, 0.28, 2.5);
      }
    }

    // Distance & score accumulation
    const dy = run.speed * dt;
    run.distance += dy;
    run.score += dy * 0.045 * (wantBoost ? 1.25 : 1);

    // Engine thruster particles
    if (Math.random() < (wantBoost ? 0.95 : 0.65)) {
      const exhaustColor = wantBoost ? '#18f2b2' : '#38e8ff';
      const spread = 8;
      run.particles.push({
        x: craft.x - spread + randRange(-2, 2),
        y: craft.y + 24,
        vx: randRange(-18, 18),
        vy: randRange(95, 175),
        life: 0.22,
        maxLife: 0.22,
        color: exhaustColor,
        size: wantBoost ? 3.8 : 2.7
      });
      run.particles.push({
        x: craft.x + spread + randRange(-2, 2),
        y: craft.y + 24,
        vx: randRange(-18, 18),
        vy: randRange(95, 175),
        life: 0.22,
        maxLife: 0.22,
        color: exhaustColor,
        size: wantBoost ? 3.8 : 2.7
      });
    }

    // Spawn obstacle waves until near the finish line
    if (run.distance >= run.nextWaveDist && run.distance < cfg.totalDistance - 680) {
      spawnWave();
      run.nextWaveDist = run.distance + cfg.waveSpacing;
    }

    // Spawn finish line gate when approaching totalDistance
    if (!run.finishSpawned && run.distance >= cfg.totalDistance - (GAME_H - craft.y)) {
      run.finishSpawned = true;
      const remainingToFinish = cfg.totalDistance - run.distance;
      run.finishY = craft.y - remainingToFinish;
    }

    if (run.finishSpawned) {
      run.finishY += dy;
      if (run.finishY >= craft.y - 12) {
        triggerWin();
        return;
      }
    }

    // Craft forgiving hitbox
    const hitX = craft.x - 11;
    const hitY = craft.y - 17;
    const hitW = 22;
    const hitH = 34;

    // Update boost pads
    for (let i = run.boostPads.length - 1; i >= 0; i--) {
      const pad = run.boostPads[i];
      pad.y += dy;
      if (!pad.triggered && rectIntersects(hitX, hitY, hitW, hitH, pad.x, pad.y, pad.w, pad.h)) {
        pad.triggered = true;
        run.boostPadTimer = 1.25;
        run.score += 75 * run.combo;
        SoundFX.boost();
        emitParticles(craft.x, craft.y + 10, 14, '#18f2b2', 50, 190, 0.35, 3.2);
        addPopup(craft.x, craft.y - 28, `TURBO +${75 * run.combo}`, '#18f2b2');
      }
      if (pad.y > GAME_H + 120) {
        run.boostPads.splice(i, 1);
      }
    }

    // Update energy orbs
    for (let i = run.orbs.length - 1; i >= 0; i--) {
      const orb = run.orbs[i];
      orb.y += dy;
      orb.phase += dt * 5;
      if (!orb.collected) {
        const dx = orb.x - craft.x;
        const ddy = orb.y - craft.y;
        if (dx * dx + ddy * ddy <= 28 * 28) {
          orb.collected = true;
          run.orbsCollected += 1;
          const pts = orb.value * run.combo;
          run.score += pts;
          SoundFX.pickup();
          emitParticles(orb.x, orb.y, 12, '#38e8ff', 45, 160, 0.35, 3);
          addPopup(orb.x, orb.y - 12, `+${pts}`, '#38e8ff');
        }
      }
      if (orb.collected || orb.y > GAME_H + 80) {
        run.orbs.splice(i, 1);
      }
    }

    // Update obstacles & check collisions
    const passedWaves = new Set();
    let hitThisFrame = false;

    for (let i = run.obstacles.length - 1; i >= 0; i--) {
      const ob = run.obstacles[i];
      ob.y += dy;

      if (ob.moving) {
        if (ob.kind === 'rect') {
          ob.x = ob.baseX + Math.sin(run.elapsed * ob.freq + ob.phase) * ob.amp;
        } else if (ob.kind === 'pinchLeft') {
          const t = (Math.sin(run.elapsed * ob.freq + ob.phase) + 1) * 0.5;
          ob.w = ob.minW + (ob.maxW - ob.minW) * t;
          ob.x = TRACK_LEFT;
        } else if (ob.kind === 'pinchRight') {
          const t = (Math.sin(run.elapsed * ob.freq + ob.phase) + 1) * 0.5;
          ob.w = ob.minW + (ob.maxW - ob.minW) * t;
          ob.x = TRACK_RIGHT - ob.w;
        }
      }

      // Collision check
      let collided = false;
      if (ob.kind === 'circle') {
        collided = circleIntersectsRect(ob.x, ob.y, ob.r - 2, hitX, hitY, hitW, hitH);
      } else {
        collided = rectIntersects(hitX, hitY, hitW, hitH, ob.x, ob.y, ob.w, ob.h);
      }

      if (collided && !hitThisFrame) {
        hitThisFrame = true;
        damageCraft(craft.x, craft.y - 10);
        if (gameState !== 'playing') return;
      }

      // Clean gate pass reward
      const bottomY = ob.kind === 'circle' ? ob.y + ob.r : ob.y + ob.h;
      if (!ob.passed && bottomY > craft.y + 26) {
        ob.passed = true;
        if (run.invulnTimer <= 0 && !passedWaves.has(ob.waveId)) {
          passedWaves.add(ob.waveId);
          run.combo = Math.min(5, run.combo + 1);
          const passPts = 40 * run.combo;
          run.score += passPts;
          if (run.combo >= 2) {
            addPopup(craft.x, craft.y - 40, `CLEAN x${run.combo} +${passPts}`, '#18f2b2');
          }
        }
      }

      if (ob.y > GAME_H + 140) {
        run.obstacles.splice(i, 1);
      }
    }

    // Update particles
    for (let i = run.particles.length - 1; i >= 0; i--) {
      const p = run.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) run.particles.splice(i, 1);
    }

    // Update popups
    for (let i = run.popups.length - 1; i >= 0; i--) {
      const pop = run.popups[i];
      pop.y -= 42 * dt;
      pop.life -= dt;
      if (pop.life <= 0) run.popups.splice(i, 1);
    }

    updateHUD();
  }

  function updateAmbient(dt) {
    const starSpeedFactor = gameState === 'playing' && run ? run.speed / 280 : 0.65;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.y += s.speed * starSpeedFactor * dt;
      if (s.y > GAME_H + 4) {
        s.y = -4;
        s.x = Math.random() * GAME_W;
      }
    }
  }

  // ==================== RENDERING ====================
  function drawBackground(scrollDist, levelCfg) {
    // Full canvas backdrop
    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, viewTransform.width, viewTransform.height);

    ctx.save();
    ctx.translate(viewTransform.offsetX, viewTransform.offsetY);
    ctx.scale(viewTransform.scale, viewTransform.scale);

    // Outer shoulder void & stars
    ctx.fillStyle = '#060a16';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      ctx.fillStyle = `rgba(140, 210, 255, ${s.alpha})`;
      ctx.fillRect(s.x, s.y, s.size, s.size * 1.6);
    }

    // Screen shake offset
    if (run && run.shakeTimer > 0) {
      const mag = (run.shakeTimer / 0.3) * 7;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // Track surface gradient
    const trackGrad = ctx.createLinearGradient(TRACK_LEFT, 0, TRACK_RIGHT, 0);
    trackGrad.addColorStop(0, '#091326');
    trackGrad.addColorStop(0.5, levelCfg.trackTint);
    trackGrad.addColorStop(1, '#091326');
    ctx.fillStyle = trackGrad;
    ctx.fillRect(TRACK_LEFT, 0, TRACK_W, GAME_H);

    // Moving horizontal perspective grid lines
    const gridSpacing = 74;
    const gridOffset = scrollDist % gridSpacing;
    ctx.strokeStyle = levelCfg.id === 2
      ? 'rgba(255, 71, 111, 0.10)'
      : 'rgba(56, 232, 255, 0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = gridOffset; y < GAME_H; y += gridSpacing) {
      ctx.moveTo(TRACK_LEFT, y);
      ctx.lineTo(TRACK_RIGHT, y);
    }
    ctx.stroke();

    // Subtle 3-lane vertical guides
    ctx.strokeStyle = 'rgba(148, 184, 230, 0.09)';
    ctx.setLineDash([18, 22]);
    ctx.lineDashOffset = -(scrollDist % 40);
    ctx.beginPath();
    const lane1 = TRACK_LEFT + TRACK_W / 3;
    const lane2 = TRACK_LEFT + (TRACK_W * 2) / 3;
    ctx.moveTo(lane1, 0);
    ctx.lineTo(lane1, GAME_H);
    ctx.moveTo(lane2, 0);
    ctx.lineTo(lane2, GAME_H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Speed chevrons on track floor
    const chevSpacing = 220;
    const chevStart = (scrollDist % chevSpacing) - chevSpacing;
    ctx.strokeStyle = levelCfg.id === 2
      ? 'rgba(255, 71, 111, 0.09)'
      : 'rgba(56, 232, 255, 0.08)';
    ctx.lineWidth = 3;
    for (let y = chevStart; y < GAME_H + 40; y += chevSpacing) {
      ctx.beginPath();
      ctx.moveTo(GAME_W * 0.5 - 32, y + 18);
      ctx.lineTo(GAME_W * 0.5, y);
      ctx.lineTo(GAME_W * 0.5 + 32, y + 18);
      ctx.stroke();
    }

    // Glowing side energy guardrails
    const railColor = levelCfg.accent;
    ctx.fillStyle = railColor;
    ctx.shadowColor = railColor;
    ctx.shadowBlur = 14;
    ctx.fillRect(TRACK_LEFT - 4, 0, 4, GAME_H);
    ctx.fillRect(TRACK_RIGHT, 0, 4, GAME_H);
    ctx.shadowBlur = 0;

    // Animated guardrail pylons
    const pylonSpacing = 92;
    const pylonOffset = scrollDist % pylonSpacing;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (let y = pylonOffset; y < GAME_H; y += pylonSpacing) {
      ctx.fillRect(TRACK_LEFT - 9, y, 5, 16);
      ctx.fillRect(TRACK_RIGHT + 4, y, 5, 16);
    }

    if (!run) {
      ctx.restore();
      return;
    }

    // Draw Boost Pads
    for (let i = 0; i < run.boostPads.length; i++) {
      const pad = run.boostPads[i];
      ctx.save();
      ctx.fillStyle = 'rgba(24, 242, 178, 0.16)';
      ctx.strokeStyle = '#18f2b2';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pad.x, pad.y, pad.w, pad.h, 8);
      ctx.fill();
      ctx.stroke();

      // Animated triple chevrons
      const pulse = (run.elapsed * 6) % 1;
      ctx.strokeStyle = '#6bffd7';
      ctx.lineWidth = 2.5;
      for (let c = 0; c < 3; c++) {
        const cy = pad.y + 18 + c * 17 - pulse * 6;
        ctx.beginPath();
        ctx.moveTo(pad.x + 12, cy + 9);
        ctx.lineTo(pad.x + pad.w * 0.5, cy);
        ctx.lineTo(pad.x + pad.w - 12, cy + 9);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw Finish Gate
    if (run.finishSpawned) {
      drawFinishLine(run.finishY);
    }

    // Draw Energy Orbs
    for (let i = 0; i < run.orbs.length; i++) {
      const orb = run.orbs[i];
      const bob = Math.sin(orb.phase) * 2.5;
      ctx.save();
      ctx.translate(orb.x, orb.y + bob);
      ctx.shadowColor = '#38e8ff';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#38e8ff';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw Obstacles
    for (let i = 0; i < run.obstacles.length; i++) {
      drawObstacle(run.obstacles[i]);
    }

    // Draw Particles
    for (let i = 0; i < run.particles.length; i++) {
      const p = run.particles[i];
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw Player Hovercraft
    drawHovercraft(run.craft);

    // Draw Floating Popups
    ctx.textAlign = 'center';
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    for (let i = 0; i < run.popups.length; i++) {
      const pop = run.popups[i];
      ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.fillStyle = pop.color;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 6;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Red impact vignette flash
    if (run.flashTimer > 0) {
      ctx.fillStyle = `rgba(255, 71, 111, ${(run.flashTimer / 0.2) * 0.28})`;
      ctx.fillRect(0, 0, GAME_W, GAME_H);
    }

    ctx.restore();
  }

  function drawFinishLine(y) {
    ctx.save();
    const sq = 16;
    const cols = Math.ceil(TRACK_W / sq);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        const x = TRACK_LEFT + c * sq;
        const w = Math.min(sq, TRACK_RIGHT - x);
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#101b33';
        ctx.fillRect(x, y + r * sq, w, sq);
      }
    }
    ctx.fillStyle = 'rgba(24, 242, 178, 0.9)';
    ctx.shadowColor = '#18f2b2';
    ctx.shadowBlur = 16;
    ctx.fillRect(TRACK_LEFT, y - 4, TRACK_W, 4);
    ctx.fillRect(TRACK_LEFT, y + sq * 2, TRACK_W, 4);

    ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#18f2b2';
    ctx.fillText('FINISH GATE', GAME_W * 0.5, y - 12);
    ctx.restore();
  }

  function drawObstacle(ob) {
    ctx.save();
    if (ob.kind === 'circle') {
      // Plasma pylon
      ctx.shadowColor = '#ff7a45';
      ctx.shadowBlur = 14;
      const grad = ctx.createRadialGradient(ob.x - 4, ob.y - 4, 3, ob.x, ob.y, ob.r);
      grad.addColorStop(0, '#ffd17a');
      grad.addColorStop(0.55, '#ff5a5f');
      grad.addColorStop(1, '#581226');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffadc0';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Moving rail indicator for Level 2 movers
    if (ob.moving && ob.kind === 'rect') {
      ctx.strokeStyle = 'rgba(255, 184, 48, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(TRACK_LEFT + 10, ob.y + ob.h * 0.5);
      ctx.lineTo(TRACK_RIGHT - 10, ob.y + ob.h * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const isMover = ob.moving;
    const fillPrimary = isMover ? '#ff3f6c' : ob.isIsland ? '#425bff' : '#d6336c';
    const strokeNeon = isMover ? '#ffb830' : ob.isIsland ? '#63a4ff' : '#ff7aa8';

    ctx.shadowColor = strokeNeon;
    ctx.shadowBlur = isMover ? 14 : 9;
    ctx.fillStyle = '#1c112a';
    ctx.strokeStyle = strokeNeon;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 6);
    ctx.fill();
    ctx.stroke();

    // Inner hazard bar
    ctx.shadowBlur = 0;
    ctx.fillStyle = fillPrimary;
    if (ob.w > 18) {
      ctx.beginPath();
      ctx.roundRect(ob.x + 5, ob.y + 5, ob.w - 10, ob.h - 10, 4);
      ctx.fill();
    }

    // Hazard stripe / drone core detail
    if (isMover) {
      ctx.fillStyle = '#ffe08a';
      const cx = ob.x + ob.w * 0.5;
      const cy = ob.y + ob.h * 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawHovercraft(craft) {
    // Blink during invulnerability
    if (run.invulnTimer > 0 && Math.floor(run.invulnTimer * 16) % 2 === 0) {
      return;
    }

    const hoverBob = Math.sin(craft.hoverPhase) * 2.2;
    const boosting = keys.up || touchState.boost || run.boostPadTimer > 0;

    ctx.save();
    ctx.translate(craft.x, craft.y + hoverBob);
    ctx.rotate(craft.tilt);

    // Shadow on track
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hover underglow ring
    ctx.strokeStyle = boosting ? 'rgba(24, 242, 178, 0.55)' : 'rgba(56, 232, 255, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, 21, 24, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Twin engine thruster flames
    const flameLen = boosting ? 20 + Math.random() * 8 : 11 + Math.random() * 4;
    ctx.fillStyle = boosting ? '#18f2b2' : '#38e8ff';
    ctx.shadowColor = boosting ? '#18f2b2' : '#38e8ff';
    ctx.shadowBlur = 12;

    for (const ex of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(ex - 3.5, 19);
      ctx.lineTo(ex, 19 + flameLen);
      ctx.lineTo(ex + 3.5, 19);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Main delta hovercraft hull
    const hullGrad = ctx.createLinearGradient(0, -25, 0, 22);
    hullGrad.addColorStop(0, '#eefaff');
    hullGrad.addColorStop(0.5, '#63d8ff');
    hullGrad.addColorStop(1, '#125488');

    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#aef3ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(17, 10);
    ctx.lineTo(13, 21);
    ctx.lineTo(6, 17);
    ctx.lineTo(-6, 17);
    ctx.lineTo(-13, 21);
    ctx.lineTo(-17, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing accent fins
    ctx.fillStyle = boosting ? '#18f2b2' : '#ff476f';
    ctx.fillRect(-15, 7, 4, 9);
    ctx.fillRect(11, 7, 4, 9);

    // Cockpit canopy
    const canopyGrad = ctx.createLinearGradient(0, -14, 0, 6);
    canopyGrad.addColorStop(0, '#091b33');
    canopyGrad.addColorStop(1, '#1e78b4');
    ctx.fillStyle = canopyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -4, 5.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Invulnerability energy shield bubble
    if (run.invulnTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // ==================== MAIN ANIMATION LOOP ====================
  function frame(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const rawDt = (timestamp - lastFrameTime) / 1000;
    lastFrameTime = timestamp;
    const dt = Math.min(rawDt, 0.05);

    updateAmbient(dt);

    if (gameState === 'playing' && run) {
      updatePlaying(dt);
    }

    const scrollDist = run ? run.distance : (timestamp * 0.14);
    const activeCfg = run ? run.cfg : LEVELS[selectedLevel];
    drawBackground(scrollDist, activeCfg);

    requestAnimationFrame(frame);
  }

  // ==================== INPUT HANDLERS ====================
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = true;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;

    if (code === 'KeyP' || code === 'Escape') {
      if (gameState === 'playing') pauseGame();
      else if (gameState === 'paused') resumeGame();
    } else if (code === 'Enter' || code === 'Space') {
      if (gameState === 'start') startLevel(selectedLevel);
      else if (gameState === 'paused') resumeGame();
      else if (gameState === 'win') {
        if (run && run.level === 1) startLevel(2);
        else startLevel(run ? run.level : 1);
      } else if (gameState === 'lose') {
        startLevel(run ? run.level : selectedLevel);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = false;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
  });

  window.addEventListener('blur', () => {
    keys.left = keys.right = keys.up = keys.down = false;
    touchState.left = touchState.right = touchState.boost = touchState.brake = false;
    canvasPointerDrag.active = false;
  });

  // Bind touch control buttons cleanly with multi-touch pointer support
  function bindTouchButton(btn, keyName) {
    const activePointers = new Set();

    const press = (e) => {
      e.preventDefault();
      SoundFX.unlock();
      activePointers.add(e.pointerId);
      touchState[keyName] = true;
      btn.classList.add('pressed');
    };

    const release = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        touchState[keyName] = false;
        btn.classList.remove('pressed');
      }
    };

    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindTouchButton(touchLeft, 'left');
  bindTouchButton(touchRight, 'right');
  bindTouchButton(touchBoost, 'boost');
  bindTouchButton(touchBrake, 'brake');

  // Direct finger/pointer drag on canvas for intuitive mobile steering
  canvas.addEventListener('pointerdown', (e) => {
    if (gameState !== 'playing') return;
    SoundFX.unlock();
    canvasPointerDrag.active = true;
    canvasPointerDrag.pointerId = e.pointerId;
    canvasPointerDrag.targetX = clientToGameX(e.clientX);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!canvasPointerDrag.active || e.pointerId !== canvasPointerDrag.pointerId) return;
    canvasPointerDrag.targetX = clientToGameX(e.clientX);
  });

  function stopCanvasDrag(e) {
    if (e.pointerId === canvasPointerDrag.pointerId) {
      canvasPointerDrag.active = false;
      canvasPointerDrag.pointerId = null;
      canvasPointerDrag.targetX = null;
    }
  }
  canvas.addEventListener('pointerup', stopCanvasDrag);
  canvas.addEventListener('pointercancel', stopCanvasDrag);

  // ==================== BUTTON WIRING ====================
  selectLevel1.addEventListener('click', () => selectMenuLevel(1));
  selectLevel2.addEventListener('click', () => selectMenuLevel(2));

  btnStart.addEventListener('click', () => startLevel(selectedLevel));
  btnPause.addEventListener('click', () => {
    if (gameState === 'playing') pauseGame();
    else if (gameState === 'paused') resumeGame();
  });

  btnMute.addEventListener('click', () => {
    SoundFX.toggleMute();
  });

  btnResume.addEventListener('click', resumeGame);
  btnPauseRestart.addEventListener('click', () => startLevel(run ? run.level : selectedLevel));
  btnPauseMenu.addEventListener('click', showStartMenu);

  btnNextLevel.addEventListener('click', () => startLevel(2));
  btnWinRestart.addEventListener('click', () => startLevel(run ? run.level : 1));
  btnWinMenu.addEventListener('click', showStartMenu);

  btnLoseRestart.addEventListener('click', () => startLevel(run ? run.level : selectedLevel));
  btnLoseMenu.addEventListener('click', showStartMenu);

  // ==================== BOOTSTRAP ====================
  resizeCanvas();
  showStartMenu();
  requestAnimationFrame(frame);
})();
