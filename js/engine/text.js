/*
 * Illuminated Deck — text.
 * Word-wrapping with tiny inline markup, auto-fitting to a box, and animated
 * "inking" entrances: words bleed in like wet ink, titles letter by letter in gold leaf.
 *
 * Markup inside any text field:  *italic*   **accent (bold, in the accent colour)**
 * A blank line ("\n\n") starts a new paragraph; a single "\n" forces a line break.
 */
(function () {
  "use strict";
  const D = (window.Deck = window.Deck || {});

  D.F = { display: "Cinzel", deco: "Cinzel Decorative", body: "EB Garamond" };

  function styleConst(it, b) {
    if (it && b) return BOLDITALIC;
    if (b) return BOLD;
    if (it) return ITALIC;
    return NORMAL;
  }
  D.setFont = function (family, size, it, b) {
    textFont(family);
    textSize(size);
    textStyle(styleConst(it, b));
  };

  /** Split markup into word tokens: {s, it, b} plus {br:1} (line) and {br:2} (paragraph). */
  function tokenize(str) {
    const out = [];
    const parts = String(str == null ? "" : str).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/);
    let prevEndsSpace = true;
    parts.forEach((part) => {
      if (!part) return;
      let it = false, b = false, body = part;
      if (/^\*\*[^*]+\*\*$/.test(part)) { b = true; body = part.slice(2, -2); }
      else if (/^\*[^*]+\*$/.test(part)) { it = true; body = part.slice(1, -1); }
      const paras = body.split(/\n\s*\n/);
      paras.forEach((para, pi) => {
        if (pi > 0) out.push({ br: 2 });
        const lines = para.split("\n");
        lines.forEach((ln, li) => {
          if (li > 0) out.push({ br: 1 });
          const words = ln.split(/\s+/).filter(Boolean);
          const leadSpace = /^\s/.test(ln);
          const first = pi === 0 && li === 0;
          words.forEach((w, wi) => out.push({
            s: w, it, b,
            glue: !!(first && wi === 0 && !leadSpace && !prevEndsSpace && out.length && !out[out.length - 1].br),
          }));
        });
      });
      prevEndsSpace = /\s$/.test(body);
    });
    return out;
  }

  /**
   * Lay text out in lines.
   * o: {family, size, maxW, leading=1.32, italic, bold, paraGap=0.55, indent0=0, indentLines=0, indent=0}
   * indent0/indentLines let a drop cap push the first lines to the right.
   */
  D.layoutText = function (str, o) {
    const family = o.family || D.F.body;
    const size = o.size;
    const lead = (o.leading || 1.32) * size;
    const tokens = tokenize(str);
    const lines = [];
    let line = { words: [], w: 0, y: 0 };
    let y = 0;
    const space = (() => { D.setFont(family, size, o.italic, o.bold); return textWidth(" "); })();
    const maxFor = (n) => o.maxW - (n < (o.indentLines || 0) ? o.indent || 0 : 0);
    const push = (gap) => {
      line.y = y;
      line.x0 = lines.length < (o.indentLines || 0) ? o.indent || 0 : 0;
      lines.push(line);
      y += lead + (gap || 0);
      line = { words: [], w: 0, y: 0 };
    };
    tokens.forEach((tk) => {
      if (tk.br) { push(tk.br === 2 ? (o.paraGap == null ? 0.55 : o.paraGap) * size : 0); return; }
      D.setFont(family, size, o.italic || tk.it, o.bold || tk.b);
      const w = textWidth(tk.s);
      const sp = line.words.length && !tk.glue ? space : 0;
      // glued pieces (punctuation after *markup*) stay with the word before them
      if (line.words.length && !tk.glue && line.w + sp + w > maxFor(lines.length)) push(0);
      const x = line.words.length ? line.w + (tk.glue ? 0 : space) : 0;
      line.words.push({ s: tk.s, it: o.italic || tk.it, b: o.bold || tk.b, x, w });
      line.w = x + w;
    });
    if (line.words.length) push(0);
    let k = 0;
    lines.forEach((ln) => ln.words.forEach((w) => (w.k = k++)));
    const height = lines.length ? lines[lines.length - 1].y + size * 1.05 : 0;
    return { lines, height, size, family, lead, count: k, width: Math.max(0, ...lines.map((l) => l.w + (l.x0 || 0))) };
  };

  /** Largest size between o.size and o.min whose layout fits o.maxH. Cached on the slide runtime. */
  D.fitText = function (c, key, str, o) {
    const cache = c.rt.cache;
    const ck = key + "|" + o.maxW + "|" + o.maxH + "|" + o.size;
    if (cache[ck]) return cache[ck];
    let size = o.size;
    const min = o.min || Math.round(o.size * 0.5);
    let lay = D.layoutText(str, Object.assign({}, o, { size }));
    while (lay.height > o.maxH && size > min) {
      size -= Math.max(1, Math.round(size * 0.06));
      lay = D.layoutText(str, Object.assign({}, o, { size, indent: o.indent && (o.indent * size) / o.size }));
    }
    if (lay.height > o.maxH * 1.02) {
      console.warn("[deck] Text too long for its box on slide " + (D.state.index + 1) + " (" + key + "): \"" + D.plain(str).slice(0, 60) + "…\" — shorten it or split the slide.");
    }
    cache[ck] = lay;
    return lay;
  };

  /**
   * Draw a layout with an inked, word-by-word entrance.
   * o: {t, delay=0, per=0.035, dur=0.55, color, accent, align='left', alpha=1, shimmer}
   */
  D.drawText = function (lay, x, y, o) {
    const t = o.t == null ? 99 : o.t;
    const per = o.per == null ? 0.035 : o.per;
    const dur = o.dur || 0.55;
    const color = D.rgb(o.color || "#2b2118");
    const accent = D.rgb(o.accent || o.color || "#8a3b12");
    const alpha = o.alpha == null ? 1 : o.alpha;
    const ctx = drawingContext;
    textAlign(LEFT, BASELINE);
    noStroke();
    lay.lines.forEach((ln) => {
      const lx = o.align === "center" ? x - ln.w / 2 : o.align === "right" ? x - ln.w : x + (ln.x0 || 0);
      const by = y + ln.y + lay.size * 0.82;
      ln.words.forEach((w) => {
        const a = D.prog(t, (o.delay || 0) + w.k * per, dur);
        if (a <= 0.001) return;
        D.setFont(lay.family, lay.size, w.it, w.b);
        const col = w.b ? accent : color;
        fill(col[0], col[1], col[2], 255 * a * alpha);
        if (a < 1) {
          ctx.shadowColor = `rgba(${col[0]},${col[1]},${col[2]},${0.6 * (1 - a)})`;
          ctx.shadowBlur = 14 * (1 - a);
        }
        text(w.s, lx + w.x, by + (1 - a) * 9);
        if (a < 1) ctx.shadowBlur = 0;
      });
    });
    return y + lay.height;
  };

  /** Moving gold-leaf gradient used as a fill style for titles and ornaments. */
  D.goldLeaf = function (pal, T, x0, y0, span) {
    // p5 replaces the fill with black when fill() was never called in this push();
    // calling it first keeps our gradient in place.
    D.fill(pal.gold);
    const ctx = drawingContext;
    const sweep = ((T * 360) % 3200) - 800;
    const g = ctx.createLinearGradient(x0 + sweep, y0, x0 + sweep + (span || 520), y0 + 160);
    g.addColorStop(0, pal.gold);
    g.addColorStop(0.45, pal.goldHi);
    g.addColorStop(0.55, pal.goldHi);
    g.addColorStop(1, pal.gold);
    return g;
  };

  /**
   * Display titles: lay out with D.layoutText (family Cinzel), then draw letter by letter,
   * each glyph dropping in and settling, optionally in gold leaf.
   * o: {t, delay, per=0.03, color, gold:boolean, align, pal, T}
   */
  D.drawTitle = function (lay, x, y, o) {
    const t = o.t == null ? 99 : o.t;
    const per = o.per == null ? 0.028 : o.per;
    const ctx = drawingContext;
    const col = D.rgb(o.color || "#2b2118");
    textAlign(LEFT, BASELINE);
    noStroke();
    let gi = 0;
    lay.lines.forEach((ln) => {
      const lx = o.align === "center" ? x - ln.w / 2 : x + (ln.x0 || 0);
      const by = y + ln.y + lay.size * 0.82;
      ln.words.forEach((w) => {
        D.setFont(lay.family, lay.size, w.it, w.b);
        // cumulative substring widths keep kerning intact
        if (!w.cx) {
          w.cx = [];
          for (let i = 0; i < w.s.length; i++) w.cx.push(textWidth(w.s.slice(0, i)));
        }
        for (let i = 0; i < w.s.length; i++, gi++) {
          const a = D.prog(t, (o.delay || 0) + gi * per, 0.7, D.ease.out);
          if (a <= 0.001) continue;
          const ch = w.s[i];
          const gx = lx + w.x + w.cx[i];
          const dy = (1 - D.ease.back(D.clamp(a))) * -26;
          if (o.gold && o.pal) {
            ctx.fillStyle = D.goldLeaf(o.pal, o.T || 0, x - 600, y, 600);
            ctx.globalAlpha = a;
            ctx.shadowColor = D.rgba(o.pal.tone === "dark" ? "#000000" : "#5a3a10", 0.35);
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = 3;
            text(ch, gx, by + dy);
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
            ctx.shadowOffsetY = 0;
          } else {
            fill(col[0], col[1], col[2], 255 * a);
            text(ch, gx, by + dy);
          }
        }
        gi++; // the space between words
      });
    });
    return y + lay.height;
  };

  /** Convenience: fit + draw a title in one call. Returns the y below it. */
  D.title = function (c, key, str, x, y, o) {
    const lay = D.fitText(c, key, str, {
      family: o.family || D.F.display, size: o.size || 84, min: o.min || 40,
      maxW: o.maxW || 1500, maxH: o.maxH || 220, leading: o.leading || 1.12, bold: o.bold !== false,
    });
    return D.drawTitle(lay, x, y, Object.assign({ pal: c.pal, T: c.T }, o));
  };

  /** Convenience: fit + draw body text. Returns the y below it. */
  D.body = function (c, key, str, x, y, o) {
    const lay = D.fitText(c, key, str, {
      family: o.family || D.F.body, size: o.size || 40, min: o.min || 22, maxW: o.maxW || 1200,
      maxH: o.maxH || 500, leading: o.leading || 1.36, italic: o.italic, indent: o.indent, indentLines: o.indentLines,
    });
    return D.drawText(lay, x, y, Object.assign({ color: c.pal.ink, accent: c.pal.accent }, o));
  };
})();
