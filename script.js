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
