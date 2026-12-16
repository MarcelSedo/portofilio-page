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
  function bindQuit(card) { const b = card.querySelector('[data-quit]'); if (b) b.onclick = () => finish(false, 0); }

  // ------------------------------------------------ correct a petition: flag the wrong fields
  function petition(key, cb) {
    const P = CO.PETITIONS[key]; let found = 0, wrong = 0; const need = P.fields.filter(f => !f[2]).length;
    const card = open(`<h2>Correct the petition</h2><p class="mono">CLICK THE ${need} FIELDS THAT DO NOT MATCH WHAT ${P.who.toUpperCase()} TOLD YOU · 2 SLIPS ALLOWED</p>
      <div class="cols"><div><span class="lbl" style="color:#6a5040">What ${P.who} told you</span><div class="facts">${P.facts.map(f => `<p>“${f}”</p>`).join('')}</div></div>
      <div><span class="lbl" style="color:#6a5040">The petition</span>${P.fields.map((f, i) => `<div class="field" data-i="${i}"><b>${f[0]}</b><span>${f[1]}</span></div>`).join('')}</div></div>${quit}`);
    bindQuit(card);
    card.querySelectorAll('.field').forEach(el => el.onclick = () => {
      if (el.classList.contains('flag') || el.classList.contains('right')) return;
      const f = P.fields[+el.dataset.i];
      if (!f[2]) { el.classList.add('flag'); found++; if (found === need) setTimeout(() => finish(true, wrong === 0 ? 2 : 1), 450); }
      else { el.classList.add('right'); wrong++; if (wrong > 2) setTimeout(() => finish(false, 0), 450); }
    });
  }

  // ------------------------------------------------ archive: find the drawer by its mark
  function archive(code, cb) {
    const letters = 'ABCDEFGHJKLMNPRSTWY'.split('');
    let codes = new Set([code]);
    while (codes.size < 30) codes.add(letters[rnd(letters.length)] + '-' + String(rnd(40)).padStart(2, '0'));
    codes = shuffle([...codes]);
    const empty = code === 'J-00';
    const card = open(`<h2>The Archive</h2><p>Find the drawer marked <span class="target">${code}</span>${empty ? ' (Jo’s parish, if he has one)' : ''}. The drawers are in an order known to nobody.</p>
      <div class="timer"><i style="width:100%"></i></div><div class="grid" style="grid-template-columns:repeat(6,1fr)">${codes.map(c => `<button class="chip" data-c="${c}">${c}</button>`).join('')}</div>${quit}`);
    bindQuit(card); let misses = 0;
    timer(card, 30, () => finish(false, 0));
    card.querySelectorAll('.chip').forEach(b => b.onclick = () => {
      if (b.dataset.c === code) { b.classList.add('ok'); card.querySelectorAll('.chip').forEach(x => x.disabled = true);
        if (empty) card.insertAdjacentHTML('beforeend', '<p style="margin-top:10px"><b>The drawer is empty.</b> No parish has ever claimed Jo. You write out a Certificate of No Record.</p>');
        setTimeout(() => finish(true, misses ? 1 : 2), empty ? 1800 : 500); }
      else { b.classList.add('no'); b.disabled = true; misses++; }
    });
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
  // ------------------------------------------------ Miss Quill's card index: a real drawer of cards to put in order
  function cards() {
    const names = shuffle(SURN).slice(0, 7), want = names.slice().sort();
    let ord = shuffle(names); while (ord.join() === want.join()) ord = shuffle(names);
    let sel = null, cur = 0, moves = 0;
    const card = open(`<h2>Miss Quill’s card index</h2><p>Drawer <i>B–R</i>, in no order at all. Lift a card and put it down where it belongs, until the drawer reads A to Z. Miss Quill is watching over her spectacles.</p>
      <div class="timer"><i style="width:100%"></i></div><div class="cidrawer"><div class="dcards"></div><div class="dfront"><span>B — R</span></div></div><p class="mono" id="ciN"></p>${quit}`);
    const box = card.querySelector('.dcards');
    const sorted = () => ord.every((n, i) => !i || ord[i - 1] <= n);
    const draw = () => {
      box.innerHTML = ord.map((n, i) => `<button class="icard ${sel === i ? 'up' : ''} ${cur === i ? 'cur' : ''} ${sel !== null && sel !== i ? 'drop' : ''}" data-i="${i}" aria-label="${n}${sel === i ? ', lifted' : ''}"><span class="tab">${n[0]}</span><b>${n}</b><i></i><i></i><i></i></button>`).join('');
      box.querySelectorAll('.icard').forEach(b => b.onclick = () => act(+b.dataset.i));
      card.querySelector('#ciN').textContent = sel === null ? 'CLICK A CARD TO LIFT IT · OR ← → AND SPACE' : `HOLDING “${ord[sel].toUpperCase()}” · CLICK WHERE IT GOES`;
      const c = box.querySelector('.cur'); if (c) c.focus({ preventScroll: true });
    };
    const act = (i) => {
      if (sel === null) { sel = i; cur = i; try { SND.fx('page'); } catch (e) {} }
      else if (sel === i) { sel = null; }
      else {
        const [c] = ord.splice(sel, 1); ord.splice(i, 0, c); moves++; sel = null; cur = i; try { SND.fx('page'); } catch (e) {}
        if (sorted()) { draw(); box.classList.add('done'); card.querySelector('#ciN').textContent = 'A TO Z. MISS QUILL ALMOST SMILES.'; cards.key = null; return setTimeout(() => finish(true, moves <= names.length ? 2 : 1), 900); }
      }
      draw();
    };
    cards.key = (k) => {
      if (k === 'ArrowLeft') { cur = Math.max(0, cur - 1); draw(); return true; }
      if (k === 'ArrowRight') { cur = Math.min(ord.length - 1, cur + 1); draw(); return true; }
      if (k === ' ' || k === 'Enter') { act(cur); return true; }
      return false;
    };
    bindQuit(card); timer(card, 75, () => finish(false, 0)); draw();
  }
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const drawings = () => { const it = []; const seen = new Set(); while (it.length < 6) { const y = 1830 + rnd(25), m = rnd(12), d = 1 + rnd(28); const k = y * 400 + m * 31 + d; if (seen.has(k)) continue; seen.add(k); it.push({ k, s: `${d} ${MON[m]} ${y}` }); }
    return order('Mr Wobbler’s drawings', 'Put the patent drawings in date order, oldest first. Mind the crumbs.', it, x => x.k, x => x.s); };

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
      if (k === 'Escape') { finish(false, 0); return true; }
      return false;
    },
    abort() { if (active) finish(false, 0); },
    get active() { return !!active; },
  };
}
