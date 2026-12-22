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
