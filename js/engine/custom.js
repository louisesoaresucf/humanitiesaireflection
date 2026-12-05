/*
 * Illuminated Deck — custom layout for this deck: "embed".
 * Shows a live web page (here, the real games) inside a gilded frame.
 *
 *   { type: "embed", kicker: "…", title: "…", src: "games/gameofbooks/index.html" }
 *
 * The page sits in an <iframe> laid over the canvas. It is created when the
 * slide is entered and removed when the slide is left, so each visit starts
 * the game fresh and no game keeps playing sound in the background.
 * Keys typed inside the game stay in the game; click outside the frame
 * (or use the ‹ › buttons) to move on. PageUp/PageDown from a presentation
 * clicker still change slides.
 */
(function () {
  const D = window.Deck;
  const O = D.Orn;
  const S = D.state;
  const W = D.W;

  // frame rectangle on the 1920×1080 stage
  const FX = 170, FY = 236, FW = 1580, FH = 734;

  D.layouts.embed = {
    scene: "library",
    hint: () => "Play inside the frame · click outside it, then → to go on",
    draw(c) {
      const s = c.slide, pal = c.pal;
      // header: kicker + title on a soft scrim
      let y = 92;
      if (s.kicker) {
        noStroke();
        D.fill(pal.accent, D.prog(c.t, 0, 0.6));
        D.setFont(D.F.display, 26, false, true);
        textAlign(LEFT, BASELINE);
        text(D.plain(s.kicker).toUpperCase(), FX, y + 22);
        y += 44;
      }
      if (s.title) {
        const lay = D.fitText(c, "title", s.title, { family: D.F.display, size: 62, min: 36, maxW: 1500, maxH: 90, leading: 1.1, bold: true });
        if (c.tone === "dark") O.scrim(FX - 100, y - 36, lay.width + 200, lay.height + 70, 0.7 * D.prog(c.t, 0, 0.6));
        D.drawTitle(lay, FX, y, { t: c.t, delay: 0.1, gold: c.tone === "dark", color: pal.ink, align: "left", pal, T: c.T });
      }

      // the gilded frame and a placeholder underneath the page while it loads
      const p = D.prog(c.t, 0.15, 0.8);
      push();
      drawingContext.globalAlpha = p;
      O.panel(FX - 14, FY - 14, FW + 28, FH + 28, pal, { radius: 6, fill: "#120e16" });
      noStroke();
      D.fill("#1b1622");
      rect(FX, FY, FW, FH);
      O.sigil(s.sigil || "book", W / 2, FY + FH / 2 - 30, 120, pal.gold, { alpha: 0.35 + 0.3 * Math.sin(c.T * 3) });
      D.fill(pal.soft || "#b5a891");
      D.setFont(D.F.body, 30, true);
      textAlign(CENTER, TOP);
      text("Opening the game…", W / 2, FY + FH / 2 + 50);
      pop();
      O.frame(FX - 8, FY - 8, FW + 16, FH + 16, pal, c.t, 0.25);

      // ask for the live page once the slide has settled
      if (c.live && !S.trans && c.t > 0.35 && s.src) D._embedWant = { src: s.src, title: D.plain(s.title || "Embedded page") };
    },
  };

  // ---------------------------------------------------------------- the iframe over the canvas
  let el = null;

  function remove() {
    if (el) { el.remove(); el = null; }
  }

  function place(want) {
    if (!el || el.dataset.src !== want.src) {
      remove();
      el = document.createElement("iframe");
      el.className = "embed-frame";
      el.dataset.src = want.src;
      el.title = want.title;
      el.setAttribute("allow", "autoplay; fullscreen");
      el.setAttribute("allowfullscreen", "");
      el.style.opacity = "0";
      el.addEventListener("load", () => {
        if (el) el.style.opacity = "1";
        // let a presentation clicker (PageUp/PageDown) still change slides
        try {
          el.contentWindow.addEventListener("keydown", (e) => {
            if (e.key === "PageDown") { e.preventDefault(); D.next(); }
            else if (e.key === "PageUp") { e.preventDefault(); D.prev(); }
          });
        } catch (err) { /* another origin: keys stay in the game */ }
      });
      el.src = want.src;
      document.body.appendChild(el);
    }
    // the game thinks its window is at least ~980 px wide, then is scaled to fit the frame
    const r = document.getElementById("stage").getBoundingClientRect();
    const k = Math.max(S.s, 0.62);
    el.style.left = r.left + S.ox + FX * S.s + "px";
    el.style.top = r.top + S.oy + FY * S.s + "px";
    el.style.width = FW * k + "px";
    el.style.height = FH * k + "px";
    el.style.transform = "scale(" + S.s / k + ")";
  }

  const draw0 = window.draw;
  window.draw = function () {
    D._embedWant = null;
    draw0();
    if (D._embedWant) place(D._embedWant);
    else remove();
  };
})();
