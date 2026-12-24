(() => {
  'use strict';

  /* =========================================================
     DOM REFERENCES
     ========================================================= */
  const topProgressFill = document.getElementById('topProgressFill');
  const scrollTrack = document.getElementById('scrollTrack');
  const layerExterior = document.getElementById('layerExterior');
  const houseZoomWorld = document.getElementById('houseZoomWorld');
  const exteriorHeroCard = document.getElementById('exteriorHeroCard');
  const exteriorScrollPill = document.getElementById('exteriorScrollPill');

  const layerDoors = document.getElementById('layerDoors');
  const doorwayRays = document.getElementById('doorwayRays');
  const doorwayGlow = document.getElementById('doorwayGlow');
  const doorLeft = document.getElementById('doorLeft');
  const doorRight = document.getElementById('doorRight');
  const doorWelcomeCard = document.getElementById('doorWelcomeCard');

  const interiorWorld = document.getElementById('interiorWorld');
  const newyearBanner = document.getElementById('newyearBanner');
  const fireplaceContainer = document.getElementById('fireplaceContainer');
  const cardsShowcase = document.getElementById('cardsShowcase');
  const cardsTrack = document.getElementById('cardsTrack');
  const cardDots = Array.from(document.querySelectorAll('#cardsDots .dot'));
  const holidayCards = Array.from(document.querySelectorAll('.holiday-card'));
  const fireworksBtn = document.getElementById('fireworksBtn');
  const goToCandleBtn = document.getElementById('goToCandleBtn');

  const parchmentWrap = document.getElementById('parchmentWrap');
  const candleStage = document.getElementById('candleStage');
  const candleBody = document.getElementById('candleBody');
  const wick = document.getElementById('wick');
  const wickEmber = document.getElementById('wickEmber');
  const candleFlame = document.getElementById('candleFlame');
  const magicFlame = document.getElementById('magicFlame');
  const calmPrompt = document.getElementById('calmPrompt');
  const litFooterCrest = document.getElementById('litFooterCrest');

  const letterContent = document.getElementById('letterContent');
  const letterTitle = document.getElementById('letterTitle');
  const letterBody = document.getElementById('letterBody');
  const letterSignature = document.getElementById('letterSignature');
  const dripEls = Array.from(document.querySelectorAll('.drip'));

  const exteriorCanvas = document.getElementById('exteriorCanvas');
  const exteriorHouseCanvas = document.getElementById('exteriorHouseCanvas');
  const exteriorTreesCanvas = document.getElementById('exteriorTreesCanvas');
  const fireplaceCanvas = document.getElementById('fireplaceCanvas');
  const indoorTreeCanvas = document.getElementById('indoorTreeCanvas');
  const snowCanvas = document.getElementById('snowCanvas');
  const fxCanvas = document.getElementById('fxCanvas');
  const lightCanvas = document.getElementById('lightCanvas');
  const charactersCanvas = document.getElementById('charactersCanvas');
  const bokehSnowCanvas = document.getElementById('bokehSnowCanvas');

  const autoTourBtn = document.getElementById('autoTourBtn');
  const burstSkyBtn = document.getElementById('burstSkyBtn');
  const audioToggle = document.getElementById('audioToggle');

  const extCtx = exteriorCanvas.getContext('2d');
  const snowCtx = snowCanvas.getContext('2d');
  const fxCtx = fxCanvas.getContext('2d');
  const lightCtx = lightCanvas.getContext('2d');
  const bokehCtx = bokehSnowCanvas.getContext('2d');

  /* =========================================================
     UTILITIES
     ========================================================= */
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* =========================================================
     EXACT LETTER DATA (FROM VIDEO)
     ========================================================= */
  const LETTER_DATA = {
    title: 'Feliz Navidad,',
    bodyLines: [
      'No necesito pedirle nada a esta Navidad,',
      'porque el mejor regalo que la vida me',
      'pudo dar ya está a mi lado y eres tú.'
    ],
    signature: 'Con todo mi cariño'
  };

  const TIMING = {
    approachDuration: 1.35,   // Autonomous flame glides smoothly onto wick
    igniteDuration: 1.15,
    totalBurnDuration: 16.3,
    fadeTextAt: 15.1,
    dyingStartAt: 14.3,
    smokeEmitDuration: 1.85,
    smokeSettleDuration: 3.0,
    relightDelay: 1.6         // Brief serene pause before automatic relight
  };

  const DRIP_PROFILES = [
    { start: 1.4, maxRatio: 0.42, speed: 0.045 },
    { start: 2.0, maxRatio: 0.62, speed: 0.055 },
    { start: 1.2, maxRatio: 0.50, speed: 0.048 },
    { start: 2.5, maxRatio: 0.36, speed: 0.042 },
    { start: 1.7, maxRatio: 0.68, speed: 0.058 },
    { start: 2.9, maxRatio: 0.44, speed: 0.046 },
    { start: 2.2, maxRatio: 0.54, speed: 0.050 }
  ];

  /* =========================================================
     GLOBAL STATE
     ========================================================= */
  let targetScroll = 0;
  let smoothScroll = 0;
  let currentDoorOpen = 0;
  let candleFocus = 0;
  let inCandleZone = false;
  let autoTourActive = false;
  let couple3D = null;
  let treesRenderer = null;
  let sceneRenderer = null;
  let pageHidden = false;
  let lastResizeW = 0;
  let lastResizeH = 0;
  let prevSmoothScroll = 0;

  // 'idle' | 'approaching' | 'burning' | 'smoke' | 'cooldown'
  let candleState = 'idle';
  let stateTime = 0;
  let lightLevel = 0;
  let flameScale = 0;
  let burnProgress = 0;
  let smokeHalo = 0;
  let hasCompletedCycle = false;
  let celebratedEndOfLetter = false;
  let candleMaxHeight = 148;
  const candleMinHeight = 22;

  let lastFrameTime = performance.now();

  /* Autonomous Magic Flame Coordinates */
  const autoFlame = {
    x: 0,
    y: 0,
    opacity: 0,
    visible: false,
    tilt: 0,
    retreatTime: 0
  };

  let charSchedule = [];
  let charIndex = 0;

  /* Particle Pools */
  let extSnow = [];
  let extBokeh = [];
  let fgBokehSnow = [];
  let winSnow = [];
  let fwRockets = [];
  let fwFlashes = [];
  let fwSparks = [];
  let winFwSparks = [];
  let dustMotes = [];
  let candleSparks = [];
  let smokePuffs = [];
  let smokeSpawnAccum = 0;
  let trailSparkAccum = 0;
  let autoFireworkTimer = 0.7;

  /* Pre-baked soft radial snowflake bokeh sprite for fast 60fps foreground depth */
  const bokehFlakeSprite = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.35, 'rgba(228, 242, 255, 0.56)');
    g.addColorStop(0.72, 'rgba(195, 224, 255, 0.16)');
    g.addColorStop(1, 'rgba(180, 215, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return c;
  })();

  /* =========================================================
     WEB AUDIO CHRISTMAS & NEW YEAR MUSIC BOX
     ========================================================= */
  class HolidayMusicBox {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.enabled = false;
      this.playing = false;
      this.timerId = null;
      this.step = 0;
      this.melody = [
        { n: 64, d: 0.55 }, { n: 69, d: 0.55 }, { n: 71, d: 0.55 },
        { n: 72, d: 1.1 },  { n: 69, d: 0.55 },
        { n: 67, d: 0.55 }, { n: 64, d: 0.55 }, { n: 62, d: 0.55 },
        { n: 64, d: 1.65 },
        { n: 65, d: 0.55 }, { n: 69, d: 0.55 }, { n: 72, d: 0.55 },
        { n: 74, d: 1.1 },  { n: 72, d: 0.55 },
        { n: 71, d: 0.55 }, { n: 69, d: 0.55 }, { n: 67, d: 0.55 },
        { n: 69, d: 1.65 },
        { n: 72, d: 0.55 }, { n: 76, d: 0.55 }, { n: 74, d: 0.55 },
        { n: 72, d: 1.1 },  { n: 71, d: 0.55 },
        { n: 69, d: 0.55 }, { n: 67, d: 0.55 }, { n: 64, d: 0.55 },
        { n: 67, d: 1.65 }
      ];
    }

    initContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.0001;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }

    toggle() {
      this.enabled = !this.enabled;
      audioToggle.classList.toggle('active', this.enabled);
      if (this.enabled) this.start();
      else this.stop();
    }

    midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    playNote(midi, duration) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const freq = this.midiToFreq(midi);

      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration + 0.85);

      overGain.gain.setValueAtTime(0.0001, now);
      overGain.gain.linearRampToValueAtTime(0.032, now + 0.02);
      overGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.42);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + duration + 0.9);
      overtone.stop(now + 0.45);

      if (this.step % 3 === 0) {
        const pad = this.ctx.createOscillator();
        const padGain = this.ctx.createGain();
        pad.type = 'sine';
        pad.frequency.setValueAtTime(freq * 0.5, now);
        padGain.gain.setValueAtTime(0.0001, now);
        padGain.gain.linearRampToValueAtTime(0.055, now + 0.4);
        padGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.1);
        pad.connect(padGain);
        padGain.connect(this.masterGain);
        pad.start(now);
        pad.stop(now + 2.2);
      }
    }

    start() {
      if (!this.enabled || this.playing) return;
      if (!this.initContext()) return;
      this.playing = true;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.5, now + 0.7);

      const loop = () => {
        if (!this.playing || !this.enabled) return;
        const item = this.melody[this.step % this.melody.length];
        this.playNote(item.n, item.d);
        this.step++;
        this.timerId = setTimeout(loop, item.d * 1000);
      };
      loop();
    }

    stop() {
      this.playing = false;
      if (this.timerId) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.7);
      }
    }
  }

  const musicBox = new HolidayMusicBox();

  /* =========================================================
     CANVAS RESIZING & METRICS
     ========================================================= */
  function measureCandleMaxHeight() {
    const computed = getComputedStyle(document.documentElement)
      .getPropertyValue('--candle-max-h')
      .trim();
    const probe = document.createElement('div');
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    probe.style.height = computed;
    document.body.appendChild(probe);
    const h = probe.getBoundingClientRect().height || 144;
    probe.remove();
    candleMaxHeight = Math.max(92, h);
    if (candleState === 'idle' || candleState === 'approaching' || candleState === 'cooldown') {
      candleBody.style.height = `${candleMaxHeight}px`;
    }
  }

  function initSnowPool(count, w, h) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.9 + Math.random() * 2.4,
        vy: 16 + Math.random() * 28,
        vx: -5 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.6
      });
    }
    return arr;
  }

  function initBokehPool(count, w, h) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 10 + Math.random() * 24,
        vy: -4 - Math.random() * 8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.04 + Math.random() * 0.09
      });
    }
    return arr;
  }

  function initFgBokehSnow(count, w, h) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: 16 + Math.random() * 28,
        vy: 38 + Math.random() * 52,
        vx: -14 + Math.random() * 28,
        phase: Math.random() * Math.PI * 2,
        depth: 0.5 + Math.random() * 0.9,
        alpha: 0.22 + Math.random() * 0.34
      });
    }
    return arr;
  }

  function resizeAll(force = false) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Mobile optimization: ignore tiny vertical jitters from URL bar collapsing on scroll
    if (!force && vw === lastResizeW && Math.abs(vh - lastResizeH) < 90) {
      return;
    }
    lastResizeW = vw;
    lastResizeH = vh;

    const isMobile = vw < 640;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    [exteriorCanvas, fxCanvas, lightCanvas, bokehSnowCanvas].forEach((c) => {
      c.width = Math.round(vw * dpr);
      c.height = Math.round(vh * dpr);
    });
    extCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lightCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bokehCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const winRect = snowCanvas.getBoundingClientRect();
    const ww = Math.max(120, Math.round(winRect.width || 220));
    const wh = Math.max(160, Math.round(winRect.height || 280));
    snowCanvas.width = Math.round(ww * dpr);
    snowCanvas.height = Math.round(wh * dpr);
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    extSnow = initSnowPool(isMobile ? 48 : 72, vw, vh);
    extBokeh = initBokehPool(isMobile ? 10 : 14, vw, vh);
    fgBokehSnow = initFgBokehSnow(isMobile ? 14 : 22, vw, vh);
    winSnow = initSnowPool(isMobile ? 32 : 46, ww, wh);
    measureCandleMaxHeight();
    if (sceneRenderer) {
      sceneRenderer.resize();
    }
    if (treesRenderer) {
      treesRenderer.resize();
    }
    if (couple3D && couple3D.ready) {
      couple3D.resize();
    }
  }

  /* Foreground 3D-Depth Bokeh Snowflakes accelerating radially as camera zooms into the house */
  function updateAndDrawFgBokehSnow(dt, nowSec, scrollDelta) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const fadeOut = 1 - clamp01((smoothScroll - 0.32) / 0.14);

    if (fadeOut <= 0.01) {
      bokehCtx.clearRect(0, 0, w, h);
      return;
    }

    bokehCtx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.56;
    const zoomPush = scrollDelta * 3.8;

    for (const f of fgBokehSnow) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(nowSec * 1.1 + f.phase) * 18) * dt;

      // Radial 3D optical-flow parallax push when zooming forward/backward!
      if (Math.abs(zoomPush) > 0.0001) {
        f.x += (f.x - cx) * zoomPush * f.depth;
        f.y += (f.y - cy) * zoomPush * f.depth;
      }

      const margin = f.size + 12;
      if (f.y > h + margin || f.y < -margin || f.x < -margin || f.x > w + margin) {
        if (Math.random() < 0.7) {
          f.x = Math.random() * w;
          f.y = -f.size * 0.6;
        } else {
          f.x = Math.random() < 0.5 ? -f.size * 0.5 : w + f.size * 0.5;
          f.y = Math.random() * h * 0.75;
        }
      }

      bokehCtx.globalAlpha = f.alpha * fadeOut;
      const half = f.size * 0.5;
      bokehCtx.drawImage(bokehFlakeSprite, f.x - half, f.y - half, f.size, f.size);
    }
    bokehCtx.globalAlpha = 1;
  }

  /* =========================================================
     SPECTACULAR NEW YEAR FIREWORKS ENGINE (ROCKETS + MULTI-RING BURSTS)
     ========================================================= */
  const FW_PALETTES = [
    ['#fff8d6', '#ffd65c', '#ff9d26'], // Royal Champagne Gold
    ['#ffd9de', '#ff5464', '#ff243c'], // Festive Ruby Crimson
    ['#d8ffea', '#52f09c', '#ffe074'], // Christmas Emerald & Gold
    ['#e0f6ff', '#6cc8ff', '#fff0b0'], // Winter Ice & Gold
    ['#ffe0ff', '#ff7ae5', '#ffe88c']  // New Year Magenta & Gold
  ];

  function pickExteriorSkyTarget(w, h) {
    // Targets the clear open starry sky left, right & upper-center above the cottage & trees
    const zone = Math.random();
    if (zone < 0.38) {
      return { x: w * (0.12 + Math.random() * 0.24), y: h * (0.17 + Math.random() * 0.19) };
    } else if (zone < 0.76) {
      return { x: w * (0.64 + Math.random() * 0.24), y: h * (0.17 + Math.random() * 0.19) };
    }
    return { x: w * (0.35 + Math.random() * 0.30), y: h * (0.15 + Math.random() * 0.12) };
  }

  function launchExteriorRocket(targetX, targetY) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const target = targetX != null && targetY != null
      ? { x: targetX, y: targetY }
      : pickExteriorSkyTarget(w, h);
    const startX = target.x + (Math.random() - 0.5) * 44;
    const startY = h * 0.62;
    const palette = FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
    fwRockets.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX: target.x,
      targetY: target.y,
      t: 0,
      duration: 0.55 + Math.random() * 0.25,
      color: palette[1],
      palette
    });
  }

  function spawnFireworkBurst(x, y, targetArray, scale = 1, forcedPalette = null, addFlash = false) {
    const palette = forcedPalette || FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];

    if (addFlash) {
      fwFlashes.push({
        x,
        y,
        r: 58 * scale,
        life: 0,
        maxLife: 0.38,
        color: palette[0]
      });
    }

    // Outer lush starburst peony ring
    const outerCount = Math.round(38 * scale);
    for (let i = 0; i < outerCount; i++) {
      const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.14;
      const speed = (58 + Math.random() * 78) * scale;
      targetArray.push({
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.65,
        color: palette[i % palette.length],
        size: (1.7 + Math.random() * 1.6) * scale,
        twinkle: Math.random() < 0.45
      });
    }

    // Inner bright champagne-gold core ring
    const innerCount = Math.round(16 * scale);
    for (let i = 0; i < innerCount; i++) {
      const angle = (Math.PI * 2 * i) / innerCount + 0.1;
      const speed = (24 + Math.random() * 34) * scale;
      targetArray.push({
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.78 + Math.random() * 0.4,
        color: palette[0],
        size: (1.4 + Math.random() * 1.2) * scale,
        twinkle: true
      });
    }
  }

  function launchCelebrationVolley() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const ww = snowCanvas.clientWidth || 220;
    const wh = snowCanvas.clientHeight || 280;

    // Immediate lush bursts + ascending rockets across left, right & center sky!
    const spots = [
      { x: vw * 0.22, y: vh * 0.24 },
      { x: vw * 0.78, y: vh * 0.22 },
      { x: vw * 0.50, y: vh * 0.19 },
      { x: vw * 0.32, y: vh * 0.30 }
    ];

    spots.forEach((pt, idx) => {
      setTimeout(() => {
        if (idx < 2) {
          spawnFireworkBurst(pt.x, pt.y, fwSparks, 1.05, null, true);
        } else {
          launchExteriorRocket(pt.x, pt.y);
        }
        spawnFireworkBurst(
          ww * (0.2 + Math.random() * 0.6),
          wh * (0.16 + Math.random() * 0.3),
          winFwSparks,
          0.66
        );
      }, idx * 260);
    });
  }

  function updateAndDrawExterior(dt, nowSec) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    extCtx.clearRect(0, 0, w, h);

    // Subtle twinkling stars
    for (let i = 0; i < 40; i++) {
      const sx = ((i * 73.1 + 11) % 96 + 2) * 0.01 * w;
      const sy = ((i * 29.7 + 5) % 44 + 3) * 0.01 * h;
      const tw = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(nowSec * (1.3 + (i % 5) * 0.4) + i));
      extCtx.fillStyle = `rgba(240, 246, 255, ${tw.toFixed(2)})`;
      extCtx.beginPath();
      extCtx.arc(sx, sy, 0.8 + (i % 3) * 0.4, 0, Math.PI * 2);
      extCtx.fill();
    }

    // Soft floating warm golden bokeh orbs
    for (const b of extBokeh) {
      b.y += b.vy * dt;
      b.x += Math.sin(nowSec * 0.7 + b.phase) * 6 * dt;
      if (b.y < -b.r) {
        b.y = h + b.r;
        b.x = Math.random() * w;
      }
      const g = extCtx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      g.addColorStop(0, `rgba(255, 224, 146, ${b.alpha})`);
      g.addColorStop(1, 'rgba(255, 190, 80, 0)');
      extCtx.fillStyle = g;
      extCtx.beginPath();
      extCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      extCtx.fill();
    }

    // Frequent festive New Year firework rockets in the opening sky!
    autoFireworkTimer -= dt;
    if (autoFireworkTimer <= 0) {
      autoFireworkTimer = 0.95 + Math.random() * 0.85;
      if (smoothScroll < 0.42) {
        launchExteriorRocket();
      } else {
        const ww = snowCanvas.clientWidth || 220;
        const wh = snowCanvas.clientHeight || 280;
        spawnFireworkBurst(
          ww * (0.2 + Math.random() * 0.6),
          wh * (0.16 + Math.random() * 0.28),
          winFwSparks,
          0.58
        );
      }
    }

    // Ascending firework rockets with sparkling golden comet tails
    for (let i = fwRockets.length - 1; i >= 0; i--) {
      const r = fwRockets[i];
      r.t += dt;
      const u = clamp01(r.t / r.duration);
      const ease = 1 - Math.pow(1 - u, 2.2);
      const prevX = r.x;
      const prevY = r.y;
      r.x = r.startX + (r.targetX - r.startX) * u;
      r.y = r.startY + (r.targetY - r.startY) * ease;

      // Glowing rocket comet trail
      extCtx.strokeStyle = 'rgba(255, 232, 160, 0.85)';
      extCtx.lineWidth = 2.2;
      extCtx.beginPath();
      extCtx.moveTo(prevX, prevY);
      extCtx.lineTo(r.x, r.y);
      extCtx.stroke();

      extCtx.fillStyle = '#fff9d8';
      extCtx.shadowColor = r.color;
      extCtx.shadowBlur = 10;
      extCtx.beginPath();
      extCtx.arc(r.x, r.y, 2.6, 0, Math.PI * 2);
      extCtx.fill();
      extCtx.shadowBlur = 0;

      if (u >= 1) {
        spawnFireworkBurst(r.targetX, r.targetY, fwSparks, 0.95 + Math.random() * 0.25, r.palette, true);
        fwRockets.splice(i, 1);
      }
    }

    // Explosion bloom flashes
    for (let i = fwFlashes.length - 1; i >= 0; i--) {
      const f = fwFlashes[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        fwFlashes.splice(i, 1);
        continue;
      }
      const a = (1 - f.life / f.maxLife) * 0.42;
      const rad = f.r * (0.5 + (f.life / f.maxLife) * 0.9);
      const fg = extCtx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      fg.addColorStop(0, `rgba(255, 248, 214, ${a.toFixed(3)})`);
      fg.addColorStop(1, 'rgba(255, 200, 100, 0)');
      extCtx.fillStyle = fg;
      extCtx.beginPath();
      extCtx.arc(f.x, f.y, rad, 0, Math.PI * 2);
      extCtx.fill();
    }

    // Exterior firework sparks with luminous trails & strobe glitter
    for (let i = fwSparks.length - 1; i >= 0; i--) {
      const s = fwSparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        fwSparks.splice(i, 1);
        continue;
      }
      s.px = s.x;
      s.py = s.y;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 46 * dt;
      s.vx *= 0.968;
      s.vy *= 0.968;

      let alpha = Math.pow(1 - s.life / s.maxLife, 1.25);
      if (s.twinkle && s.life > s.maxLife * 0.45) {
        alpha *= 0.45 + 0.55 * Math.sin(nowSec * 36 + i);
      }

      extCtx.globalAlpha = Math.max(0, alpha);
      extCtx.strokeStyle = s.color;
      extCtx.lineWidth = Math.max(1, s.size * 0.7);
      extCtx.beginPath();
      extCtx.moveTo(s.px, s.py);
      extCtx.lineTo(s.x, s.y);
      extCtx.stroke();

      extCtx.fillStyle = s.color;
      if (w >= 640) {
        extCtx.shadowColor = s.color;
        extCtx.shadowBlur = 8;
      }
      extCtx.beginPath();
      extCtx.arc(s.x, s.y, s.size * (0.45 + 0.55 * alpha), 0, Math.PI * 2);
      extCtx.fill();
    }
    extCtx.globalAlpha = 1;
    if (w >= 640) extCtx.shadowBlur = 0;

    // Falling snow
    for (const f of extSnow) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(nowSec * 1.1 + f.phase) * 12) * dt;
      if (f.y > h + 6) {
        f.y = -6;
        f.x = Math.random() * w;
      }
      if (f.x < -8) f.x = w + 8;
      if (f.x > w + 8) f.x = -8;

      extCtx.fillStyle = `rgba(236, 246, 255, ${f.alpha})`;
      extCtx.beginPath();
      extCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      extCtx.fill();
    }
  }

  function updateAndDrawWindowSky(dt, nowSec) {
    const w = snowCanvas.clientWidth || 220;
    const h = snowCanvas.clientHeight || 280;
    snowCtx.clearRect(0, 0, w, h);

    for (let i = 0; i < 14; i++) {
      const sx = ((i * 53.7) % 88 + 6) * 0.01 * w;
      const sy = ((i * 31.3) % 44 + 8) * 0.01 * h;
      const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(nowSec * (1.4 + (i % 4) * 0.5) + i));
      snowCtx.fillStyle = `rgba(225, 240, 255, ${tw.toFixed(2)})`;
      snowCtx.beginPath();
      snowCtx.arc(sx, sy, 0.9 + (i % 2) * 0.4, 0, Math.PI * 2);
      snowCtx.fill();
    }

    for (let i = winFwSparks.length - 1; i >= 0; i--) {
      const s = winFwSparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        winFwSparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 28 * dt;
      s.vx *= 0.97;
      s.vy *= 0.97;

      const alpha = Math.pow(1 - s.life / s.maxLife, 1.3);
      snowCtx.globalAlpha = alpha;
      snowCtx.fillStyle = s.color;
      snowCtx.beginPath();
      snowCtx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      snowCtx.fill();
    }
    snowCtx.globalAlpha = 1;

    for (const f of winSnow) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(nowSec * 1.1 + f.phase) * 9) * dt;
      if (f.y > h + 4) {
        f.y = -4;
        f.x = Math.random() * w;
      }
      if (f.x < -6) f.x = w + 6;
      if (f.x > w + 6) f.x = -6;

      snowCtx.fillStyle = `rgba(232, 244, 255, ${f.alpha})`;
      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fill();
    }
  }

  /* =========================================================
     SCROLL-DRIVEN 3D ZOOM CHOREOGRAPHY INTO THE HOUSE
     ========================================================= */
  function readScrollProgress() {
    const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
    targetScroll = clamp01(window.scrollY / maxScroll);
  }

  function applyScrollChoreography(p) {
    topProgressFill.style.width = `${(p * 100).toFixed(1)}%`;

    /* 1. EXTERIOR HOUSE ZOOM (0.00 -> 0.36) */
    const extZoom = clamp01(p / 0.36);
    const extScale = 1 + Math.pow(extZoom, 1.32) * 2.85;
    const extFade = 1 - clamp01((p - 0.24) / 0.12);

    layerExterior.style.opacity = extFade.toFixed(3);
    layerExterior.style.visibility = extFade > 0.01 ? 'visible' : 'hidden';
    houseZoomWorld.style.transform = `scale(${extScale.toFixed(3)})`;

    const heroFade = 1 - clamp01(p / 0.14);
    exteriorHeroCard.style.opacity = heroFade.toFixed(3);
    exteriorHeroCard.style.transform = `translate3d(-50%, ${(-p * 180).toFixed(1)}px, 0)`;

    const pillFade = 1 - clamp01(p / 0.10);
    exteriorScrollPill.style.opacity = pillFade.toFixed(3);
    exteriorScrollPill.style.transform = `translate3d(-50%, ${(p * 90).toFixed(1)}px, 0)`;

    /* 2. 3D OPENING FRONT DOORS PORTAL (0.21 -> 0.56) */
    const doorIn = clamp01((p - 0.21) / 0.09);
    const doorOpen = easeInOutCubic(clamp01((p - 0.29) / 0.20));
    currentDoorOpen = doorOpen;
    const doorOut = clamp01((p - 0.45) / 0.11);
    const doorOpacity = doorIn * (1 - doorOut);
    const doorScale = 0.86 + doorOpen * 0.42 + doorOut * 0.58;

    layerDoors.style.opacity = doorOpacity.toFixed(3);
    layerDoors.style.visibility = doorOpacity > 0.01 ? 'visible' : 'hidden';
    layerDoors.style.transform = `scale(${doorScale.toFixed(3)})`;

    const swingAngle = doorOpen * 112;
    doorLeft.style.transform = `rotateY(${(-swingAngle).toFixed(1)}deg)`;
    doorRight.style.transform = `rotateY(${swingAngle.toFixed(1)}deg)`;

    const rayIntensity = Math.sin(doorOpen * Math.PI);
    doorwayGlow.style.opacity = (rayIntensity * 0.96).toFixed(3);
    doorwayRays.style.opacity = (rayIntensity * 0.75).toFixed(3);
    doorwayRays.style.transform = `rotate(${(doorOpen * 24).toFixed(1)}deg) scale(${(0.9 + doorOpen * 0.35).toFixed(3)})`;

    const welcomeOpacity = clamp01((p - 0.25) / 0.08) * (1 - clamp01((p - 0.42) / 0.08));
    doorWelcomeCard.style.opacity = welcomeOpacity.toFixed(3);
    doorWelcomeCard.style.transform = `translate3d(-50%, ${((1 - welcomeOpacity) * 18).toFixed(1)}px, 0)`;

    /* 3. COZY LIVING ROOM ZOOM & INTERACTIVE CARDS (0.42 -> 0.82) */
    const enterInterior = easeOutCubic(clamp01((p - 0.36) / 0.22));
    const deepZoom = clamp01((p - 0.76) / 0.24);
    const interiorScale = 0.84 + enterInterior * 0.16 + deepZoom * 0.05;
    interiorWorld.style.transform = `scale(${interiorScale.toFixed(3)})`;

    const cardsIn = clamp01((p - 0.48) / 0.10);
    const cardsOut = clamp01((p - 0.74) / 0.09);
    const cardsOpacity = cardsIn * (1 - cardsOut);
    const cardsOffset = (1 - cardsIn) * 28 - cardsOut * 34;

    cardsShowcase.style.opacity = cardsOpacity.toFixed(3);
    cardsShowcase.style.transform = `translate3d(0, calc(-50% + ${cardsOffset.toFixed(1)}px), 0)`;
    cardsShowcase.classList.toggle('interactive', cardsOpacity > 0.45);

    /* 4. AUTOMATIC CANDLE & MAGIC PARCHMENT STAGE (0.76 -> 1.00) */
    candleFocus = easeOutCubic(clamp01((p - 0.76) / 0.15));
    inCandleZone = p >= 0.85;

    parchmentWrap.style.opacity = candleFocus.toFixed(3);
    parchmentWrap.style.transform = `translate3d(-50%, ${((1 - candleFocus) * 20).toFixed(1)}px, 0) scale(${(0.92 + 0.08 * candleFocus).toFixed(3)})`;

    const candleAlpha = 0.28 + 0.72 * candleFocus;
    const candleScale = 0.84 + 0.16 * candleFocus;
    candleStage.style.opacity = candleAlpha.toFixed(3);
    candleStage.style.transform = `translate3d(-50%, 0, 0) scale(${candleScale.toFixed(3)})`;

    fireplaceContainer.style.opacity = (0.92 - 0.56 * candleFocus).toFixed(3);
    if (newyearBanner) {
      newyearBanner.style.opacity = (1 - candleFocus).toFixed(3);
    }

    // AUTOMATIC IGNITION TRIGGER when arriving at Stage 4!
    if (inCandleZone && candleState === 'idle') {
      startAutoApproach();
    } else if (p < 0.72 && candleState !== 'idle') {
      // Reset cleanly when user scrolls back up out of Stage 4
      hardResetCandle();
    }
  }

  /* =========================================================
     AUTOMATIC CANDLE IGNITION & MAGIC LETTER LIFECYCLE
     ========================================================= */
  function buildLetterSpans() {
    letterTitle.innerHTML = '';
    letterBody.innerHTML = '';
    letterSignature.innerHTML = '';
    letterContent.classList.remove('fading-out');

    charSchedule = [];
    charIndex = 0;
    let cursorTime = 1.45;

    const appendChars = (container, text, stepDelay) => {
      for (const ch of text) {
        const span = document.createElement('span');
        span.className = 'magic-char';
        span.textContent = ch;
        container.appendChild(span);
        charSchedule.push({ el: span, revealAt: cursorTime, isSpace: ch === ' ' });
        cursorTime += ch === ' ' ? stepDelay * 0.55 : stepDelay;
      }
    };

    appendChars(letterTitle, LETTER_DATA.title, 0.082);
    cursorTime += 0.42;

    LETTER_DATA.bodyLines.forEach((line, idx) => {
      const lineSpan = document.createElement('span');
      lineSpan.className = 'letter-line';
      letterBody.appendChild(lineSpan);
      appendChars(lineSpan, line, 0.064);
      if (idx < LETTER_DATA.bodyLines.length - 1) cursorTime += 0.14;
    });

    cursorTime += 0.48;
    appendChars(letterSignature, LETTER_DATA.signature, 0.078);
  }

  function getWickPoint() {
    const r = wick.getBoundingClientRect();
    return {
      x: r.left + r.width * 0.5,
      y: r.top + 3
    };
  }

  function spawnIgnitionSparks(x, y) {
    for (let i = 0; i < 20; i++) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const speed = 32 + Math.random() * 82;
      candleSparks.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.5,
        size: 1.5 + Math.random() * 2.2
      });
    }
  }

  function spawnTrailSpark(x, y) {
    candleSparks.push({
      x: x + (Math.random() - 0.5) * 4,
      y: y + (Math.random() - 0.5) * 4,
      vx: (Math.random() - 0.5) * 18,
      vy: -12 - Math.random() * 18,
      life: 0,
      maxLife: 0.42 + Math.random() * 0.35,
      size: 1.2 + Math.random() * 1.4
    });
  }

  function spawnLetterEmber(spanEl) {
    const r = spanEl.getBoundingClientRect();
    if (!r.width && !r.height) return;
    candleSparks.push({
      x: r.left + r.width * 0.5,
      y: r.top + r.height * 0.35,
      vx: (Math.random() - 0.5) * 14,
      vy: -14 - Math.random() * 18,
      life: 0,
      maxLife: 0.55 + Math.random() * 0.45,
      size: 1.1 + Math.random() * 1.4
    });
  }

  function spawnSmokePuff(x, y, intensity) {
    smokePuffs.push({
      x: x + (Math.random() - 0.5) * 3,
      y: y - 4,
      vx: (Math.random() - 0.5) * 7,
      vy: -34 - Math.random() * 24,
      radius: 5 + Math.random() * 6,
      growRate: 16 + Math.random() * 14,
      alpha: (0.28 + Math.random() * 0.16) * intensity,
      life: 0,
      maxLife: 1.6 + Math.random() * 1.2,
      wobbleFreq: 1.8 + Math.random() * 1.8,
      wobbleAmp: 10 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2
    });
  }

  function startAutoApproach() {
    candleState = 'approaching';
    stateTime = 0;
    trailSparkAccum = 0;
    autoFlame.visible = true;
    autoFlame.opacity = 1;
    autoFlame.retreatTime = 0;

    calmPrompt.textContent = hasCompletedCycle
      ? 'La magia navideña vuelve a encenderse para ti...'
      : 'La magia navideña cobra vida en silencio...';
    calmPrompt.classList.remove('hidden');
    litFooterCrest.classList.remove('visible');

    magicFlame.style.opacity = '';
    magicFlame.classList.add('visible');
  }

  function igniteCandle() {
    candleState = 'burning';
    stateTime = 0;
    burnProgress = 0;
    smokeHalo = 0;
    celebratedEndOfLetter = false;
    autoFlame.retreatTime = 0.85;

    calmPrompt.classList.add('hidden');
    litFooterCrest.classList.add('visible');
    candleFlame.classList.add('lit');
    wickEmber.classList.remove('glowing');

    buildLetterSpans();
    const wp = getWickPoint();
    spawnIgnitionSparks(wp.x, wp.y);
  }

  function extinguishToSmoke() {
    candleState = 'smoke';
    stateTime = 0;
    flameScale = 0;
    lightLevel = 0;
    smokeHalo = 0.72;
    smokeSpawnAccum = 0;

    candleFlame.classList.remove('lit');
    litFooterCrest.classList.remove('visible');
    wickEmber.classList.add('glowing');
    document.documentElement.style.setProperty('--flame-scale', '0');
    document.documentElement.style.setProperty('--glow-intensity', '0');
  }

  function enterCooldownAndRestore() {
    candleState = 'cooldown';
    stateTime = 0;
    hasCompletedCycle = true;
    burnProgress = 0;
    flameScale = 0;
    lightLevel = 0;
    smokeHalo = 0;

    wickEmber.classList.remove('glowing');
    candleBody.style.height = `${candleMaxHeight}px`;
    document.documentElement.style.setProperty('--burn-progress', '0');
    dripEls.forEach((el) => {
      el.style.height = '0px';
      el.style.opacity = '0';
    });

    letterTitle.innerHTML = '';
    letterBody.innerHTML = '';
    letterSignature.innerHTML = '';
    letterContent.classList.remove('fading-out');
  }

  function hardResetCandle() {
    candleState = 'idle';
    stateTime = 0;
    burnProgress = 0;
    flameScale = 0;
    lightLevel = 0;
    smokeHalo = 0;

    autoFlame.visible = false;
    autoFlame.retreatTime = 0;
    magicFlame.classList.remove('visible');
    candleFlame.classList.remove('lit');
    calmPrompt.classList.add('hidden');
    litFooterCrest.classList.remove('visible');
    wickEmber.classList.remove('glowing');

    candleBody.style.height = `${candleMaxHeight}px`;
    document.documentElement.style.setProperty('--burn-progress', '0');
    document.documentElement.style.setProperty('--flame-scale', '0');
    document.documentElement.style.setProperty('--glow-intensity', '0');

    dripEls.forEach((el) => {
      el.style.height = '0px';
      el.style.opacity = '0';
    });

    letterTitle.innerHTML = '';
    letterBody.innerHTML = '';
    letterSignature.innerHTML = '';
    letterContent.classList.remove('fading-out');
  }

  function updateCandleMelt(t) {
    const meltT = clamp01((t - 0.4) / (TIMING.totalBurnDuration - 0.6));
    burnProgress = meltT;

    const currentH = candleMaxHeight - (candleMaxHeight - candleMinHeight) * meltT;
    candleBody.style.height = `${currentH.toFixed(1)}px`;
    document.documentElement.style.setProperty('--burn-progress', meltT.toFixed(3));

    dripEls.forEach((el, idx) => {
      const profile = DRIP_PROFILES[idx];
      if (t < profile.start) {
        el.style.opacity = '0';
        el.style.height = '0px';
        return;
      }
      const elapsed = t - profile.start;
      const desiredRatio = Math.min(profile.maxRatio, elapsed * profile.speed);
      const maxAvailable = Math.max(6, currentH - 6);
      const dripPx = Math.min(maxAvailable * 0.88, candleMaxHeight * desiredRatio);
      el.style.opacity = Math.min(0.95, elapsed * 0.85).toFixed(2);
      el.style.height = `${dripPx.toFixed(1)}px`;
    });
  }

  /* =========================================================
     AUTONOMOUS MAGIC FLAME FLIGHT CURVE
     ========================================================= */
  function updateAutoFlame(dt) {
    const wp = getWickPoint();

    if (candleState === 'approaching') {
      const u = clamp01(stateTime / TIMING.approachDuration);
      const e = easeInOutCubic(u);

      // Graceful curved Bézier arc from lower-right directly into the wick
      const startX = wp.x + Math.min(130, window.innerWidth * 0.28);
      const startY = wp.y + 62;
      const ctrlX = wp.x + Math.min(68, window.innerWidth * 0.16);
      const ctrlY = wp.y - 54;

      const inv = 1 - e;
      const x = inv * inv * startX + 2 * inv * e * ctrlX + e * e * wp.x;
      const y = inv * inv * startY + 2 * inv * e * ctrlY + e * e * (wp.y + 10);

      autoFlame.x = x;
      autoFlame.y = y;
      autoFlame.opacity = Math.min(1, u * 4);
      autoFlame.tilt = (1 - e) * 16;

      magicFlame.style.transform =
        `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${autoFlame.tilt.toFixed(1)}deg)`;
      magicFlame.style.opacity = autoFlame.opacity.toFixed(2);

      // Sparkle trail as the magic flame flies toward the wick
      trailSparkAccum += dt;
      if (trailSparkAccum >= 0.055) {
        trailSparkAccum = 0;
        spawnTrailSpark(x, y - 16);
      }

      if (u >= 1) {
        igniteCandle();
      }
    } else if (candleState === 'burning' && autoFlame.retreatTime > 0) {
      // Drift softly to the right and vanish cleanly (mirrors 00:00.6 - 00:01.2 of video!)
      autoFlame.retreatTime = Math.max(0, autoFlame.retreatTime - dt);
      const r = 1 - autoFlame.retreatTime / 0.85;
      const x = wp.x + r * 92;
      const y = wp.y + 10 + r * 54;
      autoFlame.x = x;
      autoFlame.y = y;
      autoFlame.opacity = Math.max(0, 1 - r * 1.15);

      magicFlame.style.transform =
        `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(-r * 16).toFixed(1)}deg)`;
      magicFlame.style.opacity = autoFlame.opacity.toFixed(2);

      if (autoFlame.retreatTime <= 0) {
        autoFlame.visible = false;
        magicFlame.classList.remove('visible');
        magicFlame.style.opacity = '';
      }
    }
  }

  /* =========================================================
     FX CANVAS (GOLDEN DUST MOTES, SPARKS & BURNOUT SMOKE)
     ========================================================= */
  function updateAndDrawFx(dt, nowSec) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    fxCtx.clearRect(0, 0, w, h);

    if (dustMotes.length < 30 && smoothScroll > 0.42 && Math.random() < 0.22) {
      dustMotes.push({
        x: Math.random() * w,
        y: h * (0.25 + Math.random() * 0.65),
        r: 0.8 + Math.random() * 1.9,
        vy: -8 - Math.random() * 15,
        vx: (Math.random() - 0.5) * 8,
        phase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 3.5 + Math.random() * 4.0
      });
    }

    for (let i = dustMotes.length - 1; i >= 0; i--) {
      const m = dustMotes[i];
      m.life += dt;
      if (m.life >= m.maxLife) {
        dustMotes.splice(i, 1);
        continue;
      }
      m.y += m.vy * dt;
      m.x += (m.vx + Math.sin(nowSec * 1.3 + m.phase) * 9) * dt;

      const fade = Math.sin((m.life / m.maxLife) * Math.PI);
      const visibility = inCandleZone
        ? Math.max(0.08, lightLevel)
        : clamp01((smoothScroll - 0.42) / 0.16);
      const alpha = fade * 0.6 * visibility;

      const grad = fxCtx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.2);
      grad.addColorStop(0, `rgba(255, 240, 185, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(255, 185, 82, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 140, 40, 0)');
      fxCtx.fillStyle = grad;
      fxCtx.beginPath();
      fxCtx.arc(m.x, m.y, m.r * 3.2, 0, Math.PI * 2);
      fxCtx.fill();
    }

    for (let i = candleSparks.length - 1; i >= 0; i--) {
      const s = candleSparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        candleSparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 45 * dt;
      s.vx *= 0.96;

      const alpha = 1 - s.life / s.maxLife;
      fxCtx.fillStyle = `rgba(255, 224, 132, ${alpha.toFixed(3)})`;
      fxCtx.shadowColor = 'rgba(255, 128, 22, 0.9)';
      fxCtx.shadowBlur = 8;
      fxCtx.beginPath();
      fxCtx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.shadowBlur = 0;
    }

    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const p = smokePuffs[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        smokePuffs.splice(i, 1);
        continue;
      }
      const progress = p.life / p.maxLife;
      p.y += p.vy * (1 - progress * 0.35) * dt;
      p.x += (p.vx + Math.sin(p.life * p.wobbleFreq + p.phase) * p.wobbleAmp) * dt;
      p.radius += p.growRate * dt;

      const fadeIn = Math.min(1, progress * 5);
      const fadeOut = Math.pow(1 - progress, 1.45);
      const a = p.alpha * fadeIn * fadeOut;

      const grad = fxCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
      grad.addColorStop(0, `rgba(235, 238, 244, ${(a * 1.15).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(198, 204, 212, ${(a * 0.65).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(160, 168, 178, 0)');
      fxCtx.fillStyle = grad;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      fxCtx.fill();
    }
  }

  /* =========================================================
     DYNAMIC DARKNESS & CANDLELIGHT MASK (STAGE 4)
     ========================================================= */
  function drawDynamicLighting(nowSec) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    lightCtx.clearRect(0, 0, w, h);

    const darknessBlend = clamp01((smoothScroll - 0.78) / 0.12);
    if (darknessBlend <= 0.005) return;

    const maxDim = Math.hypot(w, h);
    const wickPt = getWickPoint();
    const flicker =
      Math.sin(nowSec * 14.5) * 0.018 +
      Math.sin(nowSec * 23.1) * 0.012 +
      Math.cos(nowSec * 7.3) * 0.015;

    lightCtx.globalCompositeOperation = 'source-over';
    const rawDark = candleState === 'burning'
      ? Math.max(0.26, 0.975 - lightLevel * 0.71)
      : 0.975;
    lightCtx.fillStyle = `rgba(2, 3, 5, ${(rawDark * darknessBlend).toFixed(3)})`;
    lightCtx.fillRect(0, 0, w, h);

    lightCtx.globalCompositeOperation = 'destination-out';

    // Lit candle illumination
    if (lightLevel > 0.005) {
      const candleRadius = Math.max(42, maxDim * (0.1 + lightLevel * 0.82) * (1 + flicker));
      const fy = wickPt.y - 26 * flameScale;
      const g = lightCtx.createRadialGradient(wickPt.x, fy, 4, wickPt.x, fy, candleRadius);
      g.addColorStop(0, `rgba(0, 0, 0, ${Math.min(1, 0.98 * lightLevel + 0.12).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(0, 0, 0, ${(0.88 * lightLevel).toFixed(3)})`);
      g.addColorStop(0.78, `rgba(0, 0, 0, ${(0.42 * lightLevel).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(wickPt.x, fy, candleRadius, 0, Math.PI * 2);
      lightCtx.fill();
    }

    // Lingering halo around rising smoke
    if (smokeHalo > 0.01) {
      const r = 115 * smokeHalo + 30;
      const g = lightCtx.createRadialGradient(wickPt.x, wickPt.y - 28, 2, wickPt.x, wickPt.y - 28, r);
      g.addColorStop(0, `rgba(0, 0, 0, ${(smokeHalo * 0.68).toFixed(3)})`);
      g.addColorStop(0.55, `rgba(0, 0, 0, ${(smokeHalo * 0.25).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(wickPt.x, wickPt.y - 28, r, 0, Math.PI * 2);
      lightCtx.fill();
    }

    // Autonomous gliding magic flame spotlight
    if (autoFlame.visible && autoFlame.opacity > 0.01) {
      const cx = autoFlame.x;
      const cy = autoFlame.y - 16;
      const r = (122 + flicker * 80) * (0.65 + 0.35 * autoFlame.opacity);
      const g = lightCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, `rgba(0, 0, 0, ${(0.95 * autoFlame.opacity).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(0, 0, 0, ${(0.55 * autoFlame.opacity).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(cx, cy, r, 0, Math.PI * 2);
      lightCtx.fill();
    }

    lightCtx.globalCompositeOperation = 'source-over';
  }

  /* =========================================================
     MAIN 60FPS ANIMATION LOOP
     ========================================================= */
  function tick(nowMs) {
    if (pageHidden) return;

    const dt = Math.min(0.05, (nowMs - lastFrameTime) / 1000);
    lastFrameTime = nowMs;
    const nowSec = nowMs / 1000;

    // Optional hands-free Auto-Tour walkthrough (walks the 3D couple straight into the house!)
    if (autoTourActive) {
      const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
      const speed = targetScroll > 0.52 && targetScroll < 0.72 ? 0.055 : 0.095;
      const nextP = Math.min(1, targetScroll + speed * dt);
      window.scrollTo(0, nextP * maxScroll);
      targetScroll = nextP;
      if (nextP >= 0.998) {
        autoTourActive = false;
        autoTourBtn.classList.remove('tour-active');
      }
    }

    const scrollLerp = 1 - Math.exp(-10 * dt);
    prevSmoothScroll = smoothScroll;
    smoothScroll += (targetScroll - smoothScroll) * scrollLerp;
    if (Math.abs(targetScroll - smoothScroll) < 0.0002) {
      smoothScroll = targetScroll;
    }
    const scrollDelta = smoothScroll - prevSmoothScroll;

    applyScrollChoreography(smoothScroll);

    if (candleState === 'approaching') {
      stateTime += dt;
      updateAutoFlame(dt);
    } else if (candleState === 'burning') {
      stateTime += dt;
      updateAutoFlame(dt);

      if (stateTime < TIMING.igniteDuration) {
        const eased = easeOutCubic(stateTime / TIMING.igniteDuration);
        flameScale = 0.22 + 0.78 * eased;
        lightLevel = eased;
      } else if (stateTime < TIMING.dyingStartAt) {
        flameScale = 1 + Math.sin(nowSec * 4.2) * 0.025;
        lightLevel = 1;
      } else {
        const dyingP = clamp01(
          (stateTime - TIMING.dyingStartAt) / (TIMING.totalBurnDuration - TIMING.dyingStartAt)
        );
        const dyingJitter = Math.sin(nowSec * 28) * 0.07 * (1 - dyingP);
        flameScale = Math.max(0.08, (1 - Math.pow(dyingP, 1.45)) * 0.92 + dyingJitter);
        lightLevel = Math.max(0, 1 - Math.pow(dyingP, 1.35));
      }

      document.documentElement.style.setProperty('--flame-scale', flameScale.toFixed(3));
      document.documentElement.style.setProperty('--glow-intensity', lightLevel.toFixed(3));
      updateCandleMelt(stateTime);

      while (charIndex < charSchedule.length && stateTime >= charSchedule[charIndex].revealAt) {
        const item = charSchedule[charIndex];
        item.el.classList.add('revealed');
        if (!item.isSpace && Math.random() < 0.28) {
          spawnLetterEmber(item.el);
        }
        charIndex++;
      }

      // Gentle celebratory window firework once the heartfelt letter finishes revealing
      if (!celebratedEndOfLetter && stateTime >= 12.2) {
        celebratedEndOfLetter = true;
        const ww = snowCanvas.clientWidth || 220;
        const wh = snowCanvas.clientHeight || 280;
        spawnFireworkBurst(ww * 0.5, wh * 0.26, winFwSparks, 0.65);
      }

      if (stateTime >= TIMING.fadeTextAt && !letterContent.classList.contains('fading-out')) {
        letterContent.classList.add('fading-out');
      }

      if (stateTime >= TIMING.totalBurnDuration) {
        extinguishToSmoke();
      }
    } else if (candleState === 'smoke') {
      stateTime += dt;
      const wp = getWickPoint();
      if (stateTime < TIMING.smokeEmitDuration) {
        smokeSpawnAccum += dt;
        const emitIntensity = 1 - stateTime / TIMING.smokeEmitDuration;
        while (smokeSpawnAccum >= 0.045) {
          smokeSpawnAccum -= 0.045;
          spawnSmokePuff(wp.x, wp.y, 0.4 + 0.6 * emitIntensity);
        }
      }
      if (stateTime > 0.9) wickEmber.classList.remove('glowing');
      smokeHalo = Math.max(0, 0.72 * (1 - stateTime / 2.2));

      if (stateTime >= TIMING.smokeSettleDuration) {
        enterCooldownAndRestore();
      }
    } else if (candleState === 'cooldown') {
      stateTime += dt;
      if (stateTime >= TIMING.relightDelay && inCandleZone) {
        startAutoApproach();
      }
    }

    if (smoothScroll < 0.42) {
      updateAndDrawExterior(dt, nowSec);
      if (sceneRenderer) sceneRenderer.renderExterior(nowSec);
      if (treesRenderer) treesRenderer.renderExterior(nowSec);
    }
    if (smoothScroll < 0.50) {
      updateAndDrawFgBokehSnow(dt, nowSec, scrollDelta);
    }
    if (smoothScroll > 0.25) {
      updateAndDrawWindowSky(dt, nowSec);
      if (sceneRenderer && smoothScroll < 0.96) {
        sceneRenderer.renderFireplace(nowSec);
      }
      if (treesRenderer) {
        const treeGlow = smoothScroll > 0.78 ? lightLevel : 1;
        treesRenderer.renderIndoor(nowSec, treeGlow);
      }
      updateAndDrawFx(dt, nowSec);
      drawDynamicLighting(nowSec);
    }

    if (couple3D && couple3D.ready) {
      couple3D.update(dt, smoothScroll, lightLevel, candleFocus, candleState, currentDoorOpen);
    }

    requestAnimationFrame(tick);
  }

  /* =========================================================
     INTERACTIVE CONTROLS, CARDS & NAVIGATION
     ========================================================= */
  function scrollToProgress(progress) {
    const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: Math.round(maxScroll * progress),
      behavior: 'smooth'
    });
  }

  holidayCards.forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      card.classList.toggle('flipped');
      if (card.id === 'cardNewYear' && card.classList.contains('flipped')) {
        launchCelebrationVolley();
      }
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.classList.toggle('flipped');
      }
    });
  });

  cardsTrack.addEventListener('scroll', () => {
    const cardW = cardsTrack.firstElementChild
      ? cardsTrack.firstElementChild.getBoundingClientRect().width + 16
      : 280;
    const activeIdx = Math.round(cardsTrack.scrollLeft / Math.max(1, cardW));
    cardDots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === activeIdx);
    });
  }, { passive: true });

  fireworksBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    launchCelebrationVolley();
  });

  goToCandleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    scrollToProgress(1.0);
  });

  autoTourBtn.addEventListener('click', () => {
    if (!autoTourActive && targetScroll >= 0.95) {
      window.scrollTo(0, 0);
      targetScroll = 0;
      smoothScroll = 0;
    }
    autoTourActive = !autoTourActive;
    autoTourBtn.classList.toggle('tour-active', autoTourActive);
  });

  // Cancel auto-tour gracefully if the user takes over manually via wheel or touch
  const stopTourOnManual = () => {
    if (autoTourActive) {
      autoTourActive = false;
      autoTourBtn.classList.remove('tour-active');
    }
  };
  window.addEventListener('wheel', stopTourOnManual, { passive: true });
  window.addEventListener('touchstart', (e) => {
    if (!e.target.closest('#autoTourBtn')) stopTourOnManual();
  }, { passive: true });

  burstSkyBtn.addEventListener('click', () => {
    launchCelebrationVolley();
  });

  audioToggle.addEventListener('click', () => {
    musicBox.toggle();
  });

  window.addEventListener('scroll', readScrollProgress, { passive: true });
  window.addEventListener('resize', () => {
    resizeAll(false);
    readScrollProgress();
  });
  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      resizeAll(true);
      readScrollProgress();
    }, 180);
  });

  // Mobile Battery & CPU Optimization: pause cleanly when tab/app is backgrounded
  document.addEventListener('visibilitychange', () => {
    pageHidden = document.hidden;
    if (!pageHidden) {
      lastFrameTime = performance.now();
      requestAnimationFrame(tick);
    }
  });

  /* =========================================================
     INITIALIZATION
     ========================================================= */
  if (window.PainterlySceneRenderer) {
    sceneRenderer = new window.PainterlySceneRenderer(exteriorHouseCanvas, fireplaceCanvas);
  }
  if (window.RealisticTreesRenderer) {
    treesRenderer = new window.RealisticTreesRenderer(exteriorTreesCanvas, indoorTreeCanvas);
  }
  if (window.ChristmasCouple3D && charactersCanvas) {
    couple3D = new window.ChristmasCouple3D(charactersCanvas);
  }
  resizeAll(true);
  readScrollProgress();
  applyScrollChoreography(0);
  // Launch an immediate opening fireworks spectacle right as the scene loads!
  launchCelebrationVolley();
  requestAnimationFrame(tick);
})();
