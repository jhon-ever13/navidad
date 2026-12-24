(() => {
  'use strict';

  /**
   * High-Performance Realistic Pine-Needle Christmas Trees & Live Lights Renderer
   * - Pre-baked glow sprites: ZERO createRadialGradient() calls per frame!
   * - Cached logical dimensions: ZERO getBoundingClientRect() reflows per frame!
   * - Lazy-bakes the indoor tree on idle/scroll so initial page load on mobile is instant!
   * - Mirrors a single crisp outdoor pine sprite for left/right asymmetry at half CPU/RAM cost!
   */
  class RealisticTreesRenderer {
    constructor(exteriorCanvas, indoorCanvas) {
      this.extCanvas = exteriorCanvas;
      this.inCanvas = indoorCanvas;
      this.extCtx = exteriorCanvas ? exteriorCanvas.getContext('2d') : null;
      this.inCtx = indoorCanvas ? indoorCanvas.getContext('2d') : null;

      this.isMobile = window.innerWidth < 640;
      this.extW = window.innerWidth;
      this.extH = window.innerHeight;
      this.inW = 300;
      this.inH = 400;

      // Pre-bake 64x64 additive glow sprites once (10x-20x faster than per-frame radial gradients!)
      this.bulbSprites = this.buildBulbSprites();
      this.starSprite = this.buildStarSprite();

      // Bake ONLY the outdoor trees on startup (fast mobile first paint!)
      const outW = this.isMobile ? 250 : 320;
      const outH = this.isMobile ? 330 : 420;
      this.outdoorSprite = this.bakeTreeSprite({
        width: outW,
        height: outH,
        snowy: true,
        seed: 101,
        ribbon: false,
        giftPalette: ['#b81822', '#1d4478', '#d49a2a']
      });

      this.porchSprite = this.bakeTreeSprite({
        width: this.isMobile ? 150 : 190,
        height: this.isMobile ? 205 : 260,
        snowy: true,
        seed: 319,
        ribbon: false,
        mini: true,
        giftPalette: []
      });

      // Defer indoor tree baking until idle or user approaches interior!
      this.indoorSprite = null;
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 900));
      idle(() => this.ensureIndoorSprite());

      this.resize();
    }

    ensureIndoorSprite() {
      if (this.indoorSprite) return this.indoorSprite;
      this.indoorSprite = this.bakeTreeSprite({
        width: this.isMobile ? 300 : 400,
        height: this.isMobile ? 390 : 510,
        snowy: false,
        seed: 411,
        ribbon: true,
        giftPalette: ['#1e3c68', '#d8cab4', '#9e141c', '#1e5430', '#a8161f', '#c78f28']
      });
      return this.indoorSprite;
    }

    createRng(seed) {
      let s = seed % 2147483647;
      if (s <= 0) s += 2147483646;
      return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    }

    buildBulbSprites() {
      const palette = {
        warm: '255, 240, 178',
        gold: '255, 206, 98',
        red: '255, 92, 84',
        blue: '102, 212, 255',
        green: '98, 234, 150',
        coral: '255, 140, 105'
      };
      const out = {};
      Object.entries(palette).forEach(([k, rgb]) => {
        const c = document.createElement('canvas');
        c.width = 48;
        c.height = 48;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(24, 24, 1, 24, 24, 23);
        g.addColorStop(0, 'rgba(255, 255, 248, 1)');
        g.addColorStop(0.24, `rgba(${rgb}, 0.85)`);
        g.addColorStop(0.62, `rgba(${rgb}, 0.22)`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 48, 48);
        out[k] = c;
      });
      return out;
    }

    buildStarSprite() {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(48, 48, 2, 48, 48, 46);
      g.addColorStop(0, 'rgba(255, 252, 226, 1)');
      g.addColorStop(0.28, 'rgba(255, 216, 108, 0.62)');
      g.addColorStop(0.65, 'rgba(255, 168, 46, 0.16)');
      g.addColorStop(1, 'rgba(255, 140, 20, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 96, 96);

      // Baked crisp cross diffraction rays
      ctx.strokeStyle = 'rgba(255, 248, 214, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10, 48);
      ctx.lineTo(86, 48);
      ctx.moveTo(48, 10);
      ctx.lineTo(48, 86);
      ctx.stroke();
      return c;
    }

    bakeTreeSprite(opts) {
      const { width, height, snowy, seed, ribbon, mini = false, giftPalette = [] } = opts;
      const rng = this.createRng(seed);
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const ctx = c.getContext('2d');

      const cx = width * 0.5;
      const topY = height * 0.13;
      const baseY = height * (giftPalette.length ? 0.87 : 0.91);
      const treeH = baseY - topY;
      const maxHalfW = width * 0.41;

      // 1. Grounded contact shadow
      const shadowGrad = ctx.createRadialGradient(cx, baseY + 8, 6, cx, baseY + 8, maxHalfW * 1.04);
      shadowGrad.addColorStop(0, snowy ? 'rgba(10, 22, 42, 0.56)' : 'rgba(0, 0, 0, 0.72)');
      shadowGrad.addColorStop(0.6, snowy ? 'rgba(14, 28, 52, 0.25)' : 'rgba(0, 0, 0, 0.34)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 8, maxHalfW * 1.04, height * 0.046, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Woody trunk
      const trunkW = width * 0.085;
      const trunkGrad = ctx.createLinearGradient(cx - trunkW * 0.5, 0, cx + trunkW * 0.5, 0);
      trunkGrad.addColorStop(0, '#1e1008');
      trunkGrad.addColorStop(0.45, '#4c2c1a');
      trunkGrad.addColorStop(1, '#1a0d06');
      ctx.fillStyle = trunkGrad;
      ctx.fillRect(cx - trunkW * 0.5, baseY - treeH * 0.12, trunkW, treeH * 0.15);

      // 3. Dark interior pine core
      const coreGrad = ctx.createLinearGradient(cx, topY, cx, baseY);
      coreGrad.addColorStop(0, '#0a2415');
      coreGrad.addColorStop(0.5, '#071b10');
      coreGrad.addColorStop(1, '#041009');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(cx, topY + 6);
      ctx.quadraticCurveTo(cx - maxHalfW * 0.42, topY + treeH * 0.48, cx - maxHalfW * 0.78, baseY - 6);
      ctx.quadraticCurveTo(cx, baseY + 10, cx + maxHalfW * 0.78, baseY - 6);
      ctx.quadraticCurveTo(cx + maxHalfW * 0.42, topY + treeH * 0.48, cx, topY + 6);
      ctx.closePath();
      ctx.fill();

      // Batched branch spray painter (batches needles by color to minimize canvas state switches!)
      const paintBranchSpray = (x0, y0, x1, y1, needleLen, density, colors, addSnow) => {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const steps = Math.max(4, Math.floor(dist / density));

        ctx.strokeStyle = colors[0];
        ctx.lineWidth = mini ? 1.2 : 1.55;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);

        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const bx = x0 + dx * t;
          const by = y0 + dy * t;
          const nLen = needleLen * (1 - t * 0.34) * (0.8 + rng() * 0.4);
          for (let side = -1; side <= 1; side += 2) {
            const spread = angle + side * (0.58 + rng() * 0.5);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(spread) * nLen, by + Math.sin(spread) * nLen);
          }
        }
        ctx.stroke();

        // Second lighter needle highlight pass (batched in one stroke!)
        if (colors.length > 1) {
          ctx.strokeStyle = colors[1];
          ctx.lineWidth = mini ? 1.05 : 1.3;
          ctx.beginPath();
          for (let i = 1; i <= steps; i += 2) {
            const t = i / steps;
            const bx = x0 + dx * t;
            const by = y0 + dy * t;
            const nLen = needleLen * (1 - t * 0.3) * (0.75 + rng() * 0.38);
            const spread = angle + (i % 4 === 1 ? 0.65 : -0.65);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(spread) * nLen, by + Math.sin(spread) * nLen);
          }
          ctx.stroke();
        }

        // Clumped soft snow resting along upper branch ridges
        if (addSnow) {
          for (let s = 0; s < 2; s++) {
            const st = 0.45 + s * 0.34;
            const sx = x0 + dx * st;
            const sy = y0 + dy * st - needleLen * 0.22;
            const sr = needleLen * (0.55 + rng() * 0.3);
            ctx.fillStyle = 'rgba(232, 245, 255, 0.72)';
            ctx.beginPath();
            ctx.ellipse(sx, sy, sr * 1.35, sr * 0.68, angle * 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.beginPath();
            ctx.ellipse(sx, sy - sr * 0.18, sr * 0.85, sr * 0.36, angle * 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };

      const tiers = mini ? 7 : 11;
      const darkPair = ['#072012', '#0d321c'];
      const midPair = snowy ? ['#144729', '#20623a'] : ['#164c29', '#256e3b'];
      const tipPair = snowy ? ['#2c764c', '#4a8e6c'] : ['#348244', '#55944b'];

      const bulbAnchors = [];
      const ornamentAnchors = [];

      for (let tier = tiers - 1; tier >= 0; tier--) {
        const tierRatio = tier / (tiers - 1);
        const yCenter = topY + treeH * (0.04 + Math.pow(tierRatio, 0.96) * 0.93);
        const halfSpan = maxHalfW * (0.14 + Math.pow(tierRatio, 0.88) * 0.92);
        const branchCount = Math.round((mini ? 5 : 6) + tierRatio * (mini ? 3 : 7));
        const nLen = (mini ? 6 : 7.8) + tierRatio * (mini ? 3.2 : 4.8);
        const dens = mini ? 4.4 : 4.0;

        for (let b = 0; b < branchCount; b++) {
          const u = branchCount === 1 ? 0 : (b / (branchCount - 1)) * 2 - 1;
          const x0 = cx + u * halfSpan * 0.12;
          const y0 = yCenter - 4;
          const x1 = cx + u * halfSpan * (0.92 + rng() * 0.14);
          const droop = (1 - Math.abs(u) * 0.2) * (9 + tierRatio * 15) + (rng() - 0.5) * 4;
          const y1 = yCenter + droop;

          paintBranchSpray(x0, y0, x1, y1, nLen * 1.05, dens + 0.8, darkPair, false);
          paintBranchSpray(x0, y0 + 2, x1 * 0.96 + cx * 0.04, y1 - 1, nLen, dens, midPair, false);

          const fx1 = cx + u * halfSpan * (0.76 + rng() * 0.16);
          const fy1 = yCenter + droop * 0.84 + 2;
          paintBranchSpray(
            cx + u * halfSpan * 0.22,
            yCenter + 1,
            fx1,
            fy1,
            nLen * 0.84,
            dens + 0.5,
            tipPair,
            snowy && (Math.abs(u) > 0.25 || rng() < 0.65)
          );

          if (tier >= 1 && rng() < (this.isMobile ? 0.55 : 0.68)) {
            const bt = 0.42 + rng() * 0.48;
            bulbAnchors.push({
              x: x0 + (fx1 - x0) * bt,
              y: y0 + (fy1 - y0) * bt + 2
            });
          }
          if (!mini && tier >= 2 && Math.abs(u) < 0.88 && rng() < 0.34) {
            const ot = 0.52 + rng() * 0.36;
            ornamentAnchors.push({
              x: x0 + (fx1 - x0) * ot,
              y: y0 + (fy1 - y0) * ot + 5,
              r: 4.8 + tierRatio * 3.2
            });
          }
        }
      }

      // Flowing crimson satin ribbon for indoor tree
      if (ribbon) {
        [0.22, 0.42, 0.62, 0.81].forEach((tr) => {
          const ry = topY + treeH * tr;
          const rw = maxHalfW * (0.18 + Math.pow(tr, 0.88) * 0.82);
          const rGrad = ctx.createLinearGradient(cx - rw, ry, cx + rw, ry + 16);
          rGrad.addColorStop(0, '#6b070e');
          rGrad.addColorStop(0.35, '#c81824');
          rGrad.addColorStop(0.6, '#ee4444');
          rGrad.addColorStop(1, '#750910');

          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
          ctx.lineWidth = 10 + tr * 5;
          ctx.beginPath();
          ctx.moveTo(cx - rw * 0.86, ry - 4);
          ctx.quadraticCurveTo(cx, ry + 24 + tr * 12, cx + rw * 0.9, ry + 8);
          ctx.stroke();

          ctx.strokeStyle = rGrad;
          ctx.lineWidth = 8 + tr * 4.5;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 212, 185, 0.4)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx - rw * 0.82, ry - 6);
          ctx.quadraticCurveTo(cx, ry + 20 + tr * 12, cx + rw * 0.84, ry + 5);
          ctx.stroke();
          ctx.restore();
        });
      }

      // Pre-assign sprite keys for zero-allocation 60fps bulb rendering
      const spriteKeys = snowy
        ? ['warm', 'gold', 'red', 'blue', 'green', 'warm']
        : ['warm', 'gold', 'warm', 'coral', 'gold'];

      const bulbs = bulbAnchors.map((pt, idx) => ({
        x: pt.x,
        y: pt.y,
        key: spriteKeys[idx % spriteKeys.length],
        phase: rng() * Math.PI * 2,
        speed: 1.5 + rng() * 2.2,
        size: (mini ? 2.6 : 3.4) + rng() * 1.4
      }));

      // Pre-paint soft warm light bounce directly onto surrounding pine needles!
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const b of bulbs) {
        const rad = b.size * 5.0;
        ctx.globalAlpha = 0.28;
        ctx.drawImage(this.bulbSprites.gold, b.x - rad, b.y - rad, rad * 2, rad * 2);
      }
      ctx.restore();

      // Glossy metallic glass ornaments
      const ornColors = [
        ['#ff9c94', '#cf1924', '#4d0408'],
        ['#fff8cc', '#e3ac34', '#634106'],
        ['#ffffff', '#b8cde0', '#405366']
      ];
      ornamentAnchors.forEach((o, idx) => {
        const pal = ornColors[idx % ornColors.length];
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.arc(o.x + 1.2, o.y + 1.8, o.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#d9a844';
        ctx.fillRect(o.x - o.r * 0.25, o.y - o.r - 2, o.r * 0.5, 3);

        const og = ctx.createRadialGradient(o.x - o.r * 0.34, o.y - o.r * 0.34, o.r * 0.1, o.x, o.y, o.r);
        og.addColorStop(0, pal[0]);
        og.addColorStop(0.45, pal[1]);
        og.addColorStop(1, pal[2]);
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(o.x - o.r * 0.32, o.y - o.r * 0.32, o.r * 0.24, o.r * 0.15, -0.6, 0, Math.PI * 2);
        ctx.fill();
      });

      const starPos = { x: cx, y: topY - (mini ? 2 : 5) };
      if (ribbon) {
        ctx.save();
        ctx.translate(cx, topY + 6);
        ctx.fillStyle = '#b81420';
        ctx.beginPath();
        ctx.moveTo(-4, 4);
        ctx.quadraticCurveTo(-16, 20, -22, 36);
        ctx.lineTo(-12, 30);
        ctx.quadraticCurveTo(-7, 16, 0, 6);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(4, 4);
        ctx.quadraticCurveTo(16, 20, 22, 36);
        ctx.lineTo(12, 30);
        ctx.quadraticCurveTo(7, 16, 0, 6);
        ctx.fill();

        const bowGrad = ctx.createLinearGradient(-26, -12, 26, 12);
        bowGrad.addColorStop(0, '#8a0c14');
        bowGrad.addColorStop(0.45, '#e02430');
        bowGrad.addColorStop(1, '#8a0c14');
        ctx.fillStyle = bowGrad;
        ctx.beginPath();
        ctx.ellipse(-14, -2, 14, 9, -0.35, 0, Math.PI * 2);
        ctx.ellipse(14, -2, 14, 9, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef3640';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Pre-paint crisp 5-point golden star body directly on the outdoor sprite!
        const rOut = mini ? 8.5 : 13.5;
        const rIn = rOut * 0.44;
        ctx.fillStyle = '#fff5be';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? rOut : rIn;
          const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
          const px = starPos.x + Math.cos(a) * r;
          const py = starPos.y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }

      // Wrapped presents under the tree
      if (giftPalette.length) {
        const count = giftPalette.length;
        const spread = maxHalfW * 1.48;
        for (let g = 0; g < count; g++) {
          const u = count === 1 ? 0 : g / (count - 1) - 0.5;
          const gw = (mini ? 18 : 28) + (g % 2) * 8;
          const gh = (mini ? 16 : 24) + ((g + 1) % 3) * 6;
          const gx = cx + u * spread - gw * 0.5;
          const gy = baseY - gh * 0.55 + Math.abs(u) * 7;
          const boxColor = giftPalette[g];
          const ribColor = boxColor === '#d8cab4' || boxColor === '#c78f28' || boxColor === '#d49a2a'
            ? '#b81620'
            : '#f2c85b';

          ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
          ctx.fillRect(gx + 2, gy + gh - 2, gw, 4);
          ctx.fillStyle = boxColor;
          ctx.fillRect(gx, gy, gw, gh);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
          ctx.fillRect(gx, gy, gw, gh * 0.24);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.fillRect(gx + gw * 0.72, gy, gw * 0.28, gh);
          ctx.fillStyle = ribColor;
          ctx.fillRect(gx + gw * 0.5 - 2.5, gy, 5, gh);
          ctx.fillRect(gx, gy + gh * 0.46 - 2, gw, 4);
        }
      }

      return { canvas: c, width, height, starPos, bulbs, hasBow: ribbon, mini };
    }

    /* Ultra-fast sprite-only 60fps light renderer (ZERO gradients or shadowBlur per frame!) */
    drawTreeWithLiveLights(ctx, sprite, destX, destY, destW, destH, nowSec, brightness = 1, mirror = false) {
      if (mirror) {
        ctx.save();
        ctx.translate(destX + destW, destY);
        ctx.scale(-1, 1);
        ctx.drawImage(sprite.canvas, 0, 0, destW, destH);
        ctx.restore();
      } else {
        ctx.drawImage(sprite.canvas, destX, destY, destW, destH);
      }

      const sx = destW / sprite.width;
      const sy = destH / sprite.height;
      const maxS = Math.max(sx, sy);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < sprite.bulbs.length; i++) {
        const b = sprite.bulbs[i];
        const bx = mirror ? destX + destW - b.x * sx : destX + b.x * sx;
        const by = destY + b.y * sy;
        const pulse = 0.55 + 0.45 * Math.sin(nowSec * b.speed + b.phase + (mirror ? 1.7 : 0));
        const rad = b.size * maxS * (2.5 + pulse * 1.15);

        ctx.globalAlpha = pulse * brightness;
        ctx.drawImage(this.bulbSprites[b.key], bx - rad, by - rad, rad * 2, rad * 2);
      }

      // Radiant Star Halo Sprite
      const stX = destX + sprite.starPos.x * sx;
      const stY = destY + sprite.starPos.y * sy;
      const stPulse = 0.84 + 0.16 * Math.sin(nowSec * 2.5 + destX);
      const starR = (sprite.mini ? 22 : 38) * maxS * stPulse;
      ctx.globalAlpha = 0.92 * brightness;
      ctx.drawImage(this.starSprite, stX - starR, stY - starR, starR * 2, starR * 2);

      ctx.restore();
    }

    resize() {
      this.isMobile = window.innerWidth < 640;
      const dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.75);

      if (this.extCanvas && this.extCtx) {
        this.extW = window.innerWidth;
        this.extH = window.innerHeight;
        this.extCanvas.width = Math.round(this.extW * dpr);
        this.extCanvas.height = Math.round(this.extH * dpr);
        this.extCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      if (this.inCanvas && this.inCtx) {
        const rect = this.inCanvas.getBoundingClientRect();
        this.inW = Math.max(160, Math.round(rect.width || 280));
        this.inH = Math.max(220, Math.round(rect.height || 380));
        this.inCanvas.width = Math.round(this.inW * dpr);
        this.inCanvas.height = Math.round(this.inH * dpr);
        this.inCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    renderExterior(nowSec) {
      if (!this.extCanvas || !this.extCtx) return;
      const vw = this.extW;
      const vh = this.extH;
      const ctx = this.extCtx;
      ctx.clearRect(0, 0, vw, vh);

      const scale = Math.max(vw / 600, vh / 900);
      const offsetX = (vw - 600 * scale) * 0.5;
      const offsetY = (vh - 900 * scale) * 0.5;

      const placeTree = (sprite, svgCenterX, svgBaseY, svgH, mirror = false) => {
        const h = svgH * scale;
        const w = h * (sprite.width / sprite.height);
        const dx = offsetX + svgCenterX * scale - w * 0.5;
        const dy = offsetY + svgBaseY * scale - h * 0.9;
        // Viewport frustum cull: skip outer trees completely when cropped off narrow phone screens!
        if (dx + w < -10 || dx > vw + 10) return;
        this.drawTreeWithLiveLights(ctx, sprite, dx, dy, w, h, nowSec, 1, mirror);
      };

      // Porch Mini Christmas Trees
      placeTree(this.porchSprite, 224, 654, 96, false);
      placeTree(this.porchSprite, 376, 654, 96, true);

      // Outer Tall Snowy Spruce Trees (automatically culled on narrow phones!)
      placeTree(this.outdoorSprite, 64, 676, 295, true);
      placeTree(this.outdoorSprite, 536, 676, 295, false);

      // HERO FOREGROUND PHONE-SAFE CHRISTMAS TREES
      placeTree(this.outdoorSprite, 152, 756, 255, false);
      placeTree(this.outdoorSprite, 448, 756, 255, true);
    }

    renderIndoor(nowSec, glowBoost = 1) {
      if (!this.inCanvas || !this.inCtx) return;
      const sprite = this.ensureIndoorSprite();
      const ctx = this.inCtx;
      ctx.clearRect(0, 0, this.inW, this.inH);

      const brightness = 0.72 + 0.28 * Math.max(0, Math.min(1, glowBoost));
      this.drawTreeWithLiveLights(ctx, sprite, 0, 0, this.inW, this.inH, nowSec, brightness, false);
    }
  }

  window.RealisticTreesRenderer = RealisticTreesRenderer;
})();
