/*
 * Illuminated Deck — core.
 * Canvas setup, fixed 1920×1080 stage scaled to the window, navigation,
 * slide transitions, pointer/keyboard input, HUD, notes and the screen-reader layer.
 * Content lives in js/slides.js (window.DECK); you rarely need to edit this file.
 */
(function () {
  "use strict";

  const D = (window.Deck = window.Deck || {});
  D.W = 1920;
  D.H = 1080;
  D.layouts = D.layouts || {};
  D.scenes = D.scenes || {};
  D.images = {};

  // ---------------------------------------------------------------- utilities
  D.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  D.lerp = (a, b, t) => a + (b - a) * t;
  D.ease = {
    out: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t * t,
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    back: (t) => {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    linear: (t) => t,
  };
  /** Eased 0→1 progress of an animation that starts at `delay` and lasts `dur` seconds. */
  D.prog = (t, delay = 0, dur = 1, fn = D.ease.out) => fn(D.clamp((t - delay) / dur));
  /** Deterministic random generator (mulberry32). */
  D.rng = function (seed) {
    let a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  D.hash = function (str) {
    let h = 2166136261;
    str = String(str);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  // ---------------------------------------------------------------- colour
  // Palettes follow Game of Books: parchment by day, candlelit violet by night,
  // plus manuscript pigments (lapis, verdigris, wax) for ornament.
  D.PAL = {
    light: {
      tone: "light", bg: "#f4ecdc", deep: "#e9dcc2", surface: "#fffaf0", ink: "#2b2118",
      soft: "#6b5a48", accent: "#8a3b12", gold: "#b0862f", goldHi: "#f3dc9a", line: "#d9c7a5",
      chip: "#f1e3c6", lapis: "#23407a", verdigris: "#2f6b55", wax: "#8e1b1b", shadow: "#3c2814",
    },
    dark: {
      tone: "dark", bg: "#15121c", deep: "#0d0b12", surface: "#211c2b", ink: "#efe6d6",
      soft: "#b5a891", accent: "#e0a458", gold: "#d6b26a", goldHi: "#fff1c4", line: "#3a3247",
      chip: "#2e2739", lapis: "#4a6fb5", verdigris: "#5fa88a", wax: "#a8242a", shadow: "#000000",
    },
  };
  const rgbCache = {};
  D.rgb = function (hex) {
    if (rgbCache[hex]) return rgbCache[hex];
    let h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h, 16);
    return (rgbCache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  };
  D.fill = (hex, a = 1) => { const c = D.rgb(hex); fill(c[0], c[1], c[2], a * 255); };
  D.stroke = (hex, a = 1) => { const c = D.rgb(hex); stroke(c[0], c[1], c[2], a * 255); };
  D.rgba = (hex, a = 1) => { const c = D.rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  D.mix = function (h1, h2, t) {
    const a = D.rgb(h1), b = D.rgb(h2);
    const r = a.map((v, i) => Math.round(v + (b[i] - v) * t));
    return "#" + r.map((v) => v.toString(16).padStart(2, "0")).join("");
  };

  // ---------------------------------------------------------------- state
  const S = (D.state = {
    index: 0,
    trans: null,
    s: 1, ox: 0, oy: 0,
    mx: -9999, my: -9999,
    pointerInside: false,
    regions: [],
    prevRegions: [],
    ready: false,
    reduced: window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches,
    lastMove: 0,
    now: 0,
  });

  D.deck = function () { return window.DECK || { meta: {}, slides: [] }; };
  D.slides = function () { return D.deck().slides || []; };
  D.meta = function () { return D.deck().meta || {}; };

  /** Per-slide runtime state, reset each time the slide is entered. */
  function freshRuntime() {
    return { t0: S.now, opened: {}, chosen: -1, chosenAt: 0, hov: {}, cache: {}, data: {} };
  }
  D.rt = function (slide) {
    if (!slide._rt) slide._rt = freshRuntime();
    return slide._rt;
  };

  D.layoutOf = function (slide) {
    return D.layouts[slide.type] || D.layouts.text;
  };
  D.sceneNameOf = function (slide) {
    if (slide.background) return "image";
    return slide.scene || D.layoutOf(slide).scene || "parchment";
  };
  D.toneOf = function (slide) {
    if (slide.background) return slide.tone || "dark";
    const sc = D.scenes[D.sceneNameOf(slide)];
    return slide.tone || (sc && sc.tone) || "light";
  };

  // ---------------------------------------------------------------- interaction helpers
  function inRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }
  /** Register a clickable rectangle for this frame; returns true while hovered. */
  D.hit = function (c, id, x, y, w, h, onClick) {
    if (!c.live) return false;
    const r = { id, x, y, w, h, onClick };
    S.regions.push(r);
    return S.pointerInside && inRect(S.mx, S.my, r);
  };
  D.hitCircle = function (c, id, x, y, rad, onClick) {
    if (!c.live) return false;
    S.regions.push({ id, x: x - rad, y: y - rad, w: rad * 2, h: rad * 2, circle: { x, y, r: rad }, onClick });
    return S.pointerInside && Math.hypot(S.mx - x, S.my - y) <= rad;
  };
  /** Smoothed 0..1 hover amount for an element id. */
  D.hov = function (c, id, on) {
    const h = c.rt.hov;
    const v = h[id] || 0;
    const target = on ? 1 : 0;
    h[id] = v + (target - v) * (S.reduced ? 1 : 0.16);
    return h[id];
  };
  /** Mark item i of the current slide as opened (reveals, card flips, journey steps). */
  D.open = function (slide, i, sfx) {
    const rt = D.rt(slide);
    if (rt.opened[i] !== undefined) return false;
    rt.opened[i] = S.now - rt.t0;
    if (sfx && D.audio) D.audio.sfx(sfx);
    D.announce(slide);
    return true;
  };
  D.toggle = function (slide, i, sfx) {
    const rt = D.rt(slide);
    rt.flips = rt.flips || {};
    const f = rt.flips[i] || { on: false, at: -99 };
    rt.flips[i] = { on: !f.on, at: S.now - rt.t0 };
    if (sfx && D.audio) D.audio.sfx(sfx);
  };
  D.isOpen = (rt, i) => rt.opened[i] !== undefined;
  D.openedAt = (rt, i) => rt.opened[i];

  // ---------------------------------------------------------------- navigation
  D.go = function (n, type) {
    const slides = D.slides();
    if (!slides.length) return;
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === S.index && !S.trans) return;
    if (S.trans) S.trans = null; // snap any running transition
    const from = S.index;
    S.index = n;
    slides[n]._rt = freshRuntime();
    const layout = D.layoutOf(slides[n]);
    if (layout.enter) layout.enter(slides[n], slides[n]._rt);
    const ttype = S.reduced ? "fade" : type || slides[n].transition || D.meta().transition || "page";
    if (ttype !== "none" && from !== n) {
      const dur = { page: 1.05, ink: 1.25, candle: 1.4, fade: 0.6 }[ttype] || 0.9;
      S.trans = { from, to: n, start: S.now, dur, type: ttype, dir: n > from ? 1 : -1, seed: (Math.random() * 1e9) | 0 };
      slides[n]._rt.t0 = S.now + dur * (ttype === "candle" ? 0.5 : 0.35);
      if (D.audio) D.audio.sfx(ttype === "candle" ? "whoosh" : "page");
    }
    try { if (location.hash !== "#" + (n + 1)) history.replaceState(null, "", "#" + (n + 1)); } catch (e) { /* sandboxed viewers may forbid it */ }
    updateHud();
    D.announce(slides[n]);
  };
  /** Next build step on this slide if there is one, otherwise the next slide. */
  D.next = function () {
    const slides = D.slides();
    const slide = slides[S.index];
    if (slide && !S.trans) {
      const layout = D.layoutOf(slide);
      const steps = layout.steps ? layout.steps(slide) : 0;
      const rt = D.rt(slide);
      for (let i = 0; i < steps; i++) {
        if (!D.isOpen(rt, i)) {
          D.open(slide, i, layout.stepSfx || "step");
          return;
        }
      }
    }
    D.go(S.index + 1);
  };
  D.prev = function () { D.go(S.index - 1); };

  // ---------------------------------------------------------------- drawing
  function context(i, live) {
    const slide = D.slides()[i];
    const rt = D.rt(slide);
    const tone = D.toneOf(slide);
    return {
      slide, rt, live, index: i,
      t: S.now - rt.t0,
      T: S.now,
      tone,
      pal: D.PAL[tone] || D.PAL.light,
      mx: S.pointerInside ? S.mx : -9999,
      my: S.pointerInside ? S.my : -9999,
      reduced: S.reduced,
    };
  }

  function drawSlide(i, live) {
    const c = context(i, live);
    const scene = D.scenes[D.sceneNameOf(c.slide)] || D.scenes.parchment;
    push();
    if (scene) scene.draw(c);
    pop();
    push();
    try {
      D.layoutOf(c.slide).draw(c);
    } catch (err) {
      console.error("Slide " + (i + 1) + " failed to draw:", err);
      D.fill(c.pal.accent);
      textFont(D.F.body); textSize(36); textAlign(CENTER, CENTER);
      text("This page is smudged — see the console.", D.W / 2, D.H / 2);
    }
    pop();
    if (D.Orn && D.Orn.hint && live) D.Orn.hint(c);
  }

  function drawTransition() {
    const tr = S.trans;
    const p = D.clamp((S.now - tr.start) / tr.dur);
    if (p >= 1) {
      S.trans = null;
      drawSlide(S.index, true);
      return;
    }
    const e = D.ease.inOut(p);
    const W = D.W, H = D.H;

    if (tr.type === "fade") {
      drawSlide(tr.from, false);
      push();
      drawingContext.globalAlpha = e;
      drawSlide(tr.to, false);
      pop();
      return;
    }

    if (tr.type === "candle") {
      const toTone = D.toneOf(D.slides()[tr.to]);
      if (p < 0.5) {
        drawSlide(tr.from, false);
        noStroke(); fill(8, 6, 10, D.ease.in(p * 2) * 255); rect(0, 0, W, H);
      } else {
        drawSlide(tr.to, false);
        noStroke(); fill(8, 6, 10, (1 - D.ease.out((p - 0.5) * 2)) * 255); rect(0, 0, W, H);
      }
      const flare = Math.sin(Math.PI * p);
      D.Orn.glow(W / 2, H / 2, 420 * flare + 40, toTone === "dark" ? "#e0a458" : "#f3dc9a", 0.55 * flare);
      return;
    }

    if (tr.type === "ink") {
      drawSlide(tr.from, false);
      const rnd = D.rng(tr.seed);
      const blobs = [];
      for (let k = 0; k < 9; k++) {
        blobs.push({ x: rnd() * W, y: rnd() * H, d: rnd() * 0.35, r: 0.55 + rnd() * 0.6, s: rnd() * 1000 });
      }
      const maxR = Math.hypot(W, H) * 0.45;
      const shape = (b, grow) => {
        const rr = D.prog(p, b.d, 0.65, D.ease.inOut) * maxR * b.r + grow;
        if (rr <= 1) return;
        beginShape();
        for (let a = 0; a < 40; a++) {
          const ang = (a / 40) * TWO_PI;
          const wob = 1 + 0.22 * (noise(b.s + Math.cos(ang) * 1.3, b.s + Math.sin(ang) * 1.3, p * 2) - 0.5);
          vertex(b.x + Math.cos(ang) * rr * wob, b.y + Math.sin(ang) * rr * wob);
        }
        endShape(CLOSE);
      };
      // dark ink fringe
      push(); noStroke(); fill(20, 12, 8, 150);
      blobs.forEach((b) => shape(b, 18));
      pop();
      push();
      beginClip();
      blobs.forEach((b) => shape(b, 0));
      endClip();
      drawSlide(tr.to, false);
      pop();
      return;
    }

    // page turn
    const dir = tr.dir;
    const edge = dir > 0 ? W * (1 - e) : W * e;
    const curl = Math.sin(Math.PI * e) * 240;
    drawSlide(tr.to, false);
    push();
    beginClip();
    if (dir > 0) rect(0, 0, edge, H); else rect(edge, 0, W - edge, H);
    endClip();
    drawSlide(tr.from, false);
    pop();
    // shadow cast on the newly revealed page
    const ctx = drawingContext;
    const sx = dir > 0 ? edge + curl : edge - curl;
    let g = ctx.createLinearGradient(sx, 0, sx + dir * 160, 0);
    g.addColorStop(0, "rgba(30,18,8,0.35)");
    g.addColorStop(1, "rgba(30,18,8,0)");
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(sx, sx + dir * 160), 0, 160, H);
    // the back of the turning leaf
    const fromTone = D.toneOf(D.slides()[tr.from]);
    const paper = fromTone === "dark" ? "#2a2433" : "#efe3c8";
    const x0 = Math.min(edge, edge + dir * curl), x1 = Math.max(edge, edge + dir * curl);
    g = ctx.createLinearGradient(edge, 0, edge + dir * curl, 0);
    g.addColorStop(0, D.rgba(D.mix(paper, "#000000", 0.25), 1));
    g.addColorStop(0.35, D.rgba(paper, 1));
    g.addColorStop(0.8, D.rgba(D.mix(paper, "#ffffff", 0.18), 1));
    g.addColorStop(1, D.rgba(D.mix(paper, "#000000", 0.1), 1));
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, x1 - x0, H);
    // fold-line shading on the old page
    g = ctx.createLinearGradient(edge - dir * 90, 0, edge, 0);
    g.addColorStop(0, "rgba(30,18,8,0)");
    g.addColorStop(1, "rgba(30,18,8,0.28)");
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(edge, edge - dir * 90), 0, 90, H);
  }

  function drawLoading() {
    background(13, 11, 18);
    const t = S.now;
    push();
    translate(D.W / 2, D.H / 2);
    rotate(t * 1.2);
    noStroke();
    D.fill("#d6b26a", 0.5 + 0.5 * Math.sin(t * 4));
    D.Orn ? D.Orn.star4(0, 0, 30, 8) : ellipse(0, 0, 20);
    pop();
  }

  // ---------------------------------------------------------------- p5 lifecycle
  function computeScale() {
    S.s = Math.min(width / D.W, height / D.H);
    S.ox = (width - D.W * S.s) / 2;
    S.oy = (height - D.H * S.s) / 2;
  }

  function chooseDensity() {
    const dpr = window.devicePixelRatio || 1;
    let d = Math.min(2, dpr);
    while (d > 1 && windowWidth * windowHeight * d * d > 5.2e6) d -= 0.25;
    return d;
  }

  window.setup = function () {
    const cnv = createCanvas(windowWidth, windowHeight);
    cnv.parent("stage");
    cnv.elt.setAttribute("aria-hidden", "true");
    pixelDensity(chooseDensity());
    frameRate(60);
    computeScale();
    S.now = millis() / 1000;

    // images used anywhere in the deck load in the background
    D.slides().forEach((s) => {
      [s.image, s.background].concat((s.items || []).map((it) => it && it.image)).forEach((src) => {
        if (src && !D.images[src]) {
          D.images[src] = "loading";
          loadImage(src, (img) => (D.images[src] = img), () => {
            D.images[src] = "error";
            console.warn("Could not load image:", src);
          });
        }
      });
    });

    const fontLoads = ['600 40px "Cinzel"', '700 40px "Cinzel"', '700 40px "Cinzel Decorative"', '400 40px "EB Garamond"', 'italic 400 40px "EB Garamond"']
      .map((f) => (document.fonts ? document.fonts.load(f) : Promise.resolve()));
    Promise.race([Promise.all(fontLoads), new Promise((r) => setTimeout(r, 2500))]).then(() => {
      S.ready = true;
      const n = parseInt((location.hash || "").replace(/[^0-9]/g, ""), 10);
      const start = n > 0 ? n - 1 : 0;
      S.index = start;
      const slides = D.slides();
      if (slides[start]) {
        slides[start]._rt = freshRuntime();
        const lay = D.layoutOf(slides[start]);
        if (lay.enter) lay.enter(slides[start], slides[start]._rt);
        D.announce(slides[start]);
      }
      buildHud();
      updateHud();
      document.body.classList.add("ready");
    });

    bindInput(cnv.elt);
  };

  window.draw = function () {
    S.now = millis() / 1000;
    background(0);
    push();
    translate(S.ox, S.oy);
    scale(S.s);
    beginClip();
    rect(0, 0, D.W, D.H);
    endClip();
    S.prevRegions = S.regions;
    S.regions = [];
    if (!S.ready || !D.slides().length) drawLoading();
    else if (S.trans) drawTransition();
    else drawSlide(S.index, true);
    pop();
    const over = S.pointerInside && S.regions.some((r) => hitTest(r, S.mx, S.my));
    const cur = over ? "pointer" : "default";
    if (S._cursor !== cur) { document.getElementById("stage").style.cursor = cur; S._cursor = cur; }
    if (S.now - S.lastMove > 2.6) document.body.classList.add("idle");
    // the hour moves on: refresh the clock button and let the music follow
    if (D.sky && frameCount % 30 === 0) {
      const ph = D.sky.phase();
      if (ph !== S.phase) {
        S.phase = ph;
        D.sky.updateHud();
        if (D.audio && D.audio.onPhase) D.audio.onPhase(ph);
      }
    }
  };

  window.windowResized = function () {
    resizeCanvas(windowWidth, windowHeight);
    pixelDensity(chooseDensity());
    computeScale();
  };

  function hitTest(r, x, y) {
    if (r.circle) return Math.hypot(x - r.circle.x, y - r.circle.y) <= r.circle.r;
    return inRect(x, y, r);
  }

  // ---------------------------------------------------------------- input
  function toStage(e) {
    const rect = e.target.getBoundingClientRect ? document.getElementById("stage").getBoundingClientRect() : { left: 0, top: 0 };
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    return [(px - S.ox) / S.s, (py - S.oy) / S.s];
  }

  function bindInput(el) {
    let down = null;
    el.addEventListener("pointermove", (e) => {
      [S.mx, S.my] = toStage(e);
      S.pointerInside = e.pointerType === "mouse" || e.pointerType === "pen" || !!down;
      wake();
    });
    el.addEventListener("pointerleave", () => { S.pointerInside = false; });
    el.addEventListener("pointerdown", (e) => {
      [S.mx, S.my] = toStage(e);
      S.pointerInside = true;
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
      wake();
      if (D.audio) D.audio.unlock();
    });
    el.addEventListener("pointerup", (e) => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      const wasTouch = e.pointerType !== "mouse";
      down = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        dx < 0 ? D.next() : D.prev();
        if (wasTouch) S.pointerInside = false;
        return;
      }
      [S.mx, S.my] = toStage(e);
      const r = S.regions.slice().reverse().find((rr) => hitTest(rr, S.mx, S.my));
      if (r && r.onClick && !S.trans) r.onClick();
      if (wasTouch) setTimeout(() => (S.pointerInside = false), 400);
    });

    window.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const onButton = e.target && e.target.tagName === "BUTTON";
      const k = e.key;
      if (D.audio) D.audio.unlock();
      wake();
      if (k === "ArrowRight" || k === "PageDown" || (k === " " && !onButton)) { e.preventDefault(); D.next(); }
      else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { e.preventDefault(); D.prev(); }
      else if (k === "Home") D.go(0);
      else if (k === "End") D.go(D.slides().length - 1);
      else if (k === "Enter" && !onButton) { e.preventDefault(); D.next(); }
      else if (k === "m" || k === "M") D.toggleSound();
      else if (k === "t" || k === "T") D.cycleTime();
      else if (k === "f" || k === "F") D.toggleFullscreen();
      else if (k === "n" || k === "N") toggleNotes();
      else if (k === "?" || k === "h" || k === "H") toggleHelp();
      else if (k === "Escape") { closePanels(); }
      else if (/^[1-9]$/.test(k)) {
        const slide = D.slides()[S.index];
        const lay = D.layoutOf(slide);
        if (lay.key && !S.trans) lay.key(slide, k);
      }
    });
    window.addEventListener("hashchange", () => {
      const n = parseInt(location.hash.replace(/[^0-9]/g, ""), 10);
      if (n > 0 && n - 1 !== S.index) D.go(n - 1);
    });
  }

  function wake() {
    S.lastMove = S.now;
    document.body.classList.remove("idle");
  }

  // ---------------------------------------------------------------- HUD, notes, help, screen reader
  function $(id) { return document.getElementById(id); }

  function buildHud() {
    const slides = D.slides();
    const prog = $("progress");
    if (prog) {
      prog.innerHTML = "";
      slides.forEach((s, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pip";
        b.setAttribute("aria-label", "Go to slide " + (i + 1) + (s.title ? ": " + plain(s.title) : ""));
        b.addEventListener("click", () => D.go(i));
        prog.appendChild(b);
      });
    }
    if ($("prev")) $("prev").onclick = () => D.prev();
    if ($("next")) $("next").onclick = () => D.next();
    if ($("sound")) $("sound").onclick = () => D.toggleSound();
    if ($("full")) $("full").onclick = () => D.toggleFullscreen();
    if ($("help")) $("help").onclick = () => toggleHelp();
    if ($("tod")) $("tod").onclick = () => D.cycleTime();
    if (D.sky) D.sky.updateHud();
    if (D.meta().title) document.title = plain(D.meta().title);
  }

  function updateHud() {
    const slides = D.slides();
    if ($("count")) $("count").textContent = S.index + 1 + " / " + slides.length;
    document.querySelectorAll("#progress .pip").forEach((p, i) => {
      p.classList.toggle("on", i === S.index);
      p.classList.toggle("past", i < S.index);
    });
    const notes = $("notes");
    if (notes) {
      const s = slides[S.index];
      notes.querySelector(".body").textContent = (s && s.notes) || "No notes for this slide.";
    }
  }

  function toggleNotes() { const n = $("notes"); if (n) n.hidden = !n.hidden; }
  function toggleHelp() { const h = $("helpbox"); if (h) h.hidden = !h.hidden; }
  function closePanels() { ["notes", "helpbox"].forEach((id) => { if ($(id)) $(id).hidden = true; }); }

  D.toggleFullscreen = function () {
    try {
      const el = document.documentElement;
      const r = !document.fullscreenElement ? el.requestFullscreen && el.requestFullscreen() : document.exitFullscreen && document.exitFullscreen();
      if (r && r.catch) r.catch(() => {});
    } catch (e) { /* fullscreen not allowed here */ }
  };
  /** T key / clock button: follow the clock, or fix dawn, day, dusk or night. */
  D.cycleTime = function () {
    if (!D.sky) return;
    D.sky.cycle();
    S.phase = null; // forces the HUD and music to catch up on the next check
    D.sky.updateHud();
    const el = $("nowplaying");
    if (el) {
      el.textContent = (D.sky.isManual() ? D.sky.ICON[D.sky.phase()] + " " + D.sky.LABEL[D.sky.phase()] : "Following your clock · " + D.sky.LABEL[D.sky.phase()]);
      el.classList.add("show");
      clearTimeout(D.cycleTime.t);
      D.cycleTime.t = setTimeout(() => el.classList.remove("show"), 2500);
    }
    if (D.audio && D.audio.onPhase) D.audio.onPhase(D.sky.phase());
  };

  D.toggleSound = function () {
    if (!D.audio) return;
    const on = D.audio.toggle();
    const b = $("sound");
    if (b) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", on ? "Turn music off" : "Turn music on");
      b.classList.toggle("on", on);
    }
  };

  /** Strip the tiny *italic* / **accent** markup for plain-text uses. */
  function plain(s) { return String(s == null ? "" : s).replace(/\*\*?/g, ""); }
  D.plain = plain;

  /** Plain-text reading of a slide for screen readers (and for the check script). */
  D.slideText = function (s) {
    if (!s) return "";
    const parts = [];
    ["kicker", "numeral", "title", "subtitle", "body", "quote", "by", "prompt", "caption", "credits"].forEach((k) => {
      if (s[k]) parts.push(plain(s[k]));
    });
    (s.items || s.steps || s.answers || []).forEach((it, i) => {
      if (typeof it === "string") parts.push(plain(it));
      else if (it) parts.push([it.title, it.text, it.meta, it.back, it.reply].filter(Boolean).map(plain).join(". "));
    });
    return parts.join(". ");
  };
  D.announce = function (s) {
    const el = $("sr");
    if (el) el.textContent = "Slide " + (S.index + 1) + " of " + D.slides().length + ". " + D.slideText(s);
  };

  // ---------------------------------------------------------------- testing hooks (used by scripts/check_deck.py)
  D.debug = {
    openAll() {
      const slide = D.slides()[S.index];
      const lay = D.layoutOf(slide);
      const n = lay.steps ? lay.steps(slide) : 0;
      for (let i = 0; i < n; i++) D.open(slide, i);
      if (lay.debugInteract) lay.debugInteract(slide);
    },
    jump(i) { D.go(i, "none"); },
    time(v) { if (D.sky) D.sky.set(v); },
    info() { return { index: S.index, count: D.slides().length, ready: S.ready, trans: !!S.trans }; },
  };
})();
