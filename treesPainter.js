(() => {
  'use strict';

  /**
   * Realistic Pine-Needle Christmas Trees & Live Glowing Lights Renderer
   * Procedurally paints dense evergreen spruce boughs with thousands of fine
   * pine needles, interior depth shadows, snow-dusted branch clusters, warm
   * light bounce on foliage, glossy glass baubles, wrapped gifts, and animates
   * 60fps twinkling fairy lights + golden star lens flares.
   */
  class RealisticTreesRenderer {
    constructor(exteriorCanvas, indoorCanvas) {
      this.extCanvas = exteriorCanvas;
      this.inCanvas = indoorCanvas;
      this.extCtx = exteriorCanvas ? exteriorCanvas.getContext('2d') : null;
      this.inCtx = indoorCanvas ? indoorCanvas.getContext('2d') : null;

      // Cached high-DPI tree sprites + exact bulb coordinates
      this.outdoorSpriteA = this.bakeTreeSprite({
        width: 360,
        height: 470,
        snowy: true,
        seed: 101,
        ribbon: false,
        giftPalette: ['#b81822', '#1d4478', '#d49a2a']
      });
      this.outdoorSpriteB = this.bakeTreeSprite({
        width: 360,
        height: 470,
        snowy: true,
        seed: 207,
        ribbon: false,
        giftPalette: ['#cf9226', '#a81420', '#1d5632']
      });
      this.porchSprite = this.bakeTreeSprite({
        width: 220,
        height: 300,
        snowy: true,
        seed: 319,
        ribbon: false,
        mini: true,
        giftPalette: []
      });
      this.indoorSprite = this.bakeTreeSprite({
        width: 440,
        height: 560,
        snowy: false,
        seed: 411,
        ribbon: true,
        giftPalette: ['#1e3c68', '#d8cab4', '#9e141c', '#1e5430', '#a8161f', '#c78f28']
      });

      this.resize();
    }

    /* Deterministic seeded PRNG so trees stay consistent across resizes */
    createRng(seed) {
      let s = seed % 2147483647;
      if (s <= 0) s += 2147483646;
      return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    }

    /**
     * Paints a photorealistic pine Christmas tree once onto an offscreen canvas
     * and returns { canvas, width, height, starPos, bulbs }
     */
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

      // 1. Soft grounded contact shadow beneath the tree
      const shadowGrad = ctx.createRadialGradient(cx, baseY + 10, 8, cx, baseY + 10, maxHalfW * 1.05);
      shadowGrad.addColorStop(0, snowy ? 'rgba(10, 22, 42, 0.58)' : 'rgba(0, 0, 0, 0.72)');
      shadowGrad.addColorStop(0.6, snowy ? 'rgba(14, 28, 52, 0.28)' : 'rgba(0, 0, 0, 0.35)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 10, maxHalfW * 1.05, height * 0.048, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Textured woody trunk at base
      const trunkW = width * 0.085;
      const trunkGrad = ctx.createLinearGradient(cx - trunkW * 0.5, 0, cx + trunkW * 0.5, 0);
      trunkGrad.addColorStop(0, '#1e1008');
      trunkGrad.addColorStop(0.45, '#4c2c1a');
      trunkGrad.addColorStop(1, '#1a0d06');
      ctx.fillStyle = trunkGrad;
      ctx.fillRect(cx - trunkW * 0.5, baseY - treeH * 0.12, trunkW, treeH * 0.15);

      // 3. Dense dark interior evergreen core (eliminates gaps between needles)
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

      // Helper to paint an organic spruce branch spray full of individual needles
      const paintBranchSpray = (x0, y0, x1, y1, needleLen, density, colors, addSnow) => {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const steps = Math.max(5, Math.floor(dist / density));

        // Woody twig spine
        ctx.strokeStyle = 'rgba(20, 32, 18, 0.75)';
        ctx.lineWidth = Math.max(1.2, needleLen * 0.18);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        // Fine pine needles fanning along both sides of the branch
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const bx = x0 + dx * t;
          const by = y0 + dy * t;
          const taper = 1 - t * 0.35;
          const nLen = needleLen * taper * (0.78 + rng() * 0.45);

          for (let side = -1; side <= 1; side += 2) {
            const spread = angle + side * (0.55 + rng() * 0.55);
            const nx = bx + Math.cos(spread) * nLen;
            const ny = by + Math.sin(spread) * nLen;
            ctx.strokeStyle = colors[Math.floor(rng() * colors.length)];
            ctx.lineWidth = mini ? 1.15 : 1.45;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(nx, ny);
            ctx.stroke();
          }
        }

        // Natural soft snow dusting perched on the upper outer edge of snowy branches
        if (addSnow) {
          const snowStart = 0.38 + rng() * 0.18;
          for (let s = 0; s < 3; s++) {
            const st = snowStart + s * 0.22;
            if (st > 0.96) break;
            const sx = x0 + dx * st;
            const sy = y0 + dy * st - needleLen * 0.24;
            const sr = needleLen * (0.48 + rng() * 0.34);
            const sg = ctx.createRadialGradient(sx, sy - sr * 0.25, 0.5, sx, sy, sr * 1.45);
            sg.addColorStop(0, 'rgba(248, 253, 255, 0.88)');
            sg.addColorStop(0.55, 'rgba(206, 228, 246, 0.62)');
            sg.addColorStop(1, 'rgba(150, 185, 215, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.ellipse(sx, sy, sr * 1.35, sr * 0.72, angle * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };

      // 4. Build 13 Overlapping Volumetric Tiers of Pine Branches (bottom -> top)
      const tiers = mini ? 8 : 13;
      const darkNeedles = ['#061d10', '#0b2b18', '#0f361f'];
      const midNeedles = snowy
        ? ['#134427', '#1a5632', '#23693f', '#1c5c39']
        : ['#144726', '#1c5c31', '#256e3b', '#2f7c43'];
      const tipNeedles = snowy
        ? ['#2b744b', '#3a865c', '#539476', '#256841']
        : ['#348244', '#468c48', '#5b964c', '#2c753d'];

      const bulbAnchors = [];
      const ornamentAnchors = [];

      for (let tier = tiers - 1; tier >= 0; tier--) {
        const tierRatio = tier / (tiers - 1); // 0 = top, 1 = bottom
        const yCenter = topY + treeH * (0.04 + Math.pow(tierRatio, 0.96) * 0.93);
        // Natural pine width curve with organic bough flare
        const halfSpan = maxHalfW * (0.14 + Math.pow(tierRatio, 0.88) * 0.92);
        const branchCount = Math.round((mini ? 5 : 7) + tierRatio * (mini ? 4 : 8));
        const nLen = (mini ? 6.5 : 8.5) + tierRatio * (mini ? 3.5 : 5.5);

        // Pass A: Back shadow branches
        for (let b = 0; b < branchCount; b++) {
          const u = branchCount === 1 ? 0 : (b / (branchCount - 1)) * 2 - 1; // -1..1
          const x0 = cx + u * halfSpan * 0.14;
          const y0 = yCenter - 6;
          const x1 = cx + u * halfSpan * (0.94 + rng() * 0.14);
          const droop = (1 - Math.abs(u) * 0.25) * (10 + tierRatio * 18) + (rng() - 0.5) * 6;
          const y1 = yCenter + droop;
          paintBranchSpray(x0, y0, x1, y1, nLen * 1.05, mini ? 3.8 : 3.2, darkNeedles, false);
        }

        // Pass B: Lush mid-layer foliage branches
        for (let b = 0; b < branchCount; b++) {
          const u = branchCount === 1 ? 0 : (b / (branchCount - 1)) * 2 - 1;
          const x0 = cx + u * halfSpan * 0.1;
          const y0 = yCenter - 2;
          const x1 = cx + u * halfSpan * (0.86 + rng() * 0.16);
          const droop = (1 - Math.abs(u) * 0.18) * (8 + tierRatio * 15) + (rng() - 0.5) * 5;
          const y1 = yCenter + droop;
          paintBranchSpray(x0, y0, x1, y1, nLen, mini ? 3.5 : 2.9, midNeedles, false);

          // Pass C: Highlighted front tips (+ snow clumps on outdoor trees!)
          const fx1 = cx + u * halfSpan * (0.76 + rng() * 0.18);
          const fy1 = yCenter + droop * 0.86 + 3;
          paintBranchSpray(
            cx + u * halfSpan * 0.22,
            yCenter + 1,
            fx1,
            fy1,
            nLen * 0.86,
            mini ? 3.8 : 3.2,
            tipNeedles,
            snowy && (Math.abs(u) > 0.25 || rng() < 0.65)
          );

          // Collect natural coordinates nestled on the pine twigs for lights & baubles
          if (tier >= 1 && rng() < 0.72) {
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
              r: 5.2 + tierRatio * 3.6
            });
          }
        }
      }

      // 5. Optional Flowing Crimson Satin Ribbon Garland (for the Grand Indoor Tree)
      if (ribbon) {
        const ribbonTiers = [0.22, 0.42, 0.62, 0.81];
        ribbonTiers.forEach((tr) => {
          const ry = topY + treeH * tr;
          const rw = maxHalfW * (0.18 + Math.pow(tr, 0.88) * 0.82);
          const rGrad = ctx.createLinearGradient(cx - rw, ry, cx + rw, ry + 18);
          rGrad.addColorStop(0, '#6b070e');
          rGrad.addColorStop(0.32, '#c81824');
          rGrad.addColorStop(0.58, '#ee4444');
          rGrad.addColorStop(1, '#750910');

          ctx.save();
          ctx.lineCap = 'round';
          // Shadow under ribbon
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
          ctx.lineWidth = 11 + tr * 6;
          ctx.beginPath();
          ctx.moveTo(cx - rw * 0.86, ry - 4);
          ctx.quadraticCurveTo(cx, ry + 26 + tr * 14, cx + rw * 0.9, ry + 10);
          ctx.stroke();

          // Satin crimson body
          ctx.strokeStyle = rGrad;
          ctx.lineWidth = 9 + tr * 5;
          ctx.beginPath();
          ctx.moveTo(cx - rw * 0.86, ry - 6);
          ctx.quadraticCurveTo(cx, ry + 24 + tr * 14, cx + rw * 0.9, ry + 8);
          ctx.stroke();

          // Golden satin highlight sheen
          ctx.strokeStyle = 'rgba(255, 212, 185, 0.42)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx - rw * 0.82, ry - 8);
          ctx.quadraticCurveTo(cx, ry + 20 + tr * 14, cx + rw * 0.84, ry + 5);
          ctx.stroke();
          ctx.restore();
        });
      }

      // 6. Subtle Draped Dark Wire & Warm Light-Bounce Pre-Glow on Needles
      const lightPalette = snowy
        ? ['#fff2b8', '#ffcf66', '#ff5c54', '#66d4ff', '#62ea96', '#fff2b8']
        : ['#fff4c4', '#ffd778', '#ffbb52', '#fff0b2', '#ff8c69'];

      const bulbs = bulbAnchors.map((pt, idx) => ({
        x: pt.x,
        y: pt.y,
        color: lightPalette[idx % lightPalette.length],
        phase: rng() * Math.PI * 2,
        speed: 1.5 + rng() * 2.4,
        size: (mini ? 2.4 : 3.2) + rng() * 1.6,
        flare: idx % 5 === 0
      }));

      // Paint subtle warm light illumination directly onto neighboring pine needles!
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const b of bulbs) {
        const bg = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.size * 5.2);
        bg.addColorStop(0, 'rgba(255, 224, 140, 0.28)');
        bg.addColorStop(0.5, 'rgba(255, 175, 68, 0.10)');
        bg.addColorStop(1, 'rgba(255, 140, 40, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 7. Glossy Metallic Glass Ornaments (Baubles) with Curved Specular Reflections
      const ornColors = [
        ['#ff9c94', '#cf1924', '#4d0408'], // Ruby red
        ['#fff8cc', '#e3ac34', '#634106'], // Champagne gold
        ['#ffffff', '#b8cde0', '#405366']  // Frosted silver
      ];

      ornamentAnchors.forEach((o, idx) => {
        const pal = ornColors[idx % ornColors.length];
        // Tiny shadow behind ornament
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.arc(o.x + 1.5, o.y + 2, o.r, 0, Math.PI * 2);
        ctx.fill();

        // Gold ornament cap
        ctx.fillStyle = '#d9a844';
        ctx.fillRect(o.x - o.r * 0.26, o.y - o.r - 2.5, o.r * 0.52, 3.5);

        // Glossy spherical glass body
        const og = ctx.createRadialGradient(
          o.x - o.r * 0.34,
          o.y - o.r * 0.34,
          o.r * 0.1,
          o.x,
          o.y,
          o.r
        );
        og.addColorStop(0, pal[0]);
        og.addColorStop(0.45, pal[1]);
        og.addColorStop(1, pal[2]);
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();

        // Crisp glossy catchlight dot
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(o.x - o.r * 0.32, o.y - o.r * 0.32, o.r * 0.24, o.r * 0.16, -0.6, 0, Math.PI * 2);
        ctx.fill();
      });

      // 8. Red Velvet Bow (Indoor) or Sculpted Golden Star (Outdoor) Topper Base
      const starPos = { x: cx, y: topY - (mini ? 2 : 5) };
      if (ribbon) {
        // Rich red velvet bow right beneath the glowing star
        ctx.save();
        ctx.translate(cx, topY + 6);
        ctx.fillStyle = '#b81420';
        ctx.beginPath();
        ctx.moveTo(-4, 4);
        ctx.quadraticCurveTo(-18, 22, -26, 40);
        ctx.lineTo(-14, 34);
        ctx.quadraticCurveTo(-8, 18, 0, 6);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(4, 4);
        ctx.quadraticCurveTo(18, 22, 26, 40);
        ctx.lineTo(14, 34);
        ctx.quadraticCurveTo(8, 18, 0, 6);
        ctx.fill();

        const bowGrad = ctx.createLinearGradient(-30, -14, 30, 14);
        bowGrad.addColorStop(0, '#8a0c14');
        bowGrad.addColorStop(0.45, '#e02430');
        bowGrad.addColorStop(1, '#8a0c14');
        ctx.fillStyle = bowGrad;
        ctx.beginPath();
        ctx.ellipse(-16, -2, 16, 10, -0.35, 0, Math.PI * 2);
        ctx.ellipse(16, -2, 16, 10, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef3640';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 9. Richly Shaded Wrapped Presents Nestled Beneath the Tree
      if (giftPalette.length) {
        const count = giftPalette.length;
        const spread = maxHalfW * 1.48;
        for (let g = 0; g < count; g++) {
          const u = count === 1 ? 0 : g / (count - 1) - 0.5;
          const gw = (mini ? 22 : 34) + (g % 2) * 10;
          const gh = (mini ? 20 : 30) + ((g + 1) % 3) * 7;
          const gx = cx + u * spread - gw * 0.5;
          const gy = baseY - gh * 0.55 + Math.abs(u) * 8;
          const boxColor = giftPalette[g];
          const ribColor = boxColor === '#d8cab4' || boxColor === '#c78f28' || boxColor === '#cf9226'
            ? '#b81620'
            : '#f2c85b';

          // Soft shadow under box
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.fillRect(gx + 3, gy + gh - 3, gw, 5);

          // Box body + slight top lid highlight
          ctx.fillStyle = boxColor;
          ctx.fillRect(gx, gy, gw, gh);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
          ctx.fillRect(gx, gy, gw, gh * 0.24);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.fillRect(gx + gw * 0.72, gy, gw * 0.28, gh);

          // Satin Ribbon cross & bow
          ctx.fillStyle = ribColor;
          ctx.fillRect(gx + gw * 0.5 - 3, gy, 6, gh);
          ctx.fillRect(gx, gy + gh * 0.46 - 2.5, gw, 5);

          ctx.strokeStyle = ribColor;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(gx + gw * 0.5 - 5, gy - 2, 5, 3, -0.4, 0, Math.PI * 2);
          ctx.ellipse(gx + gw * 0.5 + 5, gy - 2, 5, 3, 0.4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      return { canvas: c, width, height, starPos, bulbs, hasBow: ribbon, mini };
    }

    /* Draw live twinkling LED fairy lights + radiant golden star topper on top of a tree sprite */
    drawTreeWithLiveLights(ctx, sprite, destX, destY, destW, destH, nowSec, brightness = 1) {
      ctx.drawImage(sprite.canvas, destX, destY, destW, destH);

      const sx = destW / sprite.width;
      const sy = destH / sprite.height;

      // 1. Live Glowing Fairy Lights
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const b of sprite.bulbs) {
        const bx = destX + b.x * sx;
        const by = destY + b.y * sy;
        const pulse = 0.58 + 0.42 * Math.sin(nowSec * b.speed + b.phase);
        const alpha = pulse * brightness;
        const rad = b.size * Math.max(sx, sy) * (2.6 + pulse * 1.4);

        // Wide atmospheric colored bloom
        const grad = ctx.createRadialGradient(bx, by, 0.4, bx, by, rad);
        grad.addColorStop(0, `rgba(255, 255, 245, ${(alpha * 0.95).toFixed(3)})`);
        grad.addColorStop(0.28, this.hexToRgba(b.color, alpha * 0.75));
        grad.addColorStop(0.65, this.hexToRgba(b.color, alpha * 0.22));
        grad.addColorStop(1, this.hexToRgba(b.color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        ctx.fill();

        // Crisp bright filament core
        ctx.fillStyle = `rgba(255, 255, 242, ${(alpha * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(1.1, b.size * Math.min(sx, sy) * 0.6), 0, Math.PI * 2);
        ctx.fill();

        // Delicate 4-point sparkle diffraction flare on accent bulbs
        if (b.flare && pulse > 0.78) {
          const fl = rad * 1.15;
          ctx.strokeStyle = `rgba(255, 248, 214, ${((pulse - 0.7) * 1.8 * brightness).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(bx - fl, by);
          ctx.lineTo(bx + fl, by);
          ctx.moveTo(bx, by - fl);
          ctx.lineTo(bx, by + fl);
          ctx.stroke();
        }
      }

      // 2. Radiant Golden Star Topper (or warm sparkle glow above the indoor bow)
      const stX = destX + sprite.starPos.x * sx;
      const stY = destY + sprite.starPos.y * sy;
      const stPulse = 0.82 + 0.18 * Math.sin(nowSec * 2.6 + destX);
      const starR = (sprite.mini ? 16 : 26) * Math.max(sx, sy) * stPulse;

      const sg = ctx.createRadialGradient(stX, stY, 1, stX, stY, starR * 1.7);
      sg.addColorStop(0, `rgba(255, 252, 224, ${(0.95 * brightness).toFixed(3)})`);
      sg.addColorStop(0.32, `rgba(255, 214, 102, ${(0.55 * brightness).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(255, 165, 42, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(stX, stY, starR * 1.7, 0, Math.PI * 2);
      ctx.fill();

      // Cross diffraction rays from the star
      ctx.strokeStyle = `rgba(255, 248, 210, ${(0.58 * stPulse * brightness).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      const rayL = starR * 1.35;
      ctx.beginPath();
      ctx.moveTo(stX - rayL, stY);
      ctx.lineTo(stX + rayL, stY);
      ctx.moveTo(stX, stY - rayL);
      ctx.lineTo(stX, stY + rayL);
      ctx.stroke();

      ctx.restore();

      // Crisp golden 5-pointed star body on outdoor trees
      if (!sprite.hasBow) {
        const rOut = (sprite.mini ? 8.5 : 14) * Math.min(sx, sy);
        const rIn = rOut * 0.44;
        ctx.save();
        ctx.fillStyle = '#fff3b8';
        ctx.shadowColor = '#ffd052';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? rOut : rIn;
          const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
          const px = stX + Math.cos(a) * r;
          const py = stY + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    hexToRgba(hex, alpha) {
      const n = parseInt(hex.slice(1), 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
    }

    resize() {
      const isMobile = window.innerWidth < 640;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

      if (this.extCanvas && this.extCtx) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        this.extCanvas.width = Math.round(vw * dpr);
        this.extCanvas.height = Math.round(vh * dpr);
        this.extCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      if (this.inCanvas && this.inCtx) {
        const rect = this.inCanvas.getBoundingClientRect();
        const iw = Math.max(180, Math.round(rect.width || 300));
        const ih = Math.max(240, Math.round(rect.height || 400));
        this.inCanvas.width = Math.round(iw * dpr);
        this.inCanvas.height = Math.round(ih * dpr);
        this.inCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    /* Render all 6 outdoor snowy realistic Christmas trees locked to SVG 600x900 slice space! */
    renderExterior(nowSec) {
      if (!this.extCanvas || !this.extCtx) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const ctx = this.extCtx;
      ctx.clearRect(0, 0, vw, vh);

      // Exact match to SVG viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice"
      const scale = Math.max(vw / 600, vh / 900);
      const offsetX = (vw - 600 * scale) * 0.5;
      const offsetY = (vh - 900 * scale) * 0.5;

      const placeTree = (sprite, svgCenterX, svgBaseY, svgH) => {
        const h = svgH * scale;
        const w = h * (sprite.width / sprite.height);
        const dx = offsetX + svgCenterX * scale - w * 0.5;
        const dy = offsetY + svgBaseY * scale - h * 0.9;
        this.drawTreeWithLiveLights(ctx, sprite, dx, dy, w, h, nowSec, 1);
      };

      // Back/Midground Porch Mini Christmas Trees flanking front steps
      placeTree(this.porchSprite, 224, 654, 96);
      placeTree(this.porchSprite, 376, 654, 96);

      // Outer Tall Snowy Spruce Trees (framing tablets & desktops)
      placeTree(this.outdoorSpriteB, 64, 676, 295);
      placeTree(this.outdoorSpriteA, 536, 676, 295);

      // HERO FOREGROUND PHONE-SAFE CHRISTMAS TREES (100% visible on smartphones!)
      placeTree(this.outdoorSpriteA, 152, 756, 255);
      placeTree(this.outdoorSpriteB, 448, 756, 255);
    }

    /* Render the grand realistic indoor Christmas tree with live twinkling lights */
    renderIndoor(nowSec, glowBoost = 1) {
      if (!this.inCanvas || !this.inCtx) return;
      const rect = this.inCanvas.getBoundingClientRect();
      const w = rect.width || 300;
      const h = rect.height || 400;
      const ctx = this.inCtx;
      ctx.clearRect(0, 0, w, h);

      const brightness = 0.72 + 0.28 * Math.max(0, Math.min(1, glowBoost));
      this.drawTreeWithLiveLights(ctx, this.indoorSprite, 0, 0, w, h, nowSec, brightness);
    }
  }

  window.RealisticTreesRenderer = RealisticTreesRenderer;
})();
