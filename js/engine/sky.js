/*
 * Illuminated Deck — time of day.
 * The backdrops follow the viewer's local clock: dawn, day, dusk and night blend
 * smoothly through keyframed skies, the sun and moon travel an arc, stars fade,
 * castle windows light up at dusk, and the soundtrack picks the matching piece.
 *
 * Override for a fixed look:  DECK.meta.timeOfDay = "dawn" | "day" | "dusk" | "night"
 * (default "auto"), a ?time=dusk or ?hour=19.5 query in the URL, or press T in the deck
 * to cycle auto → dawn → day → dusk → night → auto.
 */
(function () {
  "use strict";
  const D = (window.Deck = window.Deck || {});
  const W = D.W, H = D.H;

  // Sky keyframes by hour. far/far2 = distant hills, castle = keep, near = foreground.
  const NIGHT = { top: "#07060d", mid: "#15121c", hor: "#3a2a4a", far: "#1d1729", far2: "#141020", castle: "#0b0912", near: "#06050a", stars: 1, day: 0, warm: 0, glow: 1 };
  const K = [
    Object.assign({ h: 0 }, NIGHT),
    Object.assign({ h: 4.8 }, NIGHT),
    { h: 6, top: "#141230", mid: "#3a2c55", hor: "#c0707a", far: "#2e2440", far2: "#241c34", castle: "#120e1c", near: "#0a0810", stars: 0.5, day: 0.1, warm: 0.8, glow: 0.8 },
    { h: 7.2, top: "#2a3c6e", mid: "#7a6f9c", hor: "#f2b48a", far: "#5a5278", far2: "#463e60", castle: "#241e34", near: "#141420", stars: 0.08, day: 0.45, warm: 0.9, glow: 0.3 },
    { h: 9, top: "#2f5a92", mid: "#6f9ccc", hor: "#cfe0ea", far: "#6f8ea4", far2: "#587486", castle: "#2e3a4c", near: "#1e2c26", stars: 0, day: 0.9, warm: 0.2, glow: 0 },
    { h: 12.5, top: "#2a5b9c", mid: "#5f97d2", hor: "#bcd8ee", far: "#6f93ad", far2: "#5b7a90", castle: "#2f3c4f", near: "#1c2a22", stars: 0, day: 1, warm: 0, glow: 0 },
    { h: 16, top: "#2c5690", mid: "#6a92c4", hor: "#e8d9b8", far: "#73879a", far2: "#5e7080", castle: "#303846", near: "#1f2a22", stars: 0, day: 0.9, warm: 0.3, glow: 0 },
    { h: 18, top: "#2b3f78", mid: "#8a6f96", hor: "#f4a35e", far: "#6a5470", far2: "#523e5a", castle: "#261a2e", near: "#150f18", stars: 0, day: 0.55, warm: 1, glow: 0.35 },
    { h: 19.3, top: "#1a1a40", mid: "#4a2f5c", hor: "#d0664a", far: "#3e2c4a", far2: "#2e2038", castle: "#170f1e", near: "#0c0810", stars: 0.4, day: 0.15, warm: 0.8, glow: 0.8 },
    { h: 20.6, top: "#0b0b20", mid: "#1f1a38", hor: "#5a3a5a", far: "#241c34", far2: "#1a1428", castle: "#0e0b16", near: "#07060c", stars: 0.85, day: 0, warm: 0.2, glow: 1 },
    Object.assign({ h: 22 }, NIGHT),
    Object.assign({ h: 24 }, NIGHT),
  ];
  const COLORS = ["top", "mid", "hor", "far", "far2", "castle", "near"];
  const NUMS = ["stars", "day", "warm", "glow"];

  const PHASES = ["dawn", "day", "dusk", "night"];
  const PRESET = { dawn: 6.9, day: 12.5, dusk: 18.6, night: 23.2 };
  const LABEL = { dawn: "Dawn", day: "Day", dusk: "Dusk", night: "Night" };
  const ICON = { dawn: "◐", day: "☀", dusk: "◑", night: "☾" };

  function phaseOf(h) {
    if (h >= 5 && h < 9) return "dawn";
    if (h >= 9 && h < 17) return "day";
    if (h >= 17 && h < 20.5) return "dusk";
    return "night";
  }

  // override: null (follow the clock) or a phase name or a number (hour)
  let override = null;
  (function initOverride() {
    try {
      const q = new URLSearchParams(location.search);
      if (q.get("hour") && !isNaN(parseFloat(q.get("hour")))) override = ((parseFloat(q.get("hour")) % 24) + 24) % 24;
      else if (PRESET[q.get("time")]) override = q.get("time");
    } catch (e) { /* no query string in some viewers */ }
  })();
  function metaOverride() {
    const m = (D.meta && D.meta()) || {};
    if (typeof m.timeOfDay === "number") return m.timeOfDay;
    if (PRESET[m.timeOfDay]) return m.timeOfDay;
    return null;
  }

  function clockHour() {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  }

  let cache = { frame: -1, st: null };

  D.sky = {
    PHASES, LABEL, ICON,
    /** Current hour 0–24 (override, deck setting or the viewer's clock). */
    hour() {
      const o = override != null ? override : metaOverride();
      if (o == null) return clockHour();
      return typeof o === "number" ? o : PRESET[o];
    },
    phase() { return phaseOf(this.hour()); },
    isManual() { return override != null; },
    /** Cycle auto → dawn → day → dusk → night → auto (the T key and the HUD clock). */
    cycle() {
      const order = [null, "dawn", "day", "dusk", "night"];
      const i = order.indexOf(typeof override === "string" ? override : null);
      override = order[(i + 1) % order.length];
      cache.frame = -1;
      return override;
    },
    set(v) { override = v; cache.frame = -1; },
    /** Interpolated sky state for this frame. */
    state() {
      const f = typeof frameCount === "number" ? frameCount : 0;
      if (cache.frame === f && cache.st) return cache.st;
      const h = this.hour();
      let i = 0;
      while (i < K.length - 2 && h >= K[i + 1].h) i++;
      const a = K[i], b = K[i + 1];
      const t = D.clamp((h - a.h) / (b.h - a.h));
      const st = { h, phase: phaseOf(h) };
      COLORS.forEach((k) => (st[k] = D.mix(a[k], b[k], t)));
      NUMS.forEach((k) => (st[k] = D.lerp(a[k], b[k], t)));
      // sun by day, moon by night, both on the same arc across the sky
      const sunUp = h >= 5.8 && h <= 19.8;
      const u = sunUp ? (h - 5.8) / 14 : (h >= 19.8 ? h - 19.8 : h + 4.2) / 10;
      const alt = Math.sin(Math.PI * D.clamp(u));
      st.body = {
        kind: sunUp ? "sun" : "moon",
        x: D.lerp(170, W - 170, D.clamp(u)),
        y: 520 - alt * 400,
        alt,
        r: sunUp ? 54 + (1 - alt) * 16 : 62,
        col: sunUp ? D.mix("#ff9f5a", "#fff3d2", Math.min(1, alt * 1.6)) : "#f6ecd4",
        glow: sunUp ? D.mix("#ff8a3c", "#fff0c0", alt) : "#ffecc8",
      };
      st.key = Math.round(h * 4); // changes every 15 minutes: used to repaint cached layers
      cache = { frame: f, st };
      return st;
    },
  };

  /** Paint the sky gradient plus sun or moon. Scenes call this, then draw their layers. */
  D.sky.paint = function (st, o) {
    o = o || {};
    const ctx = drawingContext;
    const g = ctx.createLinearGradient(0, 0, 0, o.horizon || 760);
    g.addColorStop(0, o.top || st.top);
    g.addColorStop(0.55, o.mid || st.mid);
    g.addColorStop(1, o.hor || st.hor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const b = st.body;
    if (o.body === false) return;
    const bx = o.bodyX != null ? o.bodyX : b.x, by = o.bodyY != null ? o.bodyY : b.y;
    if (b.kind === "sun") {
      D.Orn.glow(bx, by, b.r * 7, b.glow, 0.35 + 0.15 * (1 - b.alt));
      D.Orn.glow(bx, by, b.r * 2.4, "#fff8e0", 0.5);
      noStroke();
      D.fill(b.col);
      circle(bx, by, b.r * 2);
    } else {
      D.Orn.glow(bx, by, b.r * 5, b.glow, 0.28);
      noStroke();
      D.fill(b.col);
      circle(bx, by, b.r * 2);
      fill(200, 190, 170, 70);
      [[-18, -12, 22], [16, 10, 14], [-4, 24, 10], [22, -20, 8]].forEach(([dx, dy, r]) => circle(bx + dx, by + dy, r));
    }
  };

  /** Soft dark pool behind the content when a dark-toned scene is lit by daylight. */
  D.sky.dayPool = function (st) {
    if (st.day < 0.05) return;
    // an edgeless elliptical shade, so it reads as dusk-in-the-middle, not as a box
    const ctx = drawingContext;
    ctx.save();
    ctx.translate(W / 2, 540);
    ctx.scale(1, 0.42);
    const a = 0.58 * st.day;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1000);
    g.addColorStop(0, `rgba(10,8,20,${a})`);
    g.addColorStop(0.55, `rgba(10,8,20,${a * 0.75})`);
    g.addColorStop(1, "rgba(10,8,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-1000, -1000, 2000, 2000);
    ctx.restore();
  };

  /** Update the little clock button in the HUD. */
  D.sky.updateHud = function () {
    const el = document.getElementById("tod");
    if (!el) return;
    const p = D.sky.phase();
    el.textContent = ICON[p];
    const lbl = (D.sky.isManual() ? "Time of day: " + LABEL[p] + " (fixed)" : "Time of day: " + LABEL[p] + " (following your clock)") + ". Press T to change.";
    el.setAttribute("aria-label", lbl);
    el.title = lbl;
    el.classList.toggle("on", D.sky.isManual());
  };
})();
