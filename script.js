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
