/*
 * Illuminated Deck — the soundtrack.
 *
 * Four original pieces, one for each time of day, composed for this engine and
 * synthesized live in the browser. Nothing is sampled or quoted: every melody below
 * was written as scale-degree data for this deck, every instrument is built from
 * oscillators and noise (plucked strings by the Karplus–Strong method), and the hall
 * reverb is generated. The pieces are generative: each pass varies its ornaments,
 * instrumentation and harmony, so the music never loops exactly.
 *
 *   dawn  — "Lanterns at First Light"  (F Lydian, 3/4, recorder over harp)
 *   day   — "The Market Road"          (D Dorian, 4/4, recorder and fiddle, lute, tabor)
 *   dusk  — "Embers over the Ridge"    (A Aeolian, 3/4, fiddle over harp, soft drum)
 *   night — "The Owl's Vigil"          (E Phrygian, slow 4/4, bells over harp and drone)
 *
 * Sound is off until the viewer presses ♪ or M (browsers forbid it before a gesture).
 * The piece follows Deck.sky's time of day and crossfades when the hour changes phase.
 * DECK.meta.music = "audio/file.mp3" plays a file of your own instead (use only music you
 * have the rights to); DECK.meta.sfx = false silences the effects.
 */
(function () {
  "use strict";
  const D = (window.Deck = window.Deck || {});

  // ================================================================== the score
  const MODES = {
    lydian: [0, 2, 4, 6, 7, 9, 11],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    aeolian: [0, 2, 3, 5, 7, 8, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
  };
  // Melodies: one array per bar of [scale degree, beats]; degree 0 = tonic, 7 = octave above.
  const CUES = {
    dawn: {
      title: "Lanterns at First Light", mode: "lydian", root: 65, bpm: 66, beats: 3,
      lead: "recorder", lead2: "harp", accomp: "harp", arp: [0, 4, 7, 9, 7, 4], div: 2, perc: null, chime: true, drone: 0.6,
      A: [[[2, 1], [4, 1], [5, 1]], [[4, 2], [3, 1]], [[2, 1], [1, 1], [2, 1]], [[4, 3]],
        [[7, 1], [6, 1], [5, 1]], [[4, 1.5], [3, 0.5], [4, 1]], [[2, 1], [3, 1], [1, 1]], [[0, 3]]],
      chordsA: [0, 4, 0, 4, 5, 4, 1, 0],
      B: [[[7, 2], [8, 1]], [[9, 1], [8, 1], [7, 1]], [[6, 1.5], [5, 0.5], [4, 1]], [[5, 3]],
        [[4, 1], [5, 1], [6, 1]], [[7, 1], [6, 1], [4, 1]], [[3, 1], [2, 1], [1, 1]], [[0, 3]]],
      chordsB: [0, 5, 4, 1, 4, 0, 1, 0],
    },
    day: {
      title: "The Market Road", mode: "dorian", root: 62, bpm: 108, beats: 4,
      lead: "recorder", lead2: "fiddle", accomp: "lute", arp: [0, 4, 7, 4, 9, 4, 7, 4], div: 2, perc: "tabor", swing: 0.06, drone: 0.7,
      A: [[[4, 0.5], [3, 0.5], [4, 0.5], [5, 0.5], [4, 1], [0, 1]], [[2, 0.5], [3, 0.5], [4, 1], [3, 0.5], [2, 0.5], [1, 1]],
        [[0, 0.5], [1, 0.5], [2, 0.5], [3, 0.5], [4, 1], [6, 1]], [[4, 2], [3, 0.5], [2, 0.5], [1, 1]],
        [[4, 0.5], [3, 0.5], [4, 0.5], [5, 0.5], [4, 1], [7, 1]], [[6, 0.5], [5, 0.5], [4, 1], [5, 0.5], [4, 0.5], [3, 1]],
        [[2, 0.5], [3, 0.5], [4, 0.5], [2, 0.5], [1, 1], [-1, 1]], [[0, 4]]],
      chordsA: [0, 2, 0, 4, 0, 3, 6, 0],
      B: [[[7, 1], [6, 0.5], [7, 0.5], [8, 1], [7, 1]], [[6, 0.5], [5, 0.5], [4, 1], [5, 1], [6, 1]],
        [[7, 0.5], [8, 0.5], [9, 1], [8, 0.5], [7, 0.5], [6, 1]], [[7, 2], [4, 2]],
        [[5, 1], [4, 0.5], [5, 0.5], [6, 1], [4, 1]], [[3, 0.5], [4, 0.5], [5, 1], [4, 0.5], [3, 0.5], [2, 1]],
        [[1, 0.5], [2, 0.5], [3, 0.5], [1, 0.5], [-1, 1], [1, 1]], [[0, 4]]],
      chordsB: [0, 6, 0, 4, 3, 3, 6, 0],
    },
    dusk: {
      title: "Embers over the Ridge", mode: "aeolian", root: 69, bpm: 76, beats: 3,
      lead: "fiddle", lead2: "recorder", accomp: "harp", arp: [0, 4, 7, 9, 7, 4], div: 2, perc: "soft", drone: 0.8,
      A: [[[4, 2], [3, 1]], [[2, 1], [1, 1], [2, 1]], [[4, 1], [5, 1], [4, 1]], [[3, 3]],
        [[2, 2], [1, 1]], [[0, 1], [1, 1], [2, 1]], [[1, 1.5], [0, 0.5], [-1, 1]], [[0, 3]]],
      chordsA: [0, 5, 0, 3, 5, 0, 4, 0],
      B: [[[7, 2], [6, 1]], [[5, 1], [4, 1], [5, 1]], [[6, 1], [7, 1], [8, 1]], [[7, 3]],
        [[5, 1], [6, 1], [5, 1]], [[4, 1], [3, 1], [2, 1]], [[1, 2], [-1, 1]], [[0, 3]]],
      chordsB: [0, 5, 6, 0, 3, 0, 4, 0],
    },
    night: {
      title: "The Owl's Vigil", mode: "phrygian", root: 64, bpm: 56, beats: 4,
      lead: "bell", lead2: "recorder", accomp: "harp", arp: [0, 4, 9, 7], div: 1, perc: "low", drone: 0.6,
      A: [[[4, 2], [5, 1], [4, 1]], [[3, 2], [1, 2]], [[2, 1], [3, 1], [4, 2]], [[0, 4]],
        [[7, 2], [6, 1], [5, 1]], [[4, 3], [3, 1]], [[2, 2], [1, 2]], [[0, 4]]],
      chordsA: [0, 3, 0, 0, 5, 0, 6, 0],
      B: [[[7, 1], [8, 1], [7, 2]], [[6, 1], [5, 1], [4, 2]], [[5, 1], [4, 1], [3, 1], [2, 1]], [[1, 4]],
        [[3, 2], [4, 1], [5, 1]], [[4, 2], [2, 2]], [[1, 3], [-1, 1]], [[0, 4]]],
      chordsB: [0, 5, 3, 6, 3, 0, 6, 0],
    },
  };

  function midiOf(cue, deg, octShift) {
    const m = MODES[cue.mode];
    const o = Math.floor(deg / 7);
    const i = ((deg % 7) + 7) % 7;
    return cue.root + 12 * (o + (octShift || 0)) + m[i];
  }
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // ================================================================== instruments
  /** A small synth that works on a live AudioContext or an OfflineAudioContext. */
  function Synth(ctx) {
    this.ctx = ctx;
    this.sr = ctx.sampleRate;
    this.ks = {};
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    comp.connect(this.master);
    this.master.connect(ctx.destination);
    this.in = ctx.createGain();
    const dry = ctx.createGain(); dry.gain.value = 0.82;
    const verb = ctx.createConvolver(); verb.buffer = this.impulse(3.4, 2.4);
    const wet = ctx.createGain(); wet.gain.value = 0.42;
    this.in.connect(dry); dry.connect(comp);
    this.in.connect(verb); verb.connect(wet); wet.connect(comp);
    this.noise = this.noiseBuffer(2);
  }
  Synth.prototype.impulse = function (sec, decay) {
    const n = Math.floor(this.sr * sec), b = this.ctx.createBuffer(2, n, this.sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.45 * t); // darker as it decays
        d[i] = lp * Math.pow(1 - t, decay) * (i < this.sr * 0.012 ? i / (this.sr * 0.012) : 1);
      }
    }
    return b;
  };
  Synth.prototype.noiseBuffer = function (sec) {
    const b = this.ctx.createBuffer(1, Math.floor(this.sr * sec), this.sr), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  };
  Synth.prototype.out = function (node, dest, pan) {
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner(); p.pan.value = pan;
      node.connect(p); p.connect(dest || this.in);
    } else node.connect(dest || this.in);
  };
  Synth.prototype.env = function (when, peak, a, hold, rel) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(peak, when + a);
    g.gain.setValueAtTime(peak, when + a + Math.max(0, hold));
    g.gain.linearRampToValueAtTime(0, when + a + Math.max(0, hold) + rel);
    return g;
  };

  /** Plucked string (Karplus–Strong), rendered once per pitch and brightness. */
  Synth.prototype.pluck = function (midi, when, vel, o, dest) {
    o = o || {};
    const bright = o.bright == null ? 0.45 : o.bright, len = o.len || 2.6;
    const key = midi + "|" + bright + "|" + len;
    let buf = this.ks[key];
    if (!buf) {
      const f = hz(midi), N = Math.max(2, Math.round(this.sr / f));
      const n = Math.floor(this.sr * len);
      buf = this.ctx.createBuffer(1, n, this.sr);
      const y = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < N; i++) { lp += (Math.random() * 2 - 1 - lp) * (0.2 + bright * 0.8); y[i] = lp; }
      const loss = 0.4985 + 0.0013 * Math.min(1, 220 / f); // low strings ring longer
      for (let i = N; i < n; i++) y[i] = (y[i - N] + y[i - N - 1 < 0 ? 0 : i - N - 1]) * loss;
      let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(y[i]));
      const k = 0.6 / (peak || 1), fade = Math.floor(this.sr * 0.05);
      for (let i = 0; i < n; i++) y[i] *= k * (i > n - fade ? (n - i) / fade : 1);
      this.ks[key] = buf;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain(); g.gain.value = vel;
    src.connect(g);
    this.out(g, dest, o.pan);
    src.start(when);
  };

  /** Recorder: soft sine-and-triangle tone with breath and a delayed vibrato. */
  Synth.prototype.recorder = function (midi, when, dur, vel, dest, pan) {
    const ctx = this.ctx, f = hz(midi);
    const e = this.env(when, vel * 0.13, 0.05, dur - 0.08, 0.14);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = Math.min(5000, f * 5);
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    vib.frequency.value = 5.2;
    vg.gain.setValueAtTime(0, when); vg.gain.linearRampToValueAtTime(0, when + 0.25); vg.gain.linearRampToValueAtTime(7, when + 0.6);
    vib.connect(vg);
    [["sine", 1, 1], ["triangle", 1, 0.3], ["sine", 2, 0.07]].forEach(([type, mul, amp]) => {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.type = type; o.frequency.value = f * mul; a.gain.value = amp;
      vg.connect(o.detune);
      o.connect(a); a.connect(lp);
      o.start(when); o.stop(when + dur + 0.2);
    });
    const n = ctx.createBufferSource(); n.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * 2; bp.Q.value = 1.4;
    const ng = ctx.createGain(); ng.gain.value = 0.12;
    n.connect(bp); bp.connect(ng); ng.connect(lp);
    n.start(when, Math.random()); n.stop(when + dur + 0.2);
    vib.start(when); vib.stop(when + dur + 0.2);
    lp.connect(e);
    this.out(e, dest, pan);
  };

  /** Fiddle: bowed sawtooth through a wooden body resonance, with a singing vibrato. */
  Synth.prototype.fiddle = function (midi, when, dur, vel, dest, pan) {
    const ctx = this.ctx, f = hz(midi);
    const e = this.env(when, vel * 0.075, 0.12, dur - 0.1, 0.22);
    const body = ctx.createBiquadFilter(); body.type = "peaking"; body.frequency.value = 1100; body.Q.value = 1.2; body.gain.value = 6;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600; lp.Q.value = 0.5;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 180;
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    vib.frequency.value = 5.7;
    vg.gain.setValueAtTime(0, when); vg.gain.linearRampToValueAtTime(0, when + 0.3); vg.gain.linearRampToValueAtTime(11, when + 0.8);
    vib.connect(vg);
    [[0, 1], [-7, 0.6], [6, 0.4]].forEach(([det, amp]) => {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.type = "sawtooth"; o.frequency.value = f; o.detune.value = det; a.gain.value = amp;
      vg.connect(o.detune);
      o.connect(a); a.connect(hp);
      o.start(when); o.stop(when + dur + 0.3);
    });
    hp.connect(body); body.connect(lp); lp.connect(e);
    vib.start(when); vib.stop(when + dur + 0.3);
    this.out(e, dest, pan);
  };

  /** Bell: inharmonic sine partials with staggered decays. */
  Synth.prototype.bell = function (midi, when, vel, dest, pan) {
    const ctx = this.ctx, f = hz(midi);
    const sum = ctx.createGain(); sum.gain.value = vel * 0.09;
    [[1, 1, 4.5], [2, 0.45, 2.6], [2.76, 0.32, 2], [4.07, 0.2, 1.2], [5.43, 0.12, 0.8]].forEach(([r, a, dec]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * r;
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(a, when + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, when + dec);
      o.connect(g); g.connect(sum);
      o.start(when); o.stop(when + dec + 0.05);
    });
    this.out(sum, dest, pan);
  };

  /** Hurdy-gurdy style drone on the tonic and fifth; returns a stop(at) function. */
  Synth.prototype.drone = function (midi, when, vel, dest) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel * 0.03, when + 4);
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 520; bp.Q.value = 0.6;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1300;
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.09; lg.gain.value = 140; lfo.connect(lg); lg.connect(bp.frequency);
    const oscs = [[midi, 0, 1], [midi + 7, 3, 0.7], [midi + 12, -4, 0.35]].map(([m, det, amp]) => {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.type = "sawtooth"; o.frequency.value = hz(m); o.detune.value = det; a.gain.value = amp;
      o.connect(a); a.connect(bp); o.start(when);
      return o;
    });
    bp.connect(lp); lp.connect(g);
    lfo.start(when);
    this.out(g, dest, 0);
    const level = vel * 0.03;
    return (at) => {
      // hold the level we know, not .value: offline contexts report the default there
      g.gain.cancelScheduledValues(at);
      g.gain.setValueAtTime(at < when + 4 ? level * D.clamp((at - when) / 4) : level, at);
      g.gain.linearRampToValueAtTime(0, at + 3);
      oscs.concat([lfo]).forEach((o) => { try { o.stop(at + 3.1); } catch (e) { /* already stopped */ } });
    };
  };

  /** Tabor (small snared drum): pitched thump, skin click and snare rattle. */
  Synth.prototype.drum = function (when, vel, pitch, dest, snare) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150 * pitch, when); o.frequency.exponentialRampToValueAtTime(68 * pitch, when + 0.14);
    g.gain.setValueAtTime(vel * 0.5, when); g.gain.exponentialRampToValueAtTime(0.0005, when + 0.42);
    o.connect(g); this.out(g, dest, -0.1);
    o.start(when); o.stop(when + 0.45);
    const n = ctx.createBufferSource(); n.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = snare ? 3200 : 1800; bp.Q.value = 0.9;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vel * (snare ? 0.14 : 0.08), when); ng.gain.exponentialRampToValueAtTime(0.0005, when + (snare ? 0.16 : 0.05));
    n.connect(bp); bp.connect(ng); this.out(ng, dest, -0.1);
    n.start(when, Math.random()); n.stop(when + 0.2);
  };

  // ================================================================== arrangement
  /** One pass through a piece: intro, A, A (varied), B, A (with a second voice), breath. */
  function makePlan(cue, rnd) {
    const bars = [];
    const add = (mel, chord, o) => bars.push(Object.assign({ mel, chord }, o));
    add(null, 0, { part: "intro" });
    add(null, cue.chordsA[6] === 1 ? 1 : 4, { part: "intro" });
    const swap = rnd() < 0.5;
    for (let i = 0; i < 8; i++) add(cue.A[i], cue.chordsA[i], { part: "A1", inst: cue.lead, orn: 0.12 });
    for (let i = 0; i < 8; i++) add(cue.A[i], cue.chordsA[i], { part: "A2", inst: swap ? cue.lead2 : cue.lead, orn: 0.35, oct: swap ? 0 : rnd() < 0.4 ? 1 : 0 });
    for (let i = 0; i < 8; i++) add(cue.B[i], cue.chordsB[i], { part: "B", inst: cue.lead, orn: 0.22, lift: true });
    for (let i = 0; i < 8; i++) add(cue.A[i], cue.chordsA[i], { part: "A3", inst: cue.lead, orn: 0.18, harmony: cue.lead2, lift: true });
    add(null, 0, { part: "breath" });
    add(null, 0, { part: "breath", last: true });
    return bars;
  }

  function play(S, inst, midi, when, dur, vel, dest, pan) {
    if (inst === "recorder") S.recorder(midi, when, dur, vel, dest, pan);
    else if (inst === "fiddle") S.fiddle(midi - 12 >= 52 ? midi - 12 : midi, when, dur, vel, dest, pan);
    else if (inst === "bell") S.bell(midi + 12, when, vel, dest, pan);
    else S.pluck(midi, when, vel * 0.9, { bright: 0.55, len: 2.4, pan }, dest);
  }

  /** Schedule every note of one bar starting at t0. */
  function scheduleBar(S, cue, bar, t0, rnd, dest) {
    const beat = 60 / cue.bpm;
    const human = () => (rnd() - 0.5) * 0.012;
    const soft = bar.part === "intro" || bar.part === "breath";
    // accompaniment arpeggio
    const step = beat / cue.div;
    const steps = cue.beats * cue.div;
    for (let j = 0; j < steps; j++) {
      const deg = bar.chord + cue.arp[j % cue.arp.length];
      const swing = cue.swing && j % 2 ? cue.swing * beat : 0;
      const vel = (j === 0 ? 0.55 : 0.32 + rnd() * 0.08) * (soft ? 0.8 : 1);
      const t = t0 + j * step + swing + human();
      if (bar.last && j > steps / 2) break;
      if (cue.accomp === "lute") S.pluck(midiOf(cue, deg, -1), t, vel, { bright: 0.7, len: 1.4, pan: j % 2 ? 0.25 : -0.05 }, dest);
      else S.pluck(midiOf(cue, deg, -1), t, vel, { bright: 0.3, len: 3.2, pan: j % 2 ? 0.3 : -0.2 }, dest);
    }
    // bass on the downbeat (and mid-bar in common time)
    S.pluck(midiOf(cue, bar.chord, -2), t0 + human(), 0.6, { bright: 0.25, len: 3, pan: -0.15 }, dest);
    if (cue.beats === 4 && !bar.last) S.pluck(midiOf(cue, bar.chord + 4, -2), t0 + 2 * beat + human(), 0.4, { bright: 0.25, len: 2.5, pan: -0.15 }, dest);
    // morning chimes at the start of each phrase
    if (cue.chime && (bar.part === "intro" || (bar.mel && bars4(bar)))) S.bell(midiOf(cue, bar.chord + 9, 0), t0 + beat * (cue.beats - 1), 0.25, dest, 0.4);
    // melody
    if (bar.mel) {
      let pos = 0;
      bar.mel.forEach(([deg, len]) => {
        const t = t0 + pos * beat + human();
        const dur = len * beat;
        const m = midiOf(cue, deg, bar.oct || 0);
        const vel = (pos === 0 ? 1 : 0.85) * (0.85 + rnd() * 0.15) * (bar.lift ? 1.05 : 1);
        if (len >= 1 && rnd() < (bar.orn || 0) && bar.inst !== "bell") {
          // grace note from the step above, as a player would add it
          play(S, bar.inst, midiOf(cue, deg + 1, bar.oct || 0), t, Math.min(0.09, dur * 0.2), vel * 0.7, dest, 0.08);
          play(S, bar.inst, m, t + 0.08, dur - 0.08, vel, dest, 0.08);
        } else play(S, bar.inst, m, t, dur, vel, dest, 0.08);
        if (bar.harmony && len >= 1) play(S, bar.harmony, midiOf(cue, deg - 2, bar.oct || 0), t + 0.01, dur, vel * 0.55, dest, -0.25);
        pos += len;
      });
    }
    // percussion
    const P = cue.perc;
    if (P === "tabor" && !soft) {
      const pat = bar.part === "B" ? [1, 0, 0.5, 0.8, 1, 0.35, 0.6, 0.45] : [1, 0, 0.45, 0.7, 0.9, 0, 0.45, 0.3];
      pat.forEach((v, j) => { if (v) S.drum(t0 + j * (beat / 2) + (j % 2 ? (cue.swing || 0) * beat : 0) + human(), v * 0.55, j % 4 === 0 ? 1 : 1.25, dest, j % 4 !== 0); });
    } else if (P === "soft" && (bar.part === "B" || bar.part === "A3")) {
      S.drum(t0, 0.35, 0.85, dest, false);
      if (cue.beats === 3) S.drum(t0 + 2 * beat, 0.18, 1.1, dest, true);
    } else if (P === "low" && bar.mel && bars4(bar)) {
      S.drum(t0, 0.3, 0.6, dest, false);
    }
  }
  const bars4 = (bar) => bar._i % 4 === 0;

  /** A running piece on its own fader, so pieces can crossfade. */
  function Player(S, name, at, rnd) {
    this.S = S; this.name = name; this.cue = CUES[name]; this.rnd = rnd || Math.random;
    this.bus = S.ctx.createGain();
    this.bus.gain.setValueAtTime(0, at);
    this.bus.gain.linearRampToValueAtTime(1, at + 3.5);
    this.bus.connect(S.in);
    this.next = at; this.bar = 0; this.plan = [];
    this.stopDrone = S.drone(midiOf(this.cue, 0, -2), at, this.cue.drone, this.bus);
  }
  Player.prototype.barDur = function () { return (60 / this.cue.bpm) * this.cue.beats; };
  Player.prototype.pump = function (until) {
    while (this.next < until) {
      if (this.bar >= this.plan.length) {
        this.plan = makePlan(this.cue, this.rnd);
        this.plan.forEach((b, i) => (b._i = i - 2));
        this.bar = 0;
      }
      scheduleBar(this.S, this.cue, this.plan[this.bar], this.next, this.rnd, this.bus);
      this.next += this.barDur();
      this.bar++;
    }
  };
  Player.prototype.stop = function (at, fade) {
    this.bus.gain.cancelScheduledValues(at);
    this.bus.gain.setValueAtTime(this.bus.gain.value, at);
    this.bus.gain.linearRampToValueAtTime(0, at + (fade || 4));
    this.stopDrone(at);
    const bus = this.bus;
    setTimeout(() => { try { bus.disconnect(); } catch (e) { /* gone */ } }, ((fade || 4) + 5) * 1000);
  };

  // ================================================================== live playback
  let ctx = null, S = null, on = false, timer = null, player = null, fileEl = null;

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    S = new Synth(ctx);
    S.master.gain.value = 0;
    return true;
  }
  function phase() { return D.sky ? D.sky.phase() : "night"; }

  function announce(name) {
    const el = document.getElementById("nowplaying");
    if (!el || !CUES[name]) return;
    el.textContent = "♪ " + CUES[name].title + " · " + (D.sky ? D.sky.LABEL[name] : name);
    el.classList.add("show");
    clearTimeout(announce.t);
    announce.t = setTimeout(() => el.classList.remove("show"), 5000);
  }

  function startPiece(name, fadeOld) {
    const at = ctx.currentTime + 0.15;
    if (player) player.stop(at, fadeOld || 4);
    player = new Player(S, name, at);
    player.pump(ctx.currentTime + 1.6);
    announce(name);
  }

  function loop() {
    if (!on || !player) return;
    const want = phase();
    if (want !== player.name) startPiece(want, 6);
    player.pump(ctx.currentTime + 1.6);
  }

  D.audio = {
    CUES,
    unlock() { if (ctx && ctx.state === "suspended" && on) ctx.resume(); },
    isOn: () => on,
    current: () => (player ? player.name : null),
    toggle() {
      if (!init()) return false;
      on = !on;
      const t = ctx.currentTime;
      S.master.gain.cancelScheduledValues(t);
      S.master.gain.setValueAtTime(S.master.gain.value, t);
      if (on) {
        ctx.resume();
        S.master.gain.linearRampToValueAtTime(0.9, t + 1.2);
        const file = (D.meta() || {}).music;
        if (file) {
          if (!fileEl) { fileEl = new Audio(file); fileEl.loop = true; fileEl.volume = 0.6; }
          fileEl.play().catch(() => console.warn("Could not play", file));
        } else {
          startPiece(phase(), 1);
          timer = setInterval(loop, 250);
        }
      } else {
        S.master.gain.linearRampToValueAtTime(0, t + 0.8);
        clearInterval(timer);
        if (fileEl) fileEl.pause();
        if (player) { player.stop(t + 0.8, 0.5); player = null; }
      }
      return on;
    },
    /** Called by the deck when the time of day changes phase (e.g. the T key). */
    onPhase() { if (on && player && !fileEl) loop(); },
    sfx(name) {
      if (!on || !S || (D.meta() || {}).sfx === false) return;
      const t = ctx.currentTime + 0.01;
      try {
        if (name === "page" || name === "flip") {
          const n = ctx.createBufferSource(); n.buffer = S.noise;
          const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.8;
          bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.35);
          const g = S.env(t, 0.22, 0.05, 0.05, 0.3);
          n.connect(bp); bp.connect(g); S.out(g); n.start(t, Math.random()); n.stop(t + 0.5);
          if (name === "flip") S.pluck(76, t + 0.08, 0.35, { bright: 0.6 });
        } else if (name === "seal") {
          S.drum(t, 0.6, 1.6, null, true);
          S.pluck(74, t + 0.12, 0.45, { bright: 0.6 });
          S.pluck(81, t + 0.26, 0.35, { bright: 0.6 });
        } else if (name === "chime") {
          S.bell(81, t, 0.5); S.bell(88, t + 0.09, 0.35);
        } else if (name === "step") {
          S.pluck(69, t, 0.45, { bright: 0.5 }); S.pluck(74, t + 0.12, 0.4, { bright: 0.5 });
        } else if (name === "whoosh") {
          const n = ctx.createBufferSource(); n.buffer = S.noise;
          const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
          lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(1400, t + 0.3); lp.frequency.linearRampToValueAtTime(200, t + 0.9);
          const g = S.env(t, 0.3, 0.25, 0.1, 0.6);
          n.connect(lp); lp.connect(g); S.out(g); n.start(t); n.stop(t + 1.1);
        }
      } catch (e) { /* sound is a nicety; never break the deck */ }
    },

    /**
     * Render one piece offline (for exporting the soundtrack as files).
     * Resolves to a 16-bit stereo WAV as a Uint8Array.
     */
    render(name, seconds, sampleRate) {
      const sr = sampleRate || 44100;
      const cue0 = CUES[name];
      const bar0 = (60 / cue0.bpm) * cue0.beats;
      const pass = 36 * bar0; // makePlan() writes 36 bars
      // whole passes (about two and a half minutes by default), ending on the closing bars
      const passes = Math.max(1, Math.round((seconds || 150) / pass));
      const musicEnd = passes * pass;
      seconds = musicEnd + 7;
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const octx = new OAC(2, Math.floor(sr * seconds), sr);
      const s = new Synth(octx);
      let seed = 20261205 + name.length * 97;
      const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      const p = new Player(s, name, 0.05, rnd);
      const cue = CUES[name];
      const barDur = (60 / cue.bpm) * cue.beats;
      // play whole passes, then let the closing chord ring out under a fade
      p.pump(musicEnd - barDur * 0.5);
      p.stopDrone(musicEnd - barDur);
      s.master.gain.setValueAtTime(0.9, musicEnd + 1);
      s.master.gain.linearRampToValueAtTime(0, seconds - 0.2);
      return octx.startRendering().then((buf) => encodeWav(buf));
    },
  };

  function encodeWav(buf) {
    const n = buf.length, ch = buf.numberOfChannels, sr = buf.sampleRate;
    const data = [];
    let peak = 0;
    for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); data.push(d); for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i])); }
    const gain = peak > 0 ? 0.89 / peak : 1; // normalise to about -1 dBFS
    const out = new DataView(new ArrayBuffer(44 + n * ch * 2));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
    str(0, "RIFF"); out.setUint32(4, 36 + n * ch * 2, true); str(8, "WAVE"); str(12, "fmt ");
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, sr, true);
    out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true);
    str(36, "data"); out.setUint32(40, n * ch * 2, true);
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, data[c][i] * gain));
      out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2;
    }
    return new Uint8Array(out.buffer);
  }
})();
