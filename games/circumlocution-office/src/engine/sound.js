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

  // ------------------------------------------------ music: a slow, slightly sad waltz on a music box
  // an original melody in A minor (scale steps; null = rest), three beats to a bar
  const MEL = [
    [0, 2], [2, 1], [4, 3], [3, 2], [2, 1], [1, 3], [2, 2], [4, 1], [7, 3], [6, 2], [4, 1], [5, 3],
    [4, 2], [2, 1], [0, 3], [1, 2], [2, 1], [-1, 3], [0, 2], [null, 1], [-3, 3], [null, 3],
    [4, 2], [5, 1], [7, 3], [8, 2], [7, 1], [6, 3], [4, 2], [2, 1], [3, 3], [2, 2], [1, 1], [2, 3],
    [0, 2], [2, 1], [4, 2], [3, 1], [2, 2], [1, 1], [0, 3], [null, 3]];
  const BASS = [0, 0, -3, -3, -2, -2, -4, -4, 0, 0, -3, -3, -5, -5, -4, -4];
  const SCALE = [0, 2, 3, 5, 7, 8, 10];
  const hz = (deg, base = 220) => { const o = Math.floor(deg / 7), s = ((deg % 7) + 7) % 7; return base * Math.pow(2, (SCALE[s] + 12 * o) / 12); };
  function box(f, at, dur, vol) {
    const t = t0() + at;
    for (const [mul, v] of [[1, 1], [2, 0.35], [3.01, 0.12]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * mul;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  function startMusic() {
    if (!ctx || music) return;
    const beat = 0.62; let alive = true, tm;
    const play = () => {
      if (!alive) return; let at = 0.05;
      if (!muted) {
        for (const [d, len] of MEL) { if (d !== null) box(hz(d, 440), at, len * beat * 1.6, 0.22); at += len * beat; }
        let b = 0.05; for (let i = 0; i < BASS.length; i++) { box(hz(BASS[i], 110), b, beat * 2.6, 0.16); box(hz(BASS[i] + 4, 220), b + beat, beat, 0.06); box(hz(BASS[i] + 2, 220), b + 2 * beat, beat, 0.06); b += 3 * beat; }
      } else at = MEL.reduce((s, m) => s + m[1], 0) * beat + 0.05;
      tm = setTimeout(play, (at + 4) * 1000);   // a pause, then again
    };
    play(); music = { stop() { alive = false; clearTimeout(tm); } };
  }

  return {
    start() { try { init(); if (ctx.state === 'suspended') ctx.resume(); startMusic(); } catch (e) {} },
    fx(name, ...a) { try { if (ctx && !muted && fx[name]) fx[name](...a); } catch (e) {} },
    ambience(kind) { try { startAmb(kind); } catch (e) {} },
    shutdown() { try { stopAmb(); if (music) { music.stop(); music = null; } if (ctx) ctx.suspend(); } catch (e) {} },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.8; if (muted) stopAmb(); return muted; },
    get muted() { return muted; },
  };
})();
