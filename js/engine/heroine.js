/*
 * Illuminated Deck — an 8-bit traveller who walks the journey map.
 * A woman with long brown hair and brown eyes in a medieval blue gown.
 *
 * Turn her on for a journey slide with  traveller: true
 *
 * She waits beside the first waypoint, walks the path to each new one,
 * waves when she arrives and cheers at the last. While she waits she
 * blinks, breathes, glances about, swishes her hair and gives a little wave.
 * Frames are painted on an 18×30 pixel grid, outlined automatically and
 * cached, then drawn large with smoothing off so the pixels stay crisp.
 */
(function () {
  const D = window.Deck;
  const GW = 18, GH = 30, M = 1; // grid and outline margin
  const PX = 5;                  // stage pixels per sprite pixel

  const C = {
    outline: "#24160f",
    skin: "#f3cfb3", skinShade: "#e2b093", blush: "#ec9c8c", mouth: "#b4544c",
    eye: "#3d2414", iris: "#7b4a28", glint: "#fff6e8",
    hair: "#6e4426", hairShade: "#4e2e19", hairLight: "#94613b",
    dress: "#2f5fb8", dressShade: "#1f3f86", dressLight: "#5b8ee0",
    gold: "#e0b54e", shoe: "#4a2e1c",
    book: "#9a2424", bookSpine: "#6a1414",
    feather: "#f7f1e3", featherShade: "#c9bfae", quillShaft: "#6a4a2a",
  };

  // ---------------------------------------------------------------- painting one frame
  function paint(o) {
    const g = [];
    for (let y = 0; y < GH; y++) g.push(new Array(GW).fill(null));
    const P = (x, y, c) => { if (x >= 0 && x < GW && y >= 0 && y < GH) g[y][x] = c; };
    const R = (x0, x1, y0, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P(x, y, c); };
    const mir = (x) => GW - 1 - x;
    const sway = o.sway || 0, look = o.look || 0, hem = o.hem || 0;

    // long hair, behind everything
    for (let y = 3; y <= 20; y++) {
      const dx = y >= 14 ? sway : 0;
      const x0 = y >= 19 ? 4 : 3, x1 = y >= 19 ? 13 : 14;
      R(x0 + dx, x1 + dx, y, y, C.hair);
      P(x0 + dx, y, C.hairShade); P(x1 + dx, y, C.hairShade);
    }
    R(4 + sway, 5 + sway, 20, 21, C.hair); R(12 + sway, 13 + sway, 20, 21, C.hair); // two curled tips
    P(4 + sway, 21, C.hairShade); P(13 + sway, 21, C.hairShade);
    // crown
    R(6, 11, 1, 1, C.hair); R(4, 13, 2, 2, C.hair);
    P(6, 1, C.hairLight); P(7, 1, C.hairLight); P(5, 2, C.hairLight); P(6, 2, C.hairLight); P(4, 3, C.hairLight); P(4, 4, C.hairLight);

    // skirt (drawn before the bodice so the belt sits on top)
    const skirt = [[19, 6, 11], [20, 5, 12], [21, 5, 12], [22, 4, 13], [23, 4, 13], [24, 4, 13], [25, 3, 14], [26, 3, 14]];
    skirt.forEach(([y, a, b]) => {
      const dx = y >= 24 ? hem : 0;
      R(a + dx, b + dx, y, y, C.dress);
      P(a + dx, y, C.dressShade);
      if (y >= 21) { P(7 + dx, y, C.dressShade); P(11 + dx, y, C.dressLight); }
    });
    R(3 + hem, 14 + hem, 26, 26, C.gold); // gilt hem

    // feet
    if (o.legs === 1) { R(5, 7, 27, 27, C.shoe); P(11, 27, C.shoe); }
    else if (o.legs === 2) { R(10, 12, 27, 27, C.shoe); P(6, 27, C.shoe); }
    else { R(6, 7, 27, 27, C.shoe); R(10, 11, 27, 27, C.shoe); }

    // bodice, square neckline trimmed in gold, low girdle
    R(6, 11, 13, 17, C.dress);
    P(8, 13, C.skin); P(9, 13, C.skin);
    R(7, 10, 14, 14, C.gold);
    for (let y = 15; y <= 17; y++) { P(6, y, C.dressShade); P(10, y, C.dressLight); }
    R(6, 11, 18, 18, C.gold);
    P(9, 19, C.gold); P(9, 20, C.gold); P(9, 21, C.gold);

    // arms: long sleeves with bell cuffs
    const armDown = (side, lift) => {
      const X = (x) => (side < 0 ? x : mir(x));
      for (let y = 14; y <= 18 - lift; y++) { P(X(4), y, C.dress); P(X(5), y, C.dressShade); }
      P(X(3), 19 - lift, C.dressLight); P(X(4), 19 - lift, C.dressLight); P(X(5), 19 - lift, C.dressLight);
      P(X(3), 20 - lift, C.dressLight); P(X(4), 20 - lift, C.dressLight);
      P(X(4), 21 - lift, C.skin);
    };
    const armUp = (side, alt) => {
      const X = (x) => (side < 0 ? mir(x) : x);
      [[12, 14], [13, 14], [13, 13], [14, 13], [14, 12]].forEach(([x, y]) => P(X(x), y, C.dress));
      P(X(15), 12, C.dressShade);
      [[14, 11], [15, 11], [16, 11], [15, 10]].forEach(([x, y]) => P(X(x), y, C.dressLight));
      if (alt) { P(X(16), 9, C.skin); P(X(17), 9, C.skin); P(X(16), 8, C.skin); P(X(17), 8, C.skin); }
      else { P(X(15), 9, C.skin); P(X(16), 9, C.skin); P(X(15), 8, C.skin); P(X(16), 8, C.skin); }
    };
    // her other hand holds a red book with a quill tucked against it
    const armHold = () => {
      [[4, 14], [5, 14], [4, 15], [5, 15], [4, 16]].forEach(([x, y]) => P(x, y, C.dress));
      P(5, 16, C.dressShade);
      P(4, 17, C.dressLight); P(5, 17, C.dressLight);
      // the quill, its feather rising up and out
      P(3, 17, C.quillShaft); P(2, 16, C.quillShaft);
      [[1, 16], [2, 15], [1, 15], [2, 14], [1, 14], [1, 13], [0, 13], [1, 12], [0, 12], [0, 11]].forEach(([x, y]) => P(x, y, C.feather));
      P(1, 15, C.featherShade); P(1, 13, C.featherShade); P(0, 11, C.featherShade);
      // the book
      R(1, 4, 18, 22, C.book);
      for (let y = 18; y <= 22; y++) P(1, y, C.bookSpine);
      P(2, 20, C.gold); P(3, 20, C.gold); P(2, 18, C.gold); P(4, 22, C.gold);
      // fingers over the top of the book
      P(4, 18, C.skin); P(5, 18, C.skin);
    };
    const arm = o.arm || "down";
    if ((arm === "wave1" || arm === "wave2") && o.hold) { armHold(); armUp(1, arm === "wave2"); }
    else if (o.hold) { armHold(); armDown(1, 0); }
    else if (arm === "wave1" || arm === "wave2") { armDown(-1, 0); armUp(1, arm === "wave2"); }
    else if (arm === "cheer1" || arm === "cheer2") { armUp(1, arm === "cheer2"); armUp(-1, arm === "cheer1"); }
    else if (arm === "swing1") { armDown(-1, 0); armDown(1, 1); }
    else if (arm === "swing2") { armDown(-1, 1); armDown(1, 0); }
    else { armDown(-1, 0); armDown(1, 0); }

    // face
    R(5, 12, 5, 11, C.skin);
    R(6, 11, 12, 12, C.skin);
    for (let y = 9; y <= 11; y++) P(12, y, C.skinShade);
    // side-swept fringe and the hair framing the face
    R(5, 9, 4, 4, C.hair); R(5, 7, 5, 5, C.hair); P(5, 6, C.hair);
    R(10, 12, 4, 4, C.hair); P(12, 5, C.hair); P(12, 6, C.hair);
    P(6, 4, C.hairLight); P(7, 4, C.hairLight);
    // eyes (brown), with a blink and a glance
    if (o.blink) { P(7, 9, C.eye); P(10, 9, C.eye); }
    else {
      P(7 + look, 8, C.eye); P(10 + look, 8, C.eye);
      P(7 + look, 9, C.iris); P(10 + look, 9, C.iris);
      P(7 + look, 8, C.eye);
    }
    P(6, 10, C.blush); P(11, 10, C.blush);
    if (o.smile) { P(7, 11, C.mouth); P(8, 11, C.mouth); P(9, 11, C.mouth); P(10, 11, C.mouth); P(8, 12, C.mouth); P(9, 12, C.mouth); }
    else { P(8, 11, C.mouth); P(9, 11, C.mouth); }
    // neck
    P(8, 13, C.skin); P(9, 13, C.skin);

    // into a canvas, with a one-pixel outline round the silhouette
    const cv = document.createElement("canvas");
    cv.width = GW + 2 * M; cv.height = GH + 2 * M;
    const ctx = cv.getContext("2d");
    const filled = (x, y) => x >= 0 && x < GW && y >= 0 && y < GH && g[y][x];
    ctx.fillStyle = C.outline;
    for (let y = -1; y <= GH; y++) for (let x = -1; x <= GW; x++) {
      if (filled(x, y)) continue;
      if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) ctx.fillRect(x + M, y + M, 1, 1);
    }
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      if (g[y][x]) { ctx.fillStyle = g[y][x]; ctx.fillRect(x + M, y + M, 1, 1); }
    }
    return cv;
  }

  const cache = {};
  function frame(o) {
    const dim = Math.round((o.dim || 0) * 6) / 6;
    const k = [o.legs || 0, o.arm || "down", o.blink ? 1 : 0, o.look || 0, o.sway || 0, o.hem || 0, o.smile ? 1 : 0, o.hold ? 1 : 0, dim].join("|");
    if (cache[k]) return cache[k];
    let cv = paint(o);
    if (dim > 0) {
      // in the dark: shade the sprite itself, not the whole slide
      const x = cv.getContext("2d");
      x.globalCompositeOperation = "source-atop";
      x.fillStyle = "rgba(5,4,10," + (0.62 * dim) + ")";
      x.fillRect(0, 0, cv.width, cv.height);
    }
    return (cache[k] = cv);
  }

  /** Draw her with her feet at (x, y) on the stage. */
  function drawAt(o, x, y, alpha, px) {
    const cv = frame(o);
    px = px || PX;
    const w = cv.width * px, h = cv.height * px;
    push();
    const ctx = drawingContext;
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    // soft shadow on the map
    noStroke();
    fill(20, 14, 10, 70);
    ellipse(x, y + 2, 14 * px, 3.2 * px);
    ctx.imageSmoothingEnabled = false;
    // feet sit on grid row 27 (+ margin): bottom of the shoe is y
    const top = y - (27 + M + 1) * px;
    ctx.drawImage(cv, Math.round(x - w / 2), Math.round(top), w, h);
    pop();
  }

  D.heroine = { frame, drawAt, PX };

  // ---------------------------------------------------------------- on the journey map
  const base = D.layouts.journey;
  if (!base) return;
  const smooth = (a, b, v) => { const t = D.clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  D.layouts.journey = Object.assign({}, base, {
    draw(c) {
      base.draw(c);
      if (c.slide.traveller) traveller(c);
    },
  });

  function traveller(c) {
    const s = c.slide, n = (s.steps || []).length;
    const samples = c.rt.cache["path" + n];
    if (!samples || n < 2) return;
    const len = c.rt.data.len || 0;
    const visible = 1 + Object.keys(c.rt.opened).length;
    const target = (visible - 1) * 40;
    const d = c.rt.data;

    // where on the path: interpolate between samples for a smooth walk
    const i0 = Math.max(0, Math.min(samples.length - 1, Math.floor(len)));
    const i1 = Math.min(samples.length - 1, i0 + 1);
    const f = len - i0;
    let x = samples[i0][0] + (samples[i1][0] - samples[i0][0]) * f;
    let y = samples[i0][1] + (samples[i1][1] - samples[i0][1]) * f;
    // near a waypoint she steps aside, to the left of its medallion
    const seg = len / 40, k = Math.round(seg);
    const aside = 1 - smooth(0.12, 0.45, Math.abs(seg - k));
    // (lower down where the waypoint's label sits above it, so her raised arms stay clear of the text)
    const wp = samples[Math.min(samples.length - 1, k * 40)];
    const st = (s.steps || [])[Math.min(n - 1, k)] || {};
    const labelAbove = st.label ? st.label === "above" : wp && wp[1] > 640;
    x -= 104 * aside;
    y += (labelAbove ? 108 : 52) * aside;

    const moving = target - len > 1.2;
    if (moving) { d.walking = true; d.arrivedAt = null; }
    else if (d.walking || d.arrivedAt == null) {
      d.walking = false;
      d.arrivedAt = c.T;
      d.arrivedLast = visible === n;
    }

    const T = c.T;
    const o = { sway: Math.round(Math.sin(T * 1.6)), legs: 0, arm: "down" };
    let bob = 0;
    if (moving) {
      const ph = Math.floor(T * 7) % 4; // step, pass, step, pass
      o.legs = ph === 0 ? 1 : ph === 2 ? 2 : 0;
      o.arm = ph === 0 ? "swing1" : ph === 2 ? "swing2" : "down";
      o.hem = ph === 0 ? -1 : ph === 2 ? 1 : 0;
      o.sway = ph < 2 ? 1 : -1;
      bob = ph % 2 ? -1 : 0;
    } else {
      const since = T - (d.arrivedAt == null ? T : d.arrivedAt);
      if (d.arrivedLast && since < 2.4) {
        // the last waypoint: a little cheer and hop
        o.arm = Math.floor(T * 5) % 2 ? "cheer1" : "cheer2";
        o.smile = true;
        bob = -Math.round(Math.abs(Math.sin(since * 7)) * 3);
      } else if (since < 1.6 && c.t > 1.4) {
        o.arm = Math.floor(T * 4) % 2 ? "wave1" : "wave2";
        o.smile = true;
      } else {
        // idle: breathe, glance about, now and then a small wave
        const cyc = (T + 1.3) % 8;
        bob = Math.floor(T * 1.2) % 2 ? -1 : 0;
        if (cyc > 3 && cyc < 4.4) o.look = 1;
        else if (cyc > 4.4 && cyc < 5.4) o.look = -1;
        else if (cyc > 6.2 && cyc < 7.4) { o.arm = Math.floor(T * 4) % 2 ? "wave1" : "wave2"; o.smile = true; }
      }
    }
    // blink every few seconds (not mid-cheer)
    if ((T % 3.4) < 0.14 && !o.smile) o.blink = true;

    // she appears with the first waypoint: a short drop and fade
    const a = D.prog(c.t, 0.5, 0.7);
    if (a <= 0) return;
    const drop = (1 - D.ease.out(a)) * -40;
    drawAt(o, x, y + drop + bob * D.heroine.PX, a);
  }

  // ---------------------------------------------------------------- waving goodbye on the closing slide
  const endBase = D.layouts.end;
  if (endBase) {
    D.layouts.end = Object.assign({}, endBase, {
      draw(c) {
        endBase.draw(c);
        if (c.slide.traveller) goodbye(c);
      },
    });
  }

  function goodbye(c) {
    const T = c.T, BIG = 10;
    const d = c.rt.data;
    const out = d.out ? D.clamp((T - d.out.at) / 1.2) : 0;
    // she walks in from the left, then stops to wave
    const walkIn = D.prog(c.t, 0.6, 2.2, D.ease.out);
    if (walkIn <= 0) return;
    const x = D.lerp(-140, 470, walkIn);
    const y = 1012;
    const o = { hold: true, sway: Math.round(Math.sin(T * 1.6)), dim: out };
    let bob = 0;
    if (walkIn < 0.97) {
      const ph = Math.floor(T * 7) % 4;
      o.legs = ph === 0 ? 1 : ph === 2 ? 2 : 0;
      o.hem = ph === 0 ? -1 : ph === 2 ? 1 : 0;
      o.sway = ph < 2 ? 1 : -1;
      bob = ph % 2 ? -1 : 0;
    } else {
      // wave, pause with a smile and a glance, wave again
      const cyc = (c.t - 2.8) % 5.6;
      if (cyc < 3.4) { o.arm = Math.floor(T * 3.6) % 2 ? "wave1" : "wave2"; o.smile = true; }
      else if (cyc < 4.4) { o.smile = true; o.look = -1; }
      else { bob = Math.floor(T * 1.2) % 2 ? -1 : 0; }
      if (!o.smile && T % 3.4 < 0.14) o.blink = true;
      // with the candle out she stops waving and waits in the dark
      if (out > 0.5) { o.arm = "down"; o.smile = false; o.look = 1; }
    }
    drawAt(o, x, y + bob * BIG, 1, BIG);
  }
})();
