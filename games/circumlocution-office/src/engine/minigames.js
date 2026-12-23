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
    const L = P.lines; let i = 0, blots = 0, over = false; const done = L.map(() => false); let fixed = 0;
    const card = open(`<h2>Correct the petition</h2>
      ${rulesBar('petition', `<b>Click a line of the petition</b> and check it against <b>what ${P.who} told you</b> and <b>the Manual</b> (on the left). Leave it if it is right, or choose the correction. <b>Three blots</b> and it must be copied out again. Keys: ↑ ↓ choose a line, 1 2 3 answer.`,
        `Officially, a clerk never compares a petition with what the petitioner said. It leads to petitions being granted, and we cannot have that.<br><i>(He lowers his voice.)</i> So you will certainly <b>not</b> click on a line of it, <b>not</b> look at Mr Doyce’s own words on the left, and certainly <b>not</b> correct “Hart” to “Heart”. I shall be looking out of the window.`)}
      <div class="timer"><i style="width:100%"></i></div>
      <div class="pet2"><div class="pet-side"><span class="lbl2">What ${P.who} told you</span><div class="facts">${P.facts.map(f => `<p>“${f}”</p>`).join('')}</div>
        <span class="lbl2">The Manual says</span><div class="mrules">${P.rules.map(([p, t]) => `<p><b>${p}</b> ${t}</p>`).join('')}</div></div>
        <div class="pet-main"><div class="letter mini" role="list">${L.map(([lab, says], k) => `<div class="pline" data-l="${k}" role="listitem"><button class="pl" data-l="${k}"><span class="lb">${lab}:</span> <span class="lv">${says}</span><span class="pst"></span></button><div class="pchoices"></div></div>`).join('')}</div>
          <div class="blots">${[0, 1, 2].map(() => '<i></i>').join('')}<span>blots</span><span class="pfix">0 of ${L.length} lines checked</span></div>
          <div class="mg-note" role="status"></div></div></div>${quit}`);
    bindQuit(card); bindTut(card, 'petition');
    const say = (html, kind = '') => { const n = card.querySelector('.mg-note'); n.innerHTML = html; n.className = 'mg-note on ' + kind; };
    const row = (k) => card.querySelector(`.pline[data-l="${k}"]`);
    const show = (k, focus = true) => {
      if (over) return; i = k;
      card.querySelectorAll('.pline').forEach((p, j) => { p.classList.toggle('cur', j === k); p.querySelector('.pchoices').innerHTML = ''; });
      if (done[k]) return;
      const [, says, right, decoys] = L[k];
      const opts = shuffle([right].concat(decoys).filter(o => o !== says));
      const all = [[says, 'Leave it']].concat(opts.map(o => [o, 'Correct to']));
      const box = row(k).querySelector('.pchoices');
      box.innerHTML = all.map(([o, how], n) => `<button class="pch" data-o="${o.replace(/"/g, '&quot;')}"><kbd>${n + 1}</kbd><small>${how}</small><span>${o}</span></button>`).join('');
      box.querySelectorAll('.pch').forEach(b => b.onclick = (e) => { e.stopPropagation(); choose(k, b.dataset.o, b); });
      if (focus) { const f = box.querySelector('.pch'); if (f) f.focus({ preventScroll: true }); }
    };
    const nextOpen = (from) => { for (let s = 1; s <= L.length; s++) { const k = (from + s) % L.length; if (!done[k]) return k; } return -1; };
    const choose = (k, o, b) => {
      const [, says, right, , why] = L[k];
      row(k).querySelectorAll('.pch').forEach(x => x.disabled = true);
      done[k] = true; const lv = row(k).querySelector('.lv'), st = row(k).querySelector('.pst');
      if (o === right) {
        b.classList.add('ok'); st.textContent = '✓';
        if (o !== says) { fixed++; lv.innerHTML = `<s>${says}</s> ${right}`; }
        say(`<b>Right.</b> ${why}`, 'good'); try { SND.fx(o !== says ? 'stamp' : 'page'); } catch (e) {}
      } else {
        b.classList.add('no'); st.textContent = '✗'; blots++; card.querySelectorAll('.blots i')[blots - 1].classList.add('on'); try { SND.fx('alert'); } catch (e) {}
        say(`<b>A blot.</b> ${o === says ? 'That line was wrong, and you let it stand.' : `“${o}” is not right either.`} ${why}`, 'bad');
        lv.innerHTML = right === says ? says : `<s>${says}</s> ${right}`;
      }
      row(k).classList.add(o === right ? 'ok' : 'no');
      card.querySelector('.pfix').textContent = `${done.filter(Boolean).length} of ${L.length} lines checked`;
      if (blots >= 3) { over = true; say('Three blots. The petition must be copied out again, from the beginning.', 'bad'); return setTimeout(() => finish(false, 0), 1800); }
      const n = nextOpen(k);
      if (n < 0) { over = true; card.querySelector('.letter').classList.add('fair'); say('<b>A fair petition.</b> Mr Tuttle looks out of the window, very hard.', 'good'); return setTimeout(() => finish(true, blots === 0 ? 2 : 1), 1600); }
      setTimeout(() => show(n), o === right ? 700 : 1500);
    };
    card.querySelectorAll('.pl').forEach(b => b.onclick = () => show(+b.dataset.l));
    petition.key = (k) => {
      if (k === 'ArrowDown' || k === 'ArrowUp') { const d = k === 'ArrowDown' ? 1 : -1; show((i + d + L.length) % L.length); return true; }
      const b = row(i) && row(i).querySelectorAll('.pch')[+k - 1]; if (b && !b.disabled) { b.click(); return true; } return false; };
    afterTut(card, () => { timer(card, 150, () => finish(false, 0)); show(0); });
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
        `Officially, nobody finds anything in the Archive; that is what it is for. <i>(He looks the other way.)</i> But if a clerk <i>did</i> want <b>P-17</b>: P is in the bay marked P–T. The first figure, 1, is the second shelf from the floor (the floor shelf is 0). The last, 7, is near the end. He would open only that box, and need not sneeze.`)}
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
        `Officially, a card index should never be in order: disorder keeps the public out. <i>(Quietly)</i> Surname first: <b>Pell, Arthur</b> goes under P, drawer 3, L–P. And when a circular comes round, the rules change on the spot. Believe the circular. I argued with one in 1803.`)}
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
  // ------------------------------------------------ the till: give the right change, in pounds, shillings and pence
  const COINS = [[1, 'penny', 'd', '#b87333', 30], [3, 'threepence', '3d', '#c9c3b5', 26], [6, 'sixpence', '6d', '#d9d4c8', 28], [12, 'shilling', '1s', '#d9d4c8', 34], [24, 'florin', '2s', '#e2ddd0', 40], [30, 'half-crown', '2/6', '#e8e3d6', 44]];
  const lsd = (d) => { const L = Math.floor(d / 240), sh = Math.floor((d % 240) / 12), p = d % 12; return [L ? `£${L}` : '', sh ? `${sh}s` : '', p ? `${p}d` : ''].filter(Boolean).join(' ') || '0d'; };
  const coinSVG = ([v, n, lab, col, r]) => `<svg viewBox="-24 -24 48 48" width="${r + 8}" height="${r + 8}" aria-hidden="true"><circle r="22" fill="${col}" stroke="#5a4a3a" stroke-width="2"/><circle r="17" fill="none" stroke="#0003" stroke-width="1.4"/><text y="5" text-anchor="middle" font-size="${lab.length > 2 ? 11 : 13}" font-weight="700" fill="#3a2a1a" font-family="Libre Baskerville">${lab}</text></svg>`;
  const BUYERS = [['Mrs Plornish', 'a licence fee'], ['Mr Doyce', 'a patent stamp'], ['A cab-driver', 'his cab licence'], ['Mr Pancks', 'a copy of a register'], ['A curate', 'a marriage certificate'], ['Mrs Flora Finching', 'a form, and her opinion of it'], ['A sweep', 'a chimney licence']];
  const TENDER = [[240, 'a sovereign'], [120, 'a half-sovereign'], [60, 'two half-crowns'], [30, 'a half-crown'], [24, 'a florin'], [12, 'a shilling']];
  function coins() {
    let round = 0, blots = 0, tray = [], cur = null; const N = 3;
    const card = open(`<h2>Mr Sprodgkin’s till</h2>
      ${rulesBar('coins', 'Each customer pays more than the price. <b>Work out the change</b>, put it on the counter from the till, and press <b>Hand it over</b>. Twelve pence make a shilling, twenty shillings a pound. Two wrong counts and the till is “a farthing out” again.',
        'Officially, the till is never right, and a clerk who makes it right is showing off. <i>(Quietly)</i> Price, money handed over, and the difference. Twelve to the shilling. Mr Sprodgkin cannot do it; he counts on his paws.')}
      <div class="timer"><i style="width:100%"></i></div>
      <div class="till"><div class="cust"></div>
        <div class="counter" aria-label="Your change on the counter"><span class="lbl2">On the counter (click a coin to take it back)</span><div class="tray"></div></div>
        <div class="tdrawer"><span class="lbl2">The till</span><div class="coins">${COINS.map((c, i) => `<button class="coin" data-i="${i}" aria-label="${c[1]}">${coinSVG(c)}<small>${c[1]}</small></button>`).join('')}</div></div>
        <div class="row"><button class="btn" id="tGive">Hand it over <kbd>Enter</kbd></button><span class="blots">${[0, 1].map(() => '<i></i>').join('')}<span>wrong counts</span></span><span class="tprog"></span></div>
        <div class="mg-note" role="status"></div></div>${quit}`);
    bindQuit(card); bindTut(card, 'coins');
    const drawTray = () => { card.querySelector('.tray').innerHTML = tray.map((i, k) => `<button class="coin small" data-k="${k}" aria-label="${COINS[i][1]}">${coinSVG(COINS[i])}</button>`).join('') || '<i class="empty">nothing yet</i>';
      card.querySelectorAll('.tray .coin').forEach(b => b.onclick = () => { tray.splice(+b.dataset.k, 1); drawTray(); }); };
    const next = () => {
      if (round >= N) return setTimeout(() => finish(true, blots ? 1 : 2), 500);
      const [who, what] = BUYERS[rnd(BUYERS.length)];
      const price = 7 + rnd(round === 2 ? 220 : 80); const opts = TENDER.filter(([v]) => v > price); const [paid, how] = opts[opts.length - 1 - rnd(Math.min(2, opts.length))] || TENDER[0];
      cur = { price, paid }; tray = [];
      card.querySelector('.cust').innerHTML = `<p><b>${who}</b> pays for ${what}.</p><div class="sums"><div><span class="lbl2">Price</span><b>${lsd(price)}</b></div><div><span class="lbl2">Handed over</span><b>${how} (${lsd(paid)})</b></div><div><span class="lbl2">Change</span><b>?</b></div></div>`;
      card.querySelector('.tprog').textContent = `customer ${round + 1} of ${N}`; drawTray();
    };
    card.querySelectorAll('.tdrawer .coin').forEach(b => b.onclick = () => { if (tray.length < 20) { tray.push(+b.dataset.i); drawTray(); try { SND.fx('coins'); } catch (e) {} } });
    const give = () => {
      if (!cur) return; const sum = tray.reduce((a, i) => a + COINS[i][0], 0), want = cur.paid - cur.price;
      if (sum === want) { note(card, `<b>Right:</b> ${lsd(want)}. ${['A nod.', '“Thank you, I’m sure.”', 'Mr Sprodgkin looks at you as if you had done a card trick.'][round % 3]}`, 'good'); round++; cur = null; setTimeout(next, 900); }
      else { blots++; card.querySelectorAll('.blots i')[blots - 1].classList.add('on'); try { SND.fx('alert'); } catch (e) {}
        note(card, `<b>That is ${lsd(sum)}.</b> ${sum > want ? 'Too much: the Office is out of pocket.' : 'Too little: the customer counts it twice, loudly.'} The change was ${lsd(want)}.`, 'bad');
        if (blots >= 2) return setTimeout(() => finish(false, 0), 1500); round++; cur = null; setTimeout(next, 1700); }
    };
    card.querySelector('#tGive').onclick = give; coins.key = (k) => { if (k === 'Enter') { give(); return true; } return false; };
    afterTut(card, () => { timer(card, 90, () => finish(false, 0)); next(); });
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
  // ------------------------------------------------ the seal: every stamp in its box; later days, a quicker hand and a box that will not keep still
  function seal(data) {
    const o = typeof data === 'string' ? { label: data, day: 1 } : data; const day = o.day || 1;
    const N = Math.min(3, 1 + Math.floor((day + 1) / 3)) + (o.extra || 0), speed = 5 + Math.min(6, day * 0.8), drift = day >= 4;
    const WORDS = ['RECEIVED', 'EXAMINED', 'FILED', 'COUNTERSIGNED'];
    let k = 0, misses = 0, x = 40, dir = 1, bx = 0, bdir = 1, busy = false;
    const card = open(`<h2>${o.label}</h2><p class="mono">${N} STAMP${N > 1 ? 'S' : ''}, EACH IN ITS BOX · CLICK OR SPACE · ONE SMUDGE IS FORGIVEN</p>
      <div class="sealpaper"><div class="sp-lines"></div><div class="sp-box" id="spBox"></div><div class="sp-stamp" id="spStamp"></div><div class="sp-done"></div></div>
      <div class="row"><span class="sprog"></span><span class="blots"><i></i><i></i><span>smudges</span></span></div>`);
    const paper = card.querySelector('.sealpaper'), st = card.querySelector('#spStamp'), box = card.querySelector('#spBox'), done = card.querySelector('.sp-done');
    const W = () => paper.clientWidth || 700;
    const place = () => { bx = 40 + rnd(Math.max(60, W() - 220)); box.style.left = bx + 'px'; box.textContent = WORDS[k % 4]; card.querySelector('.sprog').textContent = `stamp ${k + 1} of ${N}`; };
    place();
    const id = setInterval(() => { if (busy) return; x += dir * speed; if (x > W() - 110 || x < 10) dir = -dir; st.style.left = x + 'px';
      if (drift) { bx += bdir * 1.2; if (bx > W() - 150 || bx < 20) bdir = -bdir; box.style.left = bx + 'px'; } }, 16); timers.push(id);
    const press = () => {
      if (busy) return; busy = true;
      const good = Math.abs((x + 45) - (bx + 60)) < 30;
      st.classList.add('down'); try { SND.fx('stamp'); } catch (e) {}
      setTimeout(() => {
        const mk = document.createElement('div'); mk.className = 'sp-mark on' + (good ? '' : ' skew'); mk.style.left = x + 'px'; mk.textContent = WORDS[k % 4]; done.appendChild(mk);
        st.classList.remove('down');
        if (!good) { misses++; card.querySelectorAll('.blots i')[misses - 1].classList.add('on'); try { SND.fx('alert'); } catch (e) {} }
        if (misses >= 2) { setTimeout(() => finish(false, 0), 900); return; }
        k++; if (k >= N) { try { SND.fx('good'); } catch (e) {} setTimeout(() => finish(true, misses ? 1 : 2), 800); return; }
        place(); busy = false;
      }, 180);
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
      if (cur === 'coins' && coins.key) return coins.key(k);
      if (cur === 'archive' && archive.key) return archive.key(k);
      if (cur === 'petition' && petition.key && /^([1-9]|ArrowUp|ArrowDown)$/.test(k)) return petition.key(k);
      if (k === 'Escape') { finish(false, 0); return true; }
      return false;
    },
    abort() { if (active) finish(false, 0); },
    get active() { return !!active; },
    seen,
  };
}
