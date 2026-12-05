/*
 * Illuminated Deck — ornaments.
 * Manuscript furniture drawn in p5: sigils (line-art icons), drop caps, growing vine
 * borders, candles, wax seals, frames, ribbons, chips, a dragon, and a small particle system.
 */
(function () {
  "use strict";
  const D = (window.Deck = window.Deck || {});
  const O = (D.Orn = {});

  // ------------------------------------------------------------------ primitives
  /** Four-pointed star (the ✦ of Game of Books). */
  O.star4 = function (x, y, r, inner) {
    inner = inner == null ? r * 0.28 : inner;
    beginShape();
    for (let i = 0; i < 8; i++) {
      const a = -HALF_PI + (i * PI) / 4;
      const rr = i % 2 === 0 ? r : inner;
      vertex(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    endShape(CLOSE);
  };

  /** Soft radial glow. */
  O.glow = function (x, y, r, hex, a) {
    if (r <= 0 || a <= 0) return;
    const ctx = drawingContext;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, D.rgba(hex, a));
    g.addColorStop(0.4, D.rgba(hex, a * 0.45));
    g.addColorStop(1, D.rgba(hex, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  /** Soft dark pool behind text on busy dark scenes. */
  O.scrim = function (x, y, w, h, a) {
    const ctx = drawingContext;
    ctx.save();
    ctx.shadowColor = `rgba(5,4,8,${a == null ? 0.7 : a})`;
    ctx.shadowBlur = 120;
    ctx.fillStyle = `rgba(5,4,8,${a == null ? 0.45 : a * 0.65})`;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 80); else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.restore();
  };

  /** "✦ ✦ ✦" flourish with hairlines that grow out to each side. */
  O.flourish = function (x, y, w, t, pal, delay) {
    const p = D.prog(t, delay || 0, 1.1);
    if (p <= 0) return;
    push();
    noStroke();
    D.fill(pal.gold, p);
    const gap = 30;
    for (let i = -1; i <= 1; i++) {
      const s = D.prog(t, (delay || 0) + 0.12 * (i + 1), 0.6, D.ease.back);
      const tw = 1 + 0.15 * Math.sin(t * 2.2 + i * 1.7);
      O.star4(x + i * gap, y, 9 * s * tw, 2.6 * s);
    }
    D.stroke(pal.gold, 0.75 * p);
    strokeWeight(1.6);
    noFill();
    const L = (w / 2 - gap * 1.8) * p;
    line(x - gap * 1.6, y, x - gap * 1.6 - L, y);
    line(x + gap * 1.6, y, x + gap * 1.6 + L, y);
    // tiny curls at the hairline ends
    if (p > 0.6) {
      const cp = (p - 0.6) / 0.4;
      [-1, 1].forEach((s) => {
        const ex = x + s * (gap * 1.6 + L);
        arc(ex + s * 7, y - 7, 14, 14, s > 0 ? HALF_PI : -HALF_PI, s > 0 ? HALF_PI + PI * cp : -HALF_PI + PI * cp);
      });
    }
    pop();
  };

  /** Small hint line at the bottom of interactive slides. */
  O.hint = function (c) {
    const lay = D.layoutOf(c.slide);
    const msg = c.slide.hint === false ? null : c.slide.hint || (lay.hint && lay.hint(c.slide));
    if (!msg) return;
    const touched = Object.keys(c.rt.opened).length || c.rt.chosen >= 0 || c.rt.flips;
    const a = D.prog(c.t, 2.4, 1) * (touched ? 0.35 : 0.55 + 0.25 * Math.sin(c.T * 2.4));
    push();
    D.setFont(D.F.body, 26, true);
    textAlign(CENTER, BASELINE);
    noStroke();
    D.fill(c.pal.soft, a);
    text(msg, D.W / 2, D.H - 34);
    pop();
  };

  /** Gold-ringed medallion. */
  O.roundel = function (x, y, r, pal, o) {
    o = o || {};
    push();
    noStroke();
    D.fill(o.fill || pal.surface, o.alpha == null ? 1 : o.alpha);
    circle(x, y, r * 2);
    noFill();
    D.stroke(pal.gold, o.alpha == null ? 1 : o.alpha);
    strokeWeight(Math.max(1.5, r * 0.06));
    circle(x, y, r * 2);
    strokeWeight(Math.max(1, r * 0.025));
    circle(x, y, r * 1.72);
    pop();
  };

  /** Rounded card surface (Game of Books' .card) with soft shadow. */
  O.panel = function (x, y, w, h, pal, o) {
    o = o || {};
    const ctx = drawingContext;
    ctx.save();
    ctx.shadowColor = pal.tone === "dark" ? "rgba(0,0,0,0.5)" : "rgba(60,40,20,0.16)";
    ctx.shadowBlur = o.shadow == null ? 40 : o.shadow;
    ctx.shadowOffsetY = 12;
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.fillStyle = o.fill || pal.surface;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, o.radius == null ? 18 : o.radius); else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.lineWidth = o.lineWidth || 1.5;
    ctx.strokeStyle = o.line || pal.line;
    ctx.stroke();
    ctx.restore();
  };

  /** Double gold frame with star knots at the corners; draws itself in over `t`. */
  O.frame = function (x, y, w, h, pal, t, delay) {
    const p = D.prog(t == null ? 99 : t, delay || 0, 1.2, D.ease.inOut);
    if (p <= 0) return;
    push();
    noFill();
    D.stroke(pal.gold, 1);
    const seg = (x1, y1, x2, y2) => line(x1, y1, D.lerp(x1, x2, p), D.lerp(y1, y2, p));
    [[0, 2.4], [10, 1.2]].forEach(([inset, wgt]) => {
      strokeWeight(wgt);
      const a = x + inset, b = y + inset, cc = x + w - inset, d = y + h - inset;
      seg(a, b, cc, b); seg(cc, b, cc, d); seg(cc, d, a, d); seg(a, d, a, b);
    });
    noStroke();
    D.fill(pal.gold, p);
    [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(([cx, cy]) => {
      push(); translate(cx, cy); rotate(QUARTER_PI);
      rectMode(CENTER); rect(0, 0, 16 * p, 16 * p);
      pop();
      D.fill(pal.tone === "dark" ? pal.deep : pal.surface, p);
      O.star4(cx, cy, 6 * p, 2);
      D.fill(pal.gold, p);
    });
    pop();
  };

  /** Pill chip like Game of Books' trope chips. Returns its width. */
  O.chipWidth = function (label, size, sigil) {
    D.setFont(D.F.body, size || 26);
    return textWidth(D.plain(label)) + (size || 26) * (sigil ? 2.3 : 1.2);
  };
  O.chip = function (label, x, y, pal, o) {
    o = o || {};
    const size = o.size || 26;
    const w = O.chipWidth(label, size, o.sigil);
    const h = size * 1.5;
    const a = o.a == null ? 1 : o.a;
    if (a <= 0) return w;
    const stamp = o.stamp == null ? 1 : o.stamp; // 0..1 stamp-in
    push();
    translate(x + w / 2, y + h / 2);
    scale(1 + (1 - stamp) * 0.5);
    rotate((1 - stamp) * -0.12);
    translate(-w / 2, -h / 2);
    drawingContext.globalAlpha = a * Math.min(1, stamp * 1.6);
    D.fill(pal.chip);
    D.stroke(o.strong ? pal.gold : pal.line);
    strokeWeight(o.strong ? 2 : 1.4);
    rect(0, 0, w, h, h / 2);
    noStroke();
    let tx = size * 0.6;
    if (o.sigil) {
      O.sigil(o.sigil, tx + size * 0.45, h / 2, size * 0.95, pal.accent);
      tx += size * 1.1;
    }
    D.fill(pal.ink);
    D.setFont(D.F.body, size);
    textAlign(LEFT, CENTER);
    text(D.plain(label), tx, h / 2 - size * 0.06);
    pop();
    return w;
  };

  /** Lay out a row of chips centred (or left-aligned) at y; returns height used. */
  O.chips = function (c, list, x, y, o) {
    o = o || {};
    const size = o.size || 26;
    const gl = D.deck().glossary || {};
    const items = (list || []).map((k) => {
      const g = gl[k] || {};
      return { label: g.label || k, sigil: g.sigil || null };
    });
    const gap = size * 0.45, maxW = o.maxW || 1400;
    const rows = [[]];
    let rw = 0;
    items.forEach((it) => {
      const w = O.chipWidth(it.label, size, it.sigil);
      if (rw + w > maxW && rows[rows.length - 1].length) { rows.push([]); rw = 0; }
      rows[rows.length - 1].push(Object.assign(it, { w }));
      rw += w + gap;
    });
    let k = 0;
    rows.forEach((row, ri) => {
      const total = row.reduce((s, it) => s + it.w, 0) + gap * (row.length - 1);
      let cx = o.align === "left" ? x : x - total / 2;
      row.forEach((it) => {
        const st = D.prog(c.t, (o.delay || 0) + k * 0.12, 0.45, D.ease.out);
        O.chip(it.label, cx, y + ri * size * 1.9, c.pal, { size, sigil: it.sigil, strong: o.strong, stamp: st, a: st > 0 ? 1 : 0 });
        cx += it.w + gap;
        k++;
      });
    });
    return rows.length * size * 1.9;
  };

  // ------------------------------------------------------------------ sigils
  // Line-art emblems drawn in a -1..1 box. Unknown names fall back to drawing the
  // string itself (so an emoji or a single letter still works).
  const SIG = {};
  O.SIGILS = SIG;
  const V = (pts) => { beginShape(); pts.forEach((p) => vertex(p[0], p[1])); endShape(CLOSE); };
  const PL = (pts) => { beginShape(); pts.forEach((p) => vertex(p[0], p[1])); endShape(); };

  SIG.star = () => { push(); fillCur(); O.star4(0, 0, 0.95, 0.27); pop(); };
  SIG.crown = () => {
    V([[-0.8, 0.5], [-0.85, -0.35], [-0.42, 0.05], [0, -0.62], [0.42, 0.05], [0.85, -0.35], [0.8, 0.5]]);
    line(-0.8, 0.28, 0.8, 0.28);
    [[-0.85, -0.35], [0, -0.62], [0.85, -0.35]].forEach((p) => circle(p[0], p[1] - 0.12, 0.16));
  };
  SIG.sword = () => {
    V([[-0.07, 0.35], [-0.07, -0.72], [0, -0.95], [0.07, -0.72], [0.07, 0.35]]);
    line(0, -0.7, 0, 0.25);
    line(-0.42, 0.38, 0.42, 0.38);
    line(0, 0.4, 0, 0.75);
    circle(0, 0.84, 0.16);
  };
  SIG.shield = () => {
    beginShape();
    vertex(-0.72, -0.78); vertex(0.72, -0.78); vertex(0.72, -0.05);
    bezierVertex(0.72, 0.45, 0.3, 0.72, 0, 0.92);
    bezierVertex(-0.3, 0.72, -0.72, 0.45, -0.72, -0.05);
    endShape(CLOSE);
    line(0, -0.78, 0, 0.9);
    line(-0.72, -0.18, 0.72, -0.18);
  };
  SIG.book = () => {
    beginShape(); vertex(0, -0.42); bezierVertex(-0.3, -0.62, -0.6, -0.62, -0.9, -0.5); vertex(-0.9, 0.55);
    bezierVertex(-0.6, 0.42, -0.3, 0.45, 0, 0.62); endShape(CLOSE);
    beginShape(); vertex(0, -0.42); bezierVertex(0.3, -0.62, 0.6, -0.62, 0.9, -0.5); vertex(0.9, 0.55);
    bezierVertex(0.6, 0.42, 0.3, 0.45, 0, 0.62); endShape(CLOSE);
    for (let i = 0; i < 3; i++) {
      line(-0.72, -0.28 + i * 0.25, -0.18, -0.2 + i * 0.25);
      line(0.18, -0.2 + i * 0.25, 0.72, -0.28 + i * 0.25);
    }
  };
  SIG.key = () => {
    circle(-0.52, 0, 0.62);
    circle(-0.52, 0, 0.2);
    line(-0.21, 0, 0.9, 0);
    line(0.58, 0, 0.58, 0.3); line(0.78, 0, 0.78, 0.36);
  };
  SIG.candle = () => {
    rect(-0.24, -0.15, 0.48, 1.0, 0.05);
    PL([[-0.24, 0.05], [-0.1, 0.05], [-0.1, 0.25]]);
    push(); fillCur();
    beginShape(); vertex(0, -0.92); bezierVertex(0.22, -0.6, 0.2, -0.38, 0, -0.3); bezierVertex(-0.2, -0.38, -0.22, -0.6, 0, -0.92); endShape(CLOSE);
    pop();
    line(-0.5, 0.86, 0.5, 0.86);
  };
  SIG.anchor = () => {
    circle(0, -0.76, 0.26);
    line(0, -0.62, 0, 0.82);
    line(-0.42, -0.4, 0.42, -0.4);
    noFill();
    arc(0, 0.18, 1.44, 1.28, radians(12), radians(168));
    PL([[0.56, 0.18], [0.72, 0.32], [0.86, 0.1]]);
    PL([[-0.56, 0.18], [-0.72, 0.32], [-0.86, 0.1]]);
  };
  SIG.moon = () => {
    push(); fillCur();
    beginShape();
    for (let a = 60; a <= 300; a += 8) vertex(0.8 * Math.cos(radians(a)), 0.8 * Math.sin(radians(a)));
    for (let a = 274; a >= 86; a -= 8) vertex(0.35 + 0.7 * Math.cos(radians(a)), 0.7 * Math.sin(radians(a)));
    endShape(CLOSE);
    pop();
    push(); fillCur(); O.star4(0.55, -0.45, 0.2, 0.06); pop();
  };
  SIG.scroll = () => {
    rect(-0.62, -0.48, 1.24, 0.96, 0.04);
    ellipse(-0.66, 0, 0.26, 1.04);
    ellipse(0.66, 0, 0.26, 1.04);
    for (let i = 0; i < 3; i++) line(-0.38, -0.22 + i * 0.22, 0.38, -0.22 + i * 0.22);
  };
  SIG.tower = () => {
    beginShape();
    vertex(-0.42, 0.92); vertex(-0.36, -0.45); vertex(-0.5, -0.45); vertex(-0.5, -0.82); vertex(-0.3, -0.82); vertex(-0.3, -0.66);
    vertex(-0.1, -0.66); vertex(-0.1, -0.82); vertex(0.1, -0.82); vertex(0.1, -0.66); vertex(0.3, -0.66); vertex(0.3, -0.82);
    vertex(0.5, -0.82); vertex(0.5, -0.45); vertex(0.36, -0.45); vertex(0.42, 0.92);
    endShape(CLOSE);
    beginShape(); vertex(-0.15, 0.92); vertex(-0.15, 0.62); bezierVertex(-0.15, 0.45, 0.15, 0.45, 0.15, 0.62); vertex(0.15, 0.92); endShape();
    rect(-0.06, -0.22, 0.12, 0.26, 0.06);
  };
  SIG.door = () => {
    beginShape(); vertex(-0.52, 0.92); vertex(-0.52, -0.2); bezierVertex(-0.52, -0.9, 0.52, -0.9, 0.52, -0.2); vertex(0.52, 0.92); endShape(CLOSE);
    line(-0.17, -0.62, -0.17, 0.92); line(0.17, -0.62, 0.17, 0.92);
    line(-0.52, 0.2, 0.52, 0.2);
    push(); fillCur(); circle(0.32, 0.38, 0.1); pop();
  };
  SIG.mushroom = () => {
    beginShape(); vertex(-0.85, 0.05); bezierVertex(-0.85, -0.85, 0.85, -0.85, 0.85, 0.05); endShape(CLOSE);
    beginShape(); vertex(-0.2, 0.05); bezierVertex(-0.25, 0.4, -0.3, 0.7, -0.26, 0.88); vertex(0.26, 0.88); bezierVertex(0.3, 0.7, 0.25, 0.4, 0.2, 0.05); endShape();
    push(); fillCur(); circle(-0.4, -0.25, 0.2); circle(0.1, -0.45, 0.16); circle(0.45, -0.18, 0.22); pop();
  };
  SIG.flame = () => {
    beginShape(); vertex(0, -0.95); bezierVertex(0.5, -0.35, 0.75, 0.25, 0.42, 0.68); bezierVertex(0.2, 0.95, -0.2, 0.95, -0.42, 0.68); bezierVertex(-0.75, 0.25, -0.5, -0.35, 0, -0.95); endShape(CLOSE);
    beginShape(); vertex(0, -0.25); bezierVertex(0.25, 0.05, 0.3, 0.4, 0.12, 0.6); bezierVertex(0.04, 0.7, -0.04, 0.7, -0.12, 0.6); bezierVertex(-0.3, 0.4, -0.25, 0.05, 0, -0.25); endShape(CLOSE);
  };
  SIG.fox = () => {
    V([[-0.78, -0.15], [-0.62, -0.88], [-0.22, -0.4], [0.22, -0.4], [0.62, -0.88], [0.78, -0.15], [0.35, 0.35], [0, 0.82], [-0.35, 0.35]]);
    PL([[-0.5, -0.25], [-0.22, -0.4]]); PL([[0.5, -0.25], [0.22, -0.4]]);
    push(); fillCur(); circle(-0.28, -0.05, 0.12); circle(0.28, -0.05, 0.12); circle(0, 0.7, 0.14); pop();
  };
  SIG.heart = () => {
    beginShape(); vertex(0, 0.85); bezierVertex(-0.95, 0.15, -0.8, -0.85, 0, -0.4); bezierVertex(0.8, -0.85, 0.95, 0.15, 0, 0.85); endShape(CLOSE);
  };
  SIG.mask = () => {
    beginShape(); vertex(-0.78, -0.6); bezierVertex(-0.3, -0.78, 0.3, -0.78, 0.78, -0.6); bezierVertex(0.85, 0.2, 0.4, 0.9, 0, 0.9); bezierVertex(-0.4, 0.9, -0.85, 0.2, -0.78, -0.6); endShape(CLOSE);
    noFill();
    arc(-0.32, -0.18, 0.34, 0.26, PI, TWO_PI);
    arc(0.32, -0.18, 0.34, 0.26, PI, TWO_PI);
    arc(0, 0.25, 0.7, 0.45, 0, PI);
  };
  SIG.skull = () => {
    beginShape(); vertex(-0.4, 0.45); bezierVertex(-0.85, 0.2, -0.85, -0.85, 0, -0.85); bezierVertex(0.85, -0.85, 0.85, 0.2, 0.4, 0.45); vertex(0.36, 0.82); vertex(-0.36, 0.82); endShape(CLOSE);
    push(); fillCur(); ellipse(-0.3, -0.12, 0.3, 0.34); ellipse(0.3, -0.12, 0.3, 0.34); V([[0, 0.12], [-0.08, 0.3], [0.08, 0.3]]); pop();
    line(-0.12, 0.6, -0.12, 0.82); line(0.12, 0.6, 0.12, 0.82);
  };
  SIG.compass = () => {
    circle(0, 0, 1.7);
    V([[0, -0.92], [0.14, -0.14], [0.92, 0], [0.14, 0.14], [0, 0.92], [-0.14, 0.14], [-0.92, 0], [-0.14, -0.14]]);
    push(); fillCur(); V([[0, -0.92], [0.14, -0.14], [-0.14, -0.14]]); pop();
  };
  SIG.eye = () => {
    beginShape(); vertex(-0.9, 0); bezierVertex(-0.45, -0.6, 0.45, -0.6, 0.9, 0); bezierVertex(0.45, 0.6, -0.45, 0.6, -0.9, 0); endShape(CLOSE);
    circle(0, 0, 0.62);
    push(); fillCur(); circle(0, 0, 0.24); pop();
  };
  SIG.bolt = () => { push(); fillCur(); V([[0.15, -0.95], [-0.5, 0.12], [-0.05, 0.12], [-0.2, 0.95], [0.5, -0.15], [0.05, -0.15]]); pop(); };
  SIG.sun = () => {
    circle(0, 0, 0.8);
    for (let i = 0; i < 12; i++) {
      const a = (i * TWO_PI) / 12, r1 = 0.55, r2 = i % 2 ? 0.78 : 0.95;
      line(Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2);
    }
  };
  SIG.globe = () => {
    circle(0, 0, 1.7);
    ellipse(0, 0, 0.8, 1.7);
    line(0, -0.85, 0, 0.85);
    line(-0.85, 0, 0.85, 0);
    noFill();
    arc(0, -0.95, 1.6, 1.0, radians(35), radians(145));
    arc(0, 0.95, 1.6, 1.0, radians(215), radians(325));
  };
  SIG.lantern = () => {
    circle(0, -0.86, 0.2);
    V([[-0.3, -0.62], [0.3, -0.62], [0.45, -0.45], [-0.45, -0.45]]);
    rect(-0.4, -0.45, 0.8, 1.05, 0.06);
    line(-0.2, -0.45, -0.2, 0.6); line(0.2, -0.45, 0.2, 0.6);
    line(-0.5, 0.75, 0.5, 0.75); line(-0.4, 0.6, -0.5, 0.75); line(0.4, 0.6, 0.5, 0.75);
    push(); fillCur();
    beginShape(); vertex(0, -0.2); bezierVertex(0.14, 0, 0.12, 0.2, 0, 0.28); bezierVertex(-0.12, 0.2, -0.14, 0, 0, -0.2); endShape(CLOSE);
    pop();
  };
  SIG.tree = () => {
    noFill();
    beginShape(); vertex(0, 0.9); bezierVertex(0.05, 0.4, -0.05, 0, 0, -0.3); endShape();
    beginShape(); vertex(0, -0.05); bezierVertex(-0.2, -0.55, -0.7, -0.6, -0.85, -0.45); bezierVertex(-0.6, -0.05, -0.2, -0.05, 0, -0.05); endShape(CLOSE);
    beginShape(); vertex(0, -0.3); bezierVertex(0.2, -0.8, 0.7, -0.85, 0.85, -0.7); bezierVertex(0.6, -0.3, 0.2, -0.28, 0, -0.3); endShape(CLOSE);
    line(-0.55, 0.9, 0.55, 0.9);
  };
  SIG.potion = () => {
    rect(-0.16, -0.9, 0.32, 0.1, 0.03);
    beginShape(); vertex(-0.12, -0.8); vertex(-0.12, -0.35);
    bezierVertex(-0.75, -0.2, -0.85, 0.85, 0, 0.88); bezierVertex(0.85, 0.85, 0.75, -0.2, 0.12, -0.35); vertex(0.12, -0.8); endShape();
    line(-0.6, 0.2, 0.6, 0.2);
    push(); fillCur(); circle(-0.15, 0.48, 0.14); circle(0.2, 0.36, 0.1); circle(0.05, 0.65, 0.08); pop();
  };
  SIG.quill = () => {
    beginShape(); vertex(-0.75, 0.9); bezierVertex(-0.2, 0.1, 0.2, -0.5, 0.85, -0.92); bezierVertex(0.75, -0.3, 0.3, 0.2, -0.45, 0.5); endShape();
    beginShape(); vertex(0.85, -0.92); bezierVertex(0.3, -0.75, -0.1, -0.3, -0.3, 0.25); endShape();
    line(-0.75, 0.9, -0.55, 0.62);
  };
  SIG.ship = () => {
    beginShape(); vertex(-0.9, 0.35); vertex(0.9, 0.35); bezierVertex(0.75, 0.75, -0.6, 0.8, -0.75, 0.62); endShape(CLOSE);
    line(0, 0.35, 0, -0.92);
    beginShape(); vertex(0.06, -0.8); bezierVertex(0.5, -0.6, 0.55, -0.1, 0.06, 0.2); endShape(CLOSE);
    beginShape(); vertex(-0.06, -0.62); bezierVertex(-0.42, -0.45, -0.46, -0.05, -0.06, 0.2); endShape(CLOSE);
    PL([[0, -0.92], [0.3, -0.84], [0, -0.76]]);
  };
  SIG.cup = () => {
    beginShape(); vertex(-0.55, -0.2); vertex(0.45, -0.2); vertex(0.38, 0.62); bezierVertex(0.3, 0.85, -0.42, 0.85, -0.48, 0.62); endShape(CLOSE);
    noFill(); arc(0.48, 0.15, 0.5, 0.5, -HALF_PI, HALF_PI);
    [-0.25, 0.05].forEach((x) => { beginShape(); vertex(x, -0.35); bezierVertex(x + 0.15, -0.5, x - 0.12, -0.65, x + 0.04, -0.85); endShape(); });
    line(-0.75, 0.9, 0.65, 0.9);
  };
  SIG.dragon = () => { push(); fillCur(); noStroke(); O.dragon(0.3, 0.42, 0.0105, 0.6, null); pop(); };
  SIG.rose = SIG.heart;
  SIG.wand = () => { line(-0.8, 0.8, 0.45, -0.45); push(); fillCur(); O.star4(0.6, -0.6, 0.35, 0.1); pop(); };

  let curCol = null;
  function fillCur() { if (curCol) { const c = D.rgb(curCol); fill(c[0], c[1], c[2], curA * 255); } }
  let curA = 1;

  O.hasSigil = (name) => !!SIG[name];
  /** Draw a sigil centred at x,y, `size` px tall. */
  O.sigil = function (name, x, y, size, col, o) {
    o = o || {};
    const fn = SIG[name];
    push();
    translate(x, y);
    if (o.rotate) rotate(o.rotate);
    const a = o.alpha == null ? 1 : o.alpha;
    if (!fn) {
      noStroke();
      D.fill(col, a);
      textAlign(CENTER, CENTER);
      textFont(D.F.display);
      textSize(size * 0.8);
      text(String(name || "✦"), 0, size * 0.04);
      pop();
      return;
    }
    const s = size / 2;
    scale(s);
    curCol = col; curA = a;
    noFill();
    D.stroke(col, a);
    strokeWeight((o.weight || Math.max(1.6, size * 0.055)) / s);
    strokeJoin(ROUND); strokeCap(ROUND);
    fn();
    pop();
  };

  // ------------------------------------------------------------------ drop cap
  O.dropCap = function (letter, x, y, size, c, delay) {
    const pal = c.pal;
    const t = c.t - (delay || 0);
    const p = D.prog(t, 0, 0.8, D.ease.back);
    if (p <= 0) return;
    const ground = pal.tone === "dark" ? pal.lapis : pal.lapis;
    push();
    translate(x + size / 2, y + size / 2);
    scale(0.6 + 0.4 * p);
    drawingContext.globalAlpha = D.clamp(p * 1.5);
    rectMode(CENTER);
    noStroke();
    D.fill(ground);
    rect(0, 0, size, size, 6);
    // diaper pattern of tiny gold dots on the ground
    D.fill(pal.gold, 0.35);
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if ((i + j) % 2 === 0) circle((i * size) / 8, (j * size) / 8, size * 0.018);
    noFill();
    D.stroke(pal.gold);
    strokeWeight(size * 0.03);
    rect(0, 0, size, size, 6);
    strokeWeight(size * 0.012);
    rect(0, 0, size * 0.88, size * 0.88, 4);
    // curling vine tendrils that grow in each corner
    const g = D.prog(t, 0.3, 1.2, D.ease.inOut);
    D.stroke(pal.tone === "dark" ? pal.verdigris : "#6f9f7f", 0.9);
    strokeWeight(size * 0.018);
    for (let k = 0; k < 4; k++) {
      push();
      rotate(k * HALF_PI);
      translate(-size * 0.36, -size * 0.36);
      beginShape();
      const n = Math.floor(18 * g);
      for (let i = 0; i <= n; i++) {
        const a = i * 0.32, r = size * 0.11 * (1 - i / 22);
        vertex(Math.cos(a) * r + i * size * 0.004, Math.sin(a) * r + i * size * 0.004);
      }
      endShape();
      pop();
    }
    // the letter in gold leaf
    textAlign(CENTER, CENTER);
    textFont(D.F.deco);
    textStyle(BOLD);
    textSize(size * 0.72);
    const ctx = drawingContext;
    ctx.fillStyle = D.goldLeaf(pal, c.T, -size, -size, size * 1.2);
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = size * 0.04;
    ctx.shadowOffsetY = size * 0.02;
    noStroke();
    text(letter, 0, size * 0.02);
    pop();
  };

  // ------------------------------------------------------------------ vine border
  let vineGeo = null;
  function buildVines() {
    const rnd = D.rng(1117);
    const m = 46, W = D.W, H = D.H;
    const corners = [[m, m], [W - m, m], [W - m, H - m], [m, H - m]];
    const paths = [];
    // eight half-edges: each corner grows toward the middle of its two edges
    for (let k = 0; k < 4; k++) {
      const a = corners[k], b = corners[(k + 1) % 4];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      [[a, mid], [b, mid]].forEach(([from, to]) => {
        const pts = [], leaves = [];
        const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const nx = -(to[1] - from[1]) / len, ny = (to[0] - from[0]) / len;
        const N = Math.round(len / 8);
        const ph = rnd() * 6;
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const w = Math.sin(u * len * 0.018 + ph) * 7;
          pts.push([D.lerp(from[0], to[0], u) + nx * w, D.lerp(from[1], to[1], u) + ny * w]);
        }
        for (let i = 6; i < N - 3; i += 7 + Math.floor(rnd() * 4)) {
          const side = (i / 7) % 2 < 1 ? 1 : -1;
          const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1];
          leaves.push({ i, side, ang: Math.atan2(dy, dx) + side * (0.7 + rnd() * 0.4), len: 16 + rnd() * 10, berry: rnd() < 0.22 });
        }
        paths.push({ pts, leaves });
      });
    }
    vineGeo = { paths, corners };
  }

  O.vineBorder = function (c, delay) {
    if (!vineGeo) buildVines();
    const pal = c.pal;
    const p = D.prog(c.t, delay || 0, 1.8, D.ease.inOut);
    const stem = pal.tone === "dark" ? pal.verdigris : "#4f7a5c";
    const leaf = pal.tone === "dark" ? "#3f7f66" : "#6e9a6a";
    push();
    noFill();
    strokeCap(ROUND);
    vineGeo.paths.forEach((path) => {
      const n = Math.floor(path.pts.length * p);
      D.stroke(stem, 0.85);
      strokeWeight(2.4);
      beginShape();
      for (let i = 0; i < n; i++) vertex(path.pts[i][0], path.pts[i][1]);
      endShape();
      path.leaves.forEach((lf) => {
        if (lf.i >= n) return;
        const grow = D.clamp((n - lf.i) / 14);
        const [x, y] = path.pts[lf.i];
        const near = Math.exp(-Math.hypot(c.mx - x, c.my - y) / 160);
        const sway = Math.sin(c.T * 1.6 + lf.i) * 0.08 + near * Math.sin(c.T * 9 + lf.i) * 0.25;
        push();
        translate(x, y);
        rotate(lf.ang + sway);
        noStroke();
        if (lf.berry) {
          D.fill(pal.gold, 0.95);
          circle(lf.len * 0.6 * grow, 0, 7 * grow);
          circle(lf.len * 0.95 * grow, 4, 5 * grow);
        } else {
          D.fill(leaf, 0.85);
          const L = lf.len * grow, Wd = L * 0.38;
          beginShape();
          vertex(0, 0);
          bezierVertex(L * 0.3, -Wd, L * 0.75, -Wd, L, 0);
          bezierVertex(L * 0.75, Wd, L * 0.3, Wd, 0, 0);
          endShape(CLOSE);
        }
        pop();
      });
    });
    // corner bosses
    const cp = D.prog(c.t, delay || 0, 0.7, D.ease.back);
    vineGeo.corners.forEach(([x, y], k) => {
      push();
      translate(x, y);
      rotate(QUARTER_PI + Math.sin(c.T * 0.6 + k) * 0.05);
      scale(cp);
      noStroke();
      D.fill(pal.accent);
      rectMode(CENTER);
      rect(0, 0, 30, 30, 3);
      D.fill(pal.gold);
      rect(0, 0, 18, 18, 2);
      pop();
      noStroke();
      D.fill(pal.surface, cp);
      O.star4(x, y, 7 * cp, 2);
    });
    pop();
  };

  // ------------------------------------------------------------------ candle
  O.candle = function (x, y, h, c, o) {
    o = o || {};
    const lit = o.lit == null ? 1 : o.lit;
    const w = h * 0.24;
    const T = c.T + (o.seed || 0);
    push();
    // brass dish
    noStroke();
    D.fill("#8a6a2c");
    ellipse(x, y + 4, w * 2.6, w * 0.55);
    D.fill("#c9a14e");
    ellipse(x, y, w * 2.4, w * 0.45);
    // wax body with soft shading
    const ctx = drawingContext;
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, "#cdb994");
    g.addColorStop(0.35, "#f4ead2");
    g.addColorStop(1, "#bda57c");
    ctx.fillStyle = g;
    rect(x - w / 2, y - h, w, h, 3);
    // drips
    D.fill("#efe2c4");
    [[-0.32, 0.22], [0.12, 0.34], [0.38, 0.14]].forEach(([dx, dl]) => {
      rect(x + dx * w - 3, y - h, 7, h * dl, 4);
      circle(x + dx * w + 0.5, y - h + h * dl, 9);
    });
    ellipse(x, y - h, w, w * 0.28);
    // wick
    D.stroke("#2b2118");
    strokeWeight(2.5);
    line(x, y - h, x, y - h - 10);
    noStroke();
    if (lit > 0.01) {
      const near = Math.exp(-Math.hypot(c.mx - x, c.my - (y - h)) / 320);
      const lean = D.clamp((x - c.mx) / 260, -1, 1) * near * 0.45 + (noise(T * 1.7) - 0.5) * 0.22;
      const flick = 0.85 + 0.3 * noise(T * 6 + 9);
      const fh = h * 0.34 * flick * lit;
      const fx = x, fy = y - h - 6;
      O.glow(fx, fy - fh * 0.5, h * 1.7 * lit, "#ffb35c", 0.3 * flick * lit);
      push();
      translate(fx, fy);
      rotate(lean);
      const layers = [["#ff8a2a", 1], ["#ffd36b", 0.72], ["#fff6d8", 0.42]];
      layers.forEach(([col, k]) => {
        D.fill(col, 0.95);
        const fw = w * 0.42 * k * lit;
        beginShape();
        vertex(0, 0);
        bezierVertex(fw * 1.1, -fh * 0.15 * k, fw * 0.6, -fh * 0.7 * k, 0, -fh * k);
        bezierVertex(-fw * 0.6, -fh * 0.7 * k, -fw * 1.1, -fh * 0.15 * k, 0, 0);
        endShape(CLOSE);
      });
      pop();
    }
    pop();
    return { x, y: y - h - 6, w, h };
  };

  // ------------------------------------------------------------------ wax seal
  O.seal = function (x, y, r, c, o) {
    o = o || {};
    const pal = c.pal;
    const seed = o.seed || 7;
    const rnd = D.rng(seed);
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TWO_PI;
      pts.push([Math.cos(a), Math.sin(a), 1 + (rnd() - 0.5) * 0.16 + (i % 4 === 0 ? 0.07 : 0)]);
    }
    const hover = o.hover || 0;
    const br = o.broken == null ? -1 : o.broken; // 0..1 break progress, -1 = intact
    const wax = o.wax || pal.wax;
    const halves = br < 0 ? [0] : [-1, 1];
    halves.forEach((side) => {
      push();
      translate(x, y);
      if (br >= 0) {
        const e = D.ease.out(br);
        translate(side * e * r * 1.4, e * e * r * 2.2);
        rotate(side * e * 0.9);
        drawingContext.globalAlpha = 1 - D.clamp((br - 0.35) / 0.65);
        beginClip();
        rect(side < 0 ? -r * 2 : 0, -r * 2, r * 2, r * 4);
        endClip();
      } else {
        rotate(Math.sin(c.T * 7) * 0.05 * hover);
        scale(1 + 0.07 * hover);
      }
      // drop shadow
      const ctx = drawingContext;
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = r * 0.25;
      ctx.shadowOffsetY = r * 0.1;
      const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.1);
      g.addColorStop(0, D.mix(wax, "#ffffff", 0.28));
      g.addColorStop(0.5, wax);
      g.addColorStop(1, D.mix(wax, "#000000", 0.35));
      ctx.fillStyle = g;
      noStroke();
      beginShape();
      pts.forEach((p) => vertex(p[0] * p[2] * r, p[1] * p[2] * r));
      endShape(CLOSE);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      // embossed ring and emblem
      noFill();
      D.stroke(D.mix(wax, "#000000", 0.35));
      strokeWeight(r * 0.07);
      circle(0, 0, r * 1.45);
      D.stroke(D.mix(wax, "#ffffff", 0.25), 0.6);
      strokeWeight(r * 0.035);
      circle(-r * 0.02, -r * 0.03, r * 1.45);
      O.sigil(o.sigil || "star", r * 0.02, r * 0.03, r * 0.95, D.mix(wax, "#ffffff", 0.3), { alpha: 0.5 });
      O.sigil(o.sigil || "star", 0, 0, r * 0.95, D.mix(wax, "#000000", 0.4));
      pop();
    });
    if (hover > 0.01 && br < 0) O.glow(x, y, r * 2.2, pal.goldHi, 0.18 * hover);
  };

  // ------------------------------------------------------------------ ribbon banner
  O.banner = function (x, y, w, h, c, o) {
    o = o || {};
    const pal = c.pal;
    const col = o.color || pal.accent;
    const p = D.prog(c.t, o.delay || 0, 1.0, D.ease.out);
    if (p <= 0) return;
    const ww = w * p;
    const wave = (u) => Math.sin(c.T * 2 + u * 6) * 6 + Math.sin(c.T * 1.3 + u * 11) * 3;
    push();
    noStroke();
    // tails
    D.fill(D.mix(col, "#000000", 0.35));
    [-1, 1].forEach((s) => {
      const ex = x + (s * ww) / 2;
      const wy = y + wave(s > 0 ? 1 : 0);
      beginShape();
      vertex(ex - s * 20, wy + h * 0.22);
      vertex(ex + s * h * 0.9, wy + h * 0.22);
      vertex(ex + s * h * 0.55, wy + h * 0.72);
      vertex(ex + s * h * 0.9, wy + h * 1.22);
      vertex(ex - s * 20, wy + h * 1.22);
      endShape(CLOSE);
    });
    // body
    const ctx = drawingContext;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, D.mix(col, "#ffffff", 0.15));
    g.addColorStop(0.5, col);
    g.addColorStop(1, D.mix(col, "#000000", 0.2));
    ctx.fillStyle = g;
    beginShape();
    for (let i = 0; i <= 30; i++) { const u = i / 30; vertex(x - ww / 2 + u * ww, y + wave(u)); }
    for (let i = 30; i >= 0; i--) { const u = i / 30; vertex(x - ww / 2 + u * ww, y + h + wave(u)); }
    endShape(CLOSE);
    // gold edging
    noFill();
    D.stroke(pal.gold, 0.9);
    strokeWeight(2);
    [6, h - 6].forEach((off) => {
      beginShape();
      for (let i = 0; i <= 30; i++) { const u = i / 30; vertex(x - ww / 2 + u * ww, y + off + wave(u)); }
      endShape();
    });
    pop();
  };

  // ------------------------------------------------------------------ dragon silhouette
  /** A winged dragon facing right near x,y. s = scale (1 ≈ 250 px nose to tail). flap -1..1. */
  O.dragon = function (x, y, s, flap, hex) {
    push();
    translate(x, y);
    scale(s);
    if (hex) D.fill(hex);
    noStroke();
    // body + neck + head
    beginShape();
    vertex(-60, 6);
    bezierVertex(-30, -10, 10, -12, 34, -6);
    bezierVertex(50, -16, 60, -30, 74, -30);
    vertex(92, -26); vertex(80, -20); vertex(90, -16); vertex(72, -18);
    bezierVertex(64, -10, 54, 4, 36, 8);
    bezierVertex(10, 16, -30, 16, -60, 6);
    endShape(CLOSE);
    // tail
    beginShape();
    vertex(-58, 4);
    bezierVertex(-90, 0, -110, 20, -140, 12);
    vertex(-156, 4); vertex(-146, 18); vertex(-140, 16);
    bezierVertex(-112, 28, -88, 14, -56, 10);
    endShape(CLOSE);
    // wings (flap: 1 = up, -1 = down)
    const up = flap;
    [[-6, 1], [10, 0.8]].forEach(([wx, k]) => {
      beginShape();
      vertex(wx - 18, -4);
      vertex(wx - 40 * k, -60 * up * k - 10);
      vertex(wx - 6, -86 * up * k - 6);
      vertex(wx + 6, -70 * up * k - 2);
      vertex(wx + 14, -50 * up * k);
      vertex(wx + 22, -4);
      endShape(CLOSE);
    });
    pop();
  };

  // ------------------------------------------------------------------ particles
  /** Tiny particle pool. kinds: mote, ember, firefly, shard, spark, smoke. */
  O.Particles = function () { this.list = []; };
  O.Particles.prototype.spawn = function (p) { this.list.push(Object.assign({ age: 0, life: 2 }, p)); };
  O.Particles.prototype.burst = function (x, y, n, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TWO_PI, sp = (o.speed || 300) * (0.4 + Math.random() * 0.8);
      this.spawn({ kind: o.kind || "spark", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.lift || 0), life: (o.life || 1) * (0.6 + Math.random() * 0.6), size: (o.size || 8) * (0.5 + Math.random()), col: o.col, spin: (Math.random() - 0.5) * 8, rot: Math.random() * 6 });
    }
  };
  O.Particles.prototype.update = function (dt, grav) {
    this.list.forEach((p) => {
      p.age += dt;
      p.vy += (grav == null ? 0 : grav) * (p.kind === "shard" ? 1 : p.kind === "smoke" ? -0.05 : 0.25) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 1 - 1.2 * dt; if (p.kind !== "shard") p.vy *= 1 - 1.2 * dt;
      p.rot += (p.spin || 0) * dt;
    });
    this.list = this.list.filter((p) => p.age < p.life);
  };
  O.Particles.prototype.draw = function (pal) {
    push();
    noStroke();
    this.list.forEach((p) => {
      const k = 1 - p.age / p.life;
      const col = p.col || pal.gold;
      if (p.kind === "shard") {
        D.fill(col, k);
        push(); translate(p.x, p.y); rotate(p.rot);
        triangle(-p.size, -p.size * 0.4, p.size, 0, -p.size * 0.3, p.size * 0.6);
        pop();
      } else if (p.kind === "smoke") {
        D.fill(col || "#9a9aa6", 0.22 * k);
        circle(p.x, p.y, p.size * (2 - k));
      } else {
        D.fill(col, k);
        O.star4(p.x, p.y, p.size * k, p.size * 0.25 * k);
      }
    });
    pop();
  };
})();
