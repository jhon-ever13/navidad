(() => {
  'use strict';

  /**
   * 3D Stylized Christmas Boy & Girl Holding Hands (Three.js)
   * Boutique storybook figurine quality:
   * - Procedural knit wool & Nordic holiday textures
   * - Curved Lathe winter coats with fluffy clustered fur trim
   * - Expressive blinking faces, rosy cheeks, curved drooping Santa hat & braided hair
   * - Clasped mittens holding hands with floating 3D golden hearts
   * - Glowing golden star lantern with volumetric 3D halo & live PointLight
   * - Smaller, refined initial scale on the snowy path growing smoothly into the cozy home
   */
  class ChristmasCouple3D {
    constructor(canvas) {
      this.canvas = canvas;
      this.ready = false;
      this.walkPhase = 0;
      this.walkBlend = 0;
      this.idleTime = 0;
      this.prevScroll = 0;
      this.heartParticles = [];
      this.breathPuffs = [];
      this.footprints = [];
      this.footprintCursor = 0;
      this.prevStrideSign = 1;
      this.lastPrintDist = 0;
      this.blinkTimer = 2.6;
      this.blinkProgress = 0;

      // Real-time 3D kinematic & spring-pendulum physics state
      this.phys = {
        initialized: false,
        x: 0,
        y: -0.64,
        z: 0.45,
        rotY: Math.PI,
        scale: 0.48,
        vx: 0,
        vy: 0,
        vz: 0,
        vRotY: 0,
        leanX: 0,
        leanZ: 0,
        // Damped pendulum for the girl's hanging golden lantern
        lanternAx: 0,
        lanternVx: 0,
        lanternAz: 0,
        lanternVz: 0,
        // Spring-damper for scarves, hat pom-pom & braided pigtails
        scarfA: 0,
        scarfV: 0,
        hatBounce: 0,
        hatBounceV: 0,
        braidSway: 0,
        braidSwayV: 0
      };

      if (!window.THREE || !canvas) return;

      try {
        this.initScene();
        this.initLights();
        this.textures = this.createProceduralTextures();
        this.buildCouple();
        this.initFloatingHearts();
        this.initWinterBreath();
        this.initSnowFootprints();
        this.resize();
        this.ready = true;
      } catch (err) {
        console.warn('3D Characters init skipped:', err);
        this.ready = false;
      }
    }

    initScene() {
      const THREE = window.THREE;
      this.scene = new THREE.Scene();

      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera = new THREE.PerspectiveCamera(38, w / Math.max(1, h), 0.1, 60);
      this.camera.position.set(0, 1.32, 5.2);
      this.camera.lookAt(0, 0.92, 0);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      const isMob = w < 640;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMob ? 1.15 : 1.5));
      this.renderer.setSize(w, h, false);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.16;
    }

    initLights() {
      const THREE = window.THREE;

      // Soft winter sky / warm ground hemisphere
      this.hemiLight = new THREE.HemisphereLight(0xc2ddff, 0x3b2418, 0.95);
      this.scene.add(this.hemiLight);

      // Key moonlight from upper right
      this.moonLight = new THREE.DirectionalLight(0xd8ebff, 0.92);
      this.moonLight.position.set(3.8, 6.2, 3.2);
      this.scene.add(this.moonLight);

      // Cinematic warm golden RIM backlight (traces a crisp luminous silhouette around hats & coats!)
      this.rimLight = new THREE.DirectionalLight(0xffd280, 1.15);
      this.rimLight.position.set(0, 3.2, -4.5);
      this.scene.add(this.rimLight);

      // Warm golden light spilling from house porch / fireplace ahead
      this.warmFrontLight = new THREE.PointLight(0xffb85c, 1.75, 13, 1.5);
      this.warmFrontLight.position.set(0, 1.7, -2.0);
      this.scene.add(this.warmFrontLight);

      // Gentle soft front face fill so eyes & smiles stay luminous and sweet
      this.faceFillLight = new THREE.DirectionalLight(0xffecd2, 0.65);
      this.faceFillLight.position.set(-1.4, 2.0, 4.8);
      this.scene.add(this.faceFillLight);

      // Reactive candlelight coming from right-center at Stage 4
      this.candleLight = new THREE.PointLight(0xffa838, 0.0, 9.5, 1.45);
      this.candleLight.position.set(1.25, 1.05, 1.65);
      this.scene.add(this.candleLight);
    }

    /* Procedural knit wool, Nordic holiday scarf & soft radial glow sprites */
    createProceduralTextures() {
      const THREE = window.THREE;

      // 1. Subtle woven wool bump texture
      const woolCanvas = document.createElement('canvas');
      woolCanvas.width = 128;
      woolCanvas.height = 128;
      const wctx = woolCanvas.getContext('2d');
      wctx.fillStyle = '#808080';
      wctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 4) {
        for (let x = 0; x < 128; x += 6) {
          wctx.fillStyle = (x + y) % 8 === 0 ? '#9c9c9c' : '#666666';
          wctx.fillRect(x, y, 4, 2);
        }
      }
      const woolBump = new THREE.CanvasTexture(woolCanvas);
      woolBump.wrapS = woolBump.wrapT = THREE.RepeatWrapping;
      woolBump.repeat.set(4, 4);

      // 2. Festive Nordic striped knit texture for scarves
      const makeScarfTex = (baseHex, stripeHex, accentHex) => {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d');
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = stripeHex;
        for (let y = 10; y < 128; y += 28) {
          ctx.fillRect(0, y, 128, 6);
        }
        ctx.fillStyle = accentHex;
        for (let y = 22; y < 128; y += 28) {
          for (let x = 8; x < 128; x += 16) {
            ctx.beginPath();
            ctx.arc(x, y, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 2);
        tex.encoding = THREE.sRGBEncoding;
        return tex;
      };

      // 3. Soft golden radial glow sprite for lantern & clasped hands aura
      const glowCanvas = document.createElement('canvas');
      glowCanvas.width = 128;
      glowCanvas.height = 128;
      const gctx = glowCanvas.getContext('2d');
      const gg = gctx.createRadialGradient(64, 64, 2, 64, 64, 62);
      gg.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
      gg.addColorStop(0.28, 'rgba(255, 212, 112, 0.58)');
      gg.addColorStop(0.62, 'rgba(255, 148, 42, 0.18)');
      gg.addColorStop(1, 'rgba(255, 120, 20, 0)');
      gctx.fillStyle = gg;
      gctx.fillRect(0, 0, 128, 128);
      const glowSprite = new THREE.CanvasTexture(glowCanvas);

      // 4. Soft white cloud sprite for winter breath puffs
      const puffCanvas = document.createElement('canvas');
      puffCanvas.width = 64;
      puffCanvas.height = 64;
      const pctx = puffCanvas.getContext('2d');
      const pg = pctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      pg.addColorStop(0, 'rgba(240, 248, 255, 0.65)');
      pg.addColorStop(0.55, 'rgba(220, 236, 255, 0.25)');
      pg.addColorStop(1, 'rgba(220, 236, 255, 0)');
      pctx.fillStyle = pg;
      pctx.fillRect(0, 0, 64, 64);
      const breathSprite = new THREE.CanvasTexture(puffCanvas);

      // 5. Soft indented snow boot footprint texture
      const fpCanvas = document.createElement('canvas');
      fpCanvas.width = 64;
      fpCanvas.height = 96;
      const fctx = fpCanvas.getContext('2d');
      // Subtle snow rim highlight around depression
      fctx.fillStyle = 'rgba(244, 252, 255, 0.35)';
      fctx.beginPath();
      fctx.ellipse(32, 48, 22, 36, 0, 0, Math.PI * 2);
      fctx.fill();
      // Cool winter-blue shaded boot depression (sole + heel)
      const fpg = fctx.createRadialGradient(32, 42, 4, 32, 48, 30);
      fpg.addColorStop(0, 'rgba(64, 96, 134, 0.68)');
      fpg.addColorStop(0.65, 'rgba(92, 126, 164, 0.42)');
      fpg.addColorStop(1, 'rgba(120, 154, 190, 0)');
      fctx.fillStyle = fpg;
      fctx.beginPath();
      fctx.ellipse(32, 36, 16, 20, 0, 0, Math.PI * 2);
      fctx.ellipse(32, 66, 13, 14, 0, 0, Math.PI * 2);
      fctx.fill();
      const footprintTex = new THREE.CanvasTexture(fpCanvas);

      return {
        woolBump,
        boyScarfMap: makeScarfTex('#c41926', '#f5e6c4', '#ffd875'),
        girlScarfMap: makeScarfTex('#f4d68c', '#b81a26', '#ffffff'),
        glowSprite,
        breathSprite,
        footprintTex
      };
    }

    /* Smooth rounded capsule helper (Three r128 compatible) */
    createCapsule(radius, length, material) {
      const THREE = window.THREE;
      const g = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, length, 16),
        material
      );
      const top = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), material);
      top.position.y = length * 0.5;
      const bot = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), material);
      bot.position.y = -length * 0.5;
      g.add(cyl, top, bot);
      return g;
    }

    /* Fluffy cloud-like fur ring rendered in ONE single GPU InstancedMesh draw call! */
    createFluffyFurRing(radius, puffRadius, count, material) {
      const THREE = window.THREE;
      const puffGeo = new THREE.SphereGeometry(puffRadius, 8, 6);
      const inst = new THREE.InstancedMesh(puffGeo, material, count);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const jitter = (i % 2 === 0 ? 1 : -1) * puffRadius * 0.14;
        dummy.position.set(Math.cos(a) * radius, jitter, Math.sin(a) * radius);
        dummy.scale.set(1.12, 0.88 + (i % 3) * 0.08, 1.12);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      return inst;
    }

    /* Smooth bell-shaped tailored winter coat via LatheGeometry */
    createCoatMesh(topR, waistR, hemR, height, material) {
      const THREE = window.THREE;
      const pts = [
        new THREE.Vector2(0.01, -height * 0.5),
        new THREE.Vector2(hemR, -height * 0.5),
        new THREE.Vector2(hemR * 0.95, -height * 0.25),
        new THREE.Vector2(waistR, height * 0.05),
        new THREE.Vector2(topR * 1.04, height * 0.34),
        new THREE.Vector2(topR * 0.82, height * 0.5),
        new THREE.Vector2(0.01, height * 0.5)
      ];
      return new THREE.Mesh(new THREE.LatheGeometry(pts, 28), material);
    }

    buildMaterials() {
      const THREE = window.THREE;
      const wb = this.textures.woolBump;
      return {
        skin: new THREE.MeshStandardMaterial({ color: 0xffd8be, roughness: 0.55, metalness: 0.02 }),
        blush: new THREE.MeshStandardMaterial({ color: 0xf48488, roughness: 0.72, transparent: true, opacity: 0.58 }),
        eyeDark: new THREE.MeshStandardMaterial({ color: 0x1a1215, roughness: 0.1, metalness: 0.12 }),
        eyeIris: new THREE.MeshStandardMaterial({ color: 0x4a2a18, roughness: 0.2 }),
        eyeWhite: new THREE.MeshBasicMaterial({ color: 0xffffff }),
        brow: new THREE.MeshStandardMaterial({ color: 0x3b2114, roughness: 0.8 }),
        boyHair: new THREE.MeshStandardMaterial({ color: 0x422516, roughness: 0.68 }),
        girlHair: new THREE.MeshStandardMaterial({ color: 0x522616, roughness: 0.6 }),
        boyCoat: new THREE.MeshStandardMaterial({ color: 0x1b4570, roughness: 0.78, bumpMap: wb, bumpScale: 0.014 }),
        girlCoat: new THREE.MeshStandardMaterial({ color: 0xc21a28, roughness: 0.7, bumpMap: wb, bumpScale: 0.014 }),
        redHat: new THREE.MeshStandardMaterial({ color: 0xd01e2b, roughness: 0.76, bumpMap: wb, bumpScale: 0.016 }),
        creamHat: new THREE.MeshStandardMaterial({ color: 0xf9efe0, roughness: 0.8, bumpMap: wb, bumpScale: 0.015 }),
        furWhite: new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.92 }),
        boyScarf: new THREE.MeshStandardMaterial({ map: this.textures.boyScarfMap, roughness: 0.84, bumpMap: wb, bumpScale: 0.015 }),
        girlScarf: new THREE.MeshStandardMaterial({ map: this.textures.girlScarfMap, roughness: 0.82, bumpMap: wb, bumpScale: 0.015 }),
        gold: new THREE.MeshStandardMaterial({ color: 0xf6cb5c, roughness: 0.25, metalness: 0.78 }),
        ribbonRed: new THREE.MeshStandardMaterial({ color: 0xd61e2b, roughness: 0.45 }),
        pants: new THREE.MeshStandardMaterial({ color: 0x1d2536, roughness: 0.84 }),
        tights: new THREE.MeshStandardMaterial({ color: 0xf6ecdc, roughness: 0.84 }),
        bootBrown: new THREE.MeshStandardMaterial({ color: 0x4e2a17, roughness: 0.62 }),
        bootRed: new THREE.MeshStandardMaterial({ color: 0x761820, roughness: 0.58 }),
        mittenRed: new THREE.MeshStandardMaterial({ color: 0xd62230, roughness: 0.78, bumpMap: wb, bumpScale: 0.012 }),
        mittenCream: new THREE.MeshStandardMaterial({ color: 0xf9eedb, roughness: 0.78, bumpMap: wb, bumpScale: 0.012 }),
        lanternGlass: new THREE.MeshBasicMaterial({ color: 0xfff3be }),
        lanternFrame: new THREE.MeshStandardMaterial({ color: 0x422a16, roughness: 0.35, metalness: 0.7 }),
        hollyGreen: new THREE.MeshStandardMaterial({ color: 0x1e6033, roughness: 0.55 })
      };
    }

    buildCuteFace(headGroup, mats, isGirl) {
      const THREE = window.THREE;

      // Soft plump storybook head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 26, 22), mats.skin);
      head.scale.set(1.04, 0.97, 0.98);
      headGroup.add(head);

      // Cute rounded ears
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), mats.skin);
        ear.position.set(side * 0.242, -0.012, -0.01);
        headGroup.add(ear);
      });

      // Tiny button nose
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), mats.skin);
      nose.position.set(0, -0.028, 0.238);
      headGroup.add(nose);

      const eyeGroups = [];
      [-1, 1].forEach((side) => {
        const eyePivot = new THREE.Group();
        eyePivot.position.set(side * 0.088, 0.016, 0.214);
        headGroup.add(eyePivot);
        eyeGroups.push(eyePivot);

        // Large expressive glossy eye
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), mats.eyeDark);
        eye.scale.set(1.0, isGirl ? 1.15 : 1.06, 0.65);
        eyePivot.add(eye);

        // Dual starry white catchlights
        const glint1 = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 10), mats.eyeWhite);
        glint1.position.set(0.012, 0.015, 0.021);
        eyePivot.add(glint1);

        const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), mats.eyeWhite);
        glint2.position.set(-0.01, -0.008, 0.021);
        eyePivot.add(glint2);

        // Delicate eyelash flick for the girl
        if (isGirl) {
          const lash = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.007, 0.006), mats.eyeDark);
          lash.position.set(side * 0.032, 0.024, 0.01);
          lash.rotation.z = side * 0.45;
          eyePivot.add(lash);
        }

        // Gentle curved eyebrow
        const brow = new THREE.Mesh(
          new THREE.TorusGeometry(0.032, 0.0065, 8, 12, Math.PI * 0.62),
          mats.brow
        );
        brow.position.set(side * 0.088, 0.072, 0.212);
        brow.rotation.z = Math.PI * 0.19 - side * 0.08;
        headGroup.add(brow);

        // Warm rosy winter blush
        const blush = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), mats.blush);
        blush.position.set(side * 0.138, -0.042, 0.19);
        blush.scale.set(1.22, 0.7, 0.42);
        headGroup.add(blush);
      });

      // Sweet curved smile
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.0082, 8, 18, Math.PI * 0.72),
        mats.eyeDark
      );
      smile.position.set(0, -0.068, 0.218);
      smile.rotation.z = Math.PI * 1.14;
      headGroup.add(smile);

      return eyeGroups;
    }

    buildBoy(mats) {
      const THREE = window.THREE;
      const boy = new THREE.Group();

      const torso = new THREE.Group();
      torso.position.y = 0.78;
      boy.add(torso);

      // Tailored bell-shaped navy wool peacoat
      const coat = this.createCoatMesh(0.16, 0.185, 0.245, 0.56, mats.boyCoat);
      torso.add(coat);

      // Rounded cozy shoulders
      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.162, 18, 14), mats.boyCoat);
      shoulders.position.y = 0.23;
      shoulders.scale.set(1.18, 0.68, 0.92);
      torso.add(shoulders);

      // Fluffy clustered white fur hem along bottom of coat
      const hemFur = this.createFluffyFurRing(0.238, 0.038, 18, mats.furWhite);
      hemFur.position.y = -0.268;
      torso.add(hemFur);

      // Double-breasted golden brass buttons
      [-0.1, 0.01, 0.12].forEach((by) => {
        const zDepth = 0.178 + (0.12 - by) * 0.16;
        [-0.042, 0.042].forEach((bx) => {
          const btn = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), mats.gold);
          btn.position.set(bx, by, zDepth);
          torso.add(btn);
        });
      });

      // Cozy Nordic-striped crimson knit scarf + layered swaying tail
      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 14, 24), mats.boyScarf);
      scarfRing.rotation.x = Math.PI * 0.5;
      scarfRing.position.y = 0.28;
      torso.add(scarfRing);

      const scarfTail = new THREE.Group();
      scarfTail.position.set(-0.085, 0.25, 0.168);
      torso.add(scarfTail);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.25, 0.032), mats.boyScarf);
      tailMesh.position.y = -0.125;
      tailMesh.rotation.z = 0.12;
      scarfTail.add(tailMesh);

      // Head Group
      const headGroup = new THREE.Group();
      headGroup.position.y = 0.52;
      torso.add(headGroup);
      const eyeGroups = this.buildCuteFace(headGroup, mats, false);

      // Sculpted Chestnut Hair under Santa Hat
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.253, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
        mats.boyHair
      );
      hairCap.position.set(0, 0.02, -0.015);
      headGroup.add(hairCap);

      // Soft layered bangs peeking under hat
      [-0.11, -0.04, 0.04, 0.11].forEach((fx, i) => {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), mats.boyHair);
        tuft.position.set(fx, 0.145, 0.19 - Math.abs(i - 1.5) * 0.018);
        tuft.scale.set(1.15, 0.72, 0.68);
        headGroup.add(tuft);
      });

      // Gracefully Curved Drooping Santa Hat with Fluffy Clustered Fur Brim & Pom-Pom
      const hatGroup = new THREE.Group();
      hatGroup.position.set(0, 0.135, -0.01);
      hatGroup.rotation.x = -0.14;
      hatGroup.rotation.z = 0.06;
      headGroup.add(hatGroup);

      const hatBrim = this.createFluffyFurRing(0.228, 0.056, 16, mats.furWhite);
      hatGroup.add(hatBrim);

      // Multi-segment curved drooping Santa hat (looks natural & playful!)
      const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.225, 0.22, 20), mats.redHat);
      hatBase.position.set(-0.01, 0.12, -0.02);
      hatBase.rotation.z = 0.16;
      hatGroup.add(hatBase);

      const hatMid = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.142, 0.18, 18), mats.redHat);
      hatMid.position.set(-0.07, 0.28, -0.04);
      hatMid.rotation.z = 0.56;
      hatGroup.add(hatMid);

      const hatTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 16), mats.redHat);
      hatTip.position.set(-0.18, 0.33, -0.05);
      hatTip.rotation.z = 1.25;
      hatGroup.add(hatTip);

      const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), mats.furWhite);
      pomPom.position.set(-0.26, 0.31, -0.06);
      hatGroup.add(pomPom);

      // Left Arm (Outer swinging arm)
      const leftArm = new THREE.Group();
      leftArm.position.set(-0.205, 0.21, 0);
      torso.add(leftArm);
      const lSleeve = this.createCapsule(0.056, 0.27, mats.boyCoat);
      lSleeve.position.set(-0.02, -0.15, 0);
      lSleeve.rotation.z = 0.18;
      leftArm.add(lSleeve);
      const lCuff = this.createFluffyFurRing(0.052, 0.022, 10, mats.furWhite);
      lCuff.position.set(-0.045, -0.3, 0);
      leftArm.add(lCuff);
      const lMitten = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), mats.mittenRed);
      lMitten.position.set(-0.055, -0.355, 0.01);
      leftArm.add(lMitten);

      // Right Arm (Inner arm curving gently inward to clasp the girl's hand)
      const rightArm = new THREE.Group();
      rightArm.position.set(0.195, 0.2, 0);
      torso.add(rightArm);
      const rSleeve = this.createCapsule(0.055, 0.29, mats.boyCoat);
      rSleeve.position.set(0.085, -0.145, 0.025);
      rSleeve.rotation.z = -0.54;
      rightArm.add(rSleeve);
      const rCuff = this.createFluffyFurRing(0.05, 0.02, 10, mats.furWhite);
      rCuff.position.set(0.155, -0.275, 0.045);
      rCuff.rotation.z = -0.48;
      rightArm.add(rCuff);
      const rMitten = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), mats.mittenRed);
      rMitten.position.set(0.195, -0.305, 0.055);
      rightArm.add(rMitten);

      // Articulated Legs & Fur-Topped Snow Boots
      const makeLeg = (xOff) => {
        const legPivot = new THREE.Group();
        legPivot.position.set(xOff, 0.48, 0);
        boy.add(legPivot);

        const pant = this.createCapsule(0.064, 0.23, mats.pants);
        pant.position.y = -0.14;
        legPivot.add(pant);

        const bootTop = this.createFluffyFurRing(0.062, 0.024, 10, mats.furWhite);
        bootTop.position.y = -0.285;
        legPivot.add(bootTop);

        const boot = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), mats.bootBrown);
        boot.scale.set(0.95, 0.84, 1.38);
        boot.position.set(0, -0.365, 0.032);
        legPivot.add(boot);

        return legPivot;
      };

      const leftLeg = makeLeg(-0.095);
      const rightLeg = makeLeg(0.095);

      return {
        root: boy,
        torso,
        headGroup,
        hatGroup,
        pomPom,
        scarfTail,
        eyeGroups,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg
      };
    }

    buildGirl(mats) {
      const THREE = window.THREE;
      const girl = new THREE.Group();

      const torso = new THREE.Group();
      torso.position.y = 0.76;
      girl.add(torso);

      // Tailored Flared Crimson Velvet Winter Coat-Dress
      const dress = this.createCoatMesh(0.15, 0.165, 0.295, 0.58, mats.girlCoat);
      torso.add(dress);

      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.152, 18, 14), mats.girlCoat);
      shoulders.position.y = 0.22;
      shoulders.scale.set(1.14, 0.68, 0.9);
      torso.add(shoulders);

      // Fluffy clustered white fur trim along dress hem
      const hemFur = this.createFluffyFurRing(0.285, 0.04, 20, mats.furWhite);
      hemFur.position.y = -0.278;
      torso.add(hemFur);

      // Waist Golden Sash Belt & Buckle
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.02, 10, 24), mats.gold);
      belt.rotation.x = Math.PI * 0.5;
      belt.position.y = 0.025;
      torso.add(belt);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.044, 0.024), mats.gold);
      buckle.position.set(0, 0.025, 0.175);
      torso.add(buckle);

      // Golden-Cream Nordic Knit Scarf + Swaying Tail
      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.144, 0.048, 14, 24), mats.girlScarf);
      scarfRing.rotation.x = Math.PI * 0.5;
      scarfRing.position.y = 0.27;
      torso.add(scarfRing);

      const scarfTail = new THREE.Group();
      scarfTail.position.set(0.088, 0.24, 0.162);
      torso.add(scarfTail);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.23, 0.03), mats.girlScarf);
      tailMesh.position.y = -0.115;
      tailMesh.rotation.z = -0.14;
      scarfTail.add(tailMesh);

      // Head Group
      const headGroup = new THREE.Group();
      headGroup.position.y = 0.505;
      torso.add(headGroup);
      const eyeGroups = this.buildCuteFace(headGroup, mats, true);

      // Rich Sculpted Auburn-Chestnut Hair + Braided Pigtails with Red Ribbons!
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.255, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.65),
        mats.girlHair
      );
      hairCap.position.set(0, 0.015, -0.02);
      headGroup.add(hairCap);

      const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), mats.girlHair);
      backHair.scale.set(1.06, 1.24, 0.72);
      backHair.position.set(0, -0.08, -0.14);
      headGroup.add(backHair);

      // Cute braided pigtails on left & right with tiny crimson bows!
      const braids = [];
      [-1, 1].forEach((side) => {
        const braidGroup = new THREE.Group();
        braidGroup.position.set(side * 0.215, -0.04, 0.015);
        headGroup.add(braidGroup);
        braids.push(braidGroup);

        for (let b = 0; b < 3; b++) {
          const bead = new THREE.Mesh(
            new THREE.SphereGeometry(0.056 - b * 0.008, 12, 10),
            mats.girlHair
          );
          bead.position.set(side * b * 0.014, -b * 0.072, b * 0.012);
          braidGroup.add(bead);
        }

        // Cute red velvet ribbon tie at end of each braid
        const bow = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), mats.ribbonRed);
        bow.scale.set(1.5, 0.85, 0.7);
        bow.position.set(side * 0.032, -0.18, 0.045);
        braidGroup.add(bow);
      });

      // Soft curved bangs framing her face
      [-0.1, -0.03, 0.04, 0.11].forEach((bx, i) => {
        const bang = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 10), mats.girlHair);
        bang.position.set(bx, 0.145, 0.19 - Math.abs(i - 1.5) * 0.018);
        bang.scale.set(1.2, 0.72, 0.68);
        headGroup.add(bang);
      });

      // Fluffy Cream Winter Knit Hat with Clustered Fur Brim, Holly & Crimson Pom-Pom
      const hatGroup = new THREE.Group();
      hatGroup.position.set(0, 0.135, -0.01);
      hatGroup.rotation.x = -0.12;
      hatGroup.rotation.z = -0.06;
      headGroup.add(hatGroup);

      const hatBrim = this.createFluffyFurRing(0.23, 0.056, 16, mats.furWhite);
      hatGroup.add(hatBrim);

      const hatDome = new THREE.Mesh(new THREE.SphereGeometry(0.228, 22, 16), mats.creamHat);
      hatDome.scale.set(1, 1.16, 1);
      hatDome.position.set(0.02, 0.12, -0.02);
      hatGroup.add(hatDome);

      const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 14), mats.redHat);
      pomPom.position.set(0.05, 0.37, -0.03);
      hatGroup.add(pomPom);

      // Festive Holly Sprig & Berries pinned to Hat Brim
      const leaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mats.hollyGreen);
      leaf1.scale.set(1.6, 0.6, 0.45);
      leaf1.position.set(0.13, 0.035, 0.21);
      leaf1.rotation.z = 0.45;
      hatGroup.add(leaf1);

      const leaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), mats.hollyGreen);
      leaf2.scale.set(1.5, 0.55, 0.45);
      leaf2.position.set(0.18, -0.01, 0.195);
      leaf2.rotation.z = -0.35;
      hatGroup.add(leaf2);

      [
        [0.168, 0.015, 0.225],
        [0.19, 0.03, 0.21],
        [0.185, -0.004, 0.22]
      ].forEach(([bx, by, bz]) => {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), mats.redHat);
        berry.position.set(bx, by, bz);
        hatGroup.add(berry);
      });

      // Left Arm (Inner arm reaching inward to clasp the boy's hand!)
      const leftArm = new THREE.Group();
      leftArm.position.set(-0.195, 0.195, 0);
      torso.add(leftArm);
      const lSleeve = this.createCapsule(0.052, 0.29, mats.girlCoat);
      lSleeve.position.set(-0.085, -0.145, 0.025);
      lSleeve.rotation.z = 0.54;
      leftArm.add(lSleeve);
      const lCuff = this.createFluffyFurRing(0.048, 0.02, 10, mats.furWhite);
      lCuff.position.set(-0.155, -0.275, 0.045);
      lCuff.rotation.z = 0.48;
      leftArm.add(lCuff);
      const lMitten = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), mats.mittenCream);
      lMitten.position.set(-0.195, -0.305, 0.055);
      leftArm.add(lMitten);

      // Right Arm (Outer arm holding glowing Golden Christmas Lantern!)
      const rightArm = new THREE.Group();
      rightArm.position.set(0.195, 0.195, 0);
      torso.add(rightArm);
      const rSleeve = this.createCapsule(0.052, 0.265, mats.girlCoat);
      rSleeve.position.set(0.04, -0.145, 0.03);
      rSleeve.rotation.z = -0.22;
      rSleeve.rotation.x = -0.26;
      rightArm.add(rSleeve);
      const rCuff = this.createFluffyFurRing(0.048, 0.02, 10, mats.furWhite);
      rCuff.position.set(0.07, -0.285, 0.08);
      rightArm.add(rCuff);
      const rMitten = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), mats.mittenCream);
      rMitten.position.set(0.08, -0.33, 0.1);
      rightArm.add(rMitten);

      // Golden Christmas Lantern + Volumetric Halo Sprite + Live 3D Light!
      const lanternPivot = new THREE.Group();
      lanternPivot.position.set(0.08, -0.36, 0.11);
      rightArm.add(lanternPivot);

      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 8, 14, Math.PI), mats.gold);
      handle.position.y = -0.02;
      lanternPivot.add(handle);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.076, 0.068, 8), mats.lanternFrame);
      cap.position.y = -0.055;
      lanternPivot.add(cap);

      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.046, 0.115, 8), mats.lanternGlass);
      glass.position.y = -0.132;
      lanternPivot.add(glass);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.07, 0.026, 8), mats.lanternFrame);
      base.position.y = -0.198;
      lanternPivot.add(base);

      // Dreamy Volumetric Golden Glow Sprite around Lantern
      const haloMat = new THREE.SpriteMaterial({
        map: this.textures.glowSprite,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.78
      });
      const lanternHalo = new THREE.Sprite(haloMat);
      lanternHalo.position.y = -0.13;
      lanternHalo.scale.set(0.68, 0.68, 1);
      lanternPivot.add(lanternHalo);

      const lanternLight = new THREE.PointLight(0xffcb66, 1.55, 5.0, 1.7);
      lanternLight.position.set(0, -0.13, 0);
      lanternPivot.add(lanternLight);

      // Legs & Fur-Topped Winter Boots
      const makeLeg = (xOff) => {
        const legPivot = new THREE.Group();
        legPivot.position.set(xOff, 0.47, 0);
        girl.add(legPivot);

        const tight = this.createCapsule(0.054, 0.22, mats.tights);
        tight.position.y = -0.135;
        legPivot.add(tight);

        const bootTop = this.createFluffyFurRing(0.058, 0.022, 10, mats.furWhite);
        bootTop.position.y = -0.278;
        legPivot.add(bootTop);

        const boot = new THREE.Mesh(new THREE.SphereGeometry(0.076, 16, 12), mats.bootRed);
        boot.scale.set(0.95, 0.84, 1.36);
        boot.position.set(0, -0.355, 0.03);
        legPivot.add(boot);

        return legPivot;
      };

      const leftLeg = makeLeg(-0.088);
      const rightLeg = makeLeg(0.088);

      return {
        root: girl,
        torso,
        headGroup,
        hatGroup,
        braids,
        scarfTail,
        eyeGroups,
        leftArm,
        rightArm,
        lanternPivot,
        lanternHalo,
        lanternLight,
        leftLeg,
        rightLeg
      };
    }

    buildCouple() {
      const THREE = window.THREE;
      const mats = this.buildMaterials();

      this.coupleRoot = new THREE.Group();
      this.scene.add(this.coupleRoot);

      this.boy = this.buildBoy(mats);
      this.girl = this.buildGirl(mats);

      // Close together so their inner mittens clasp warmly right in the center!
      this.boy.root.position.set(-0.37, 0, 0);
      this.girl.root.position.set(0.37, 0, 0);
      this.girl.root.scale.setScalar(0.95);

      this.coupleRoot.add(this.boy.root);
      this.coupleRoot.add(this.girl.root);

      // Warm subtle magical aura right where their hands clasp together!
      const claspHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.textures.glowSprite,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.45
      }));
      claspHalo.position.set(0, 0.66, 0.08);
      claspHalo.scale.set(0.38, 0.38, 1);
      this.claspHalo = claspHalo;
      this.coupleRoot.add(claspHalo);

      // Soft contact shadow disc directly beneath their boots
      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = 128;
      shadowCanvas.height = 128;
      const sctx = shadowCanvas.getContext('2d');
      const sg = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
      sg.addColorStop(0, 'rgba(6, 10, 18, 0.56)');
      sg.addColorStop(0.55, 'rgba(10, 14, 24, 0.24)');
      sg.addColorStop(1, 'rgba(10, 14, 24, 0)');
      sctx.fillStyle = sg;
      sctx.fillRect(0, 0, 128, 128);

      const shadowTex = new THREE.CanvasTexture(shadowCanvas);
      this.groundShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 0.9),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
      );
      this.groundShadow.rotation.x = -Math.PI * 0.5;
      this.groundShadow.position.set(0, 0.03, 0);
      this.coupleRoot.add(this.groundShadow);
    }

    initFloatingHearts() {
      const THREE = window.THREE;
      const heartShape = new THREE.Shape();
      heartShape.moveTo(0, 0.04);
      heartShape.bezierCurveTo(0, 0.075, -0.055, 0.075, -0.055, 0.035);
      heartShape.bezierCurveTo(-0.055, 0.005, 0, -0.025, 0, -0.055);
      heartShape.bezierCurveTo(0, -0.025, 0.055, 0.005, 0.055, 0.035);
      heartShape.bezierCurveTo(0.055, 0.075, 0, 0.075, 0, 0.04);

      const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.008,
        bevelThickness: 0.008
      });

      const heartMat = new THREE.MeshStandardMaterial({
        color: 0xffd782,
        emissive: 0xff8c2b,
        emissiveIntensity: 0.85,
        roughness: 0.22,
        metalness: 0.45,
        transparent: true,
        opacity: 0.85
      });

      for (let i = 0; i < 4; i++) {
        const mesh = new THREE.Mesh(heartGeo, heartMat.clone());
        this.coupleRoot.add(mesh);
        this.heartParticles.push({
          mesh,
          phase: i * 1.55,
          speed: 0.62 + i * 0.08
        });
      }
    }

    /* Subtle cozy winter breath puffs when walking outside in the snow! */
    initWinterBreath() {
      const THREE = window.THREE;
      for (let i = 0; i < 2; i++) {
        const mat = new THREE.SpriteMaterial({
          map: this.textures.breathSprite,
          transparent: true,
          depthWrite: false,
          opacity: 0
        });
        const sprite = new THREE.Sprite(mat);
        this.coupleRoot.add(sprite);
        this.breathPuffs.push({
          sprite,
          side: i === 0 ? -0.37 : 0.37,
          phase: i * 1.65
        });
      }
    }

    /* Recycled 3D Snow Footprints stamped behind the boy & girl as they walk up the path */
    initSnowFootprints() {
      const THREE = window.THREE;
      const geo = new THREE.PlaneGeometry(0.11, 0.16);
      for (let i = 0; i < 20; i++) {
        const mat = new THREE.MeshBasicMaterial({
          map: this.textures.footprintTex,
          transparent: true,
          depthWrite: false,
          opacity: 0
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI * 0.5;
        mesh.visible = false;
        this.scene.add(mesh);
        this.footprints.push({ mesh, age: 99, baseOpacity: 0 });
      }
    }

    stampFootprint(wx, wy, wz, rotY, scale) {
      const slot = this.footprints[this.footprintCursor % this.footprints.length];
      this.footprintCursor++;
      slot.mesh.position.set(wx, wy + 0.015, wz);
      slot.mesh.rotation.set(-Math.PI * 0.5, 0, rotY);
      slot.mesh.scale.setScalar(scale * 1.15);
      slot.mesh.visible = true;
      slot.age = 0;
      slot.baseOpacity = 0.78;
      slot.mesh.material.opacity = 0.78;
    }

    resize() {
      if (!this.renderer || !this.camera) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isMob = w < 640;
      this.camera.aspect = w / Math.max(1, h);
      this.camera.fov = isMob ? 44 : 36;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMob ? 1.15 : 1.5));
      this.renderer.setSize(w, h, false);
    }

    /* Helper: compute smooth target pose along the 4-stage house entrance path */
    computeTargetPose(smoothScroll, doorOpen, isMobile) {
      const clamp01 = (v) => Math.max(0, Math.min(1, v));
      const lerp = (a, b, t) => a + (b - a) * t;
      const smooth = (t) => t * t * (3 - 2 * t);
      const easeOut = (t) => 1 - Math.pow(1 - t, 3);

      // Subtle 2-step wooden porch stair lift between p=0.22 and p=0.31
      const step1 = smooth(clamp01((smoothScroll - 0.22) / 0.035));
      const step2 = smooth(clamp01((smoothScroll - 0.265) / 0.035));
      const stairElevation = (step1 + step2) * (isMobile ? 0.075 : 0.065);
      // Slight knee-lift indicator during stair climbing
      const stairActivity =
        Math.sin(clamp01((smoothScroll - 0.22) / 0.035) * Math.PI) +
        Math.sin(clamp01((smoothScroll - 0.265) / 0.035) * Math.PI);

      let targetX = 0;
      let targetY = isMobile ? -0.64 : -0.44;
      let targetZ = 0.45;
      let targetRotY = Math.PI;
      let targetScale = isMobile ? 0.47 : 0.53;
      let stepLiftFactor = 0;

      if (smoothScroll < 0.29) {
        // PHASE A & B: Walk down snowy path -> climb 2 porch steps -> pause naturally at closed door!
        const tWalk = smooth(clamp01(smoothScroll / 0.24));
        const tPorch = smooth(clamp01((smoothScroll - 0.24) / 0.05));
        targetX = 0;
        targetY = lerp(isMobile ? -0.64 : -0.44, isMobile ? -0.34 : -0.18, tWalk) + stairElevation;
        targetZ = lerp(0.45, -0.78, tWalk) - tPorch * 0.14;
        // Face directly ahead toward the front door with subtle natural path curve
        targetRotY = Math.PI;
        targetScale = lerp(isMobile ? 0.47 : 0.53, isMobile ? 0.52 : 0.58, tWalk);
        stepLiftFactor = stairActivity;
      } else if (smoothScroll < 0.56) {
        // PHASE C: Wait briefly until doors crack open, then step smoothly THROUGH the open doorway!
        // Gate forward penetration smoothly on physical doorOpen angle so they NEVER clip closed doors!
        const entryProgress = smooth(clamp01((smoothScroll - 0.30) / 0.16));
        const doorClearance = smooth(clamp01((doorOpen - 0.08) / 0.55));
        const passThrough = entryProgress * (0.25 + 0.75 * doorClearance);
        const indoorTurn = smooth(clamp01((smoothScroll - 0.43) / 0.13));

        targetX = 0;
        // Step over threshold onto cozy living room floor
        const porchY = (isMobile ? -0.34 : -0.18) + (isMobile ? 0.15 : 0.13);
        const floorY = isMobile ? -0.74 : -0.44;
        targetY = lerp(porchY, floorY, easeOut(indoorTurn));

        // Walk forward deep through the doorway (-0.92 -> -1.45), then camera settles inside (+0.58)
        const throughZ = lerp(-0.92, -1.42, passThrough);
        targetZ = lerp(throughZ, 0.58, indoorTurn);

        // Keep facing inward while walking through doorway; turn around gracefully only once inside!
        targetRotY = lerp(Math.PI, 0.04, indoorTurn);
        targetScale = lerp(isMobile ? 0.52 : 0.58, isMobile ? 0.55 : 0.64, indoorTurn);
        stepLiftFactor = Math.sin(passThrough * Math.PI) * 0.35;
      } else if (smoothScroll < 0.78) {
        // PHASE D: Standing comfortably together in the cozy living room below the holiday cards
        const t = smooth(clamp01((smoothScroll - 0.56) / 0.22));
        targetX = lerp(0, isMobile ? -0.04 : -0.08, t);
        targetY = isMobile ? -0.75 : -0.44;
        targetZ = 0.58;
        targetRotY = 0.04;
        targetScale = isMobile ? 0.55 : 0.64;
      } else {
        // PHASE E: Walk gently aside to lower-left beside tree, turning affectionately to watch the candle
        const t = smooth(clamp01((smoothScroll - 0.78) / 0.16));
        targetX = lerp(isMobile ? -0.04 : -0.08, isMobile ? -0.52 : -1.25, t);
        targetY = lerp(isMobile ? -0.75 : -0.44, isMobile ? -0.68 : -0.36, t);
        targetZ = lerp(0.58, 0.50, t);
        targetRotY = lerp(0.04, 0.62, t);
        targetScale = lerp(isMobile ? 0.55 : 0.64, isMobile ? 0.45 : 0.64, t);
      }

      return { targetX, targetY, targetZ, targetRotY, targetScale, stepLiftFactor };
    }

    update(dt, smoothScroll, lightLevel, candleFocus, candleState, doorOpen = 0) {
      if (!this.ready) return;

      const safeDt = Math.max(0.001, Math.min(0.05, dt));
      this.idleTime += safeDt;
      const scrollDir = smoothScroll >= this.prevScroll ? 1 : -1;
      const scrollSpeed = Math.abs(smoothScroll - this.prevScroll) / safeDt;
      this.prevScroll = smoothScroll;

      const isMobile = window.innerWidth < 640;
      const clamp01 = (v) => Math.max(0, Math.min(1, v));
      const lerp = (a, b, t) => a + (b - a) * t;

      // 1. Compute target pose & integrate smooth damped 3D body kinematics (momentum + inertia!)
      const pose = this.computeTargetPose(smoothScroll, doorOpen, isMobile);
      const p = this.phys;

      if (!p.initialized) {
        p.x = pose.targetX;
        p.y = pose.targetY;
        p.z = pose.targetZ;
        p.rotY = pose.targetRotY;
        p.scale = pose.targetScale;
        p.initialized = true;
      }

      // Exponentially smoothed follow with tracked physical velocity & acceleration
      const followRate = 1 - Math.exp(-11.5 * safeDt);
      const prevVx = p.vx;
      const prevVy = p.vy;
      const prevVz = p.vz;

      const nx = p.x + (pose.targetX - p.x) * followRate;
      const ny = p.y + (pose.targetY - p.y) * followRate;
      const nz = p.z + (pose.targetZ - p.z) * followRate;
      const nRotY = p.rotY + (pose.targetRotY - p.rotY) * followRate;
      const nScale = p.scale + (pose.targetScale - p.scale) * followRate;

      p.vx = (nx - p.x) / safeDt;
      p.vy = (ny - p.y) / safeDt;
      p.vz = (nz - p.z) / safeDt;
      p.vRotY = (nRotY - p.rotY) / safeDt;

      const ax = Math.max(-12, Math.min(12, (p.vx - prevVx) / safeDt));
      const ay = Math.max(-12, Math.min(12, (p.vy - prevVy) / safeDt));
      const az = Math.max(-12, Math.min(12, (p.vz - prevVz) / safeDt));

      p.x = nx;
      p.y = ny;
      p.z = nz;
      p.rotY = nRotY;
      p.scale = nScale;

      // 2. Ground-Truth World-Space Speed -> True Foot-Planted Walk Kinematics (Zero Treadmill!)
      const horizontalSpeed = Math.hypot(p.vx, p.vz);
      const turnSpeed = Math.abs(p.vRotY) * 0.42;
      const effectiveSpeed = horizontalSpeed + turnSpeed + Math.min(0.6, scrollSpeed * 0.65);

      // Smoothly ramp walkBlend in when moving and settle cleanly to 0 when stopped
      const desiredWalkBlend = clamp01(effectiveSpeed * 1.45);
      const blendRate = desiredWalkBlend > this.walkBlend ? 12 : 6.5;
      this.walkBlend += (desiredWalkBlend - this.walkBlend) * (1 - Math.exp(-blendRate * safeDt));

      // Advance walk cycle strictly proportional to physical travel speed & direction!
      const strideFreq = 4.8 + Math.min(5.2, effectiveSpeed * 2.4);
      this.walkPhase += safeDt * strideFreq * this.walkBlend * (scrollSpeed > 0.002 ? scrollDir : 1);

      // Natural step amplitude (higher knee lift while climbing the 2 wooden porch steps!)
      const stepAmp = (0.48 + pose.stepLiftFactor * 0.22) * this.walkBlend;
      const stride = Math.sin(this.walkPhase) * stepAmp;
      const doubleStep = Math.sin(this.walkPhase * 2);

      // Physical stance-phase vertical bob (rises cleanly over planted foot, lowers on passing)
      const verticalBob = Math.abs(Math.sin(this.walkPhase)) * (0.042 + pose.stepLiftFactor * 0.025) * this.walkBlend;
      // Weight shifts gently onto whichever boot is planted!
      const weightShift = Math.cos(this.walkPhase) * 0.042 * this.walkBlend;

      // 3. Natural Forward Lean into Motion + Gentle Stopping Inertia
      const forwardSpeedLocal = Math.min(2.2, horizontalSpeed) * scrollDir;
      const targetLeanX = clamp01(Math.abs(forwardSpeedLocal) * 0.5) * 0.095 * (forwardSpeedLocal >= 0 ? 1 : -0.5);
      const targetLeanZ = Math.max(-0.08, Math.min(0.08, -p.vx * 0.06));
      p.leanX += (targetLeanX - p.leanX) * (1 - Math.exp(-7 * safeDt));
      p.leanZ += (targetLeanZ - p.leanZ) * (1 - Math.exp(-7 * safeDt));

      // 4. Real Damped Pendulum & Spring-Damper Secondary Physics!
      // A. Girl's hanging lantern damped pendulum (reacts to acceleration, steps & stopping!)
      const gravityK = 22.0;
      const pendulumDamp = 3.6;
      const impulseX = (-az * 0.065) - Math.cos(this.walkPhase) * 0.55 * this.walkBlend + Math.sin(this.idleTime * 1.9) * 0.25;
      const impulseZ = (ax * 0.065) + Math.sin(this.walkPhase) * 0.35 * this.walkBlend + Math.cos(this.idleTime * 1.6) * 0.2;

      p.lanternVx += (-gravityK * p.lanternAx - pendulumDamp * p.lanternVx + impulseX) * safeDt;
      p.lanternAx = Math.max(-0.55, Math.min(0.55, p.lanternAx + p.lanternVx * safeDt));
      p.lanternVz += (-gravityK * p.lanternAz - pendulumDamp * p.lanternVz + impulseZ) * safeDt;
      p.lanternAz = Math.max(-0.45, Math.min(0.45, p.lanternAz + p.lanternVz * safeDt));

      // B. Knit scarf tails spring-damper (streams backward when walking, flutters softly in winter breeze)
      const windBreeze = smoothScroll < 0.38 ? 0.14 + Math.sin(this.idleTime * 3.1) * 0.09 : 0.03 + Math.sin(this.idleTime * 2.1) * 0.03;
      const scarfTarget = windBreeze + this.walkBlend * 0.22;
      p.scarfV += (34 * (scarfTarget - p.scarfA) - 5.2 * p.scarfV + (-ay * 0.03)) * safeDt;
      p.scarfA = Math.max(-0.15, Math.min(0.55, p.scarfA + p.scarfV * safeDt));

      // C. Hat pom-pom & braids vertical bounce spring
      const bounceDrive = doubleStep * 0.12 * this.walkBlend - ay * 0.015;
      p.hatBounceV += (42 * (bounceDrive - p.hatBounce) - 5.5 * p.hatBounceV) * safeDt;
      p.hatBounce = Math.max(-0.14, Math.min(0.14, p.hatBounce + p.hatBounceV * safeDt));

      const braidTarget = weightShift * 1.8 + Math.sin(this.idleTime * 2.2) * 0.025;
      p.braidSwayV += (28 * (braidTarget - p.braidSway) - 4.4 * p.braidSwayV) * safeDt;
      p.braidSway = Math.max(-0.24, Math.min(0.24, p.braidSway + p.braidSwayV * safeDt));

      // 5. Natural Periodic Eye Blinking
      this.blinkTimer -= safeDt;
      let eyeScaleY = 1;
      if (this.blinkTimer <= 0) {
        this.blinkProgress += safeDt * 9.5;
        if (this.blinkProgress < Math.PI) {
          eyeScaleY = Math.max(0.08, 1 - Math.sin(this.blinkProgress));
        } else {
          this.blinkProgress = 0;
          this.blinkTimer = 2.8 + Math.random() * 2.6;
        }
      }
      this.boy.eyeGroups.forEach((eg) => { eg.scale.y = eyeScaleY; });
      this.girl.eyeGroups.forEach((eg) => { eg.scale.y = eyeScaleY; });

      // 6. Apply Physical Joint Kinematics to Boy & Girl
      // Legs step smoothly with subtle phase lead & return cleanly to 0 when standing!
      this.boy.leftLeg.rotation.x = stride;
      this.boy.rightLeg.rotation.x = -stride;
      this.girl.leftLeg.rotation.x = -stride * 0.94;
      this.girl.rightLeg.rotation.x = stride * 0.94;

      // Lift leading foot subtly during stair climbing / high stride
      this.boy.leftLeg.position.y = 0.48 + Math.max(0, stride) * 0.08;
      this.boy.rightLeg.position.y = 0.48 + Math.max(0, -stride) * 0.08;
      this.girl.leftLeg.position.y = 0.47 + Math.max(0, -stride) * 0.08;
      this.girl.rightLeg.position.y = 0.47 + Math.max(0, stride) * 0.08;

      // Boy's outer arm swings opposite leg + gentle knock/welcome lift right as they reach the door!
      const atDoorThreshold = smoothScroll > 0.25 && smoothScroll < 0.34;
      const doorLift = atDoorThreshold ? Math.sin(clamp01((smoothScroll - 0.25) / 0.09) * Math.PI) * 0.48 : 0;
      this.boy.leftArm.rotation.x = -stride * 0.72 - doorLift;

      // Girl's lantern arm carries the lantern smoothly forward with damped pendulum physics!
      this.girl.rightArm.rotation.x = stride * 0.34 - 0.14 - doorLift * 0.25;
      this.girl.lanternPivot.rotation.x = -this.girl.rightArm.rotation.x * 0.55 + p.lanternAx;
      this.girl.lanternPivot.rotation.z = p.lanternAz;

      // Clasped inner arms remain lovingly synchronized & gently sway together
      const handSway = Math.sin(this.walkPhase) * 0.14 * this.walkBlend + Math.sin(this.idleTime * 1.8) * 0.025;
      this.boy.rightArm.rotation.x = handSway;
      this.girl.leftArm.rotation.x = handSway;

      // Torso breathing, weight-shift, forward walk lean & secondary spring motion
      const breath = Math.sin(this.idleTime * 2.2) * 0.011;
      this.boy.root.position.y = verticalBob;
      this.girl.root.position.y = verticalBob * 0.96;

      this.boy.torso.scale.y = 1 + breath;
      this.girl.torso.scale.y = 1 + breath;
      this.boy.torso.rotation.x = p.leanX;
      this.girl.torso.rotation.x = p.leanX * 0.95;
      this.boy.torso.rotation.z = weightShift + p.leanZ;
      this.girl.torso.rotation.z = -weightShift + p.leanZ;

      this.boy.scarfTail.rotation.x = p.scarfA;
      this.girl.scarfTail.rotation.x = p.scarfA * 0.95;
      this.boy.hatGroup.rotation.z = 0.06 + p.hatBounce;
      this.girl.hatGroup.rotation.z = -0.06 - p.hatBounce * 0.75;
      this.girl.braids.forEach((br, idx) => {
        br.rotation.z = (idx === 0 ? -1 : 1) * (0.04 + Math.abs(p.braidSway));
        br.rotation.x = p.scarfA * 0.45;
      });

      // Ground contact shadow responds physically to step height!
      const shadowTight = 1 - verticalBob * 2.2;
      this.groundShadow.scale.set(shadowTight, shadowTight, 1);
      this.groundShadow.material.opacity = 0.85 * shadowTight;

      // 7. Apply Integrated World Transform to Couple Root
      const idleTurn = smoothScroll >= 0.56 && smoothScroll < 0.78 ? Math.sin(this.idleTime * 0.65) * 0.1 : 0;
      this.coupleRoot.position.set(p.x, p.y, p.z);
      this.coupleRoot.rotation.y = p.rotY + idleTurn;
      this.coupleRoot.scale.setScalar(p.scale);

      // Affectionate glances & head anticipation (look up at house/doorway while entering, gaze at candle at end!)
      const glance = Math.sin(this.idleTime * 1.1) * 0.14;
      const lookUpHouse = smoothScroll < 0.44 ? -0.08 - doorOpen * 0.06 : 0;
      const lookCandle = smoothScroll > 0.78 ? -0.14 : 0;
      this.boy.headGroup.rotation.y = 0.13 + glance;
      this.girl.headGroup.rotation.y = -0.13 - glance;
      this.boy.headGroup.rotation.z = -0.035 + Math.sin(this.idleTime * 0.9) * 0.025;
      this.girl.headGroup.rotation.z = 0.035 - Math.sin(this.idleTime * 0.9) * 0.025;
      this.boy.headGroup.rotation.x = lookUpHouse + lookCandle;
      this.girl.headGroup.rotation.x = lookUpHouse + lookCandle;

      // 8. Reactive 3D Lighting (Porch/Doorway Golden Surge + Fireplace + Candlelight!)
      const lanternPulse = 1 + Math.sin(this.idleTime * 8.5) * 0.08;
      this.girl.lanternLight.intensity = 1.45 * lanternPulse;
      this.girl.lanternHalo.scale.setScalar(0.64 * lanternPulse);
      this.claspHalo.material.opacity = 0.34 + Math.sin(this.idleTime * 3.2) * 0.12 + this.walkBlend * 0.1;

      if (smoothScroll < 0.36) {
        this.hemiLight.intensity = 0.98;
        this.moonLight.intensity = 1.05;
        this.rimLight.intensity = 1.25 + doorOpen * 1.4;
        this.warmFrontLight.intensity = 1.7 + smoothScroll * 3.6 + doorOpen * 2.2;
        this.faceFillLight.intensity = 0.58;
        this.candleLight.intensity = 0;
      } else if (smoothScroll < 0.78) {
        const hearthFlicker = 1.9 + Math.sin(this.idleTime * 7.2) * 0.22;
        this.hemiLight.intensity = 0.88;
        this.moonLight.intensity = 0.45;
        this.rimLight.intensity = 0.95 + (1 - clamp01((smoothScroll - 0.36) / 0.18)) * 1.1;
        this.warmFrontLight.intensity = hearthFlicker;
        this.faceFillLight.intensity = 0.74;
        this.candleLight.intensity = 0.22;
      } else {
        const litAmt = candleState === 'burning' ? lightLevel : 0;
        const flicker = 1 + Math.sin(this.idleTime * 15) * 0.06;
        this.hemiLight.intensity = lerp(0.24, 0.9, litAmt);
        this.moonLight.intensity = lerp(0.18, 0.46, litAmt);
        this.rimLight.intensity = lerp(0.25, 1.05, litAmt);
        this.warmFrontLight.intensity = lerp(0.2, 1.35, litAmt);
        this.faceFillLight.intensity = lerp(0.16, 0.58, litAmt);
        this.candleLight.intensity = litAmt * 3.0 * flicker;
      }

      // 9. Floating 3D Golden Hearts above their Clasped Hands
      for (const hp of this.heartParticles) {
        const cycle = ((this.idleTime * hp.speed + hp.phase) % 2.4) / 2.4;
        hp.mesh.position.set(
          Math.sin(cycle * Math.PI * 2 + hp.phase) * 0.08,
          0.62 + cycle * 0.86,
          0.12
        );
        hp.mesh.rotation.y = this.idleTime * 1.4 + hp.phase;
        const s = Math.sin(cycle * Math.PI) * 0.82;
        hp.mesh.scale.setScalar(Math.max(0.001, s));
        hp.mesh.material.opacity = Math.sin(cycle * Math.PI) * 0.85;
      }

      // 10. Subtle Winter Breath Puffs & Stamped 3D Snow Footprints outside in the snow!
      const isColdOutside = smoothScroll < 0.33;
      const onSnowPath = smoothScroll > 0.006 && smoothScroll < 0.27;
      const currentStrideSign = Math.sin(this.walkPhase) >= 0 ? 1 : -1;

      // Stamp cute left/right boot prints into the snow whenever a step plants!
      if (onSnowPath && this.walkBlend > 0.16 && currentStrideSign !== this.prevStrideSign) {
        const footSide = currentStrideSign > 0 ? 1 : -1;
        const boyFootX = p.x - 0.37 * p.scale + footSide * 0.055 * p.scale;
        const girlFootX = p.x + 0.37 * p.scale - footSide * 0.052 * p.scale;
        const behindZ = p.z + 0.08 * p.scale;
        this.stampFootprint(boyFootX, p.y, behindZ, p.rotY, p.scale);
        this.stampFootprint(girlFootX, p.y, behindZ + 0.03 * p.scale, p.rotY, p.scale * 0.94);
      }
      this.prevStrideSign = currentStrideSign;

      // Fade footprints naturally over time and dissolve cleanly once inside the house
      const exteriorVisibility = 1 - clamp01((smoothScroll - 0.25) / 0.11);
      for (const fp of this.footprints) {
        if (!fp.mesh.visible) continue;
        fp.age += safeDt;
        const lifeFade = Math.max(0, 1 - fp.age / 9.5);
        const op = fp.baseOpacity * lifeFade * exteriorVisibility;
        if (op <= 0.01 || smoothScroll < 0.002) {
          fp.mesh.visible = false;
          fp.mesh.material.opacity = 0;
        } else {
          fp.mesh.material.opacity = op;
        }
      }

      for (const bp of this.breathPuffs) {
        if (!isColdOutside) {
          bp.sprite.material.opacity = 0;
          continue;
        }
        const cycle = ((this.idleTime * 0.34 + bp.phase) % 1.0);
        bp.sprite.position.set(
          bp.side + Math.sin(cycle * 3) * 0.04,
          1.22 + cycle * 0.26,
          0.26 + cycle * 0.16
        );
        const s = 0.08 + cycle * 0.22;
        bp.sprite.scale.set(s, s, 1);
        bp.sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.38;
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.ChristmasCouple3D = ChristmasCouple3D;
})();
