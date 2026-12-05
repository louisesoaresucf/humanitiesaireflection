/*
 * Illuminated Deck — slide layouts.
 * Each layout: { scene, draw(c), steps?(slide), hint?(slide), key?(slide, k), stepSfx? }
 * `c` = { slide, rt, t (s since entry), T (global s), live, tone, pal, mx, my }.
 * See references/slide-types.md for the fields each layout reads.
 */
(function () {
  "use strict";
  const D = (window.Deck = window.Deck || {});
  const O = D.Orn;
  const L = D.layouts;
  const W = D.W, H = D.H;
  const F = () => D.F;

  // ------------------------------------------------------------------ shared pieces
  /** Kicker + title + flourish. Returns the y where content can start. */
  function header(c, o) {
    o = o || {};
    const s = c.slide, pal = c.pal;
    const center = o.align === "center";
    const x = center ? W / 2 : o.x || 170;
    let y = o.y || 112;
    if (s.kicker) {
      noStroke();
      D.fill(pal.accent, D.prog(c.t, 0, 0.6));
      D.setFont(F().display, 26, false, true);
      textAlign(center ? CENTER : LEFT, BASELINE);
      text(D.plain(s.kicker).toUpperCase(), x, y + 22);
      y += 46;
    }
    if (!s.title) return y;
    const lay = D.fitText(c, "title", s.title, {
      family: F().display, size: o.size || 74, min: 40, maxW: o.maxW || (center ? 1500 : 1560),
      maxH: o.maxH || 180, leading: 1.1, bold: true,
    });
    if (c.tone === "dark") {
      const sw = lay.width + 240;
      O.scrim(center ? W / 2 - sw / 2 : x - 120, y - 40, sw, lay.height + 90, 0.75 * D.prog(c.t, 0, 0.6));
    }
    D.drawTitle(lay, x, y, { t: c.t, delay: 0.1, gold: c.tone === "dark", color: pal.ink, align: center ? "center" : "left", pal, T: c.T });
    y += lay.height + 16;
    if (center) {
      O.flourish(W / 2, y + 6, 640, c.t, pal, 0.5);
    } else {
      const p = D.prog(c.t, 0.45, 1.0, D.ease.inOut);
      const len = Math.min(lay.width + 60, 760) * p;
      push();
      D.stroke(pal.gold, 0.85);
      strokeWeight(1.6);
      line(x, y + 6, x + len, y + 6);
      noStroke();
      D.fill(pal.gold, p);
      O.star4(x + len + 12, y + 6, 9 * p, 2.5);
      pop();
    }
    return y + 44;
  }

  /** Lay out several text blocks at one shared size that fits maxH. */
  function fitBlocks(c, key, texts, o) {
    const ck = "blocks|" + key + "|" + o.maxW + "|" + o.maxH;
    if (c.rt.cache[ck]) return c.rt.cache[ck];
    let size = o.size;
    let lays, total;
    do {
      lays = texts.map((t) => D.layoutText(t, { family: o.family || F().body, size, maxW: o.maxW, leading: o.leading || 1.3, italic: o.italic, bold: o.bold }));
      total = lays.reduce((s, l) => s + l.height, 0) + (lays.length - 1) * size * (o.gap == null ? 0.75 : o.gap);
      if (total <= o.maxH) break;
      size -= Math.max(1, Math.round(size * 0.06));
    } while (size > (o.min || 20));
    if (total > o.maxH * 1.02) console.warn("[deck] Text too long for its box on slide " + (D.state.index + 1) + " (" + key + ") — shorten the items or split the slide.");
    return (c.rt.cache[ck] = { lays, size, total });
  }

  /** Image with slow Ken Burns drift, clipped to a gold frame. Falls back to an illuminated placeholder. */
  function framedImage(c, src, x, y, w, h, delay) {
    const pal = c.pal;
    const p = D.prog(c.t, delay || 0, 0.9);
    const img = D.images[src];
    push();
    drawingContext.globalAlpha = p;
    O.panel(x - 14, y - 14, w + 28, h + 28, pal, { radius: 6, fill: pal.tone === "dark" ? "#120e16" : "#fffaf0" });
    if (img && typeof img !== "string") {
      push();
      beginClip();
      rect(x, y, w, h);
      endClip();
      const k = 1.04 + 0.08 * D.clamp(c.t / 18);
      const s = Math.max(w / img.width, h / img.height) * k;
      const dx = (w - img.width * s) / 2 - Math.sin(c.t * 0.05) * 18;
      const dy = (h - img.height * s) / 2 - c.t * 0.6;
      image(img, x + dx, y + dy, img.width * s, img.height * s);
      pop();
    } else {
      noStroke();
      D.fill(pal.chip);
      rect(x, y, w, h);
      O.sigil(img === "error" ? "scroll" : "star", x + w / 2, y + h / 2 - 20, Math.min(w, h) * 0.3, pal.gold, { alpha: img === "error" ? 1 : 0.4 + 0.4 * Math.sin(c.T * 3) });
      if (img === "error") {
        D.fill(pal.soft);
        D.setFont(F().body, 24, true);
        textAlign(CENTER, TOP);
        text("Missing image: " + src, x + 20, y + h / 2 + Math.min(w, h) * 0.18, w - 40);
      }
    }
    pop();
    O.frame(x - 8, y - 8, w + 16, h + 16, pal, c.t, (delay || 0) + 0.2);
  }

  function sigilMedallion(c, name, x, y, r, delay) {
    const pal = c.pal;
    const p = D.prog(c.t, delay || 0, 0.9, D.ease.back);
    if (p <= 0) return;
    const hovered = D.hitCircle(c, "medallion", x, y, r, null);
    const hv = D.hov(c, "medallion", hovered);
    push();
    translate(x, y);
    scale(p);
    O.glow(0, 0, r * 1.9, pal.goldHi, 0.12 + 0.18 * hv);
    O.roundel(0, 0, r, pal, { fill: pal.tone === "dark" ? pal.surface : pal.surface });
    // slowly turning ring of stars
    noStroke();
    for (let i = 0; i < 12; i++) {
      const a = c.T * 0.15 + (i * TWO_PI) / 12;
      D.fill(pal.gold, 0.8);
      O.star4(Math.cos(a) * r * 1.16, Math.sin(a) * r * 1.16, 7, 2);
    }
    O.sigil(name, 0, 0, r * 1.05, pal.accent, { rotate: Math.sin(c.T * 0.8) * 0.04 + hv * Math.sin(c.T * 6) * 0.06 });
    pop();
  }

  // ------------------------------------------------------------------ title
  L.title = {
    scene: "night",
    hint: () => "Press → to begin",
    draw(c) {
      const s = c.slide, pal = c.pal;
      const lay = D.fitText(c, "title", s.title || "", { family: F().display, size: s.titleSize || 150, min: 64, maxW: 1520, maxH: 380, leading: 1.06, bold: true });
      const sub = s.subtitle ? D.fitText(c, "sub", s.subtitle, { family: F().body, size: 50, min: 30, maxW: 1240, maxH: 170, italic: true, leading: 1.25 }) : null;
      const block = (s.kicker ? 70 : 0) + lay.height + 80 + (sub ? sub.height + 20 : 0);
      let y = Math.max(120, 520 - block / 2);
      if (s.background) O.scrim(W / 2 - 900, y - 70, 1800, block + 140, 0.55);
      if (s.kicker) {
        noStroke();
        D.fill(pal.accent, D.prog(c.t, 0.1, 0.8));
        D.setFont(F().display, 30, false, true);
        textAlign(CENTER, BASELINE);
        text(D.plain(s.kicker).toUpperCase(), W / 2, y + 30);
        y += 70;
      }
      D.drawTitle(lay, W / 2, y, { t: c.t, delay: 0.25, per: 0.045, gold: true, align: "center", pal, T: c.T });
      y += lay.height + 34;
      O.flourish(W / 2, y, 760, c.t, pal, 0.9 + lay.count * 0.02);
      y += 46;
      if (sub) D.drawText(sub, W / 2, y, { t: c.t, delay: 1.3, per: 0.05, color: pal.soft, align: "center" });
    },
  };

  // ------------------------------------------------------------------ chapter
  L.chapter = {
    scene: "night",
    draw(c) {
      const s = c.slide, pal = c.pal;
      const cx = W / 2, cy = 330;
      const p = D.prog(c.t, 0, 1.0, D.ease.back);
      const r = 118;
      push();
      translate(cx, cy);
      scale(p);
      O.glow(0, 0, r * 2.4, pal.gold, 0.18);
      O.roundel(0, 0, r, pal, { fill: pal.tone === "dark" ? "#1a1522" : pal.surface });
      noFill();
      D.stroke(pal.gold, 0.7);
      strokeWeight(2);
      for (let i = 0; i < 48; i++) {
        const a = (i * TWO_PI) / 48 + c.T * 0.08;
        const l = i % 4 === 0 ? 16 : 7;
        line(Math.cos(a) * (r + 12), Math.sin(a) * (r + 12), Math.cos(a) * (r + 12 + l), Math.sin(a) * (r + 12 + l));
      }
      const num = s.numeral || "✦";
      D.setFont(F().deco, num.length > 3 ? 64 : 104, false, true);
      textAlign(CENTER, CENTER);
      drawingContext.fillStyle = D.goldLeaf(pal, c.T, -150, -150, 300);
      noStroke();
      text(num, 0, 6);
      pop();
      const lay = D.fitText(c, "title", s.title || "", { family: F().display, size: 86, min: 44, maxW: 1300, maxH: 210, leading: 1.08, bold: true });
      const by = 520;
      O.banner(W / 2, by, lay.width + 220, lay.height + 56, c, { delay: 0.35, color: pal.tone === "dark" ? pal.wax : pal.accent });
      D.drawTitle(lay, W / 2, by + 30, { t: c.t, delay: 0.6, gold: true, align: "center", pal, T: c.T });
      if (s.subtitle) D.body(c, "sub", s.subtitle, W / 2, by + lay.height + 130, { t: c.t, delay: 1.2, size: 42, maxW: 1200, maxH: 260, italic: true, align: "center", color: pal.soft });
    },
  };

  // ------------------------------------------------------------------ text (drop cap + body + optional media)
  L.text = {
    scene: "parchment",
    draw(c) {
      const s = c.slide, pal = c.pal;
      const hasMedia = !!(s.image || s.sigil);
      let y = header(c);
      const x = 170;
      const colW = hasMedia ? 980 : 1560;
      const bottom = s.chips ? 900 : 975;
      const maxH = bottom - y;
      let body = String(s.body || "");
      const capOK = s.dropCap !== false && /^[A-Za-z]/.test(body);
      const ck = "textfit|" + colW + "|" + maxH;
      if (!c.rt.cache[ck]) {
        const words = body.split(/\s+/).length;
        let size = s.size || Math.round(D.clamp(66 - words * 0.3, 44, 58)), lay, cap = 0;
        const rest = capOK ? body.slice(1) : body;
        while (true) {
          const lead = size * 1.36;
          cap = capOK ? lead * 2 + size * 0.95 : 0;
          lay = D.layoutText(rest, { family: F().body, size, maxW: colW, leading: 1.36, indent: cap ? cap + 22 : 0, indentLines: cap ? 3 : 0 });
          if (lay.height <= maxH || size <= 22) break;
          size -= 2;
        }
        if (lay.height > maxH * 1.02) console.warn("[deck] Body text too long on slide " + (D.state.index + 1) + " — shorten it or split the slide.");
        // with a drop cap the first word glues to the cap, so drop the indent on the
        // first line's leading space by trusting layout's x0 offset
        c.rt.cache[ck] = { lay, cap };
      }
      const { lay, cap } = c.rt.cache[ck];
      if (cap) O.dropCap(body[0].toUpperCase(), x, y + 4, cap, c, 0.4);
      D.drawText(lay, x, y, { t: c.t, delay: 0.6, color: pal.ink, accent: pal.accent });
      if (s.chips) O.chips(c, s.chips, x, Math.min(y + lay.height + 30, 905), { align: "left", maxW: colW, delay: 1 + lay.count * 0.035 });
      if (s.image) framedImage(c, s.image, 1230, 250, 520, 640, 0.5);
      else if (s.sigil) sigilMedallion(c, s.sigil, 1480, 560, 190, 0.5);
    },
  };

  // ------------------------------------------------------------------ bullets
  L.bullets = {
    scene: "parchment",
    steps: (s) => (s.build ? (s.items || []).length : 0),
    hint: (s) => (s.build ? "Press → to reveal each line" : null),
    draw(c) {
      const s = c.slide, pal = c.pal;
      const items = (s.items || []).map((it) => (typeof it === "string" ? { text: it } : it));
      let y = header(c);
      const twoCol = items.length > 5;
      const colW = twoCol ? 740 : s.image ? 1000 : 1460;
      const half = Math.ceil(items.length / 2);
      const cols = twoCol ? [items.slice(0, half), items.slice(half)] : [items];
      const maxH = 980 - y;
      const texts = (arr) => arr.map((it) => (it.title ? "**" + it.title + "** — " : "") + (it.text || ""));
      // fit both columns at one size
      const fits = cols.map((col, ci) => fitBlocks(c, "b" + ci, texts(col), { size: s.size || (items.length <= 5 ? 54 : 46), min: 22, maxW: colW - 80, maxH, gap: 0.85 }));
      const shared = Math.min(...fits.map((f) => f.size));
      cols.forEach((col, ci) => {
        col.fit = fits[ci].size === shared ? fits[ci] : fitBlocks(c, "bs" + ci, texts(col), { size: shared, min: 22, maxW: colW - 80, maxH: 9999, gap: 0.85 });
      });
      let k = 0;
      cols.forEach((col, ci) => {
        const fx = 170 + ci * (colW + 80);
        let fy = y + Math.max(0, (maxH - col.fit.total) * 0.3);
        col.fit.lays.forEach((lay, i) => {
          const idx = k++;
          const it = col[i];
          const shown = s.build ? D.isOpen(c.rt, idx) : true;
          if (!shown) { fy += lay.height + col.fit.size * 0.85; return; }
          const t0 = s.build ? D.openedAt(c.rt, idx) : 0.5 + idx * 0.28;
          const a = D.prog(c.t, t0, 0.7);
          const hovered = D.hit(c, "it" + idx, fx - 20, fy - 10, colW, lay.height + 20, null);
          const hv = D.hov(c, "it" + idx, hovered);
          push();
          translate((1 - a) * -40 + hv * 8, 0);
          drawingContext.globalAlpha = a;
          const my = fy + lay.size * 0.5;
          if (it.sigil) {
            O.roundel(fx + 22, my + 4, 26, pal);
            O.sigil(it.sigil, fx + 22, my + 4, 30, pal.accent, { rotate: hv * Math.sin(c.T * 8) * 0.1 });
          } else {
            noStroke();
            D.fill(pal.gold);
            push(); translate(fx + 20, my + 2); rotate(hv * c.T * 3); O.star4(0, 0, 13 + hv * 4, 3.5); pop();
          }
          if (hv > 0.05) O.glow(fx + 22, my + 4, 60, pal.goldHi, 0.25 * hv);
          D.drawText(lay, fx + 70, fy, { t: c.t - t0 + 0.2, per: 0.02, color: pal.ink, accent: pal.accent });
          pop();
          fy += lay.height + col.fit.size * 0.85;
        });
      });
      if (s.image && !twoCol) framedImage(c, s.image, 1260, 260, 480, 600, 0.4);
    },
  };

  // ------------------------------------------------------------------ image
  L.image = {
    scene: "library",
    draw(c) {
      const s = c.slide, pal = c.pal;
      let y = header(c, { align: s.body ? "left" : "center" });
      if (s.body) {
        framedImage(c, s.image, 170, y + 10, 820, 960 - y - 10, 0.3);
        D.body(c, "body", s.body, 1080, y + 20, { t: c.t, delay: 0.8, size: 40, maxW: 680, maxH: 960 - y - 40 });
      } else {
        const capH = s.caption ? 70 : 0;
        const h = 990 - y - capH;
        const img = D.images[s.image];
        let w = Math.min(1480, h * 1.6);
        if (img && typeof img !== "string") w = Math.min(1480, (h * img.width) / img.height);
        framedImage(c, s.image, W / 2 - w / 2, y + 10, w, h - 20, 0.3);
        if (s.caption) D.body(c, "cap", s.caption, W / 2, y + h + 14, { t: c.t, delay: 1, size: 32, maxW: 1400, maxH: 60, italic: true, align: "center", color: pal.soft });
      }
    },
  };

  // ------------------------------------------------------------------ quote (unrolling scroll)
  L.quote = {
    scene: "library",
    draw(c) {
      const s = c.slide;
      const paper = D.PAL.light;
      const sw = 1320;
      const qWords = String(s.quote || s.body || "").split(/\s+/).length;
      const q = D.fitText(c, "q", s.quote || s.body || "", { family: F().body, size: qWords < 12 ? 76 : 56, min: 28, maxW: sw - 260, maxH: 560, italic: true, leading: 1.32 });
      const sh = q.height + (s.by ? 150 : 90) + 80;
      const open = D.prog(c.t, 0.2, 1.3, D.ease.inOut);
      const cx = W / 2, cy = H / 2 + 10;
      const h = sh * open;
      const top = cy - h / 2;
      // paper
      push();
      const ctx = drawingContext;
      const g = ctx.createLinearGradient(0, top, 0, top + h);
      g.addColorStop(0, "#e9d9b4"); g.addColorStop(0.08, "#f6ecd6"); g.addColorStop(0.92, "#f6ecd6"); g.addColorStop(1, "#e3d0a6");
      ctx.fillStyle = g;
      ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 50;
      noStroke();
      rect(cx - sw / 2, top, sw, h);
      ctx.shadowBlur = 0;
      beginClip(); rect(cx - sw / 2, top, sw, h); endClip();
      const y0 = cy - sh / 2 + 70;
      noStroke();
      D.setFont(F().deco, 260, false, true);
      textAlign(LEFT, TOP);
      D.fill(paper.gold, 0.25 * open);
      text("“", cx - sw / 2 + 50, y0 - 70);
      D.drawText(q, cx, y0, { t: c.t, delay: 1.1, per: 0.05, color: paper.ink, accent: paper.accent, align: "center" });
      if (s.by) {
        const a = D.prog(c.t, 1.6 + q.count * 0.05, 0.8);
        D.fill(paper.accent, a);
        D.setFont(F().display, 30, false, true);
        textAlign(CENTER, TOP);
        text("— " + D.plain(s.by), cx, y0 + q.height + 40);
      }
      pop();
      // rods
      [top, top + h].forEach((ry) => {
        push();
        const gr = drawingContext.createLinearGradient(0, ry - 22, 0, ry + 22);
        gr.addColorStop(0, "#3a2415"); gr.addColorStop(0.45, "#8a5a32"); gr.addColorStop(1, "#2a180c");
        drawingContext.fillStyle = gr;
        noStroke();
        rect(cx - sw / 2 - 40, ry - 20, sw + 80, 40, 20);
        D.fill("#d6b26a");
        [-1, 1].forEach((sd) => { ellipse(cx + sd * (sw / 2 + 52), ry, 34, 50); });
        pop();
      });
    },
  };

  // ------------------------------------------------------------------ cards (tarot flips)
  function flipState(rt, i) {
    if (rt.flips && rt.flips[i]) return rt.flips[i];
    if (D.isOpen(rt, i)) return { on: true, at: D.openedAt(rt, i) };
    return { on: false, at: -99 };
  }
  L.cards = {
    scene: "library",
    stepSfx: "flip",
    steps: (s) => (s.items || []).length,
    hint: () => "Click a card to turn it",
    draw(c) {
      const s = c.slide, pal = c.pal;
      const items = s.items || [];
      const y = header(c, { align: "center" });
      const n = items.length || 1;
      const cols = n <= 4 ? n : Math.ceil(n / 2);
      const rows = Math.ceil(n / cols);
      const gap = 40;
      const availH = 1000 - y;
      let cw = Math.min(360, (1640 - (cols - 1) * gap) / cols);
      let ch = Math.min(cw * 1.5, (availH - (rows - 1) * gap) / rows);
      cw = Math.min(cw, ch / 1.38);
      const light = D.PAL.light;
      items.forEach((it, i) => {
        const r = Math.floor(i / cols), col = i % cols;
        const inRow = Math.min(cols, n - r * cols);
        const x = W / 2 - (inRow * cw + (inRow - 1) * gap) / 2 + col * (cw + gap);
        const yy = y + r * (ch + gap);
        const deal = D.prog(c.t, 0.4 + i * 0.12, 0.8, D.ease.back);
        if (deal <= 0) return;
        const hovered = D.hit(c, "card" + i, x, yy, cw, ch, () => {
          D.toggle(s, i, "flip");
          if (!D.isOpen(c.rt, i)) c.rt.opened[i] = c.t;
        });
        const hv = D.hov(c, "card" + i, hovered);
        const fs = flipState(c.rt, i);
        const fp = D.prog(c.t, fs.at, 0.7, D.ease.inOut);
        const ang = fs.on ? fp : 1 - fp; // 0 = front, 1 = back
        const sx = Math.abs(Math.cos(ang * Math.PI));
        const showBack = ang > 0.5;
        push();
        translate(x + cw / 2, yy + ch / 2 + (1 - deal) * 300 - hv * 12);
        rotate((1 - deal) * (i % 2 ? 0.3 : -0.3));
        scale(Math.max(0.02, sx) * (1 + hv * 0.03), 1 + hv * 0.03);
        if (hv > 0.02) O.glow(0, 0, cw, pal.goldHi, 0.15 * hv);
        if (!showBack) {
          O.panel(-cw / 2, -ch / 2, cw, ch, pal, { fill: "#1b1624", line: pal.gold, radius: 14 });
          O.frame(-cw / 2 + 14, -ch / 2 + 14, cw - 28, ch - 28, pal, 99);
          O.sigil(it.sigil || "star", 0, -ch * 0.12, cw * 0.42, pal.gold, { rotate: Math.sin(c.T + i) * 0.04 });
          const tl = D.fitText(c, "ct" + i, it.title || "", { family: F().display, size: 34, min: 20, maxW: cw - 60, maxH: ch * 0.22, leading: 1.1, bold: true });
          D.drawText(tl, 0, ch * 0.16, { color: pal.ink, align: "center" });
          if (it.subtitle) D.body(c, "cs" + i, it.subtitle, 0, ch * 0.16 + tl.height + 8, { size: 24, maxW: cw - 60, maxH: ch * 0.15, italic: true, align: "center", color: pal.soft });
        } else {
          O.panel(-cw / 2, -ch / 2, cw, ch, light, { fill: light.surface, line: light.gold, radius: 14 });
          noFill(); D.stroke(light.line); strokeWeight(1.2); rect(-cw / 2 + 12, -ch / 2 + 12, cw - 24, ch - 24, 8);
          O.sigil(it.sigil || "star", 0, -ch / 2 + 50, 40, light.accent);
          const bl = D.fitText(c, "cb" + i, it.back || it.text || "", { family: F().body, size: 36, min: 16, maxW: cw - 56, maxH: ch - 140, leading: 1.28 });
          D.drawText(bl, 0, Math.max(-ch / 2 + 96, 30 - bl.height / 2), { t: c.t - fs.at - 0.35, per: 0.015, color: light.ink, accent: light.accent, align: "center" });
        }
        pop();
      });
    },
  };

  // ------------------------------------------------------------------ reveal (wax-sealed letters)
  L.reveal = {
    scene: "parchment",
    stepSfx: "seal",
    steps: (s) => (s.items || []).length,
    hint: () => "Break a seal to read the letter",
    draw(c) {
      const s = c.slide, pal = c.pal;
      const items = s.items || [];
      const n = items.length || 1;
      const y0 = header(c, { align: "center" });
      const gap = 44;
      const pw = Math.min(520, (1600 - (n - 1) * gap) / n);
      const closedH = 360;
      const paper = D.PAL.light;
      // centre the row in the free space, leaving room for the tallest opened letter
      const tallest = Math.max(closedH, ...items.map((it, i) => D.fitText(c, "rb" + i, it.text || "", { family: F().body, size: 38, min: 18, maxW: pw - 60, maxH: 1000 - y0 - 190, leading: 1.3 }).height + 190));
      const y = y0 + Math.max(0, (1000 - y0 - tallest) * 0.4);
      items.forEach((it, i) => {
        const x = W / 2 - (n * pw + (n - 1) * gap) / 2 + i * (pw + gap);
        const enter = D.prog(c.t, 0.3 + i * 0.15, 0.8, D.ease.back);
        if (enter <= 0) return;
        const opened = D.isOpen(c.rt, i);
        const ot = opened ? c.t - D.openedAt(c.rt, i) : -1;
        const body = D.fitText(c, "rb" + i, it.text || "", { family: F().body, size: 38, min: 18, maxW: pw - 60, maxH: 1000 - y0 - 190, leading: 1.3 });
        const openH = Math.max(closedH, body.height + 170);
        const grow = opened ? D.prog(ot, 0.35, 0.9, D.ease.inOut) : 0;
        const h = D.lerp(closedH, openH, grow);
        const hovered = D.hit(c, "seal" + i, x, y, pw, h, () => D.open(s, i, "seal"));
        const hv = D.hov(c, "seal" + i, hovered && !opened);
        push();
        translate(0, (1 - enter) * 120 - hv * 6);
        drawingContext.globalAlpha = D.clamp(enter * 1.4);
        O.panel(x, y, pw, h, paper, { fill: paper.surface, line: paper.line, radius: 10 });
        // envelope flap lines fade as the letter opens
        noFill();
        D.stroke(paper.line, 1 - grow);
        strokeWeight(2);
        line(x + 10, y + 10, x + pw / 2, y + closedH * 0.55);
        line(x + pw - 10, y + 10, x + pw / 2, y + closedH * 0.55);
        noStroke();
        const tl = D.fitText(c, "rt" + i, it.title || "", { family: F().display, size: 38, min: 20, maxW: pw - 50, maxH: 96, leading: 1.1, bold: true });
        D.drawText(tl, x + pw / 2, opened ? D.lerp(y + closedH - 30 - tl.height, y + 40, grow) : y + closedH - 30 - tl.height, { color: paper.ink, align: "center" });
        if (grow > 0) D.drawText(body, x + pw / 2, y + 60 + tl.height + 30, { t: ot - 0.9, per: 0.02, color: paper.ink, accent: paper.accent, align: "center", alpha: grow });
        pop();
        // the seal, intact or breaking
        const sy = y + closedH * 0.5 + (1 - enter) * 120;
        if (!opened) O.seal(x + pw / 2, sy - 10, 62, c, { sigil: it.sigil || "star", hover: hv, seed: 17 + i * 11 });
        else if (ot < 1.4) O.seal(x + pw / 2, sy - 10, 62, c, { sigil: it.sigil || "star", broken: D.clamp(ot / 1.2), seed: 17 + i * 11 });
        if (opened && c.rt.data["burst" + i] === undefined) {
          c.rt.data["burst" + i] = true;
          c.rt.data.parts = c.rt.data.parts || new O.Particles();
          c.rt.data.parts.burst(x + pw / 2, sy - 10, 18, { kind: "shard", col: pal.wax, speed: 420, life: 1.1, size: 9, lift: 160 });
          c.rt.data.parts.burst(x + pw / 2, sy - 10, 14, { kind: "spark", col: pal.goldHi, speed: 260, life: 0.9, size: 10 });
        }
      });
      if (c.rt.data.parts) {
        c.rt.data.parts.update(Math.min(0.05, deltaTime / 1000), 900);
        c.rt.data.parts.draw(pal);
      }
    },
  };

  // ------------------------------------------------------------------ question (Game of Books quiz style)
  L.question = {
    scene: "forest",
    hint: (s) => "Choose an answer — click, or press 1–" + Math.min(9, (s.answers || []).length),
    key(slide, k) { choose(slide, parseInt(k, 10) - 1); },
    debugInteract(slide) { choose(slide, 0); },
    draw(c) {
      const s = c.slide, pal = c.pal;
      const answers = s.answers || [];
      const panelW = 1340, px = W / 2 - panelW / 2;
      let y = 90;
      const chosen = c.rt.chosen;
      const reply = chosen >= 0 ? answers[chosen] || {} : null;
      // measure
      const pl = D.fitText(c, "prompt", s.prompt || s.title || "", { family: F().display, size: 58, min: 32, maxW: panelW - 120, maxH: 170, leading: 1.16, bold: true });
      const al = fitBlocks(c, "ans", answers.map((a) => (typeof a === "string" ? a : a.text)), { size: 34, min: 22, maxW: panelW - 240, maxH: 520, gap: 0 });
      const rowH = al.lays.map((l) => Math.max(84, l.height + 40));
      const listH = rowH.reduce((a, b) => a + b, 0) + (rowH.length - 1) * 16;
      const replyH = 150;
      const panelH = (s.kicker ? 50 : 0) + pl.height + 50 + listH + replyH + 60;
      y = Math.max(50, (H - panelH) / 2 - 10);
      const enter = D.prog(c.t, 0, 0.9);
      O.panel(px, y + (1 - enter) * 40, panelW, panelH, pal, { alpha: 0.94 * enter });
      y += 54;
      if (s.kicker) {
        // progress line like the game's "3 / 10" bar
        D.setFont(F().display, 24, false, true);
        noStroke(); D.fill(pal.soft, enter);
        textAlign(LEFT, BASELINE);
        text(D.plain(s.kicker).toUpperCase(), px + 60, y + 8);
        if (s.progress != null) {
          const tw = textWidth(D.plain(s.kicker).toUpperCase()) + 30;
          D.fill(pal.chip); rect(px + 60 + tw, y - 4, panelW - 120 - tw, 8, 4);
          const ctx = drawingContext;
          const g = ctx.createLinearGradient(px + 60 + tw, 0, px + panelW - 60, 0);
          g.addColorStop(0, pal.gold); g.addColorStop(1, pal.accent);
          ctx.fillStyle = g;
          rect(px + 60 + tw, y - 4, (panelW - 120 - tw) * D.clamp(s.progress) * D.prog(c.t, 0.3, 1.2), 8, 4);
        }
        y += 50;
      }
      D.drawTitle(pl, px + 60, y, { t: c.t, delay: 0.2, per: 0.018, color: pal.ink, gold: false, pal, T: c.T });
      y += pl.height + 40;
      al.lays.forEach((lay, i) => {
        const h = rowH[i];
        const a = D.prog(c.t, 0.7 + i * 0.12, 0.6);
        const hovered = D.hit(c, "ans" + i, px + 60, y, panelW - 120, h, () => choose(s, i));
        const hv = D.hov(c, "ans" + i, hovered);
        const sel = chosen === i;
        push();
        translate(hv * 6 + (1 - a) * 30, 0);
        drawingContext.globalAlpha = a * (chosen >= 0 && !sel ? 0.55 : 1);
        if (sel) { D.fill(pal.chip); } else noFill();
        D.stroke(sel || hv > 0.5 ? pal.accent : pal.line);
        strokeWeight(sel ? 2.4 : 1.6);
        rect(px + 60, y, panelW - 120, h, 14);
        // numbered roundel
        noFill(); D.stroke(pal.gold); strokeWeight(1.6);
        circle(px + 115, y + h / 2, 46);
        noStroke(); D.fill(pal.gold);
        D.setFont(F().display, 24, false, true);
        textAlign(CENTER, CENTER);
        text(String(i + 1), px + 115, y + h / 2 - 1);
        D.drawText(lay, px + 165, y + (h - lay.height) / 2 + 2, { color: pal.ink, accent: pal.accent });
        pop();
        if (sel && c.rt.data.burstDone !== i) {
          c.rt.data.burstDone = i;
          c.rt.data.parts = new O.Particles();
          c.rt.data.parts.burst(px + 115, y + h / 2, 22, { kind: "spark", col: pal.goldHi, speed: 380, life: 1.0, size: 11 });
        }
        y += h + 16;
      });
      if (reply) {
        const rt0 = c.t - c.rt.chosenAt;
        y += 18;
        if (reply.reply) y = D.body(c, "reply" + chosen, reply.reply, W / 2, y, { t: rt0, delay: 0.2, per: 0.03, size: 32, maxW: panelW - 160, maxH: 80, italic: true, align: "center", color: pal.soft }) + 14;
        if (reply.chips) O.chips(c, reply.chips, W / 2, y, { size: 26, delay: c.rt.chosenAt + 0.5, strong: true, maxW: panelW - 160 });
      }
      if (c.rt.data.parts) {
        c.rt.data.parts.update(Math.min(0.05, deltaTime / 1000), 300);
        c.rt.data.parts.draw(pal);
      }
    },
  };
  function choose(slide, i) {
    const rt = D.rt(slide);
    if (i < 0 || i >= (slide.answers || []).length) return;
    rt.chosen = i;
    rt.chosenAt = D.state.now - rt.t0;
    rt.cache = Object.assign({}, rt.cache);
    if (D.audio) D.audio.sfx("chime");
    D.announce(slide);
  }

  // ------------------------------------------------------------------ ranking (Game of Books results list)
  L.ranking = {
    scene: "library",
    draw(c) {
      const s = c.slide, pal = c.pal;
      const items = s.items || [];
      let y = header(c, { align: "center" });
      const n = items.length || 1;
      const avail = 1000 - y;
      const rowH = Math.min(190, avail / n);
      const x = 260, w = 1400;
      items.forEach((it, i) => {
        const a = D.prog(c.t, 0.5 + i * 0.22, 0.8);
        if (a <= 0) { y += rowH; return; }
        const hovered = D.hit(c, "row" + i, x - 40, y, w + 80, rowH - 10, null);
        const hv = D.hov(c, "row" + i, hovered);
        push();
        translate((1 - a) * -60, 0);
        drawingContext.globalAlpha = a;
        if (hv > 0.02) O.panel(x - 40, y - 4, w + 80, rowH - 10, pal, { alpha: 0.5 * hv, fill: pal.surface });
        // numeral
        D.setFont(F().display, Math.min(96, rowH * 0.62), false, true);
        textAlign(CENTER, TOP);
        noStroke();
        drawingContext.fillStyle = D.goldLeaf(pal, c.T + i * 0.4, x - 60, y, 200);
        text(String(i + 1), x + 20, y + 4);
        if (hv > 0.3) { D.fill(pal.goldHi, hv); O.star4(x + 56, y + 16, 9 * hv, 2.4); }
        const tx = x + 110, tw = w - 120;
        const tl = D.fitText(c, "rt" + i, it.title || "", { family: F().display, size: 40, min: 22, maxW: tw, maxH: rowH * 0.38, leading: 1.08, bold: true });
        let ty = D.drawText(tl, tx, y + 6, { color: pal.ink, accent: pal.accent }) + 4;
        if (it.meta) {
          D.setFont(F().body, Math.min(30, rowH * 0.17), true);
          D.fill(pal.soft);
          textAlign(LEFT, TOP);
          text(D.plain(it.meta), tx, ty);
          ty += Math.min(30, rowH * 0.17) * 1.3;
        }
        if (it.text) ty = D.body(c, "rx" + i, it.text, tx, ty, { size: 26, min: 18, maxW: tw, maxH: rowH * 0.3, color: pal.ink }) + 4;
        if (it.chips) O.chips(c, it.chips, tx, ty + 2, { align: "left", size: Math.min(24, rowH * 0.14), maxW: tw, delay: 0.8 + i * 0.22 });
        pop();
        y += rowH;
      });
    },
  };

  // ------------------------------------------------------------------ journey (path across the map)
  L.journey = {
    scene: "map",
    stepSfx: "step",
    steps: (s) => Math.max(0, (s.steps || []).length - 1),
    hint: () => "Press → or click the next waypoint to travel on",
    draw(c) {
      const s = c.slide, pal = c.pal;
      const steps = s.steps || [];
      const n = steps.length;
      if (!n) return;
      header(c, { y: 96 });
      // a step may pin itself to a spot on the map with  at: [x, y]  (this deck's addition)
      const pts = steps.map((st, i) => {
        if (st.at) return st.at;
        const u = n === 1 ? 0.5 : i / (n - 1);
        return [D.lerp(260, 1480, u), 590 + (i % 2 ? 140 : -90) + Math.sin(i * 1.7) * 30];
      });
      // sample a smooth path once
      const ck = "path" + n;
      if (!c.rt.cache[ck]) {
        const samples = [];
        const P = [pts[0]].concat(pts, [pts[n - 1]]);
        for (let i = 0; i < n - 1; i++) {
          for (let k = 0; k < 40; k++) {
            const t = k / 40;
            samples.push([curvePoint(P[i][0], P[i + 1][0], P[i + 2][0], P[i + 3][0], t), curvePoint(P[i][1], P[i + 1][1], P[i + 2][1], P[i + 3][1], t)]);
          }
        }
        samples.push(pts[n - 1]);
        c.rt.cache[ck] = samples;
      }
      const samples = c.rt.cache[ck];
      const visible = 1 + Object.keys(c.rt.opened).length;
      // animate the drawn length toward the latest waypoint
      const target = (visible - 1) * 40;
      c.rt.data.len = c.rt.data.len == null ? 0 : c.rt.data.len + (target - c.rt.data.len) * 0.06;
      const drawn = Math.min(samples.length - 1, Math.round(c.rt.data.len));
      push();
      noFill();
      D.stroke(pal.accent, 0.85);
      strokeWeight(4);
      drawingContext.setLineDash([16, 12]);
      drawingContext.lineDashOffset = -c.T * 20;
      beginShape();
      for (let i = 0; i <= drawn; i++) vertex(samples[i][0], samples[i][1]);
      endShape();
      drawingContext.setLineDash([]);
      pop();
      steps.forEach((st, i) => {
        const [x, y] = pts[i];
        if (i >= visible) {
          if (i === visible) {
            const hovered = D.hitCircle(c, "wp" + i, x, y, 52, () => D.open(s, i - 1, "step"));
            const hv = D.hov(c, "wp" + i, hovered);
            push();
            noFill();
            D.stroke(pal.accent, 0.4 + 0.3 * Math.sin(c.T * 3) + 0.3 * hv);
            strokeWeight(2);
            drawingContext.setLineDash([8, 8]);
            circle(x, y, 90 + hv * 10);
            drawingContext.setLineDash([]);
            noStroke(); D.fill(pal.accent, 0.5 + 0.5 * hv);
            D.setFont(F().display, 34, false, true);
            textAlign(CENTER, CENTER);
            text("?", x, y);
            pop();
          }
          return;
        }
        const at = i === 0 ? 0.4 : D.openedAt(c.rt, i - 1) + 0.6;
        const a = D.prog(c.t, at, 0.8, D.ease.back);
        const hovered = D.hitCircle(c, "wpo" + i, x, y, 52, null);
        const hv = D.hov(c, "wpo" + i, hovered);
        push();
        translate(x, y);
        scale(a * (1 + hv * 0.08));
        O.glow(0, 0, 110, pal.goldHi, 0.3 + 0.2 * hv);
        O.roundel(0, 0, 50, pal);
        if (st.sigil) O.sigil(st.sigil, 0, 0, 52, pal.accent);
        else { noStroke(); D.fill(pal.accent); D.setFont(F().deco, 40, false, true); textAlign(CENTER, CENTER); text(String(i + 1), 0, 2); }
        pop();
        const above = st.label ? st.label === "above" : y > 640; // label: "above" | "below" (this deck's addition)
        const tl = D.fitText(c, "jt" + i, st.title || "", { family: F().display, size: 34, min: 20, maxW: 340, maxH: 84, leading: 1.08, bold: true });
        const bl = D.fitText(c, "jb" + i, st.text || "", { family: F().body, size: 30, min: 17, maxW: 340, maxH: 160, leading: 1.25 });
        const blockH = tl.height + 8 + bl.height;
        const ly = above ? y - 74 - blockH : y + 74;
        // a wash of parchment behind the label keeps it legible over coastlines
        push();
        noStroke();
        D.fill(pal.surface, 0.72 * D.prog(c.t, at + 0.1, 0.6));
        drawingContext.shadowColor = D.rgba(pal.surface, 0.9);
        drawingContext.shadowBlur = 24;
        rect(x - Math.max(tl.width, bl.width) / 2 - 18, ly - 12, Math.max(tl.width, bl.width) + 36, blockH + 24, 14);
        pop();
        D.drawText(tl, x, ly, { t: c.t, delay: at + 0.2, per: 0.03, color: pal.ink, align: "center" });
        D.drawText(bl, x, ly + tl.height + 8, { t: c.t, delay: at + 0.4, per: 0.02, color: pal.ink, accent: pal.accent, align: "center" });
      });
      // traveller token at the head of the path
      const hp = samples[drawn];
      push();
      translate(hp[0], hp[1] - 6);
      rotate(Math.sin(c.T * 2) * 0.1);
      noStroke();
      O.glow(0, 0, 50, pal.goldHi, 0.5);
      D.fill(pal.gold);
      O.star4(0, 0, 20, 5);
      pop();
    },
  };

  // ------------------------------------------------------------------ end (blow out the candle)
  L.end = {
    scene: "night",
    hint: () => "Click the candle to blow it out",
    debugInteract(slide) { D.rt(slide).data.out = { at: D.rt(slide).t0 }; },
    draw(c) {
      const s = c.slide, pal = c.pal;
      const d = c.rt.data;
      const out = d.out ? D.clamp((c.T - d.out.at) / 1.2) : 0;
      const lit = d.out ? 1 - out : 1;
      const tl = D.fitText(c, "title", s.title || "Fin", { family: F().deco, size: 150, min: 70, maxW: 1400, maxH: 260, leading: 1.05, bold: true });
      D.drawTitle(tl, W / 2, 190, { t: c.t, delay: 0.2, per: 0.06, gold: true, align: "center", pal, T: c.T });
      let y = 190 + tl.height + 30;
      O.flourish(W / 2, y, 620, c.t, pal, 0.8);
      y += 50;
      if (s.subtitle) y = D.body(c, "sub", s.subtitle, W / 2, y, { t: c.t, delay: 1.1, size: 44, maxW: 1200, maxH: 140, italic: true, align: "center", color: pal.soft }) + 20;
      if (s.credits) D.body(c, "cred", s.credits, W / 2, y + 10, { t: c.t, delay: 1.8, per: 0.02, size: 28, maxW: 1100, maxH: 160, align: "center", color: pal.soft });
      // darkening when the flame dies
      if (out > 0) { noStroke(); fill(5, 4, 8, 120 * out); rect(0, 0, W, H); }
      const cx = W / 2, base = 1010;
      const ch = 200;
      const hovered = D.hit(c, "candle", cx - 70, base - ch - 120, 140, ch + 130, () => {
        if (d.out) { d.out = null; if (D.audio) D.audio.sfx("chime"); }
        else {
          d.out = { at: c.T };
          d.smoke = new O.Particles();
          if (D.audio) D.audio.sfx("whoosh");
        }
      });
      const hv = D.hov(c, "candle", hovered);
      O.candle(cx, base, ch, c, { lit, seed: 3 });
      if (hv > 0.02 && !d.out) O.glow(cx, base - ch - 40, 120, pal.goldHi, 0.15 * hv);
      if (d.smoke) {
        if (out < 1 && Math.random() < 0.6) d.smoke.spawn({ kind: "smoke", x: cx + (Math.random() - 0.5) * 6, y: base - ch - 12, vx: (Math.random() - 0.5) * 20, vy: -60 - Math.random() * 40, life: 3, size: 16 + Math.random() * 18, col: "#9b93a8" });
        d.smoke.update(Math.min(0.05, deltaTime / 1000), 0);
        d.smoke.list.forEach((p) => (p.vx += Math.sin(c.T * 2 + p.y * 0.02) * 2));
        d.smoke.draw(pal);
      }
    },
  };

  // aliases people tend to reach for
  L.cover = L.title;
  L.section = L.chapter;
  L.list = L.bullets;
  L.quiz = L.question;
  L.results = L.ranking;
  L.timeline = L.journey;
  L.closing = L.end;
})();
