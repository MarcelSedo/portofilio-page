/* eslint-disable */
/* Sound, made on the spot with Web Audio: no audio files.
   SND.start() must be called from a click or key press. */
export const SND = (function () {
  let ctx = null, master, musicBus, sfxBus, ambBus, noiseBuf, muted = false;
  let amb = null, music = null;

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    musicBus = gain(0.16, master); sfxBus = gain(0.9, master); ambBus = gain(0.5, master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function gain(v, to) { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  const t0 = () => ctx.currentTime;

  // a short filtered noise burst: footsteps, paper, thumps
  function burst({ freq = 1200, q = 1, type = 'bandpass', dur = 0.06, vol = 0.3, bus = sfxBus, at = 0, decay = null }) {
    if (!ctx || muted) return;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); const t = t0() + at;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + (decay || dur));
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.1);
  }
  function tone({ f = 440, type = 'sine', dur = 0.2, vol = 0.2, bus = sfxBus, at = 0, slide = null, attack = 0.005 }) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(); o.type = type; const t = t0() + at;
    o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }

  // ------------------------------------------------ effects
  const fx = {
    tiptoe() { burst({ freq: 2600 + Math.random() * 800, q: 3, dur: 0.035, vol: 0.09 }); },
    barnacle(vol, muffled) { burst({ freq: muffled ? 220 : 380, q: 1.2, type: muffled ? 'lowpass' : 'bandpass', dur: 0.12, vol: 0.5 * vol }); burst({ freq: 1800, q: 4, dur: 0.03, vol: (muffled ? 0.02 : 0.12) * vol, at: 0.01 }); },
    door() { tone({ f: 180, type: 'sawtooth', dur: 0.45, vol: 0.03, slide: 120 }); burst({ freq: 300, type: 'lowpass', dur: 0.18, vol: 0.35, at: 0.38 }); },
    stamp() { burst({ freq: 160, type: 'lowpass', dur: 0.12, vol: 0.7 }); burst({ freq: 900, q: 2, dur: 0.04, vol: 0.2 }); },
    sign() { for (let i = 0; i < 7; i++) burst({ freq: 3500 + i * 120, q: 6, dur: 0.07, vol: 0.05, at: i * 0.06 }); },
    coins() { for (let i = 0; i < 4; i++) tone({ f: 2400 + Math.random() * 1600, type: 'triangle', dur: 0.25, vol: 0.05, at: i * 0.07 }); },
    paper() { for (let i = 0; i < 3; i++) burst({ freq: 4000 + Math.random() * 2000, q: 0.7, type: 'highpass', dur: 0.12, vol: 0.12, at: i * 0.05 }); },
    alert() { tone({ f: 520, type: 'square', dur: 0.12, vol: 0.05 }); tone({ f: 390, type: 'square', dur: 0.18, vol: 0.05, at: 0.12 }); },
    caught() { tone({ f: 196, type: 'sawtooth', dur: 0.6, vol: 0.08, slide: 150 }); burst({ freq: 140, type: 'lowpass', dur: 0.2, vol: 0.6 }); },
    good() { [523, 659, 784].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.35, vol: 0.06, at: i * 0.09 })); },
    page() { burst({ freq: 3000, q: 0.8, type: 'highpass', dur: 0.18, vol: 0.1 }); },
    turn() { burst({ freq: 500, type: 'lowpass', dur: 0.9, decay: 0.9, vol: 0.12 }); },
  };

  // ------------------------------------------------ room ambience
  function stopAmb() { if (amb) { amb.stop(); amb = null; } }
  function startAmb(kind) {
    stopAmb(); if (!ctx || muted) return;
    let alive = true; const timers = [];
    const every = (ms, f) => { const tick = () => { if (!alive) return; f(); timers.push(setTimeout(tick, typeof ms === 'function' ? ms() : ms)); }; tick(); };
    const nodes = [];
    if (kind === 'clock' || kind === 'office' || kind === 'corridor') {
      let tk = 0; every(1000, () => { burst({ freq: tk++ % 2 ? 2200 : 1800, q: 8, dur: 0.03, vol: kind === 'corridor' ? 0.04 : 0.1, bus: ambBus }); });
    }
    if (kind === 'archive') every(() => 500 + Math.random() * 1600, () => { fx.paper(); });
    if (kind === 'tea') {
      // a kettle slowly coming to the boil
      const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.5;
      const g = gain(0.0001, ambBus); s.connect(f); f.connect(g); s.start();
      g.gain.exponentialRampToValueAtTime(0.18, t0() + 6);
      const o = ctx.createOscillator(); o.frequency.value = 1900; const og = gain(0.0001, ambBus); o.connect(og); o.start();
      og.gain.setValueAtTime(0.0001, t0() + 7); og.gain.exponentialRampToValueAtTime(0.02, t0() + 10);
      nodes.push(s, o);
      every(2400, () => burst({ freq: 300, type: 'lowpass', dur: 0.15, vol: 0.06, bus: ambBus }));
    }
    if (kind === 'wc') every(() => 1500 + Math.random() * 3000, () => tone({ f: 900 + Math.random() * 300, dur: 0.12, vol: 0.05, slide: 1400, bus: ambBus }));
    if (kind === 'waiting') every(() => 2500 + Math.random() * 4000, () => { burst({ freq: 300, type: 'lowpass', dur: 0.25, vol: 0.1, bus: ambBus }); if (Math.random() < 0.4) burst({ freq: 700, q: 1, dur: 0.3, vol: 0.06, bus: ambBus, at: 0.2 }); });
    amb = { stop() { alive = false; timers.forEach(clearTimeout); nodes.forEach(n => { try { n.stop(); } catch (e) {} }); } };
  }

  // ------------------------------------------------ music: cheerful, Mozartian office music
  // The Office is in no hurry and in very good spirits, whatever happens to the people in it.
  // Pieces are lists of voices; each voice is [instrument, volume, notes], notes are [midi or null, beats].
  const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function env(t, a, d, v, sus = 0.0001) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + d); return g; }
  function osc(type, f, t, end, to, detune = 0) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(to); o.start(t); o.stop(end + 0.05); return o; }
  function lp(freq, q = 0.7, to) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q; f.connect(to); return f; }
  const INST = {
    // a bright plucked harpsichord: two detuned saws through a closing filter
    harpsi(m, t, dur, v, bus) { const f = m2f(m); const g = env(t, 0.003, Math.min(1.2, dur * 1.4 + 0.25), v); g.connect(bus); const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 2; fl.frequency.setValueAtTime(f * 9, t); fl.frequency.exponentialRampToValueAtTime(f * 2, t + 0.3); fl.connect(g); osc('sawtooth', f, t, t + dur + 1.2, fl, -4); osc('square', f * 2, t, t + dur + 1.2, fl, 5); },
    // string pizzicato for the bass
    pizz(m, t, dur, v, bus) { const f = m2f(m); const g = env(t, 0.004, 0.45, v); g.connect(bus); osc('triangle', f, t, t + 0.6, lp(f * 6, 1, g)); },
    // a clarinet: a square wave, softened, with a little vibrato
    clar(m, t, dur, v, bus) { const f = m2f(m); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.04); g.gain.setValueAtTime(v * 0.85, t + Math.max(0.05, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05); g.connect(bus);
      const o = osc('square', f, t, t + dur + 0.1, lp(f * 3.2, 0.8, g)); const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2; const lg = ctx.createGain(); lg.gain.value = f * 0.004; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + 0.15); lfo.stop(t + dur + 0.1); },
    // a flute: sine and a breath of noise
    flute(m, t, dur, v, bus) { const f = m2f(m); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.05); g.gain.setValueAtTime(v * 0.8, t + Math.max(0.06, dur - 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08); g.connect(bus);
      const o = osc('sine', f, t, t + dur + 0.1, g); osc('triangle', f * 2, t, t + dur + 0.1, gain(0.12, g)); const lfo = ctx.createOscillator(); lfo.frequency.value = 5.6; const lg = ctx.createGain(); lg.gain.value = f * 0.005; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + 0.2); lfo.stop(t + dur + 0.1); },
    // a violin-ish line for the title piece
    fiddle(m, t, dur, v, bus) { const f = m2f(m); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.setValueAtTime(v * 0.75, t + Math.max(0.04, dur - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06); g.connect(bus);
      const fl = lp(f * 4, 1.2, g); const o = osc('sawtooth', f, t, t + dur + 0.1, fl); osc('sawtooth', f, t, t + dur + 0.1, fl, 7); const lfo = ctx.createOscillator(); lfo.frequency.value = 6; const lg = ctx.createGain(); lg.gain.value = f * 0.006; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + 0.12); lfo.stop(t + dur + 0.1); },
    // a bassoon, on tiptoe: short and reedy
    bassoon(m, t, dur, v, bus) { const f = m2f(m); const d = Math.min(dur, 0.22); const g = env(t, 0.02, d, v); g.connect(bus); osc('sawtooth', f, t, t + d + 0.1, lp(f * 2.5, 3, g)); },
    // a music box for the evening at home
    box(m, t, dur, v, bus) { const f = m2f(m); for (const [mul, w] of [[1, 1], [2, 0.3], [4.01, 0.08]]) { const g = env(t, 0.006, Math.max(0.6, dur * 1.8), v * w); g.connect(bus); osc('sine', f * mul, t, t + dur * 1.8 + 0.7, g); } },
  };
  // --- the Office minuet (original), D major, 3/4
  const MIN_MEL = [[69, 1], [74, 1], [78, 1], [76, .5], [78, .5], [79, 1], [76, 1], [78, 1.5], [76, .5], [74, 1], [73, 1], [69, 2],
    [71, 1], [74, 1], [79, 1], [78, .5], [79, .5], [81, 1], [78, 1], [76, 1], [79, .5], [78, .5], [76, .5], [73, .5], [74, 2], [null, 1],
    [78, 1], [81, 1], [78, 1], [79, 1], [83, 1], [79, 1], [76, .5], [78, .5], [79, .5], [81, .5], [83, .5], [79, .5], [81, 2], [null, 1],
    [83, 1], [81, .5], [79, .5], [78, .5], [76, .5], [74, .5], [76, .5], [78, 1], [69, 1], [71, 1], [73, .5], [74, .5], [76, 1], [74, 3]];
  const MIN_CH = [[50, 57, 62, 66], [45, 52, 61, 67], [50, 57, 62, 66], [45, 52, 61, 64], [43, 50, 59, 62], [50, 57, 62, 66], [45, 52, 61, 67], [50, 57, 62, 66],
    [50, 57, 62, 66], [43, 50, 59, 62], [40, 47, 55, 59], [45, 52, 61, 64], [43, 50, 59, 62], [50, 57, 62, 66], [45, 52, 61, 67], [50, 57, 62, 66]];
  const alberti = (ch, bars = 1) => ch.flatMap(c => [[c[1] + 12, .5], [c[3], .5], [c[2], .5], [c[3], .5], [c[2], .5], [c[3], .5]]);
  const bassLine = (ch) => ch.flatMap(c => [[c[0] - 12, 1], [null, 1], [c[1] - 12, 1]]);
  const up = (mel, n) => mel.map(([m, l]) => [m === null ? null : m + n, l]);
  const stacc = (mel) => mel.flatMap(([m, l]) => l >= 1 ? [[m, .5], [null, l - .5]] : [[m, l]]);
  // --- after Mozart: the Allegro of Eine kleine Nachtmusik (1787), G major, 4/4
  const NACHT = [[67, 1], [null, .5], [62, .5], [67, 1], [null, .5], [62, .5], [67, .5], [62, .5], [67, .5], [71, .5], [74, 2],
    [72, 1], [null, .5], [69, .5], [72, 1], [null, .5], [69, .5], [72, .5], [69, .5], [66, .5], [69, .5], [62, 2],
    [67, 1.5], [71, .5], [69, .5], [67, .5], [67, .5], [66, .5], [66, 1.5], [69, .5], [72, .5], [66, .5], [69, .5], [67, .5],
    [67, 1.5], [71, .5], [69, .5], [67, .5], [71, .5], [69, .5], [67, 1], [66, 1], [67, 2]];
  const NACHT_BASS = [[43, 1], [50, 1], [43, 1], [50, 1], [43, 1], [50, 1], [43, 1], [47, 1], [50, 1], [45, 1], [50, 1], [45, 1], [50, 1], [45, 1], [42, 1], [45, 1],
    [43, 1], [50, 1], [43, 1], [50, 1], [50, 1], [45, 1], [50, 1], [45, 1], [43, 1], [47, 1], [48, 1], [45, 1], [50, 1], [50, 1], [43, 2]];
  const NACHT_CH = [[55, 59, 62], 4, [55, 59, 62], 4, [54, 57, 60], 4, [54, 57, 60], 4, [55, 59, 62], 4, [54, 57, 62], 4, [55, 60, 64], 2, [54, 57, 62], 2, [55, 59, 62], 4];
  const chordsOf = (list) => { const out = []; for (let i = 0; i < list.length; i += 2) for (let k = 0; k < list[i + 1]; k++) out.push(...list[i].map((m, j) => [m, j === list[i].length - 1 ? 1 : 0])); return out; };
  // --- evening at home (original): a warm lullaby in F major, 3/4
  const LULL = [[72, 1], [69, 1], [72, 1], [74, 2], [72, 1], [70, 1], [67, 1], [70, 1], [69, 2], [null, 1],
    [69, 1], [72, 1], [77, 1], [76, 1], [74, 1], [72, 1], [74, 1], [70, 1], [67, 1], [65, 3]];
  const LULL_B = [[41, 3], [46, 3], [48, 3], [41, 3], [41, 3], [48, 3], [46, 1.5], [48, 1.5], [41, 3]];
  const PIECES = {
    office: { bpm: 112, beats: 48, voices: [['clar', 0.5, MIN_MEL], ['harpsi', 0.16, alberti(MIN_CH)], ['pizz', 0.5, bassLine(MIN_CH)]],
      second: [['flute', 0.42, up(MIN_MEL, 12)], ['harpsi', 0.16, alberti(MIN_CH)], ['pizz', 0.5, bassLine(MIN_CH)]] },
    room: { bpm: 100, beats: 48, voices: [['harpsi', 0.22, MIN_MEL], ['pizz', 0.38, bassLine(MIN_CH)]], second: [['flute', 0.3, MIN_MEL], ['harpsi', 0.1, alberti(MIN_CH)], ['pizz', 0.38, bassLine(MIN_CH)]] },
    barnacle: { bpm: 96, beats: 48, voices: [['bassoon', 0.7, stacc(up(MIN_MEL, -24))], ['pizz', 0.5, bassLine(MIN_CH)]] },
    title: { bpm: 126, beats: 32, voices: [['fiddle', 0.36, NACHT], ['pizz', 0.5, NACHT_BASS], ['harpsi', 0.1, chordsOf(NACHT_CH).filter(([, s]) => true).map(([m]) => [m, 1 / 3])]],
      second: [['flute', 0.4, up(NACHT, 12)], ['pizz', 0.5, NACHT_BASS], ['harpsi', 0.12, chordsOf(NACHT_CH).map(([m]) => [m, 1 / 3])]] },
    home: { bpm: 72, beats: 24, voices: [['box', 0.32, LULL], ['box', 0.2, LULL_B]] },
  };
  // the title chords: three tones per beat, arpeggiated
  PIECES.title.voices[2][2] = (() => { const out = []; for (let i = 0; i < NACHT_CH.length; i += 2) for (let k = 0; k < NACHT_CH[i + 1]; k++) for (const m of NACHT_CH[i]) out.push([m, 1 / 3]); return out; })();
  PIECES.title.second[2][2] = PIECES.title.voices[2][2];

  let mood = null, want = 'title', loopN = 0;
  function startMusic() {
    if (!ctx || music) return;
    let alive = true, next = t0() + 0.1, tm;
    const play = () => {
      if (!alive) return;
      // only schedule ahead a little, so a change of mood is heard at the next turn of the tune
      if (next - t0() < 0.6) {
        if (want !== mood) { mood = want; loopN = 0; }
        const P = PIECES[mood]; if (!P) { next = t0() + 1; }
        else {
          const beat = 60 / P.bpm, vs = (loopN % 2 && P.second) ? P.second : P.voices;
          if (!muted) for (const [inst, vol, notes] of vs) { let at = next; for (const [m, l] of notes) { if (m !== null) INST[inst](m, at, l * beat * 0.95, vol, musicBus); at += l * beat; } }
          next += P.beats * beat + (mood === 'home' ? 2 : 0); loopN++;
        }
      }
      tm = setTimeout(play, 200);
    };
    play(); music = { stop() { alive = false; clearTimeout(tm); } };
  }
  // switching mood: fade out, and the next round of the tune is the new one
  function setMood(m) {
    if (m === want) return; want = m;
    if (!ctx || !music) return;
    const g = musicBus.gain, t = t0();
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.0001, t + 0.5);
    music.stop(); music = null;
    setTimeout(() => { if (!ctx) return; mood = null; musicBus.gain.cancelScheduledValues(t0()); musicBus.gain.setValueAtTime(0.0001, t0()); musicBus.gain.linearRampToValueAtTime(0.16, t0() + 0.6); startMusic(); }, 550);
  }

  return {
    start() { try { init(); if (ctx.state === 'suspended') ctx.resume(); startMusic(); } catch (e) {} },
    fx(name, ...a) { try { if (ctx && !muted && fx[name]) fx[name](...a); } catch (e) {} },
    ambience(kind) { try { startAmb(kind); } catch (e) {} },
    mood(m) { try { setMood(m); } catch (e) {} },
    shutdown() { try { stopAmb(); if (music) { music.stop(); music = null; } if (ctx) ctx.suspend(); } catch (e) {} },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.8; if (muted) stopAmb(); return muted; },
    get muted() { return muted; },
  };
})();
