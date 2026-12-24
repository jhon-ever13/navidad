(() => {
  'use strict';

  // Lightweight roundRect fallback for older mobile Safari / Android WebViews
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
      const r = Array.isArray(radii) ? radii[0] : (radii || 0);
      const rr = Math.min(r, w * 0.5, h * 0.5);
      this.moveTo(x + rr, y);
      this.arcTo(x + w, y, x + w, y + h, rr);
      this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr);
      this.arcTo(x, y, x + w, y, rr);
      this.closePath();
      return this;
    };
  }

  /**
   * Painterly Textured Winter Cottage & Rustic Stone Fireplace Renderer
   * Paints rich wood grain planks, textured stone/brick masonry, volumetric snow,
   * frosted glowing windows, carved double doors with pine-needle wreath,
   * and live animated hearth fire, chimney smoke & twinkling eaves lights.
   */
  class PainterlySceneRenderer {
    constructor(houseCanvas, fireplaceCanvas) {
      this.houseCanvas = houseCanvas;
      this.fireCanvas = fireplaceCanvas;
      this.houseCtx = houseCanvas ? houseCanvas.getContext('2d') : null;
      this.fireCtx = fireplaceCanvas ? fireplaceCanvas.getContext('2d') : null;

      this.isMobile = window.innerWidth < 640;
      this.houseW = window.innerWidth;
      this.houseH = window.innerHeight;
      this.fireW = 300;
      this.fireH = 240;

      // Pre-baked glow & smoke sprites (ZERO per-frame gradients or shadowBlur!)
      this.glowSprites = this.buildGlowSprites();
      this.smokeSprite = this.buildSmokeSprite();

      // Bake ONLY exterior house on startup at smart mobile-friendly scale
      this.houseCache = this.bakeExteriorHouse(600, 900);

      // Defer interior stone fireplace baking until browser idle or user scrolls inside!
      this.fireCache = null;
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1100));
      idle(() => this.ensureFireCache());

      // Animated chimney smoke particles & hearth fire sparks
      this.chimneyPuffs = [];
      for (let i = 0; i < 5; i++) {
        this.chimneyPuffs.push({ phase: i / 5, drift: (i % 2 === 0 ? 1 : -1) * (4 + i * 2) });
      }
      this.hearthSparks = [];
      for (let i = 0; i < (this.isMobile ? 8 : 12); i++) {
        this.hearthSparks.push({
          phase: i / (this.isMobile ? 8 : 12),
          xOff: (Math.sin(i * 3.7) * 0.5) * 78,
          speed: 0.45 + (i % 4) * 0.14
        });
      }

      this.resize();
    }

    ensureFireCache() {
      if (!this.fireCache) {
        this.fireCache = this.bakeStoneFireplace(380, 320);
      }
      return this.fireCache;
    }

    buildSmokeSprite() {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, 'rgba(235, 244, 255, 0.85)');
      g.addColorStop(0.55, 'rgba(218, 232, 248, 0.36)');
      g.addColorStop(1, 'rgba(210, 228, 248, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      return c;
    }

    createRng(seed) {
      let s = seed % 2147483647;
      if (s <= 0) s += 2147483646;
      return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    }

    buildGlowSprites() {
      const colors = {
        gold: '255, 226, 134',
        warm: '255, 184, 72',
        red: '255, 84, 78',
        green: '94, 232, 146',
        blue: '112, 214, 255',
        white: '255, 252, 236'
      };
      const out = {};
      Object.entries(colors).forEach(([key, rgb]) => {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
        g.addColorStop(0, `rgba(255, 255, 245, 0.98)`);
        g.addColorStop(0.24, `rgba(${rgb}, 0.8)`);
        g.addColorStop(0.6, `rgba(${rgb}, 0.24)`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
        out[key] = c;
      });
      return out;
    }

    /* Helper: painterly textured wood plank with grain lines & warm bevel */
    drawWoodPlank(ctx, x, y, w, h, baseHex, darkHex, rng) {
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, baseHex);
      g.addColorStop(0.75, darkHex);
      g.addColorStop(1, '#1a0c06');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);

      // Fine organic wood grain fibers
      ctx.strokeStyle = 'rgba(20, 8, 3, 0.26)';
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 4; i++) {
        const gy = y + 2 + rng() * (h - 4);
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(
          x + w * 0.3, gy + (rng() - 0.5) * 3,
          x + w * 0.7, gy + (rng() - 0.5) * 3,
          x + w, gy
        );
        ctx.stroke();
      }

      // Subtle warm highlight along top bevel
      ctx.fillStyle = 'rgba(255, 210, 160, 0.08)';
      ctx.fillRect(x, y, w, 1.5);
    }

    /* Helper: organic sculpted pillowy snow drift with cool underside shadow */
    drawSnowPillow(ctx, points, thickness = 14) {
      ctx.save();
      // Cool blue shadow underside
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1] + thickness * 0.35);
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const mx = (prev[0] + curr[0]) * 0.5;
        const my = (prev[1] + curr[1]) * 0.5;
        ctx.quadraticCurveTo(prev[0], prev[1] + thickness * 0.4, mx, my + thickness * 0.4);
      }
      const last = points[points.length - 1];
      ctx.lineTo(last[0], last[1] + thickness * 0.35);
      ctx.strokeStyle = 'rgba(122, 158, 194, 0.65)';
      ctx.lineWidth = thickness * 1.1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Main bright snow body
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const mx = (prev[0] + curr[0]) * 0.5;
        const my = (prev[1] + curr[1]) * 0.5;
        ctx.quadraticCurveTo(prev[0], prev[1], mx, my);
      }
      ctx.lineTo(last[0], last[1]);
      const sg = ctx.createLinearGradient(0, points[0][1] - thickness, 0, points[0][1] + thickness);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.55, '#e2f0fb');
      sg.addColorStop(1, '#a9c6e0');
      ctx.strokeStyle = sg;
      ctx.lineWidth = thickness;
      ctx.stroke();

      // Crisp moonlight top ridge highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = thickness * 0.32;
      ctx.stroke();
      ctx.restore();
    }

    /* =========================================================
       BAKE PAINTERLY WINTER COTTAGE EXTERIOR (600x900 SPACE)
       ========================================================= */
    bakeExteriorHouse(w, h) {
      const bakeScale = this.isMobile ? 1.25 : 1.75;
      const c = document.createElement('canvas');
      c.width = Math.round(w * bakeScale);
      c.height = Math.round(h * bakeScale);
      const ctx = c.getContext('2d');
      ctx.scale(bakeScale, bakeScale);
      const rng = this.createRng(771);

      // 1. Distant Twilight Alpine Snow Hills
      const hillGrad = ctx.createLinearGradient(0, 500, 0, 660);
      hillGrad.addColorStop(0, '#3a587c');
      hillGrad.addColorStop(0.5, '#253c59');
      hillGrad.addColorStop(1, '#142336');
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(0, 588);
      ctx.quadraticCurveTo(145, 512, 300, 562);
      ctx.quadraticCurveTo(455, 518, 600, 548);
      ctx.lineTo(600, 900);
      ctx.lineTo(0, 900);
      ctx.closePath();
      ctx.fill();

      // Distant misty pine silhouettes along the ridge
      ctx.fillStyle = 'rgba(16, 34, 54, 0.82)';
      [
        [48, 474, 34], [98, 496, 26], [142, 518, 20],
        [462, 512, 22], [508, 490, 28], [556, 464, 34]
      ].forEach(([px, py, pw]) => {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - pw, 590);
        ctx.lineTo(px + pw, 590);
        ctx.closePath();
        ctx.fill();
      });

      // 2. Foreground Sculpted Snow Yard with Soft Moonlit Contours
      const snowGrad = ctx.createLinearGradient(0, 600, 0, 900);
      snowGrad.addColorStop(0, '#eaf4fc');
      snowGrad.addColorStop(0.35, '#cde0f2');
      snowGrad.addColorStop(0.75, '#99b8d4');
      snowGrad.addColorStop(1, '#6887a6');
      ctx.fillStyle = snowGrad;
      ctx.beginPath();
      ctx.moveTo(0, 622);
      ctx.quadraticCurveTo(160, 594, 300, 616);
      ctx.quadraticCurveTo(450, 596, 600, 608);
      ctx.lineTo(600, 900);
      ctx.lineTo(0, 900);
      ctx.closePath();
      ctx.fill();

      // Subtle sculpted snow contour shading
      ctx.fillStyle = 'rgba(98, 134, 170, 0.22)';
      ctx.beginPath();
      ctx.ellipse(125, 765, 120, 28, -0.08, 0, Math.PI * 2);
      ctx.ellipse(475, 772, 125, 30, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // 3. Textured Cobblestone Pathway Leading Straight to Porch
      const pathGrad = ctx.createLinearGradient(0, 642, 0, 900);
      pathGrad.addColorStop(0, '#6e8196');
      pathGrad.addColorStop(1, '#394b60');
      ctx.fillStyle = pathGrad;
      ctx.beginPath();
      ctx.moveTo(260, 644);
      ctx.lineTo(340, 644);
      ctx.lineTo(424, 900);
      ctx.lineTo(176, 900);
      ctx.closePath();
      ctx.fill();

      // Individually painted perspective flagstones with snow-packed edges
      const rows = 9;
      for (let r = 0; r < rows; r++) {
        const t = r / (rows - 1);
        const y = 656 + Math.pow(t, 1.32) * 232;
        const halfW = 36 + Math.pow(t, 1.28) * 78;
        const stoneH = 7 + t * 14;
        const cols = r < 3 ? 2 : 3;
        for (let col = 0; col < cols; col++) {
          const u = (col + 0.5) / cols - 0.5;
          const sx = 300 + u * halfW * 1.55 + (rng() - 0.5) * 6;
          const sw = (halfW * 1.4) / cols - 5;
          const shade = 132 + Math.floor(rng() * 34);
          ctx.fillStyle = `rgba(${shade}, ${shade + 14}, ${shade + 28}, 0.72)`;
          ctx.beginPath();
          ctx.ellipse(sx, y, sw * 0.5, stoneH * 0.5, (rng() - 0.5) * 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(232, 245, 255, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // Warm golden light spilling onto snow from windows & porch
      const drawLightSpill = (lx, ly, rx, ry, alpha) => {
        const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, rx);
        lg.addColorStop(0, `rgba(255, 214, 120, ${alpha})`);
        lg.addColorStop(0.55, `rgba(255, 162, 54, ${(alpha * 0.42).toFixed(2)})`);
        lg.addColorStop(1, 'rgba(255, 130, 20, 0)');
        ctx.save();
        ctx.translate(lx, ly);
        ctx.scale(1, ry / rx);
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawLightSpill(176, 654, 78, 22, 0.48);
      drawLightSpill(424, 654, 78, 22, 0.48);
      drawLightSpill(300, 652, 118, 32, 0.68);

      // 4. TEXTURED STONE CHIMNEY
      ctx.fillStyle = '#3c1f18';
      ctx.fillRect(408, 294, 46, 110);
      for (let cy = 296; cy < 398; cy += 12) {
        const offset = ((cy / 12) % 2) * 10;
        for (let cx = 408; cx < 452; cx += 18) {
          const bw = Math.min(16, 453 - (cx + offset * 0.5));
          if (bw < 5) continue;
          const rVal = 84 + Math.floor(rng() * 34);
          ctx.fillStyle = `rgb(${rVal}, ${Math.floor(rVal * 0.52)}, ${Math.floor(rVal * 0.42)})`;
          ctx.fillRect(cx + (offset * 0.35), cy, bw, 9.5);
        }
      }
      ctx.fillStyle = '#5c3024';
      ctx.fillRect(402, 287, 58, 12);
      this.drawSnowPillow(ctx, [[404, 286], [431, 281], [458, 286]], 9);

      // 5. MAIN TIMBER-PLANK COTTAGE WALL + RIVER-STONE FOUNDATION
      const wallX = 114;
      const wallW = 372;
      const wallY = 420;
      const wallH = 224;

      // Soft ambient shadow behind house on snow
      ctx.fillStyle = 'rgba(12, 22, 38, 0.48)';
      ctx.fillRect(wallX - 6, wallY + wallH - 4, wallW + 12, 14);

      // Individually textured cedar clapboard planks
      const plankH = 16;
      for (let py = wallY; py < wallY + wallH - 26; py += plankH) {
        const tone = rng() > 0.5 ? '#663c24' : '#5b331e';
        const dark = rng() > 0.5 ? '#462514' : '#3d1f10';
        this.drawWoodPlank(ctx, wallX, py, wallW, plankH, tone, dark, rng);
      }

      // Rustic river-stone masonry foundation along bottom of walls
      ctx.fillStyle = '#2a2c32';
      ctx.fillRect(wallX, wallY + wallH - 28, wallW, 28);
      for (let sy = wallY + wallH - 26; sy < wallY + wallH - 2; sy += 12) {
        for (let sx = wallX + 3; sx < wallX + wallW - 14; sx += 22) {
          const sw = 16 + rng() * 6;
          const sh = 9 + rng() * 2;
          const gVal = 72 + Math.floor(rng() * 38);
          ctx.fillStyle = `rgb(${gVal + 6}, ${gVal + 4}, ${gVal})`;
          ctx.beginPath();
          ctx.roundRect(sx + (rng() - 0.5) * 3, sy, sw, sh, 3);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 232, 200, 0.14)';
          ctx.fillRect(sx + 2, sy + 1, sw - 4, 2);
        }
      }

      // Corner vertical dark-oak timber beams
      this.drawWoodPlank(ctx, wallX - 2, wallY, 14, wallH, '#3a1e10', '#241108', rng);
      this.drawWoodPlank(ctx, wallX + wallW - 12, wallY, 14, wallH, '#3a1e10', '#241108', rng);

      // 6. GABLE ATTIC WITH TEXTURED WOOD & ROUND GLOWING WINDOW
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(94, 424);
      ctx.lineTo(300, 272);
      ctx.lineTo(506, 424);
      ctx.closePath();
      ctx.clip();
      for (let py = 272; py < 426; py += 14) {
        this.drawWoodPlank(ctx, 94, py, 412, 14, '#522e1b', '#381d0f', rng);
      }
      ctx.restore();

      // Round Attic Window
      const atticG = ctx.createRadialGradient(300, 370, 3, 300, 368, 30);
      atticG.addColorStop(0, '#fffbe0');
      atticG.addColorStop(0.45, '#ffc454');
      atticG.addColorStop(1, '#c86512');
      ctx.fillStyle = atticG;
      ctx.beginPath();
      ctx.arc(300, 368, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#29140b';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(300, 339);
      ctx.lineTo(300, 397);
      ctx.moveTo(271, 368);
      ctx.lineTo(329, 368);
      ctx.stroke();

      // 7. DEEP OVERHANG ROOF + VOLUMETRIC PILLOWY SNOW + CRYSTAL ICICLES
      ctx.fillStyle = '#241109';
      ctx.beginPath();
      ctx.moveTo(72, 434);
      ctx.lineTo(300, 258);
      ctx.lineTo(528, 434);
      ctx.lineTo(500, 446);
      ctx.lineTo(300, 294);
      ctx.lineTo(100, 446);
      ctx.closePath();
      ctx.fill();

      // Thick sculpted volumetric snow blanket across roof eaves
      this.drawSnowPillow(
        ctx,
        [[68, 424], [130, 376], [214, 312], [300, 248], [386, 312], [470, 376], [532, 424]],
        24
      );

      // Glistening translucent crystal icicles along the snowy eaves
      [
        [98, 432, 22], [116, 418, 15], [142, 398, 24], [176, 372, 16],
        [204, 352, 20], [396, 352, 21], [426, 374, 15], [456, 398, 24],
        [482, 418, 16], [500, 432, 22]
      ].forEach(([ix, iy, il]) => {
        const ig = ctx.createLinearGradient(ix, iy, ix, iy + il);
        ig.addColorStop(0, 'rgba(244, 252, 255, 0.92)');
        ig.addColorStop(0.65, 'rgba(180, 224, 250, 0.72)');
        ig.addColorStop(1, 'rgba(255, 255, 255, 0.25)');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.moveTo(ix - 3.2, iy);
        ctx.lineTo(ix + 3.2, iy);
        ctx.lineTo(ix, iy + il);
        ctx.closePath();
        ctx.fill();
      });

      // 8. WARM GLOWING FROSTED WINDOWS (LEFT & RIGHT)
      const drawGlowingWindow = (wx, wy, hasTreeHint) => {
        // Outer recessed timber shutter frame
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(wx - 10, wy - 6, 90, 98);
        ctx.fillStyle = '#2a140a';
        ctx.fillRect(wx - 8, wy - 8, 84, 94);

        const wg = ctx.createRadialGradient(wx + 34, wy + 44, 4, wx + 34, wy + 42, 54);
        wg.addColorStop(0, '#fffce0');
        wg.addColorStop(0.42, '#ffc354');
        wg.addColorStop(0.82, '#d4741c');
        wg.addColorStop(1, '#9c430c');
        ctx.fillStyle = wg;
        ctx.fillRect(wx, wy, 68, 78);

        // Warm interior curtain drapes & cozy silhouette
        ctx.fillStyle = 'rgba(128, 22, 20, 0.42)';
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 18, wy);
        ctx.quadraticCurveTo(wx + 10, wy + 42, wx + 4, wy + 78);
        ctx.lineTo(wx, wy + 78);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(wx + 68, wy);
        ctx.lineTo(wx + 50, wy);
        ctx.quadraticCurveTo(wx + 58, wy + 42, wx + 64, wy + 78);
        ctx.lineTo(wx + 68, wy + 78);
        ctx.closePath();
        ctx.fill();

        if (hasTreeHint) {
          ctx.fillStyle = 'rgba(34, 62, 24, 0.42)';
          ctx.beginPath();
          ctx.moveTo(wx + 34, wy + 18);
          ctx.lineTo(wx + 16, wy + 76);
          ctx.lineTo(wx + 52, wy + 76);
          ctx.closePath();
          ctx.fill();
        }

        // Frosty snow corners on window glass
        ctx.fillStyle = 'rgba(235, 246, 255, 0.45)';
        ctx.fillRect(wx + 2, wy + 72, 28, 5);
        ctx.fillRect(wx + 38, wy + 72, 28, 5);

        // Mullion wood crossbars
        ctx.fillStyle = '#2a140a';
        ctx.fillRect(wx + 32, wy, 4, 78);
        ctx.fillRect(wx, wy + 37, 68, 4);

        // Thick pillowy snow sill
        this.drawSnowPillow(ctx, [[wx - 10, wy + 82], [wx + 34, wy + 79], [wx + 78, wy + 82]], 10);
      };

      drawGlowingWindow(142, 474, true);
      drawGlowingWindow(390, 474, false);

      // 9. CARVED WOODEN PORCH, EVERGREEN GARLAND & DOUBLE FRONT DOORS
      ctx.fillStyle = '#1f0f08';
      ctx.fillRect(232, 454, 136, 190);
      // Porch columns
      this.drawWoodPlank(ctx, 232, 458, 12, 184, '#4c2a18', '#2a150b', rng);
      this.drawWoodPlank(ctx, 356, 458, 12, 184, '#4c2a18', '#2a150b', rng);

      // Porch gable pediment & snow cap
      ctx.fillStyle = '#3b1e11';
      ctx.beginPath();
      ctx.moveTo(220, 462);
      ctx.lineTo(300, 422);
      ctx.lineTo(380, 462);
      ctx.closePath();
      ctx.fill();
      this.drawSnowPillow(ctx, [[216, 458], [300, 417], [384, 458]], 11);

      // Carved Mahogany Double Front Doors
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(256, 492, 88, 150, [44, 44, 0, 0]);
      ctx.clip();
      for (let dy = 492; dy < 644; dy += 12) {
        this.drawWoodPlank(ctx, 256, dy, 88, 12, '#6d251a', '#4d160f', rng);
      }
      ctx.restore();

      ctx.strokeStyle = '#261008';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(256, 492, 88, 150, [44, 44, 0, 0]);
      ctx.stroke();

      // Door center seam & carved panel reliefs
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(300, 492);
      ctx.lineTo(300, 642);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(34, 10, 6, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(264, 578, 28, 52);
      ctx.strokeRect(308, 578, 28, 52);

      // Lush Needle-Painted Pine Wreath on Door
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2;
        const wx = 300 + Math.cos(a) * 20;
        const wy = 548 + Math.sin(a) * 20;
        ctx.strokeStyle = i % 2 === 0 ? '#1c5a30' : '#2d7a44';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.cos(a + 0.5) * 7, wy + Math.sin(a + 0.5) * 7);
        ctx.stroke();
      }
      // Red velvet wreath bow & berries
      ctx.fillStyle = '#db1e2a';
      ctx.beginPath();
      ctx.arc(300, 528, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#db1e2a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(295, 533);
      ctx.lineTo(290, 545);
      ctx.moveTo(305, 533);
      ctx.lineTo(310, 545);
      ctx.stroke();

      // Brass door handles
      ctx.fillStyle = '#f5cb5c';
      ctx.beginPath();
      ctx.arc(291, 586, 3.6, 0, Math.PI * 2);
      ctx.arc(309, 586, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Lush Porch Pine Garland Swag
      for (let i = 0; i <= 38; i++) {
        const t = i / 38;
        const gx = 236 + t * 128;
        const gy = 466 + Math.sin(t * Math.PI) * 18;
        ctx.strokeStyle = i % 2 === 0 ? '#164626' : '#276b3c';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + (rng() - 0.5) * 9, gy + 5 + rng() * 6);
        ctx.stroke();
      }

      // Two Textured Snow-Dusted Wooden Porch Steps (matches 3D characters' 2-step climb!)
      this.drawWoodPlank(ctx, 240, 640, 120, 10, '#5a3420', '#3a2012', rng);
      this.drawWoodPlank(ctx, 232, 650, 136, 11, '#4d2b19', '#2e180d', rng);
      ctx.fillStyle = 'rgba(232, 244, 255, 0.55)';
      ctx.fillRect(240, 640, 22, 3);
      ctx.fillRect(338, 640, 22, 3);
      ctx.fillRect(232, 650, 26, 3);
      ctx.fillRect(342, 650, 26, 3);

      // 10. Wrought-Iron Porch & Garden Path Lantern Frames
      const drawLanternFixture = (lx, ly, hasPost) => {
        if (hasPost) {
          ctx.fillStyle = '#1b1410';
          ctx.fillRect(lx - 2.5, ly + 8, 5, 58);
          ctx.fillRect(lx - 8, ly + 62, 16, 5);
        }
        ctx.fillStyle = '#1f1510';
        ctx.beginPath();
        ctx.moveTo(lx - 9, ly - 8);
        ctx.lineTo(lx, ly - 15);
        ctx.lineTo(lx + 9, ly - 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff1b0';
        ctx.fillRect(lx - 5.5, ly - 8, 11, 16);
        ctx.strokeStyle = '#22150e';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(lx - 5.5, ly - 8, 11, 16);
      };

      drawLanternFixture(242, 524, false);
      drawLanternFixture(358, 524, false);
      drawLanternFixture(210, 730, true);
      drawLanternFixture(390, 730, true);

      // Exact roofline & porch fairy light coordinates for 60fps live glow
      const lights = [
        { x: 102, y: 434, col: 'gold' }, { x: 136, y: 408, col: 'red' },
        { x: 170, y: 382, col: 'green' }, { x: 204, y: 356, col: 'gold' },
        { x: 238, y: 330, col: 'red' }, { x: 272, y: 304, col: 'blue' },
        { x: 300, y: 284, col: 'white' }, { x: 328, y: 304, col: 'red' },
        { x: 362, y: 330, col: 'green' }, { x: 396, y: 356, col: 'gold' },
        { x: 430, y: 382, col: 'blue' }, { x: 464, y: 408, col: 'red' },
        { x: 498, y: 434, col: 'gold' },
        // Porch garland lights
        { x: 254, y: 474, col: 'gold' }, { x: 278, y: 480, col: 'red' },
        { x: 300, y: 483, col: 'white' }, { x: 322, y: 480, col: 'red' },
        { x: 346, y: 474, col: 'gold' }
      ];

      const lanterns = [
        { x: 242, y: 524, r: 34 },
        { x: 358, y: 524, r: 34 },
        { x: 210, y: 730, r: 44 },
        { x: 390, y: 730, r: 44 }
      ];

      return { canvas: c, lights, lanterns };
    }

    /* =========================================================
       BAKE PAINTERLY RUSTIC STONE & WOOD FIREPLACE (380x320)
       ========================================================= */
    bakeStoneFireplace(w, h) {
      const bakeScale = this.isMobile ? 1.3 : 1.75;
      const c = document.createElement('canvas');
      c.width = Math.round(w * bakeScale);
      c.height = Math.round(h * bakeScale);
      const ctx = c.getContext('2d');
      ctx.scale(bakeScale, bakeScale);
      const rng = this.createRng(919);

      // 1. Dark Mortar Masonry Body
      ctx.fillStyle = '#24120c';
      ctx.beginPath();
      ctx.roundRect(34, 52, 312, 268, 5);
      ctx.fill();

      // 2. Individually Shaded Rustic Fireplace Stones / Bricks
      const rows = 13;
      const rowH = 264 / rows;
      for (let r = 0; r < rows; r++) {
        const y = 55 + r * rowH;
        const stagger = (r % 2) * 18;
        for (let x = 36 - stagger; x < 342; x += 36) {
          const sx = Math.max(37, x);
          const ex = Math.min(343, x + 33);
          const sw = ex - sx;
          if (sw < 10) continue;

          // Warm hearth stone palette (slightly warmer near firebox center!)
          const distCenter = Math.abs((sx + sw * 0.5) - 190) / 160;
          const rCol = Math.floor(104 - distCenter * 24 + (rng() - 0.5) * 26);
          const gCol = Math.floor(54 - distCenter * 14 + (rng() - 0.5) * 16);
          const bCol = Math.floor(40 - distCenter * 10 + (rng() - 0.5) * 12);

          const sg = ctx.createLinearGradient(sx, y, sx, y + rowH - 3);
          sg.addColorStop(0, `rgb(${rCol + 14}, ${gCol + 10}, ${bCol + 6})`);
          sg.addColorStop(1, `rgb(${Math.max(18, rCol - 18)}, ${Math.max(10, gCol - 14)}, ${Math.max(8, bCol - 10)})`);
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.roundRect(sx, y, sw, rowH - 3, 2.5);
          ctx.fill();

          // Subtle top bevel & stone texture flecks
          ctx.fillStyle = 'rgba(255, 205, 150, 0.12)';
          ctx.fillRect(sx + 2, y + 1, sw - 4, 1.5);
        }
      }

      // 3. Arched Firebox Opening with Soot Rim & Deep Glowing Hearth
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(96, 314);
      ctx.lineTo(96, 178);
      ctx.quadraticCurveTo(190, 134, 284, 178);
      ctx.lineTo(284, 314);
      ctx.closePath();
      const hearthBg = ctx.createRadialGradient(190, 275, 14, 190, 245, 118);
      hearthBg.addColorStop(0, '#ffae38');
      hearthBg.addColorStop(0.45, '#8c2408');
      hearthBg.addColorStop(0.85, '#240b05');
      hearthBg.addColorStop(1, '#100503');
      ctx.fillStyle = hearthBg;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#1b0c07';
      ctx.stroke();
      ctx.restore();

      // Charred Burning Firewood Logs with Glowing Orange Ember Cracks
      const drawLog = (lx, ly, lw, lh, rot) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        const lg = ctx.createLinearGradient(0, -lh * 0.5, 0, lh * 0.5);
        lg.addColorStop(0, '#5a2b14');
        lg.addColorStop(0.6, '#2e1308');
        lg.addColorStop(1, '#ff7314');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.roundRect(-lw * 0.5, -lh * 0.5, lw, lh, 7);
        ctx.fill();
        // Glowing ember crack lines
        ctx.strokeStyle = 'rgba(255, 174, 48, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-lw * 0.25, 2);
        ctx.lineTo(lw * 0.2, 4);
        ctx.stroke();
        ctx.restore();
      };
      drawLog(186, 290, 116, 17, -0.09);
      drawLog(194, 294, 108, 16, 0.11);

      // 4. Hand-Carved Walnut Wood Mantel Shelf
      this.drawWoodPlank(ctx, 14, 42, 352, 24, '#6d3e22', '#351b0d', rng);
      ctx.fillStyle = 'rgba(255, 220, 168, 0.26)';
      ctx.fillRect(14, 42, 352, 2.5);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(20, 66, 340, 6);

      // 5. Realistic Pine-Needle Garland Draped Along Mantel Shelf
      for (let i = 0; i <= 76; i++) {
        const t = i / 76;
        const gx = 24 + t * 332;
        const gy = 63 + Math.sin(t * Math.PI * 2) * 5;
        ctx.strokeStyle = i % 3 === 0 ? '#11381d' : i % 3 === 1 ? '#1e5a31' : '#2e7542';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + (rng() - 0.5) * 12, gy + 6 + rng() * 8);
        ctx.stroke();
      }
      // Red holly berries tucked in mantel garland
      [58, 128, 190, 252, 322].forEach((bx) => {
        ctx.fillStyle = '#cf1b26';
        ctx.beginPath();
        ctx.arc(bx, 68, 3.2, 0, Math.PI * 2);
        ctx.arc(bx + 5, 70, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // 6. Vintage Ornate Brass Midnight Clock on Mantel
      ctx.save();
      ctx.translate(190, 22);
      ctx.fillStyle = '#331c0e';
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e6b852';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.fillStyle = '#f8ecd4';
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
      ctx.fill();
      // Clock ticks
      ctx.fillStyle = '#3a1f10';
      for (let h = 0; h < 12; h++) {
        const a = (h / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 11.5, Math.sin(a) * 11.5, h % 3 === 0 ? 1.2 : 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Mantel Wax Pillar Candles + Golden New Year Champagne Flutes
      [58, 322].forEach((cx) => {
        ctx.fillStyle = '#f2e5c6';
        ctx.fillRect(cx - 7, 18, 14, 24);
        ctx.fillStyle = '#d9c298';
        ctx.fillRect(cx + 2, 18, 5, 24);
      });

      // Pair of Golden Champagne Flutes right of Clock
      [246, 260].forEach((fx) => {
        ctx.strokeStyle = '#f8e4a8';
        ctx.lineWidth = 1.2;
        ctx.fillStyle = 'rgba(255, 226, 134, 0.62)';
        ctx.beginPath();
        ctx.moveTo(fx - 4, 16);
        ctx.lineTo(fx + 4, 16);
        ctx.lineTo(fx + 2.5, 28);
        ctx.quadraticCurveTo(fx, 31, fx - 2.5, 28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(fx, 30);
        ctx.lineTo(fx, 41);
        ctx.moveTo(fx - 4, 41);
        ctx.lineTo(fx + 4, 41);
        ctx.stroke();
      });

      // 7. Three Plush Textured Knit Christmas Stockings
      const drawStocking = (sx, sy, bodyCol, darkCol) => {
        ctx.save();
        ctx.translate(sx, sy);
        // Drop shadow on bricks
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.roundRect(4, 3, 28, 50, 8);
        ctx.fill();

        // Stocking body
        const sg = ctx.createLinearGradient(0, 0, 32, 0);
        sg.addColorStop(0, bodyCol);
        sg.addColorStop(1, darkCol);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(4, 4);
        ctx.lineTo(28, 4);
        ctx.lineTo(28, 44);
        ctx.quadraticCurveTo(28, 54, 40, 62);
        ctx.quadraticCurveTo(44, 72, 24, 74);
        ctx.quadraticCurveTo(6, 74, 4, 54);
        ctx.closePath();
        ctx.fill();

        // Subtle knit diamond stitch accent
        ctx.fillStyle = 'rgba(255, 228, 152, 0.75)';
        ctx.beginPath();
        ctx.arc(16, 30, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Fluffy white sherpa cuff
        ctx.fillStyle = '#faf0dc';
        ctx.beginPath();
        ctx.roundRect(1, 0, 30, 12, 4);
        ctx.fill();
        ctx.restore();
      };

      drawStocking(82, 67, '#c21822', '#780b12');
      drawStocking(174, 67, '#1f6438', '#0f3a1f');
      drawStocking(266, 67, '#a81422', '#640812');

      return { canvas: c, w, h };
    }

    resize() {
      this.isMobile = window.innerWidth < 640;
      const dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.75);

      if (this.houseCanvas && this.houseCtx) {
        this.houseW = window.innerWidth;
        this.houseH = window.innerHeight;
        this.houseCanvas.width = Math.round(this.houseW * dpr);
        this.houseCanvas.height = Math.round(this.houseH * dpr);
        this.houseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      if (this.fireCanvas && this.fireCtx) {
        const rect = this.fireCanvas.getBoundingClientRect();
        this.fireW = Math.max(180, Math.round(rect.width || 300));
        this.fireH = Math.max(150, Math.round(rect.height || 240));
        this.fireCanvas.width = Math.round(this.fireW * dpr);
        this.fireCanvas.height = Math.round(this.fireH * dpr);
        this.fireCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    /* Render painterly winter cottage + live twinkling lights, glowing lanterns & rising smoke */
    renderExterior(nowSec) {
      if (!this.houseCanvas || !this.houseCtx) return;
      const vw = this.houseW;
      const vh = this.houseH;
      const ctx = this.houseCtx;
      ctx.clearRect(0, 0, vw, vh);

      const scale = Math.max(vw / 600, vh / 900);
      const ox = (vw - 600 * scale) * 0.5;
      const oy = (vh - 900 * scale) * 0.5;

      // 1. Pre-baked sprite chimney smoke (ZERO gradients per frame!)
      for (const puff of this.chimneyPuffs) {
        const t = (nowSec * 0.22 + puff.phase) % 1;
        const px = ox + (431 + Math.sin(t * 4) * 8 + t * puff.drift) * scale;
        const py = oy + (280 - t * 92) * scale;
        const r = (10 + t * 22) * scale;
        ctx.globalAlpha = Math.sin(t * Math.PI) * 0.36;
        ctx.drawImage(this.smokeSprite, px - r, py - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;

      // 2. Draw cached painterly timber & stone cottage
      ctx.drawImage(this.houseCache.canvas, ox, oy, 600 * scale, 900 * scale);

      // 3. Live twinkling roofline & porch fairy lights + warm lantern halos
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      this.houseCache.lanterns.forEach((l, idx) => {
        const pulse = 0.92 + 0.08 * Math.sin(nowSec * 6.5 + idx * 1.7);
        const r = l.r * scale * pulse;
        const lx = ox + l.x * scale;
        const ly = oy + l.y * scale;
        ctx.globalAlpha = 0.85;
        ctx.drawImage(this.glowSprites.warm, lx - r, ly - r, r * 2, r * 2);
      });

      this.houseCache.lights.forEach((lt, idx) => {
        const pulse = 0.58 + 0.42 * Math.sin(nowSec * (2.4 + (idx % 3) * 0.6) + idx * 0.9);
        const r = (12 + pulse * 5) * scale;
        const lx = ox + lt.x * scale;
        const ly = oy + lt.y * scale;
        ctx.globalAlpha = pulse;
        const sprite = this.glowSprites[lt.col] || this.glowSprites.gold;
        ctx.drawImage(sprite, lx - r, ly - r, r * 2, r * 2);
      });

      ctx.restore();
    }

    /* Render painterly stone fireplace + live dancing flames, embers, mantel candles & ticking clock */
    renderFireplace(nowSec) {
      if (!this.fireCanvas || !this.fireCtx) return;
      const fireCache = this.ensureFireCache();
      const fw = this.fireW;
      const fh = this.fireH;
      const ctx = this.fireCtx;
      ctx.clearRect(0, 0, fw, fh);

      ctx.drawImage(fireCache.canvas, 0, 0, fw, fh);

      const sx = fw / fireCache.w;
      const sy = fh / fireCache.h;

      // 2. Live ticking hands on the vintage midnight clock
      ctx.save();
      ctx.translate(190 * sx, 22 * sy);
      ctx.strokeStyle = '#2b160a';
      ctx.lineWidth = Math.max(1.2, 1.8 * sx);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -9 * sy); // Hour hand near 12
      ctx.stroke();

      const secAngle = -Math.PI * 0.5 + ((nowSec % 60) / 60) * Math.PI * 2;
      ctx.strokeStyle = '#b51822';
      ctx.lineWidth = Math.max(1, 1.3 * sx);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(secAngle) * 10 * sx, Math.sin(secAngle) * 10 * sy);
      ctx.stroke();
      ctx.restore();

      // 3. Mantel mini candle flames + warm halos
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [58, 322].forEach((cx, i) => {
        const fl = 0.88 + 0.12 * Math.sin(nowSec * 12 + i * 2);
        const gx = cx * sx;
        const gy = 12 * sy;
        const r = 18 * sx * fl;
        ctx.globalAlpha = 0.85;
        ctx.drawImage(this.glowSprites.gold, gx - r, gy - r, r * 2, r * 2);
      });

      // 4. Live Flickering Hearth Fire & Rising Embers inside Firebox
      const flames = [
        { x: 156, h: 66, w: 22, speed: 7.5, col: 'rgba(255, 112, 20, 0.86)' },
        { x: 190, h: 86, w: 28, speed: 6.4, col: 'rgba(255, 178, 42, 0.92)' },
        { x: 222, h: 62, w: 20, speed: 8.2, col: 'rgba(255, 104, 18, 0.85)' },
        { x: 190, h: 52, w: 16, speed: 9.8, col: 'rgba(255, 246, 184, 0.95)' }
      ];

      flames.forEach((f, idx) => {
        const sway = Math.sin(nowSec * f.speed + idx * 1.4) * 7;
        const stretch = 0.88 + 0.18 * Math.sin(nowSec * (f.speed * 1.3) + idx);
        const bx = f.x * sx;
        const by = 286 * sy;
        const fhPx = f.h * stretch * sy;
        const fwPx = f.w * sx;

        ctx.fillStyle = f.col;
        ctx.beginPath();
        ctx.moveTo(bx - fwPx * 0.7, by);
        ctx.quadraticCurveTo(bx - fwPx, by - fhPx * 0.55, bx + sway * sx, by - fhPx);
        ctx.quadraticCurveTo(bx + fwPx, by - fhPx * 0.55, bx + fwPx * 0.7, by);
        ctx.closePath();
        ctx.fill();
      });

      // Warm hearth ambient glow sprite
      const hearthPulse = 0.88 + 0.12 * Math.sin(nowSec * 10.5);
      ctx.globalAlpha = 0.55 * hearthPulse;
      ctx.drawImage(this.glowSprites.warm, 110 * sx, 170 * sy, 160 * sx, 140 * sy);

      // Tiny glowing embers floating upward inside the fireplace
      for (const sp of this.hearthSparks) {
        const t = (nowSec * sp.speed + sp.phase) % 1;
        const ex = (190 + sp.xOff + Math.sin(t * 7 + sp.phase * 10) * 10) * sx;
        const ey = (284 - t * 106) * sy;
        const a = Math.sin(t * Math.PI);
        ctx.globalAlpha = a * 0.9;
        ctx.fillStyle = '#ffe596';
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(1, 2 * sx * (1 - t * 0.4)), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  window.PainterlySceneRenderer = PainterlySceneRenderer;
})();
