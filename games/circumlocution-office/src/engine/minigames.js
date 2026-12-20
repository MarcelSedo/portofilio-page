/* eslint-disable */
/* Minigames. Each draws into #modal and calls done(ok, quality 0..2).
   The office clock keeps running while you play. */
export function makeMG(root, CO, SND) {
  const $ = (s) => root.querySelector(s);
  let timers = [], active = null, cur = null;
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function clear() { timers.forEach(clearInterval); timers = []; }
  function open(html) { const m = $('#modal'); m.innerHTML = `<div class="card mg">${html}</div>`; m.hidden = false; return m.firstChild; }
  function finish(ok, q) { if (!active) return; const cb = active; active = null; clear(); $('#modal').hidden = true; cb(ok, q); }
  function timer(card, secs, onEnd) {
    const bar = card.querySelector('.timer i'); const t0 = performance.now();
    const id = setInterval(() => { const left = secs - (performance.now() - t0) / 1000; if (bar) bar.style.width = Math.max(0, left / secs * 100) + '%'; if (left <= 0) { clearInterval(id); onEnd(); } }, 100);
    timers.push(id);
  }
  const quit = '<div class="row"><button class="btn" data-quit>Give up</button></div>';
  // the rules stay on top of every game; the first time, Mr Tuttle explains it himself
  const seen = {};
  const rulesBar = (type, rules, tut) => `<div class="mg-rules">${rules}</div>` + (!seen[type] && tut ? `<div class="mg-tutwrap"><div class="mg-tut"><b>Mr Tuttle</b><span>${tut}</span><button class="btn" data-tutok>Understood <kbd>Enter</kbd></button></div></div>` : '');
  function afterTut(card, fn) { const b = card.querySelector('[data-tutok]'); if (b) b.addEventListener('click', fn, { once: true }); else fn(); }
  function bindTut(card, type) { seen[type] = 1; const b = card.querySelector('[data-tutok]'); if (b) { b.onclick = () => b.closest('.mg-tutwrap').remove(); setTimeout(() => b.focus({ preventScroll: true }), 50); } }
  // a message inside the game itself, never behind it
  function note(card, html, kind = '') { const n = card.querySelector('.mg-note'); if (!n) return; n.innerHTML = html; n.className = 'mg-note on ' + kind; clearTimeout(note.h); note.h = setTimeout(() => { n.className = 'mg-note'; }, 3200); }
  function bindQuit(card) { const b = card.querySelector('[data-quit]'); if (b) b.onclick = () => finish(false, 0); }

  // ------------------------------------------------ correct a petition: paste the right slip over the wrong word
  function petition(key, cb) {
    const P = CO.PETITIONS[key];
    const errs = P.text.filter(x => Array.isArray(x));
    const slips = shuffle(errs.map(e => e[1]).concat(P.decoys));
    let fixed = 0, blots = 0, held = null, aimed = null;
    const words = P.text.map((x, i) => Array.isArray(x) ? `<span class="pw err" data-i="${i}" tabindex="0" role="button">${x[0]}</span>` : x.split(/(\s+)/).map((w, j) => /\S/.test(w) ? `<span class="pw" data-i="${i}" data-w="${j}" tabindex="0" role="button">${w}</span>` : w).join('')).join('');
    const card = open(`<h2>Correct the petition</h2>
      ${rulesBar('petition', `Find the <b>${errs.length} mistakes</b>: where the petition differs from what ${P.who} told you, or breaks the Manual. <b>Drag</b> the right slip onto the wrong word (or click the slip, then the word). <b>Three blots</b> and it must be copied out again.`,
        `Look: he said he lives in Bleeding <b>Heart</b> Yard, and the petition says <b>Hart</b>. So I take the slip <b>Heart</b> and drag it onto “Hart”. One letter, one year.<br>Some mistakes are not in what he said but in <b>the Manual</b>, on the left: a date with no comma, a signature in pencil. And mind the slips that look right; they are there to tempt you.`)}
      <div class="timer"><i style="width:100%"></i></div>
      <div class="pet"><div class="pet-side"><span class="lbl2">What ${P.who} told you</span><div class="facts">${P.facts.map(f => `<p>“${f}”</p>`).join('')}</div>
        <span class="lbl2">The Manual says</span><div class="mrules">${P.rules.map(([p, t]) => `<p><b>${p}</b> ${t}</p>`).join('')}</div></div>
        <div class="pet-doc"><div class="letter">${words}</div><div class="blots">${[0, 1, 2].map(() => '<i></i>').join('')}<span>blots</span><span class="pfix">0 of ${errs.length} corrected</span></div><div class="mg-note on" role="status">Drag a slip from the right onto a word in the letter.</div></div>
        <div class="pet-slips"><span class="lbl2">Slips</span>${slips.map((w, i) => `<button class="slip" data-s="${i}">${w}</button>`).join('')}</div></div>
      ${quit}`);
    bindQuit(card); bindTut(card, 'petition');
    const letter = card.querySelector('.letter');
    const say = (html, kind = '') => { const n = card.querySelector('.mg-note'); n.innerHTML = html; n.className = 'mg-note on ' + kind; };
    const lift = (b) => { card.querySelectorAll('.slip.up').forEach(x => x.classList.remove('up')); held = b; if (b) b.classList.add('up'); letter.classList.toggle('aim', !!b); };
    const blot = (w, why) => {
      blots++; w.classList.add('blotted'); setTimeout(() => w.classList.remove('blotted'), 900);
      card.querySelectorAll('.blots i')[blots - 1].classList.add('on'); say(why, 'bad'); try { SND.fx('alert'); } catch (e) {}
      if (blots >= 3) { say('Three blots. The petition must be copied out again, from the beginning.', 'bad'); setTimeout(() => finish(false, 0), 1800); }
    };
    // put slip b on word w
    const apply = (b, w) => {
      const piece = P.text[+w.dataset.i], slip = b.textContent;
      card.querySelectorAll('.pw.sel').forEach(x => x.classList.remove('sel')); aimed = null;
      if (w.classList.contains('done')) { lift(null); return say('That one is already corrected.'); }
      if (w.classList.contains('err') && slip === piece[1]) {
        w.textContent = slip; w.classList.add('done'); b.disabled = true; lift(null); fixed++;
        card.querySelector('.pfix').textContent = `${fixed} of ${errs.length} corrected`;
        say('<b>Right.</b> ' + piece[2], 'good'); try { SND.fx('stamp'); } catch (e) {}
        if (fixed === errs.length) { letter.classList.add('fair'); say('<b>A fair petition.</b> Mr Tuttle nods, which for him is applause.', 'good'); setTimeout(() => finish(true, blots === 0 ? 2 : 1), 1600); }
      } else if (w.classList.contains('err')) { lift(null); blot(w, `<b>Right place, wrong slip.</b> “${slip}” is not what is wanted here. Look again at what was said, and at the Manual.`); }
      else { lift(null); blot(w, `<b>“${w.textContent}” was right.</b> Now there is ink on it.`); }
    };
    // clicking: slip then word, or word then slip
    card.querySelectorAll('.slip').forEach(b => b.onclick = (e) => {
      if (b.disabled || b._dragged) { b._dragged = false; return; }
      if (aimed) return apply(b, aimed);
      if (held === b) { lift(null); return say('Put back. Take a slip, then click a word.'); }
      lift(b); say(`Holding “${b.textContent}”. Now click the word it should replace.`); try { SND.fx('page'); } catch (e2) {}
    });
    card.querySelectorAll('.pw').forEach(w => {
      const hit = () => {
        if (held) return apply(held, w);
        card.querySelectorAll('.pw.sel').forEach(x => x.classList.remove('sel'));
        if (w.classList.contains('done')) return say('That one is already corrected.');
        aimed = w; w.classList.add('sel'); say(`“${w.textContent}” marked. Now click the slip that should replace it.`);
      };
      w.onclick = hit; w.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); hit(); } };
    });
    // dragging a slip with the mouse or a finger
    card.querySelectorAll('.slip').forEach(b => b.onpointerdown = (e) => {
      if (b.disabled || e.button > 0) return;
      const sx = e.clientX, sy = e.clientY; let ghost = null, over = null;
      const move = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        if (!ghost) { ghost = b.cloneNode(true); ghost.className = 'slip ghost'; root.appendChild(ghost); lift(b); }
        ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
        ghost.style.display = 'none'; const el = document.elementFromPoint(ev.clientX, ev.clientY); ghost.style.display = '';
        const w = el && el.closest && el.closest('.letter .pw'); if (over && over !== w) over.classList.remove('over'); over = w; if (w) w.classList.add('over');
      };
      const up = () => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        if (!ghost) return; ghost.remove(); b._dragged = true; setTimeout(() => { b._dragged = false; }, 50);
        if (over) { over.classList.remove('over'); apply(b, over); } else { lift(null); say('Drop it on a word in the letter.'); }
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    afterTut(card, () => timer(card, 180, () => finish(false, 0)));
  }

  // ------------------------------------------------ archive: the letter is the bay, the first figure the shelf, the last the place on it
  function archive(code, cb) {
    const BAYS = [['A', 'E'], ['F', 'J'], ['K', 'O'], ['P', 'T'], ['U', 'Z']];
    const [L, num] = code.split('-'); const n = +num;
    const tb = BAYS.findIndex(([a, z]) => L >= a && L <= z), ts = Math.min(4, Math.floor(n / 10)), tx = Math.floor((n % 10) / 2);
    const empty = code === 'J-00';
    let bx = 0, sh = 0, bay = 2, peeks = 0;
    const label = (b, s, x) => { const lt = String.fromCharCode(BAYS[b][0].charCodeAt(0) + ((x + s) % 5)); return b === tb && s === ts && x === tx ? code : `${lt}-${String(s * 10 + x * 2 + ((b + x) % 2)).padStart(2, '0')}`; };
    const card = open(`<h2>The Archive</h2>
      ${rulesBar('archive', `Find box <span class="target">${code}</span>${empty ? ' (Jo’s parish, if he has one)' : ''}. <b>Letter</b> = which bay. <b>First figure</b> = which shelf, from the floor up. <b>Last figure</b> = how far along. ← → ↑ ↓ move the ladder, <b>Space</b> opens a box. Every box you open costs dust and time.`,
        `The boxes are not labelled outside; that would make it too easy for the public. But there is a system. <b>P-17</b>: P is in the bay marked P–T. 1 means the second shelf from the floor (the floor shelf is 0). 7 means near the end of the shelf. So: bay P–T, second shelf, fourth box. Open only that one, and you need not sneeze.`)}
      <div class="timer"><i style="width:100%"></i></div>
      <div class="arch">${BAYS.map(([a, z], b) => `<div class="bay"><div class="baysign">${a} – ${z}</div>${[4, 3, 2, 1, 0].map(s => `<div class="shelf"><span class="sn">${s}·</span>${[0, 1, 2, 3, 4].map(x => `<button class="box" data-b="${b}" data-s="${s}" data-x="${x}" aria-label="Bay ${a} to ${z}, shelf ${s}, box ${x + 1}"></button>`).join('')}</div>`).join('')}</div>`).join('')}</div>
      <p class="mono" id="arN">Boxes opened: 0 · dust: none</p><div class="mg-note" role="status"></div>${quit}`);
    bindQuit(card); bindTut(card, 'archive');
    const at = () => card.querySelector(`.box[data-b="${bay}"][data-s="${sh}"][data-x="${bx}"]`);
    const show = () => { card.querySelectorAll('.box.cur').forEach(b => b.classList.remove('cur')); const b = at(); if (b) { b.classList.add('cur'); b.focus({ preventScroll: true }); } };
    const open_ = (b) => {
      if (b.classList.contains('seen')) return;
      peeks++; const B = +b.dataset.b, S_ = +b.dataset.s, X = +b.dataset.x; const lab = label(B, S_, X);
      b.classList.add('seen'); b.textContent = lab;
      card.querySelector('#arN').textContent = `Boxes opened: ${peeks} · dust: ${'▒'.repeat(Math.min(8, peeks - 1)) || 'none'}`;
      if (lab === code) {
        b.classList.add('ok'); card.querySelectorAll('.box').forEach(x => x.disabled = true); try { SND.fx('good'); } catch (e) {}
        note(card, empty ? '<b>The box is empty.</b> No parish has ever claimed Jo. You write out a Certificate of No Record.' : peeks === 1 ? 'First time! Mr Tuttle would be proud. He would not say so.' : `Found, after ${peeks} boxes.`, 'good');
        setTimeout(() => finish(true, peeks <= 2 ? 2 : 1), empty ? 2000 : 1100);
      } else {
        b.classList.add('no');
        const hint = B !== tb ? `Wrong bay: ${code[0]} is in bay ${BAYS[tb][0]} – ${BAYS[tb][1]}.` : S_ !== ts ? `Right bay, wrong shelf: the first figure is ${Math.floor(n / 10)}.` : `Right shelf. ${lab} — further ${lab.slice(2) < num ? 'right' : 'left'}.`;
        note(card, hint); if (peeks >= 9) { note(card, 'You sneeze. Something falls on Mr Barnacle’s hat, far below.', 'bad'); setTimeout(() => finish(false, 0), 1400); }
      }
    };
    card.querySelectorAll('.box').forEach(b => b.onclick = () => { bay = +b.dataset.b; sh = +b.dataset.s; bx = +b.dataset.x; show(); open_(b); });
    archive.key = (k) => {
      if (k === 'ArrowLeft') { if (bx > 0) bx--; else if (bay > 0) { bay--; bx = 4; } show(); return true; }
      if (k === 'ArrowRight') { if (bx < 4) bx++; else if (bay < 4) { bay++; bx = 0; } show(); return true; }
      if (k === 'ArrowUp') { sh = Math.min(4, sh + 1); show(); return true; }
      if (k === 'ArrowDown') { sh = Math.max(0, sh - 1); show(); return true; }
      if (k === ' ' || k === 'Enter') { const b = at(); if (b && !b.disabled) open_(b); return true; }
      return false;
    };
    afterTut(card, () => timer(card, 60, () => finish(false, 0))); show();
  }

  // ------------------------------------------------ copying: type the line
  function copy(key, cb) {
    const line = CO.COPIES[key];
    const card = open(`<h2>Fair copy</h2><p>Copy the line exactly. Capitals and stops count.</p><p class="target">${line}</p>
      <div class="timer"><i style="width:100%"></i></div><input class="copy" autocomplete="off" spellcheck="false" aria-label="Your copy"><p class="mono" id="cpS"></p>${quit}`);
    bindQuit(card); const inp = card.querySelector('input'); inp.focus();
    timer(card, 60, () => finish(false, 0));
    inp.addEventListener('keydown', e => e.stopPropagation());
    inp.oninput = () => {
      const v = inp.value; let ok = 0; while (ok < v.length && v[ok] === line[ok]) ok++;
      card.querySelector('#cpS').textContent = ok < v.length ? 'A BLOT AT CHARACTER ' + (ok + 1) : `${v.length} / ${line.length}`;
      inp.style.background = ok < v.length ? '#f7d9d2' : '#fffaf0';
      if (v === line) finish(true, 2);
    };
  }

  // ------------------------------------------------ click things in the right order (cards, drawings)
  function order(title, intro, items, sortKey, label) {
    const want = items.slice().sort((a, b) => sortKey(a) < sortKey(b) ? -1 : 1);
    const card = open(`<h2>${title}</h2><p>${intro}</p><div class="timer"><i style="width:100%"></i></div>
      <div class="grid" style="grid-template-columns:repeat(3,1fr)">${shuffle(items).map(it => `<button class="chip" data-k="${label(it)}">${label(it)}</button>`).join('')}</div>${quit}`);
    bindQuit(card); let n = 0, slips = 0;
    timer(card, 35, () => finish(false, 0));
    card.querySelectorAll('.chip').forEach(b => b.onclick = () => {
      if (b.dataset.k === label(want[n])) { b.classList.add('ok'); b.disabled = true; b.textContent = (n + 1) + '. ' + b.textContent; n++; if (n === want.length) setTimeout(() => finish(true, slips ? 1 : 2), 400); }
      else { slips++; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 300); if (slips > 2) finish(false, 0); }
    });
  }
  const SURN = ['Barnacle', 'Casby', 'Clennam', 'Flintwinch', 'Gowan', 'Meagles', 'Merdle', 'Pancks', 'Plornish', 'Rugg', 'Sparkler', 'Tattycoram', 'Chivery', 'Finching', 'Rigaud'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const drawings = () => { const it = []; const seen = new Set(); while (it.length < 6) { const y = 1830 + rnd(25), m = rnd(12), d = 1 + rnd(28); const k = y * 400 + m * 31 + d; if (seen.has(k)) continue; seen.add(k); it.push({ k, s: `${d} ${MON[m]} ${y}` }); }
    return order('Mr Wobbler’s drawings', 'Put the patent drawings in date order, oldest first. Mind the crumbs.', it, x => x.k, x => x.s); };

  // ------------------------------------------------ Miss Quill's card index: file each card in the right drawer, as the rules keep changing
  function cards() {
    const DR = [['A', 'D'], ['E', 'K'], ['L', 'P'], ['Q', 'S'], ['T', 'Z']];
    const people = shuffle(['Casby, Christopher', 'Clennam, Arthur', 'Flintwinch, Jeremiah', 'Gowan, Henry', 'Meagles, Mr', 'Merdle, Mr', 'Pancks, Mr', 'Plornish, Thomas', 'Rugg, Mr', 'Sparkler, Edmund', 'Chivery, John', 'Finching, Flora', 'Rigaud, Monsieur', 'Wade, Miss', 'Nandy, John', 'Pell, Arthur', 'Tickit, Mrs', 'Lagnier, M.', 'Dorrit, Fanny', 'Bangham, Mrs']);
    const barn = ['Barnacle, Tite', 'Barnacle, Clarence', 'Barnacle, Ferdinand'];
    // twelve cards; after the fourth, the first circular; after the eighth, the second
    const deck = people.slice(0, 9).map(n => ({ n })); deck.splice(5, 0, { n: barn[0] }); deck.splice(7, 0, { n: 'Merdle’s Bank', red: true }); deck.splice(10, 0, { n: barn[1] }); deck.splice(11, 0, { n: people[10], red: true });
    const circ = [null, '<b>Circular No. 1, by order:</b> all Barnacles are filed under <b>T</b>, for <i>Tite</i>, out of respect.', '<b>Circular No. 2, by order:</b> any card written in <b style="color:#a8392f">red ink</b> is <b>Not To Be Filed</b>: into the waste-paper basket with it.'];
    let i = 0, ok = 0, bad = 0, streak = 0, best = 0, rule = 0, cardTimer = null;
    const want = (c) => { if (rule >= 2 && c.red) return 5; if (rule >= 1 && c.n.startsWith('Barnacle')) return 4; const L = c.n[0].toUpperCase(); return DR.findIndex(([a, z]) => L >= a && L <= z); };
    const card = open(`<h2>Miss Quill’s card index</h2>
      ${rulesBar('cards', `File each card in its drawer <b>by surname</b> (1–5, or click). <b>Watch for circulars</b>: the rules change while you work. Three mistakes and Miss Quill takes over.`,
        `Each card has a surname first: <b>Pell, Arthur</b> goes under P, drawer 3, L–P. Easy. Then a circular comes round, as they do, and the rules change in the middle. Read it, believe it, and file accordingly. Do not argue with a circular; I tried, in 1803.`)}
      <div class="ci-circ" aria-live="polite">Rule: by surname, A to Z.</div>
      <div class="ci"><div class="ci-tray"><div class="icard big" id="ciCard"></div><div class="ci-time"><i></i></div></div>
        <div class="ci-drawers">${DR.map(([a, z], k) => `<button class="ci-d" data-d="${k}"><kbd>${k + 1}</kbd><span>${a} – ${z}</span></button>`).join('')}<button class="ci-d bin" data-d="5"><kbd>6</kbd><span>Waste</span></button></div></div>
      <p class="mono" id="ciN"></p><div class="mg-note" role="status"></div>${quit}`);
    bindQuit(card); bindTut(card, 'cards');
    const status = () => { card.querySelector('#ciN').textContent = `CARD ${Math.min(i + 1, deck.length)} OF ${deck.length} · MISTAKES ${bad}/3 · RUN OF ${streak}${best > 2 ? ' · BEST ' + best : ''}`; };
    const next = () => {
      clearTimeout(cardTimer);
      if (i >= deck.length) { card.querySelector('#ciCard').innerHTML = '<b>Done.</b>'; note(card, bad ? 'Filed. Miss Quill rearranges two of them without a word.' : 'Every card in its place. Miss Quill almost smiles.', 'good'); return setTimeout(() => finish(true, bad === 0 ? 2 : 1), 1300); }
      if (i === 4 || i === 8) { rule++; const c = card.querySelector('.ci-circ'); c.innerHTML = circ[rule]; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); try { SND.fx('page'); } catch (e) {} }
      const c = deck[i]; const el = card.querySelector('#ciCard');
      el.className = 'icard big' + (c.red ? ' red' : ''); el.innerHTML = `<span class="tab">${c.n[0]}</span><b>${c.n}</b><i></i><i></i>`;
      el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
      const secs = Math.max(3.2, 7 - i * 0.3), bar = card.querySelector('.ci-time i');
      bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth; bar.style.transition = `width ${secs}s linear`; bar.style.width = '0%';
      cardTimer = setTimeout(() => drop(-1), secs * 1000); timers.push(cardTimer);
      status();
    };
    const drop = (d) => {
      if (i >= deck.length || bad >= 3) return;
      const c = deck[i], w = want(c);
      if (d === w) { ok++; streak++; best = Math.max(best, streak); try { SND.fx('page'); } catch (e) {} if (streak && streak % 4 === 0) note(card, `A run of ${streak}! Miss Quill’s left eyebrow rises a sixteenth of an inch.`, 'good'); }
      else { bad++; streak = 0; note(card, d < 0 ? 'Too slow. Miss Quill takes the card out of your hand.' : `Not there. ${c.n} belongs in ${w === 5 ? 'the waste-paper basket (red ink)' : `drawer ${w + 1}, ${DR[w][0]} – ${DR[w][1]}`}${w === 4 && c.n.startsWith('Barnacle') ? ', by the circular' : ''}.`, 'bad');
        if (bad >= 3) { clearTimeout(cardTimer); status(); return setTimeout(() => finish(false, 0), 1500); } }
      i++; next();
    };
    card.querySelectorAll('.ci-d').forEach(b => b.onclick = () => drop(+b.dataset.d));
    cards.key = (k) => { if (/^[1-6]$/.test(k)) { drop(+k - 1); return true; } return false; };
    afterTut(card, next);
  }

  // ------------------------------------------------ coins: make up the sum exactly
  function coins() {
    const target = 13 + rnd(60); const fmt = (d) => (Math.floor(d / 12) ? Math.floor(d / 12) + 's ' : '') + (d % 12 ? d % 12 + 'd' : '').trim() || '0d';
    let sum = 0;
    const card = open(`<h2>Mr Sprodgkin’s till</h2><p>Make up exactly <span class="target">${fmt(target)}</span> for him. Twelve pence to the shilling.</p>
      <div class="timer"><i style="width:100%"></i></div><div class="row">${[[12, '1 shilling'], [6, 'sixpence'], [3, 'threepence'], [1, 'penny']].map(([v, n]) => `<button class="chip" data-v="${v}">${n}</button>`).join('')}<button class="chip" data-v="0">Start again</button></div>
      <p class="target" id="cS" style="margin-top:12px">0d</p>${quit}`);
    bindQuit(card); let resets = 0; timer(card, 30, () => finish(false, 0));
    card.querySelectorAll('.chip').forEach(b => b.onclick = () => {
      const v = +b.dataset.v; if (!v) { sum = 0; resets++; } else sum += v;
      if (sum > target) { sum = 0; resets++; card.querySelector('#cS').textContent = 'Too much! Again.'; return; }
      card.querySelector('#cS').textContent = fmt(sum);
      if (sum === target) setTimeout(() => finish(true, resets ? 1 : 2), 400);
    });
  }

  // ------------------------------------------------ letters: pigeonholes
  function letters() {
    const names = shuffle(['Mr Tite', 'Mrs Clennam', 'Mr Merdle', 'Miss Wade', 'Mr Pancks', 'Mr Rugg', 'Mr Gowan', 'Mrs General', 'Mr Casby', 'Mr Sparkler', 'Mr Baptist', 'Mr Doyce']).slice(0, 8);
    const holes = [['A–F', 'ABCDEF'], ['G–L', 'GHIJKL'], ['M–R', 'MNOPQR'], ['S–Z', 'STUVWXYZ']];
    let i = 0, slips = 0;
    const surname = (n) => n.split(' ').pop();
    const card = open(`<h2>The afternoon post</h2><p>Sort each letter into its pigeonhole by surname.</p><div class="timer"><i style="width:100%"></i></div>
      <p class="target" id="lN"></p><div class="row">${holes.map((h, k) => `<button class="chip" data-h="${k}" style="min-width:110px">${h[0]}</button>`).join('')}</div><p class="mono" id="lC"></p>${quit}`);
    bindQuit(card); timer(card, 30, () => finish(false, 0));
    const show = () => { card.querySelector('#lN').textContent = '✉  ' + names[i]; card.querySelector('#lC').textContent = `${i} / ${names.length} SORTED`; };
    show();
    card.querySelectorAll('.chip').forEach(b => b.onclick = () => {
      if (holes[+b.dataset.h][1].includes(surname(names[i])[0])) { i++; if (i === names.length) return finish(true, slips ? 1 : 2); show(); }
      else { slips++; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 300); if (slips > 2) finish(false, 0); }
    });
  }

  // ------------------------------------------------ tea
  function tea(data) {
    const { who, known } = data; const P = CO.PEOPLE[who];
    const opts = { strength: ['weak', 'strong'], add: ['milk', 'lemon'], sugar: ['none', 'one', 'two'] };
    const pick = { strength: null, add: null, sugar: null };
    const hint = known ? `<p class="facts">Mr Snagsby told you: ${P.name} takes it ${P.tea.strength}, with ${P.tea.add}, ${P.tea.sugar === 'none' ? 'no sugar' : P.tea.sugar + ' sugar' + (P.tea.sugar === 'two' ? 's' : '')}.</p>` : '<p class="facts">You do not know how they take it. A guess, then.</p>';
    const card = open(`<h2>Tea for ${P.name}</h2>${hint}${Object.entries(opts).map(([k, v]) => `<div class="opt"><span>${k}</span>${v.map(x => `<button data-k="${k}" data-v="${x}">${x}</button>`).join('')}</div>`).join('')}
      <div class="row"><button class="btn" id="tPour">Pour</button><button class="btn" data-quit>Never mind</button></div>`);
    bindQuit(card);
    card.querySelectorAll('.opt button').forEach(b => b.onclick = () => { pick[b.dataset.k] = b.dataset.v; card.querySelectorAll(`.opt button[data-k="${b.dataset.k}"]`).forEach(x => x.classList.toggle('on', x === b)); });
    card.querySelector('#tPour').onclick = () => { if (Object.values(pick).some(v => !v)) return; const right = Object.keys(pick).filter(k => pick[k] === P.tea[k]).length; finish(true, right === 3 ? 2 : right === 2 ? 1 : 0); };
  }


  // ------------------------------------------------ the moment of sealing: press the stamp, then the wax
  function seal(label) {
    const card = open(`<h2>${label}</h2><p class="mono">PRESS THE STAMP INTO THE BOX · CLICK OR SPACE</p>
      <div class="sealpaper"><div class="sp-lines"></div><div class="sp-box" id="spBox">OFFICIAL</div><div class="sp-stamp" id="spStamp"></div><div class="sp-mark" id="spMark"></div></div>`);
    const paper = card.querySelector('.sealpaper'), st = card.querySelector('#spStamp'), box = card.querySelector('#spBox'), mark = card.querySelector('#spMark');
    let x = 60, dir = 1, done = false;
    const id = setInterval(() => { if (done) return; x += dir * 6; if (x > 330 || x < 20) dir = -dir; st.style.left = x + 'px'; }, 16); timers.push(id);
    const press = () => {
      if (done) return; done = true;
      const bx = box.offsetLeft, good = Math.abs((x + 45) - (bx + 60)) < 40;
      st.classList.add('down'); box.textContent = ''; try { SND.fx('stamp'); } catch (e) {}
      setTimeout(() => { mark.style.left = x + 'px'; mark.className = 'sp-mark on' + (good ? '' : ' skew'); st.classList.remove('down'); st.style.top = '-120px';
        try { SND.fx(good ? 'good' : 'page'); } catch (e) {} }, 160);
      setTimeout(() => finish(true, good ? 2 : 1), 1100);
    };
    paper.onclick = press; seal.key = press;
  }
  return {
    run(type, data, cb) { clear(); active = cb; cur = type; try { SND.fx('page'); } catch (e) {}
      ({ petition: () => petition(data), archive: () => archive(data), copy: () => copy(data), cards, drawings, coins, letters, tea: () => tea(data), seal: () => seal(data) })[type]();
    },
    key(k) {
      if (!active) return false;
      if (cur === 'seal' && k === ' ' && seal.key) { seal.key(); return true; }
      if (cur === 'cards' && cards.key) return cards.key(k);
      if (cur === 'archive' && archive.key) return archive.key(k);
      if (k === 'Escape') { finish(false, 0); return true; }
      return false;
    },
    abort() { if (active) finish(false, 0); },
    get active() { return !!active; },
    seen,
  };
}
