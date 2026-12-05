/*
 * Illuminated Deck — scenes (animated backdrops that follow the time of day).
 *   light: parchment, map
 *   dark:  night (alias castle), library, forest, sea
 *   image: used automatically when a slide sets `background: "images/…"`
 * Static layers are painted into off-screen buffers and repainted only when the
 * time of day moves on (every 15 minutes) — the sky itself is painted live.
 */
(function () {
  "use strict";
  const D = (window.Deck = window.Deck || {});
  const O = D.Orn;
  const W = D.W, H = D.H;
  const SC = D.scenes;

  // ------------------------------------------------------------------ shared helpers
  const buffers = {};
  /** Off-screen layer, rebuilt whenever `key` changes (e.g. the time of day). */
  function buffer(name, key, w, h, build) {
    const b = buffers[name];
    if (b && b.key === key) return b.g;
    if (b) b.g.remove();
    const g = createGraphics(w, h);
    g.pixelDensity(1);
    build(g);
    buffers[name] = { key, g };
    return g;
  }
  function gradV(g, y0, y1, stops) {
    const ctx = g.drawingContext;
    const gr = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    ctx.fillStyle = gr;
    ctx.fillRect(0, y0, g.width, y1 - y0);
  }
  function radial(g, x, y, r0, r1, stops) {
    const ctx = g.drawingContext;
    const gr = ctx.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, g.width, g.height);
  }
  function withAlpha(a, fn) {
    if (a <= 0.01) return;
    push();
    drawingContext.globalAlpha = a;
    fn();
    pop();
  }

  const PX = { x: 0, y: 0, frame: -1 };
  function parallax(c) {
    if (PX.frame !== frameCount) {
      PX.frame = frameCount;
      const tx = c.mx > -999 ? (c.mx - W / 2) / (W / 2) : 0;
      const ty = c.my > -999 ? (c.my - H / 2) / (H / 2) : 0;
      PX.x += (tx - PX.x) * 0.04;
      PX.y += (ty - PX.y) * 0.04;
    }
    return PX;
  }
  function tick(scene, c, fn) {
    if (scene._frame === frameCount) return;
    const dt = Math.min(0.05, (deltaTime || 16) / 1000);
    scene._frame = frameCount;
    fn(dt);
  }
  const reduceN = (n) => (D.state.reduced ? Math.round(n * 0.3) : n);

  /** Shared star field (transparent), faded in and out by the time of day. */
  function starField(seed, maxY) {
    return buffer("stars" + seed, 1, W, H, (g) => {
      g.clear();
      const rnd = D.rng(seed);
      g.noStroke();
      for (let i = 0; i < 1400; i++) {
        const band = Math.abs(rnd() - 0.5) < 0.18;
        const x = rnd() * W, y = band ? x * 0.35 + (rnd() - 0.5) * 260 : rnd() * maxY;
        g.fill(230, 220, 255, 255 * (0.08 + rnd() * 0.3));
        g.circle(x, y, rnd() * 1.8 + 0.4);
      }
    });
  }

  function paperBase(g, seed, light) {
    const rnd = D.rng(seed);
    g.background(light ? "#f4ecdc" : "#211c2b");
    radial(g, W * 0.5, H * 0.45, 50, W * 0.7, [[0, light ? "rgba(255,250,236,0.9)" : "rgba(60,50,70,0.5)"], [1, "rgba(0,0,0,0)"]]);
    g.noStroke();
    for (let i = 0; i < 420; i++) {
      g.fill(150, 110, 60, 255 * (0.012 + rnd() * 0.03));
      const r = 20 + rnd() * 220;
      g.ellipse(rnd() * W, rnd() * H, r, r * (0.6 + rnd() * 0.8));
    }
    g.strokeWeight(1);
    for (let i = 0; i < 1800; i++) {
      g.stroke(120, 90, 50, 255 * (0.03 + rnd() * 0.05));
      const x = rnd() * W, y = rnd() * H, a = rnd() * Math.PI, l = 4 + rnd() * 14;
      g.line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    g.noStroke();
    for (let i = 0; i < 40; i++) {
      g.fill(130, 80, 30, 255 * (0.05 + rnd() * 0.08));
      g.circle(rnd() * W, rnd() * H, 2 + rnd() * 6);
    }
    radial(g, W / 2, H / 2, H * 0.45, W * 0.72, [[0, "rgba(0,0,0,0)"], [1, "rgba(110,70,30,0.38)"]]);
  }

  function motes(n, seed) {
    const rnd = D.rng(seed);
    const list = [];
    for (let i = 0; i < n; i++) list.push({ x: rnd() * W, y: rnd() * H, r: 1.5 + rnd() * 3, ph: rnd() * 10, vx: 0, vy: 0 });
    return list;
  }
  function moveMotes(list, dt, c, speed, repel) {
    list.forEach((m) => {
      m.vx += (noise(m.ph, c.T * 0.15) - 0.5) * 18 * dt;
      m.vy += (noise(m.ph + 40, c.T * 0.15) - 0.55) * 18 * dt - speed * dt;
      const dx = m.x - c.mx, dy = m.y - c.my, d = Math.hypot(dx, dy);
      if (d < repel && d > 0.1) {
        const f = (1 - d / repel) * 900 * dt;
        m.vx += (dx / d) * f; m.vy += (dy / d) * f;
      }
      m.vx *= 0.96; m.vy *= 0.96;
      m.x += m.vx * dt * 10; m.y += m.vy * dt * 10;
      if (m.y < -20) { m.y = H + 20; m.x = Math.random() * W; }
      if (m.y > H + 20) m.y = -20;
      if (m.x < -20) m.x = W + 20;
      if (m.x > W + 20) m.x = -20;
    });
  }

  /**
   * Window light falling across a page. Morning light comes from the left, afternoon
   * from the right; it warms toward dawn and dusk and turns to faint moonlight at night.
   */
  function pageLight(c, st) {
    const ctx = drawingContext;
    const fromLeft = st.h < 12.5 || st.h >= 22;
    const lit = st.day > 0.08;
    const col = lit ? D.mix("#fff6d6", "#ffb064", st.warm * 0.85) : "#c8d4ff";
    const br = (lit ? 0.07 + 0.05 * st.day : 0.05) * (1 + 0.25 * Math.sin(c.T * 0.4));
    const x0 = fromLeft ? W * 0.08 : W * 0.92, x1 = fromLeft ? W * 0.36 : W * 0.64;
    const x2 = fromLeft ? W * 0.82 : W * 0.18, x3 = fromLeft ? W * 0.5 : W * 0.5;
    const gr = ctx.createLinearGradient(fromLeft ? W * 0.2 : W * 0.8, 0, fromLeft ? W * 0.6 : W * 0.4, H);
    gr.addColorStop(0, D.rgba(col, br * 2));
    gr.addColorStop(1, D.rgba(col, 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x0, -10); ctx.lineTo(x1, -10); ctx.lineTo(x2, H + 10); ctx.lineTo(x3, H + 10);
    ctx.closePath(); ctx.fill();
    // dawn/dusk blush and night-time shade, kept light enough for dark ink to read
    if (st.warm > 0.05) { noStroke(); D.fill("#ff9a5c", 0.06 * st.warm); rect(0, 0, W, H); }
    const night = 1 - Math.min(1, st.day * 1.6);
    if (night > 0.02) {
      noStroke(); D.fill("#1d2340", 0.13 * night); rect(0, 0, W, H);
      O.glow(fromLeft ? W - 80 : 80, H - 60, 520, "#ffb35c", 0.16 * night);
    }
  }

  // ------------------------------------------------------------------ parchment
  SC.parchment = {
    tone: "light",
    draw(c) {
      const self = this;
      const st = D.sky.state();
      const g = buffer("paper", 1, W, H, (g) => paperBase(g, 31, true));
      image(g, 0, 0);
      if (!self.motes) self.motes = motes(reduceN(70), 5);
      tick(self, c, (dt) => moveMotes(self.motes, dt, c, 0.4, 140));
      pageLight(c, st);
      noStroke();
      self.motes.forEach((m) => {
        D.fill(st.day > 0.1 ? "#b0862f" : "#6f7bb0", 0.25 + 0.25 * Math.sin(c.T * 1.5 + m.ph));
        circle(m.x, m.y, m.r);
      });
      if (c.slide.border !== false) O.vineBorder(c);
    },
  };

  // ------------------------------------------------------------------ map
  function landShape(cx, cy, r, seed) {
    const pts = [];
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const n = noise(seed + Math.cos(a) * 1.4, seed + Math.sin(a) * 1.4);
      const rr = r * (0.55 + n * 0.9);
      pts.push([cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr * 0.8]);
    }
    return pts;
  }
  const COMPASS = { x: W - 205, y: H - 205 };
  SC.map = {
    tone: "light",
    draw(c) {
      const st = D.sky.state();
      const g = buffer("map", 1, W, H, (g) => {
        paperBase(g, 77, true);
        noiseSeed(42);
        g.strokeWeight(1);
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI) / 8;
          g.stroke(110, 70, 30, 40);
          g.line(COMPASS.x, COMPASS.y, COMPASS.x + Math.cos(a) * 2600, COMPASS.y + Math.sin(a) * 2600);
        }
        const lands = [landShape(380, 330, 200, 3), landShape(1250, 760, 260, 11), landShape(1560, 230, 110, 23), landShape(260, 880, 90, 31)];
        const rnd = D.rng(9);
        lands.forEach((pts) => {
          const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
          [1.09, 1.05].forEach((k, i) => {
            g.noFill();
            g.stroke(60, 40, 22, 40 + i * 30);
            g.strokeWeight(1.2);
            g.beginShape();
            pts.forEach((p) => g.vertex(mx + (p[0] - mx) * k, my + (p[1] - my) * k));
            g.endShape(CLOSE);
          });
          g.fill(226, 205, 160, 200);
          g.stroke(60, 40, 22, 200);
          g.strokeWeight(2.2);
          g.beginShape();
          pts.forEach((p) => g.vertex(p[0], p[1]));
          g.endShape(CLOSE);
          const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
          const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
          for (let k = 0; k < 26; k++) {
            const x = D.lerp(bx0, bx1, 0.2 + rnd() * 0.6), y = D.lerp(by0, by1, 0.25 + rnd() * 0.5);
            g.stroke(60, 40, 22, 170);
            g.strokeWeight(1.6);
            if (rnd() < 0.55) {
              const s = 10 + rnd() * 12;
              g.noFill();
              g.line(x - s, y, x, y - s * 1.2); g.line(x, y - s * 1.2, x + s, y);
              g.line(x, y - s * 1.2, x + s * 0.3, y - s * 0.3);
            } else {
              g.fill(150, 160, 110, 120);
              g.circle(x, y - 6, 12); g.line(x, y, x, y + 5);
            }
          }
        });
        g.noFill();
        g.stroke(60, 40, 22, 210);
        g.strokeWeight(2);
        g.rect(34, 34, W - 68, H - 68);
        g.strokeWeight(1);
        g.rect(48, 48, W - 96, H - 96);
        g.noStroke();
        for (let x = 48, i = 0; x < W - 48; x += 40, i++) if (i % 2) { g.fill(60, 40, 22, 160); g.rect(x, 36, 40, 10); g.rect(x, H - 46, 40, 10); }
        for (let y = 48, i = 0; y < H - 48; y += 40, i++) if (i % 2) { g.fill(60, 40, 22, 160); g.rect(36, y, 10, 40); g.rect(W - 46, y, 10, 40); }
        noiseSeed(Date.now() % 100000);
      });
      image(g, 0, 0);
      const pal = c.pal;
      // sea serpent
      push();
      noFill();
      D.stroke("#3c2814", 0.75);
      strokeWeight(3);
      const sx = 560, sy = 960;
      for (let k = 0; k < 3; k++) {
        const bob = Math.sin(c.T * 1.6 - k * 0.9) * 6;
        arc(sx + k * 46, sy + bob, 36, 40 + bob, PI, TWO_PI);
      }
      const hb = Math.sin(c.T * 1.6 + 0.9) * 6;
      beginShape(); vertex(sx - 18, sy + hb); bezierVertex(sx - 30, sy - 40 + hb, sx - 60, sy - 34 + hb, sx - 66, sy - 20 + hb); endShape();
      noStroke(); D.fill("#3c2814", 0.75); circle(sx - 52, sy - 30 + hb, 6);
      pop();
      // compass rose turning toward the pointer
      const { x: cx, y: cy } = COMPASS;
      if (this.ang == null) this.ang = 0;
      const target = c.mx > -999 ? Math.atan2(c.my - cy, c.mx - cx) + HALF_PI : Math.sin(c.T * 0.3) * 0.2;
      let da = target - this.ang;
      while (da > PI) da -= TWO_PI;
      while (da < -PI) da += TWO_PI;
      tick(this, c, () => (this.ang += da * 0.03));
      push();
      translate(cx, cy);
      scale(0.82);
      rotate(this.ang);
      noStroke();
      for (let i = 0; i < 16; i++) {
        const a = (i * PI) / 8 - HALF_PI;
        const r = i % 4 === 0 ? 150 : i % 2 === 0 ? 105 : 70;
        const w = i % 4 === 0 ? 20 : 12;
        [[1, pal.gold], [-1, pal.accent]].forEach(([s, col]) => {
          D.fill(col, i % 4 === 0 ? 1 : 0.8);
          triangle(0, 0, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + (s * w) / r) * w * 1.8, Math.sin(a + (s * w) / r) * w * 1.8);
        });
      }
      noFill(); D.stroke(pal.ink, 0.7); strokeWeight(2); circle(0, 0, 220); strokeWeight(1); circle(0, 0, 232);
      noStroke(); D.fill(pal.ink);
      D.setFont(D.F.display, 30, false, true);
      textAlign(CENTER, CENTER);
      text("N", 0, -178);
      D.fill(pal.surface); circle(0, 0, 16); D.fill(pal.gold); O.star4(0, 0, 7, 2);
      pop();
      if (!this.motes) this.motes = motes(reduceN(40), 8);
      tick(this, c, (dt) => moveMotes(this.motes, dt, c, 0.4, 140));
      pageLight(c, st);
      noStroke();
      this.motes.forEach((m) => { D.fill("#b0862f", 0.3); circle(m.x, m.y, m.r); });
    },
  };

  // ------------------------------------------------------------------ night / castle
  const WINDOWS = [[1500, 640], [1540, 640], [1460, 740], [1580, 740], [1520, 470], [1700, 600], [1300, 620], [1360, 760], [1660, 770]];
  SC.night = {
    tone: "dark",
    draw(c) {
      const self = this;
      const st = D.sky.state();
      const P = parallax(c);
      const far = buffer("castleFar", st.key, W + 120, H, (g) => {
        g.clear();
        g.noStroke();
        [[st.far, 760, 0.003, 70], [st.far2, 840, 0.005, 50]].forEach(([col, base, f, amp], li) => {
          g.fill(col);
          g.beginShape();
          g.vertex(0, H);
          for (let x = 0; x <= W + 120; x += 20) g.vertex(x, base + Math.sin(x * f + li * 2) * amp + Math.sin(x * f * 3.1) * amp * 0.3);
          g.vertex(W + 120, H);
          g.endShape(CLOSE);
        });
        g.fill(st.castle);
        const by = 830;
        g.beginShape(); g.vertex(1060, H); g.bezierVertex(1250, 820, 1700, 790, W + 120, 860); g.vertex(W + 120, H); g.endShape(CLOSE);
        const tower = (x, w, top, roof) => {
          g.rect(x - w / 2, top, w, by - top + 40);
          if (roof) g.triangle(x - w / 2 - 10, top, x + w / 2 + 10, top, x, top - w * 1.5);
          else for (let k = 0; k < 4; k++) g.rect(x - w / 2 + k * (w / 3.5), top - 16, w / 7, 16);
        };
        g.rect(1420, 600, 200, 260);
        for (let k = 0; k < 7; k++) g.rect(1420 + k * 30, 584, 16, 18);
        g.rect(1290, 700, 420, 160);
        for (let k = 0; k < 14; k++) g.rect(1290 + k * 30, 686, 16, 16);
        tower(1300, 64, 520, true);
        tower(1700, 70, 500, true);
        tower(1520, 90, 400, true);
        tower(1460, 46, 470, false);
        tower(1600, 50, 455, false);
        g.stroke(st.castle); g.strokeWeight(3);
        [[1300, 424], [1700, 395], [1520, 265]].forEach(([x, y]) => g.line(x, y, x, y - 50));
        // pennants
        g.noStroke(); g.fill(D.mix("#a8242a", st.castle, 0.35));
        [[1300, 374], [1700, 345], [1520, 215]].forEach(([x, y]) => g.triangle(x, y, x + 34, y + 8, x, y + 16));
      });
      const near = buffer("castleNear", st.key, W + 160, H, (g) => {
        g.clear();
        g.noStroke();
        g.fill(st.near);
        g.beginShape();
        g.vertex(0, H);
        for (let x = 0; x <= W + 160; x += 16) g.vertex(x, 965 + Math.sin(x * 0.004) * 30 + Math.sin(x * 0.013) * 10);
        g.vertex(W + 160, H);
        g.endShape(CLOSE);
        const rnd = D.rng(12);
        for (let x = 0; x < W + 160; x += 26 + rnd() * 50) {
          if (x > 300 && x < 1500 && rnd() < 0.7) continue;
          const h = 80 + rnd() * 120, y = 975 + Math.sin(x * 0.004) * 30;
          for (let k = 0; k < 4; k++) g.triangle(x - h * 0.28 * (1 - k * 0.15), y - k * h * 0.22, x + h * 0.28 * (1 - k * 0.15), y - k * h * 0.22, x, y - h * 0.45 - k * h * 0.22);
        }
      });

      D.sky.paint(st);
      withAlpha(st.stars, () => image(starField(4, H * 0.8), -P.x * 4, 0));
      if (!self.stars) {
        const rnd = D.rng(21);
        self.stars = [];
        for (let i = 0; i < reduceN(110); i++) self.stars.push({ x: rnd() * W, y: rnd() * 700, r: 1 + rnd() * 2.6, ph: rnd() * 10, big: rnd() < 0.12 });
        self.embers = [];
        for (let i = 0; i < reduceN(36); i++) self.embers.push({ x: Math.random() * W, y: H + Math.random() * H, v: 20 + Math.random() * 40, ph: Math.random() * 9, r: 1.5 + Math.random() * 2.5 });
        self.shoot = null;
        self.birds = [];
        for (let i = 0; i < 5; i++) self.birds.push({ x: Math.random() * W, y: 160 + Math.random() * 260, v: 40 + Math.random() * 30, ph: Math.random() * 6 });
      }
      tick(self, c, (dt) => {
        self.embers.forEach((e) => {
          e.y -= e.v * dt; e.x += Math.sin(c.T * 1.3 + e.ph) * 12 * dt;
          if (e.y < 380) { e.y = H + 20; e.x = Math.random() * W; }
        });
        if (!self.shoot && st.stars > 0.6 && Math.random() < dt / 9) self.shoot = { x: 200 + Math.random() * 1200, y: 60 + Math.random() * 220, t: 0 };
        if (self.shoot) { self.shoot.t += dt; if (self.shoot.t > 0.9) self.shoot = null; }
        self.birds.forEach((b) => { b.x += b.v * dt; if (b.x > W + 60) { b.x = -60; b.y = 160 + Math.random() * 260; } });
      });
      noStroke();
      if (st.stars > 0.02) {
        self.stars.forEach((s) => {
          const nearP = Math.exp(-Math.hypot(c.mx - s.x, c.my - s.y) / 140);
          const tw = (0.45 + 0.55 * Math.abs(Math.sin(c.T * (0.6 + s.ph * 0.07) + s.ph)) + nearP * 0.8) * st.stars;
          const x = s.x - P.x * 8, y = s.y - P.y * 5;
          D.fill("#fff6e0", Math.min(1, tw));
          if (s.big) { O.star4(x, y, s.r * 3.2 * tw, s.r * 0.6); O.glow(x, y, s.r * 8, "#fff0c8", 0.15 * tw); }
          else circle(x, y, s.r * 1.4 * Math.min(1.4, tw));
        });
      }
      if (self.shoot) {
        const s = self.shoot, k = s.t / 0.9;
        const x = s.x + k * 520, y = s.y + k * 200;
        const ctx = drawingContext;
        const gr = ctx.createLinearGradient(x - 220, y - 85, x, y);
        gr.addColorStop(0, "rgba(255,240,210,0)");
        gr.addColorStop(1, `rgba(255,240,210,${0.85 * (1 - k)})`);
        ctx.strokeStyle = gr; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x - 220, y - 85); ctx.lineTo(x, y); ctx.stroke();
      }
      // by day, birds wheel over the hills
      if (st.day > 0.2) {
        push(); noFill(); D.stroke(st.castle, 0.7 * st.day); strokeWeight(2.5);
        self.birds.forEach((b) => {
          const f = Math.sin(c.T * 5 + b.ph) * 8;
          beginShape(); vertex(b.x - 14, b.y - f); vertex(b.x, b.y); vertex(b.x + 14, b.y - f); endShape();
        });
        pop();
      }
      // the dragon crosses the sky every 20 seconds
      const cyc = (c.T % 20) / 9;
      if (cyc < 1 && !c.reduced) {
        const dx = D.lerp(-320, W + 320, cyc);
        const dy = 250 + Math.sin(cyc * Math.PI * 2) * 50 - Math.sin(cyc * Math.PI) * 60;
        O.dragon(dx, dy, 0.9, Math.sin(c.T * 6.5), st.castle);
      }
      image(far, -60 - P.x * 18, 0);
      const fx = -P.x * 18;
      if (st.glow > 0.02) {
        WINDOWS.forEach(([x, y], i) => {
          const fl = (0.6 + 0.4 * noise(i * 3.3, c.T * 1.5)) * st.glow;
          O.glow(x + fx, y, 26, "#ffb35c", 0.35 * fl);
          D.fill("#ffcf7a", fl);
          rect(x + fx - 5, y - 9, 10, 16, 5, 5, 0, 0);
        });
      }
      noStroke();
      const mist = D.mix("#b9a9d6", "#ffffff", st.day * 0.6);
      for (let k = 0; k < 5; k++) {
        const x = ((c.T * (8 + k * 3) + k * 500) % (W + 900)) - 450;
        D.fill(mist, 0.035 + 0.03 * st.day);
        ellipse(x, 850 + k * 22, 900, 70);
      }
      image(near, -80 - P.x * 36, 0);
      const emberA = 1 - st.day * 0.85;
      self.embers.forEach((e) => {
        const a = D.clamp((e.y - 380) / 400) * (0.5 + 0.5 * Math.sin(c.T * 3 + e.ph)) * emberA;
        O.glow(e.x, e.y, e.r * 6, "#ff9a3c", 0.35 * a);
        D.fill("#ffc070", a);
        circle(e.x, e.y, e.r);
      });
      D.sky.dayPool(st);
    },
  };
  SC.castle = SC.night;

  // ------------------------------------------------------------------ library
  SC.library = {
    tone: "dark",
    draw(c) {
      const self = this;
      const st = D.sky.state();
      const g = buffer("library", 1, W, H, (g) => {
        gradV(g, 0, H, [[0, "#140d09"], [1, "#24170f"]]);
        const rnd = D.rng(66);
        const cols = ["#5a1f1a", "#1f3a2b", "#1d2a44", "#6b4a1c", "#3b2238", "#4a2e1c", "#2c2c2c", "#7a5a2a"];
        self.gilt = [];
        [250, 520, 790, 1060].forEach((sy) => {
          let x = 10;
          while (x < W) {
            const w = 18 + rnd() * 26, h = 150 + rnd() * 80;
            if (rnd() < 0.06) { x += 30 + rnd() * 50; continue; }
            const col = cols[Math.floor(rnd() * cols.length)];
            const lean = rnd() < 0.05 ? (rnd() - 0.5) * 0.25 : 0;
            g.push();
            g.translate(x + w / 2, sy);
            g.rotate(lean);
            g.noStroke();
            g.fill(col);
            g.rect(-w / 2, -h, w, h, 2);
            g.fill(0, 0, 0, 60);
            g.rect(w / 2 - 4, -h, 4, h);
            g.fill(214, 178, 106, 150);
            g.rect(-w / 2, -h + 14, w, 3);
            g.rect(-w / 2, -26, w, 3);
            if (rnd() < 0.5) g.rect(-w / 2 + 4, -h * 0.6, w - 8, 12);
            g.pop();
            self.gilt.push([x + w / 2, sy - h + 15]);
            x += w + 1;
          }
          g.noStroke();
          g.fill("#3a2415");
          g.rect(0, sy, W, 22);
          g.fill(0, 0, 0, 90);
          g.rect(0, sy + 22, W, 12);
        });
        radial(g, W / 2, H * 0.48, 120, W * 0.62, [[0, "rgba(8,5,4,0.86)"], [0.55, "rgba(8,5,4,0.62)"], [1, "rgba(8,5,4,0.25)"]]);
      });
      image(g, 0, 0);
      // daylight through a high window (from the left in the morning, the right after noon)
      const sun = Math.max(0, st.day - 0.1);
      if (sun > 0) {
        const ctx = drawingContext;
        const fromLeft = st.h < 12.5;
        const col = D.mix("#fff1cc", "#ffaa60", st.warm);
        const x0 = fromLeft ? 0 : W;
        const gr = ctx.createLinearGradient(x0, 0, fromLeft ? W * 0.55 : W * 0.45, H);
        gr.addColorStop(0, D.rgba(col, 0.14 * sun));
        gr.addColorStop(1, D.rgba(col, 0));
        ctx.fillStyle = gr;
        ctx.beginPath();
        const s = fromLeft ? 1 : -1;
        ctx.moveTo(x0, 0); ctx.lineTo(x0 + s * 520, 0); ctx.lineTo(x0 + s * 1500, H); ctx.lineTo(x0 + s * 700, H);
        ctx.closePath(); ctx.fill();
      } else {
        noStroke(); D.fill("#05040a", 0.18 * (1 - st.day)); rect(0, 0, W, H);
      }
      if (c.mx > -999) O.glow(c.mx, c.my, 300, "#ffcf8a", 0.12);
      if (!self.glints) self.glints = [];
      tick(self, c, (dt) => {
        if (self.gilt && Math.random() < dt * 1.4) {
          const p = self.gilt[Math.floor(Math.random() * self.gilt.length)];
          self.glints.push({ x: p[0], y: p[1], age: 0 });
        }
        self.glints.forEach((gl) => (gl.age += dt));
        self.glints = self.glints.filter((gl) => gl.age < 0.9);
        if (!self.motes) self.motes = motes(reduceN(55), 3);
        moveMotes(self.motes, dt, c, 0.25, 120);
      });
      noStroke();
      self.glints.forEach((gl) => {
        const k = Math.sin((gl.age / 0.9) * Math.PI);
        D.fill("#fff1c4", k);
        O.star4(gl.x, gl.y, 10 * k, 2);
      });
      (self.motes || []).forEach((m) => {
        const warm = Math.max(Math.exp(-Math.hypot(m.x - 130, m.y - 830) / 420), Math.exp(-Math.hypot(m.x - 1790, m.y - 870) / 380));
        D.fill("#ffd59a", 0.12 + 0.6 * warm + 0.25 * sun);
        circle(m.x, m.y, m.r);
      });
      if (c.slide.candles !== false) {
        O.candle(120, 1040, 200, c, { seed: 0 });
        O.candle(200, 1050, 130, c, { seed: 4 });
        O.candle(1800, 1040, 170, c, { seed: 8 });
      }
    },
  };

  // ------------------------------------------------------------------ forest
  function pine(g, x, base, h) {
    for (let k = 0; k < 5; k++) {
      const w = h * 0.32 * (1 - k * 0.14);
      const y = base - k * h * 0.17;
      g.triangle(x - w, y, x + w, y, x, y - h * 0.34);
    }
    g.rect(x - h * 0.02, base, h * 0.04, h * 0.08);
  }
  SC.forest = {
    tone: "dark",
    draw(c) {
      const self = this;
      const st = D.sky.state();
      const tint = (hex, k) => D.mix(hex, "#16322a", k);
      const colsL = [tint(st.far, 0.45), tint(st.far2, 0.55), D.mix(st.near, "#030806", 0.4)];
      const layers = [[760, 0.65, 5], [860, 0.85, 13], [980, 1.1, 27]].map(([base, sc, seed], li) =>
        buffer("forest" + li, st.key, W + 200, H, (g) => {
          g.clear();
          g.noStroke();
          g.fill(colsL[li]);
          g.rect(0, base, W + 200, H - base);
          const rnd = D.rng(seed);
          for (let x = -40; x < W + 240; x += (li === 2 ? 70 : 40) + rnd() * 60) {
            if (li === 2 && x > 420 && x < 1500 && rnd() < 0.85) continue;
            pine(g, x, base + 10, (180 + rnd() * 180) * sc);
          }
        })
      );
      const P = parallax(c);
      D.sky.paint(st, { top: D.mix(st.top, "#0b2a2a", 0.25), mid: D.mix(st.mid, "#1d3b3a", 0.25), horizon: 800 });
      withAlpha(st.stars, () => image(starField(91, H * 0.6), 0, 0));
      image(layers[0], -100 - P.x * 10, 0);
      noStroke();
      const mist = D.mix("#cfe3dc", "#ffffff", st.day * 0.5);
      for (let k = 0; k < 6; k++) {
        const x = ((c.T * (10 + k * 4) + k * 420) % (W + 1000)) - 500;
        D.fill(mist, 0.045 + 0.03 * st.day);
        ellipse(x, 780 + k * 40, 1100, 90);
      }
      image(layers[1], -100 - P.x * 22, 0);
      if (!self.flies) {
        self.flies = [];
        for (let i = 0; i < reduceN(48); i++) self.flies.push({ x: Math.random() * W, y: 420 + Math.random() * 560, ph: Math.random() * 99, vx: 0, vy: 0 });
      }
      tick(self, c, (dt) => {
        self.flies.forEach((f) => {
          const a = noise(f.ph, c.T * 0.25) * TWO_PI * 2;
          f.vx += Math.cos(a) * 30 * dt; f.vy += Math.sin(a) * 30 * dt;
          const dx = f.x - c.mx, dy = f.y - c.my, d = Math.hypot(dx, dy);
          if (d < 170 && d > 0.1) { f.vx += (dx / d) * 260 * dt; f.vy += (dy / d) * 260 * dt; }
          f.vx *= 0.95; f.vy *= 0.95;
          f.x += f.vx * dt * 6; f.y += f.vy * dt * 6;
          if (f.x < -30) f.x = W + 30; if (f.x > W + 30) f.x = -30;
          if (f.y < 300) f.vy += 20 * dt; if (f.y > H - 40) f.vy -= 20 * dt;
        });
      });
      // fireflies after dark; drifting golden pollen in daylight
      const nightA = 1 - Math.min(1, st.day * 1.4);
      self.flies.forEach((f, i) => {
        if (nightA > 0.02) {
          const b = Math.max(0, Math.sin(c.T * 1.7 + f.ph)) ** 2 * nightA;
          O.glow(f.x, f.y, 26, "#d9f27a", 0.45 * b);
          D.fill("#f3ffc0", (0.25 + 0.75 * b) * nightA);
          circle(f.x, f.y, 3.5);
        }
        if (st.day > 0.2 && i % 2 === 0) {
          D.fill("#fff2b0", 0.5 * st.day);
          circle(f.x, f.y - 40, 2.6);
        }
      });
      image(layers[2], -100 - P.x * 40, 0);
      D.sky.dayPool(st);
    },
  };

  // ------------------------------------------------------------------ sea
  SC.sea = {
    tone: "dark",
    draw(c) {
      const st = D.sky.state();
      D.sky.paint(st, { horizon: 660 });
      withAlpha(st.stars, () => image(starField(55, 420), 0, 0));
      const b = st.body;
      noStroke();
      const seaTop = D.mix(D.mix(st.mid, "#0a1830", 0.5), st.hor, 0.15);
      D.fill(D.mix(seaTop, "#04030a", 0.2));
      rect(0, 660, W, H - 660);
      // light road on the water under the sun or moon
      for (let k = 0; k < 26; k++) {
        const y = 680 + k * 15;
        const w = 30 + k * 7 + Math.sin(c.T * 2 + k) * 20;
        D.fill(b.kind === "sun" ? D.mix(b.col, "#ffffff", 0.3) : "#ffe9c4", (b.kind === "sun" ? 0.35 : 0.25) * (1 - k / 26) * Math.max(0.25, b.alt));
        rect(b.x - w / 2 + Math.sin(c.T * 1.3 + k * 0.7) * 14, y, w, 3, 2);
      }
      const cols = [0, 1, 2, 3, 4, 5].map((i) => D.mix(seaTop, "#04030a", 0.15 + i * 0.15));
      const waveY = (li, x) => {
        const base = 680 + li * 72;
        let y = base + Math.sin(x * 0.006 + c.T * (0.6 + li * 0.15) + li) * (6 + li * 3) + Math.sin(x * 0.017 - c.T * 1.1 + li * 2) * (3 + li * 1.5);
        const d = Math.abs(x - c.mx);
        if (c.my > base - 120 && c.my < base + 120 && d < 260) y += Math.sin(x * 0.05 - c.T * 6) * 10 * (1 - d / 260);
        return y;
      };
      const hull = D.mix(st.near, "#000000", 0.2), sail = D.mix(st.castle, st.mid, 0.25);
      cols.forEach((col, li) => {
        D.fill(col);
        beginShape();
        vertex(0, H);
        for (let x = 0; x <= W; x += 24) vertex(x, waveY(li, x));
        vertex(W, H);
        endShape(CLOSE);
        D.fill("#e6d9ff", 0.08 + 0.08 * st.day);
        for (let x = (li * 97) % 140; x < W; x += 140) circle(x, waveY(li, x) + 3, 3);
        if (li === 1) {
          const sx = ((c.T * 22) % (W + 600)) - 300;
          const sy = waveY(1, sx);
          const slope = Math.atan2(waveY(1, sx + 20) - waveY(1, sx - 20), 40);
          push();
          translate(sx, sy + 4);
          rotate(slope);
          D.fill(hull);
          beginShape(); vertex(-110, -20); vertex(110, -20); vertex(80, 18); vertex(-90, 18); endShape(CLOSE);
          rect(-4, -190, 6, 172);
          rect(-64, -150, 5, 130);
          rect(56, -140, 5, 120);
          D.fill(sail);
          [[0, -180, 80, 70], [0, -100, 96, 70], [-62, -140, 60, 54], [58, -130, 56, 50]].forEach(([x, y, w, h]) => {
            beginShape(); vertex(x - w / 2, y); bezierVertex(x - w / 2 + 6, y + h * 0.5, x + w / 2 - 6, y + h * 0.5, x + w / 2, y);
            vertex(x + w / 2 + 4, y + h); vertex(x - w / 2 - 4, y + h); endShape(CLOSE);
          });
          D.fill("#a8242a"); triangle(0, -192, 34, -184 + Math.sin(c.T * 5) * 4, 0, -176);
          O.glow(-96, -26, 40, "#ffb35c", (0.5 + 0.2 * Math.sin(c.T * 3)) * st.glow);
          pop();
        }
      });
      noFill();
      D.stroke(D.mix(st.castle, "#000000", 0.3), 0.85);
      strokeWeight(3);
      for (let k = 0; k < 3; k++) {
        const gx = ((c.T * (40 + k * 12) + k * 600) % (W + 400)) - 200, gy = 330 + k * 60 + Math.sin(c.T + k) * 20;
        const f = Math.sin(c.T * 6 + k) * 10;
        beginShape(); vertex(gx - 22, gy - f); vertex(gx, gy); vertex(gx + 22, gy - f); endShape();
      }
      D.sky.dayPool(st);
    },
  };

  // ------------------------------------------------------------------ image backdrop
  SC.image = {
    tone: "dark",
    draw(c) {
      const img = D.images[c.slide.background];
      if (!img || typeof img === "string") { SC.night.draw(c); return; }
      const st = D.sky.state();
      const k = 1.06 + 0.08 * D.clamp(c.t / 24);
      const s = Math.max(W / img.width, H / img.height) * k;
      const w = img.width * s, h = img.height * s;
      const P = parallax(c);
      image(img, (W - w) / 2 - P.x * 14 - c.t * 2, (H - h) / 2 - P.y * 8);
      const light = c.tone === "light";
      const ctx = drawingContext;
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, light ? "rgba(244,236,220,0.55)" : "rgba(8,6,12,0.45)");
      gr.addColorStop(1, light ? "rgba(244,236,220,0.8)" : "rgba(8,6,12,0.8)");
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
      // a light grade toward the hour: warm at dawn and dusk, blue at night
      noStroke();
      if (st.warm > 0.05) { D.fill("#ff9a5c", 0.08 * st.warm); rect(0, 0, W, H); }
      if (st.day < 0.3) { D.fill("#1d2350", 0.15 * (1 - st.day / 0.3)); rect(0, 0, W, H); }
      if (!this.motes) this.motes = motes(reduceN(50), 19);
      tick(this, c, (dt) => moveMotes(this.motes, dt, c, 0.4, 140));
      this.motes.forEach((m) => { D.fill(light ? "#b0862f" : "#ffd59a", 0.35); circle(m.x, m.y, m.r); });
    },
  };
})();
