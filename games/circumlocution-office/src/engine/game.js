/* eslint-disable */
/* The Circumlocution Office — demo engine */
import { CO } from './content.js';
import { SND } from './sound.js';
import { makeMG } from './minigames.js';
import { CHARS, CHAR_NECK, CHAR_DEFS } from './chars.js';

const TEMPLATE = "<div id=\"wrap\">\n  <div id=\"stage\">\n    <div id=\"sceneBox\">\n      <div id=\"scene\">\n        <img id=\"bg\" alt=\"\">\n        <svg id=\"chars\" viewBox=\"0 0 1440 640\" aria-hidden=\"true\"><defs id=\"chardefs\"></defs><g id=\"layerBack\"></g><g id=\"layerMid\"></g></svg>\n        <img id=\"fg\" alt=\"\">\n        <svg id=\"chars2\" viewBox=\"0 0 1440 640\" aria-hidden=\"true\"><g id=\"layerFront\"></g></svg>\n      </div>\n      <div id=\"hot\"></div>\n      <div id=\"dim\"></div>\n      <div id=\"corner\" aria-live=\"polite\"></div>\n      <div id=\"toast\" role=\"status\" aria-live=\"polite\"></div>\n      <div id=\"prompt\"></div>\n      <div id=\"alert\" aria-hidden=\"true\"><i></i><b>!</b></div>\n      <div id=\"panel\" hidden></div>\n      <div id=\"dlg\" hidden></div>\n      <div id=\"modal\" hidden></div>\n    </div>\n    <div id=\"hud\">\n      <div class=\"hud-block\" id=\"hudTime\"></div>\n      <div class=\"hud-block\" id=\"hudMoney\"></div>\n      <div class=\"hud-block\" id=\"hudSusp\"></div>\n      <div class=\"hud-block\" id=\"hudSatchel\"></div>\n      <div class=\"hud-block\" id=\"hudMap\"></div>\n      <div class=\"hud-block\" id=\"hudBtns\"><button id=\"bJournal\" title=\"Journal (J)\">Journal <kbd>J</kbd></button><button id=\"bManual\" title=\"The Clerk's Manual (B)\">Manual <kbd>B</kbd></button><button id=\"bPause\" title=\"Pause (P)\">Pause <kbd>P</kbd></button></div>\n      <div id=\"hint\"></div>\n    </div>\n  </div>\n</div>";

/**
 * Mounts the game into `root` and runs it. Returns a function that stops it again
 * (removes listeners, stops the loop and the sound). `assets` maps file names to URLs.
 */
export function startGame(root, assets, opts = {}) {
  root.innerHTML = TEMPLATE;
  const MG = makeMG(root, CO, SND);
  const DUMMY = document.createElement('div');
  let dead = false;
  const offs = [];
  const on = (t, type, fn, o) => { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); };
  const { FACES, ROOMS, PEOPLE, DOCS, CASES, ACTIONS, PETITIONS, TIPS, ARCS, PROPS, TASTE, REACT, REPLIES, TOPICS, ABOUT, MANUAL, FILES, ALLIES } = CO;
  const $ = (s) => (dead ? DUMMY : root.querySelector(s)) || DUMMY;
  const SAVE = 'circumlocution-demo-v4';
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const SPEED = 0.3;              // game minutes per real second: 6 office hours = 20 minutes
  const SX = (wx) => (wx - 94) * 1440 / 1252;
  const DOOR_X = [330, 880, 1120].map(SX), NICHE_X = SX(640), FLOOR_Y = 538, CS = 0.72;
  const SATCHEL = 5;
  const WORK_START = 10;           // 10:00

  // who issues each paper, and which file it belongs to
  const ISSUER = {}, DOC_CASE = {};
  for (const a of ACTIONS) {
    const out = a.gives.concat(a.post ? [a.post.doc] : []);
    for (const d of out) { DOC_CASE[d] = a.case; if (a.path === 'official' && !ISSUER[d]) ISSUER[d] = a.room; }
  }
  const HIDE_X = SX(782);
  // ------------------------------------------------------------------ state
  let S = null;
  function fresh(pace) {
    return {
      v: 1, day: 1, t: 0, pace: pace || 1, money: 10, susp: 0, satchel: [], tray: [], got: {}, done: {},
      friend: Object.fromEntries(Object.entries(PEOPLE).map(([k, p]) => [k, p.friend])),
      cases: Object.fromEntries(Object.keys(CASES).map(k => [k, { status: CASES[k].act === 1 ? 'open' : 'locked', paths: [] }])),
      pending: [], arrived: [], debts: [], daily: { chore: {}, tea: {}, gossip: 0 }, teaKnown: {}, seen: {}, hungry: 0,
      loc: { mode: 'room', room: 'office', face: 0, x: DOOR_X[1] }, b: { on: false, face: 0, x: NICHE_X, room: null, timer: 0, target: null, cool: 0 },
      log: [], ended: false, need: {}, where: {}, tips: {}, rumours: [], dirty: [], flags: {}, beats: {}, files: [], clues: {}, allies: {}, zeal: { obs: 0, app: 0 }, archiveUsed: 0,
    };
  }
  function openCase(c) { S.cases[c].status = 'open'; for (const [d, r] of Object.entries(CASES[c].start)) { S.need[d] = true; if (r) S.where[d] = r; } }
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} };
  const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return null; } };

  // ------------------------------------------------------------------ helpers
  const clock = () => { const m = Math.floor(S.t); const h = WORK_START + Math.floor(m / 60); return `${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`; };
  const hour = () => WORK_START + S.t / 60;
  const dayName = (d) => DAYS[(d - 1) % 5];
  const weekOf = (d) => Math.floor((d - 1) / 5) + 1;
  const has = (doc) => S.satchel.includes(doc);
  const dl = (c) => S.cases[c].deadline || CASES[c].deadline;
  const caseOpen = (c) => S.cases[c] && S.cases[c].status === 'open';
  const room = () => S.loc.room;
  const now = () => performance.now() / 1000;
  let idleUntil = 0, talkUntil = 0, freezeUntil = 0;
  function toast(msg, kind = '', secs = 3.6) {
    const t = $('#toast'); t.innerHTML = msg; t.className = 'on ' + kind; clearTimeout(toast.h); toast.h = setTimeout(() => t.className = '', secs * 1000);
  }
  function present(who) {
    const p = PEOPLE[who]; if (!p) return true; const h = hour();
    if (who === 'tuttle') return S.cases.doyce.status === 'open' || S.day <= 2;
    if (p.onlyLunch) return (S.flags.wobblerAnyHour && !(h >= 13 && h < 14) ? true : h >= 13 && h < 14);
    if (p.lunch && h >= 13 && h < 14 && !(who === 'snagsby' && S.flags.betrayed)) return false;
    return true;
  }
  function absentWhy(who) {
    const p = PEOPLE[who]; if (who === 'tuttle') return 'Mr Tuttle has retired. His chair is still warm.';
    if (p.onlyLunch) return 'A card on the door: “Mr Wobbler receives only at luncheon (1 to 2 o’clock).”';
    return `${p.name} is out at luncheon until 2 o’clock.`;
  }
  const hearts = (n) => `<span class="hearts">${'<span class="f">♥</span>'.repeat(n)}${'<span class="e">♥</span>'.repeat(10 - n)}</span>`;
  function friend(who, d) { if (!(who in S.friend)) return; S.friend[who] = Math.max(0, Math.min(10, S.friend[who] + d)); }
  function suspicion(d, why) {
    S.susp = Math.max(0, Math.min(10, S.susp + d));
    if (d > 0) toast(`<b>Suspicion +${d}.</b> ${why || ''}`, 'bad', 4.5); else if (d < 0) toast(`<b>Suspicion ${d}.</b> ${why || ''}`, 'good', 4);
    if (S.susp >= 10) setTimeout(dismissed, 900);
  }

  // ------------------------------------------------------------------ rendering
  const charG = (kind, mode, x, y, s, dir = 1, extra = '') => `<g transform="translate(${x},${y}) scale(${s * dir},${s})" ${extra}>${CHARS[kind][mode]}</g>`;
  function setScene(bg, fg) {
    $('#bg').src = assets[bg + '.jpg'];
    const f = $('#fg'); if (fg && assets[fg + '_fg.png']) { f.src = assets[fg + '_fg.png']; f.style.display = ''; } else { f.removeAttribute('src'); f.style.display = 'none'; }
  }
  let player = { x: DOOR_X[1], dir: 1, walking: false, hidden: false };
  const pmode = () => player.hidden ? 'hide' : player.walking ? 'walk' : 'idle';
  function drawCorridor() {
    const back = [], front = [];
    if (S.b.on && !S.b.room && S.b.face === S.loc.face) back.push(charG('barnacle', 'walk', S.b.x, FLOOR_Y, CS, S.b.dir || 1));
    const mode = pmode();
    front.push(charG('you', mode, player.x, FLOOR_Y, CS, player.dir, player.hidden ? 'opacity=".78"' : ''));
    $('#layerBack').innerHTML = back.join(''); $('#layerMid').innerHTML = front.join(''); $('#layerFront').innerHTML = '';
    drawCorridor.key = mode + player.dir + (S.b.on && S.b.face === S.loc.face && !S.b.room);
  }
  function placeCorridor() {
    // move existing groups instead of re-building them (keeps the SMIL walk running)
    const key = pmode() + player.dir + (S.b.on && S.b.face === S.loc.face && !S.b.room) + (S.b.dir || 1);
    if (key !== drawCorridor.key2) { drawCorridor(); drawCorridor.key2 = key; }
    const pg = $('#layerMid').firstChild; if (pg) pg.setAttribute('transform', `translate(${player.x},${FLOOR_Y}) scale(${CS * player.dir},${CS})`);
    const bg = $('#layerBack').firstChild; if (bg) bg.setAttribute('transform', `translate(${S.b.x},${FLOOR_Y}) scale(${CS * (S.b.dir || 1)},${CS})`);
    const al = $('#alert'); const showA = S.b.on && !S.b.room && S.b.face === S.loc.face && S.b.alert > 0.05;
    al.style.display = showA ? 'block' : 'none';
    if (showA) { al.style.left = S.b.x + 'px'; al.style.top = '296px'; al.firstChild.style.height = Math.round(S.b.alert * 100) + '%'; al.className = S.b.alert > .7 ? 'hot' : ''; }
  }
  const PETX = { doyce: 480, jo: 610, nicholas: 740, amy: 870 };
  function drawRoom() {
    const r = room(); const R = ROOMS[r]; const who = R.who;
    const back = [], mid = [], front = [];
    if (who && present(who) && !(who === 'snagsby' && S.flags.betrayed)) back.push(charG(PEOPLE[who].kind, now() < talkUntil ? 'talk' : 'idle', 725, 560, 0.9, -1));
    if (r === 'waiting') for (const [c, C] of Object.entries(CASES)) if (caseOpen(c)) mid.push(charG(C.who, 'idle', PETX[C.who], 604, 0.8, -1));
    if (S.b.on && S.b.room === r) mid.push(charG('barnacle', 'idle', 175, 604, 0.82, 1));
    front.push(charG('you', 'idle', 290, 608, 0.86, 1));
    $('#layerBack').innerHTML = back.join(''); $('#layerMid').innerHTML = mid.join(''); $('#layerFront').innerHTML = front.join('');
    drawRoom.key = roomKey();
    buildHot();
  }
  function buildHot() {
    const hot = $('#hot'); if (!S || S.loc.mode !== 'room') { hot.innerHTML = ''; return; }
    const r = room(), who = ROOMS[r].who, spots = [];
    if (who && TASTE[who] && present(who) && !(who === 'snagsby' && S.flags.betrayed)) spots.push(`<button class="spot person" style="left:670px;top:310px;width:110px;height:170px" data-talk="${who}" aria-label="Talk to ${PEOPLE[who].name}" title="Talk to ${PEOPLE[who].name} (T)"></button>`);
    (PROPS[r] || []).forEach((p, i) => spots.push(`<button class="spot" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px" data-prop="${i}" aria-label="Look at: ${p.name}" title="${p.name}"></button>`));
    hot.innerHTML = spots.join('');
    hot.querySelectorAll('[data-talk]').forEach(b => b.onclick = () => { if (!overlay && !MG.active) talk(b.dataset.talk); });
    hot.querySelectorAll('[data-prop]').forEach(b => b.onclick = () => { if (!overlay && !MG.active) examine(+b.dataset.prop); });
  }
  function examine(i) {
    const p = PROPS[room()][i]; SND.fx('page');
    let extra = '';
    if (p.tea && !S.teaKnown[p.tea]) { S.teaKnown[p.tea] = 1; extra = `<br><br><b>You now know how ${PEOPLE[p.tea].name} takes tea.</b> It is in your journal.`; }
    S.seenProps = S.seenProps || {}; S.seenProps[room() + i] = 1;
    say(null, `<b>${p.name}.</b> ${p.text}${extra}`);
  }
  function talk(who) {
    const P = PEOPLE[who]; overlay = 'talk'; const m = $('#dlg');
    const done = S.daily.talk[who];
    const aboutLine = (ABOUT.find(([f]) => f(S, who)) || [])[1];
    const shell = (inner) => { bar(who, inner); return m.innerHTML; };
    if (done) {
      shell(`<div class="dlg-text">“We have had our little chat for today. Some of us have work.”</div><div class="dlg-opts"><button class="dopt" id="tOk"><kbd>Esc</kbd>Leave it</button></div>`);
      $('#tOk').onclick = closeModal; talk.keys = null; return;
    }
    const topics = [['weather', 'The weather', 'a complaint is always welcome here'], ['about', 'Something about you', aboutLine ? 'they seem to have something to say' : 'they have nothing to say about you'], ['small', 'Small talk', 'whatever is on their mind']];
    shell(`<div class="dlg-text"><i>${P.name} looks up from the desk.</i></div><div class="dlg-opts">${topics.map(([k, l, n], i) => `<button class="dopt" data-t="${k}" ${k === 'about' && !aboutLine ? 'disabled' : ''}><kbd>${i + 1}</kbd><span>${l}<small>${n}</small></span></button>`).join('')}<button class="dopt" id="tNo"><kbd>Esc</kbd><span>Never mind</span></button></div>`);
    $('#tNo').onclick = closeModal;
    const pickTopic = (k) => {
      const line = k === 'about' ? aboutLine : TOPICS[who][k][(S.day + S.friend[who]) % TOPICS[who][k].length];
      const reps = REPLIES[k];
      shell(`<div class="dlg-text">${line}</div><div class="dlg-opts">${reps.map(([st, t], i) => `<button class="dopt" data-r="${i}"><kbd>${i + 1}</kbd><span>${t}</span></button>`).join('')}</div>`);
      const pickReply = (i) => {
        const st = reps[i][0], v = TASTE[who][st] || 0;
        S.daily.talk[who] = 1; idleUntil = now() + 20; advance(5); talkUntil = now() + 2.5;
        friend(who, v); if (v > 0) SND.fx('good');
        S.tastes = S.tastes || {}; S.tastes[who] = S.tastes[who] || {}; S.tastes[who][st] = v;
        const pool = REACT[who][v > 0 ? 'like' : v < 0 ? 'dislike' : 'meh'];
        shell(`<div class="dlg-you">You: ${reps[i][1]}</div><div class="dlg-text">${pool[S.day % pool.length]}${v ? `<span class="dlg-f ${v > 0 ? 'up' : 'down'}">${v > 0 ? '♥ friendship +1' : '♥ friendship −1'}</span>` : ''}</div><div class="dlg-opts"><button class="dopt" id="tOk"><kbd>↵</kbd>Continue</button></div>`);
        $('#tOk').onclick = closeModal; $('#tOk').focus(); talk.keys = null; renderHUD();
      };
      m.querySelectorAll('[data-r]').forEach(b => b.onclick = () => pickReply(+b.dataset.r));
      talk.keys = (n) => { if (n <= reps.length) pickReply(n - 1); };
    };
    m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => pickTopic(b.dataset.t));
    talk.keys = (n) => { const t = topics[n - 1]; if (t && !(t[0] === 'about' && !aboutLine)) pickTopic(t[0]); };
  }
  const roomKey = () => room() + (now() < talkUntil) + present(ROOMS[room()].who) + (S.b.on && S.b.room === room()) + Object.values(S.cases).map(c => c.status).join();
  function enterScene() {
    SND.ambience(S.loc.mode === 'corridor' ? 'corridor' : ({ archive: 'archive', tea: 'tea', wc: 'wc', waiting: 'waiting', copying: 'clock', stationery: 'corridor' })[room()] || 'office');
    if (S.loc.mode === 'corridor') { $('#hot').innerHTML = ''; setScene('face' + S.loc.face, 'face' + S.loc.face); $('#panel').hidden = true; player.x = S.loc.x; drawCorridor(); drawCorridor.key2 = null; }
    else { setScene(room(), ROOMS[room()].who ? room() : (room() === 'office' ? 'office' : null)); drawRoom(); renderPanel(); }
    renderHUD();
  }

  // ------------------------------------------------------------------ HUD
  function renderHUD() {
    const act = S.day <= 2 ? 'Act I · The apprentice' : 'Act II · Three on the desk';
    $('#hudTime').innerHTML = `<span class="lbl">${act}</span><div class="big">${clock()}</div><div class="day">${dayName(S.day)}, week ${weekOf(S.day)} · day ${S.day}</div>`;
    $('#hudMoney').innerHTML = `<span class="lbl">Purse</span><div class="big" style="color:${S.money < 0 ? '#f7a597' : ''}">${S.money}s</div><div class="day">pay Fri 25s</div>`;
    $('#hudSusp').innerHTML = `<span class="lbl">Barnacle’s suspicion ${S.susp}/10</span><div class="pips">${Array.from({ length: 10 }, (_, i) => `<div class="pip ${i < S.susp ? 'on' : ''} ${i === S.susp && S.susp >= 7 ? 'warn' : ''}"></div>`).join('')}</div>`;
    $('#hudSatchel').innerHTML = `<span class="lbl">Satchel ${S.satchel.length}/${SATCHEL}</span><div class="slots">${Array.from({ length: SATCHEL }, (_, i) => S.satchel[i] ? `<div class="slot full" title="${DOCS[S.satchel[i]]}">${DOCS[S.satchel[i]]}</div>` : '<div class="slot"></div>').join('')}</div>`;
    const bf = S.b.on ? S.b.face : -1;
    const tgt = S.allies.doyce && S.b.on && S.b.target && S.b.target.door >= 0 && !S.b.room ? ` → ${ROOMS[FACES[S.b.target.face].rooms[S.b.target.door]].name}` : '';
    const where = !S.b.on ? 'upstairs, out of sight' : `side ${['I', 'II', 'III', 'IV'][S.b.face]}${S.b.room ? ', in ' + ROOMS[S.b.room].name : ', corridor'}${tgt}`;
    $('#hudMap').innerHTML = `<span class="lbl">The building</span><div class="net">${['IV', 'I', 'II', 'III'].map(l => { const i = ['I', 'II', 'III', 'IV'].indexOf(l); return `<div class="${i === S.loc.face ? 'cur' : ''} ${i === bf ? 'b' : ''}">${l}</div>`; }).join('')}</div><small>Barnacle Jr.: ${where}</small>`;
    $('#hint').innerHTML = hintText();
  }
  const whereName = (r) => r === 'barnacle' ? 'Mr Barnacle Jr., in a corridor' : ROOMS[r].name + ', No. ' + ROOMS[r].no;
  function nextStep(c) {
    const open = Object.keys(S.need).filter(d => DOC_CASE[d] === c && !S.got[d]);
    if (!open.length) return ['Hand it over', 'Waiting Room'];
    // the paper whose own requirements are most complete comes first
    const score = (d) => { const a = ACTIONS.find(x => x.path === 'official' && produces(x).includes(d)); return a ? a.needs.filter(n => !S.got[n]).length : 9; };
    open.sort((a, b) => score(a) - score(b));
    const d = open[0];
    return S.where[d] ? [DOCS[d], whereName(S.where[d])] : ['find out where to get ' + DOCS[d], 'ask a colleague'];
  }
  function hintText() {
    const open = Object.keys(CASES).filter(caseOpen).sort((a, b) => dl(a) - dl(b));
    if (!open.length) return 'No open files. Enjoy it while it lasts.';
    const parts = open.map(c => { const n = nextStep(c); const d = dl(c); return `<b>${CASES[c].name}</b> (due ${dayName(d)}${d - S.day >= 5 ? ' next week' : ''}): ${n[0]} — ${n[1]}`; });
    return parts.join('  ·  ');
  }

  // ------------------------------------------------------------------ room panel
  let panelActs = [];
  let lastSay = '';
  function missingFor(a) {
    const out = [];
    const miss = a.needs.filter(d => !has(d)); if (miss.length) out.push('needs in satchel: ' + miss.map(d => DOCS[d]).join(', '));
    if (a.minF && S.friend[a.who] < a.minF) out.push(`${PEOPLE[a.who].name} would need to like you more (${S.friend[a.who]}/${a.minF})`);
    if (a.hours && (hour() < a.hours[0] || hour() >= a.hours[1])) out.push(`only ${a.hours[0] > 12 ? a.hours[0] - 12 : a.hours[0]}–${a.hours[1] > 12 ? a.hours[1] - 12 : a.hours[1]} o’clock`);
    if (a.cost && S.money < a.cost) out.push(`costs ${a.cost}s; you have ${S.money}s`);
    const after = S.satchel.length - a.needs.filter(d => !a.keep.includes(d) && has(d)).length + a.gives.length;
    if (after > SATCHEL && !miss.length) out.push('satchel full: leave papers at your desk');
    return out;
  }
  const held = (d) => has(d) || S.tray.includes(d) || S.arrived.includes(d);
  const consumed = (d) => S.got[d] && !held(d);
  const produces = (a) => a.gives.concat(a.post ? [a.post.doc] : []);
  function known(a) {
    if (a.always || a.complete && a.path === 'official') return true;
    if (a.tip) return !!S.tips[a.tip];
    if (a.path === 'dirty') return ACTIONS.some(b => b !== a && b.room === a.room && b.case === a.case && b.path === 'official' && produces(b).some(d => produces(a).includes(d)) && produces(b).some(d => S.need[d]));
    return produces(a).some(d => S.need[d]);
  }
  function visibleActs(where) {
    return ACTIONS.filter(a => a.room === where && caseOpen(a.case) && !S.done[a.id] && known(a)
      && !(a.gives.length && a.gives.every(g => S.got[g]))
      && !a.needs.some(d => !a.keep.includes(d) && consumed(d))
      && !(a.id === 's_sq' && S.flags.squeersRefused)
      && !(a.ally && !S.allies[a.ally])
      && !(a.complete && a.needs.some(d => !S.got[d]) && a.path !== 'official')
      && !(a.post && (S.got[a.post.doc] || S.pending.some(p => p.doc === a.post.doc) || S.arrived.includes(a.post.doc))));
  }
  // seeing an action means someone told you what it needs
  function learn(acts) {
    let fresh = [];
    for (const a of acts) {
      for (const d of produces(a)) if (a.path === 'official') S.where[d] = a.room;
      if (a.path === 'dirty') continue;
      for (const d of a.needs) {
        if (!S.need[d]) { S.need[d] = true; fresh.push(d); }
        if (!S.where[d] && (d.startsWith('FORM_') || d.startsWith('PET_') || (a.who && S.friend[a.who] >= 4))) S.where[d] = ISSUER[d];
      }
    }
    return fresh;
  }

  function renderPanel(say) {
    if (say !== undefined) lastSay = say;
    if (overlay === 'evening' || overlay === 'end' || !S || S.loc.mode !== 'room') return;
    const r = room(), R = ROOMS[r], who = R.who, P = who && PEOPLE[who];
    const isIn = !who || present(who);
    panelActs = [];
    const btn = (label, fn, opts = {}) => { panelActs.push(opts.disabled ? null : fn); const k = panelActs.length;
      return `<button class="act ${opts.path || ''}" data-k="${k - 1}" ${opts.disabled ? 'disabled' : ''}><kbd>${k <= 9 ? k : '·'}</kbd><span class="t">${label}${opts.path && opts.path !== 'official' && opts.path !== 'none' ? `<span class="tag ${opts.path}">${opts.path}</span>` : ''}${opts.note ? `<small>${opts.note}</small>` : ''}</span></button>`; };
    const gone = who === 'snagsby' && S.flags.betrayed;
    let h = `<h2>${R.name}</h2><div class="sub">No. ${R.no} · side ${FACES[S.loc.face].name}${P ? (gone ? ' · the new post clerk' : ` · ${P.name}, ${P.title}`) : ''}</div>`;
    if (P && who !== 'tuttle' && !gone) h += `<div>${hearts(S.friend[who])} <span class="mono" style="font-size:11px">friendship ${S.friend[who]}/10</span></div>`;
    {
      const fresh = learn(visibleActs(r).filter(a => a.case));
      if (fresh.length && say === undefined) lastSay = (!isIn ? `${absentWhy(who)} A card pinned to the empty chair lists what is needed: ` : who ? '“For that I shall need: ' : 'This will need: ') + fresh.map(d => DOCS[d]).join(', ') + (who && isIn ? '.”' : '.') + (who && isIn && S.friend[who] < 4 ? ' <small>Where from? “Not my department.”</small>' : '');
      if (who && isIn && say === undefined && !(who === 'snagsby' && S.flags.betrayed)) { const t = offerTip(who); if (t) lastSay = t; else if (!overlay) queueBeat(who); }
    }
    let say0 = lastSay;
    if (!say0) say0 = who ? (isIn ? P.hello[Math.min(P.hello.length - 1, Math.floor(S.friend[who] / 4))] : absentWhy(who)) : (R.intro || '');
    h += `<div class="say">${say0}</div>`;
    // case actions
    const acts = visibleActs(r).filter(a => a.case);
    if (acts.length) {
      h += '<h3>Files</h3>';
      for (const a of acts) {
        const miss = missingFor(a); const absent = a.who && PEOPLE[a.who] && !isIn;
        const note = absent ? 'not here at present' : miss.join(' · ') || (a.cost ? `costs ${a.cost}s` : '') + (a.mins ? `${a.cost ? ' · ' : ''}${a.mins} min` : '');
        h += btn(`${a.label} <span class="mono" style="font-size:10px;color:#8a6a50">· ${CASES[a.case].name}</span>`, () => doAction(a), { disabled: absent || miss.length > 0, note, path: a.path });
      }
    }
    // post that has arrived
    if (r === 'post' && S.arrived.length) h += '<h3>Post</h3>' + btn(`Collect your post (${S.arrived.map(d => DOCS[d]).join(', ')})`, collectPost, { disabled: !isIn, note: isIn ? '' : 'Mr Snagsby is out' });
    // favours
    if (who === 'snagsby' && S.flags.betrayed) h += '<p style="font-style:italic">Mr Snagsby has been transferred to the Dead Letter Office. A thin young man, mostly hidden behind a ledger, does everything exactly by the book and does not look up.</p>';
    if (who === 'quill' && S.flags.pellFound && !S.flags.pellDone && isIn) h += '<h3>Arthur Pell</h3>' + btn('Give Miss Quill the card you found', pellReturn);
    if (who === 'sprodgkin' && S.flags.loanOffered && !S.flags.loan && isIn) h += '<h3>The float</h3>' + btn('Borrow 5s from his float', () => { S.flags.loan = 1; S.money += 5; SND.fx('coins'); renderPanel('“Five shillings. Back on Friday, to the penny.”'); renderHUD(); }, { note: 'repaid from Friday’s wages' });
    if (r === 'archive' && S.flags.pellQuest && !S.flags.pellFound) h += '<h3>Miss Quill’s errand</h3>' + btn('Look for Arthur Pell’s card, P-27', () => MG.run('archive', 'P-27', (ok) => { if (dayEnding) return; advance(10); if (ok) { S.flags.pellFound = 1; renderPanel('A yellowed card: <i>Pell, Arthur. Clerk, 3rd class. Promoted 1827. Promoted 1829. Private Secretary to Lord Decimus. Address: upstairs.</i>'); } else renderPanel(); }));
    if (P && who !== 'tuttle' && isIn && !(who === 'snagsby' && S.flags.betrayed)) {
      h += '<h3>Favours</h3>';
      h += btn('Cite the Manual at them…', () => cite(who), { note: 'a paragraph can open a loophole · 5 min · B to read it' });
      if (TASTE[who]) h += btn(`Talk to ${P.name}`, () => talk(who), { note: S.daily.talk[who] ? 'you have already chatted today' : 'T · or click on them · 5 min' });
      const debt = S.debts.find(d => d.who === who && !d.paid && d.due <= S.day);
      if (debt) h += btn(`Return the favour: ${P.choreName.toLowerCase()}`, () => chore(who, debt), { path: 'dirty', note: 'You owe them. Do it today or tomorrow, or they will talk.' });
      else h += btn(P.choreName, () => chore(who), { disabled: !!S.daily.chore[who], note: S.daily.chore[who] ? 'already helped today' : 'friendship +1 or +2 · takes a while' });
      if (has('TEA_' + who)) h += btn(`Offer the cup of tea`, () => giveTea(who), { disabled: !!S.daily.tea[who], note: 'friendship, if it is right' });
      const unknownWhere = Object.keys(S.need).filter(d => !S.where[d] && !S.got[d] && caseOpen(DOC_CASE[d]));
      h += btn('Ask where to get a paper…', () => askWhere(who), { disabled: !unknownWhere.length, note: unknownWhere.length ? `${unknownWhere.length} paper${unknownWhere.length > 1 ? 's' : ''} you cannot place · 10 min` : 'you know where everything comes from' });
      if (who === 'snagsby') h += btn('Have a word (gossip)', gossip, { disabled: S.daily.gossip >= 1, note: S.daily.gossip ? 'enough talk for today' : '15 min · you learn something' });
    }
    // room specials
    if (r === 'office') {
      const open = S.files.filter(f => f.st === 'open').length;
      h += `<h3>Morning files (${open} open)</h3>`;
      for (const f of S.files) { const F = FILE(f.id); h += btn(`${F.from.split(',')[0]}: ${F.ask.length > 60 ? F.ask.slice(0, 58) + '…' : F.ask}`, () => openFile(f.id), { note: f.st === 'open' ? 'obstruct or approve · 5 min' : f.st, path: f.st === 'obstructed' ? 'official' : f.st === 'approved' ? 'loophole' : '' }); }
      if (!S.files.length) h += '<p style="font-style:italic">No morning files today.</p>';
      h += '<h3>Desk</h3>' + btn('Open the desk tray (store or take papers)', trayModal, { note: `${S.tray.length} papers in the tray` });
    }
    if (r === 'tea') { h += '<h3>Kettle</h3>'; for (const w of ['quill', 'wobbler', 'sprodgkin', 'snagsby']) h += btn(`Brew a cup for ${PEOPLE[w].name}`, () => brew(w), { disabled: has('TEA_' + w) || S.satchel.length >= SATCHEL || !!S.daily.tea[w], note: S.daily.tea[w] ? 'already had one today' : 'takes a slot in the satchel · 10 min' }); }
    if (r === 'wc') h += '<h3>Cubicle</h3>' + btn('Wait in a cubicle a while (15 min)', () => { advance(15); renderPanel('You study the tiles. Nobody comes in. Mr Barnacle never does.'); }, { note: 'safe from Mr Barnacle' });
    if (r === 'hound') h += '<h3>Mr Tuttle</h3>' + (S.day <= 2 ? btn('Ask him about the three ways', tuttleTalk, { note: 'he likes to be asked' }) : btn('Read the note he left you', tuttleNote));
    if (r === 'stationery' && !acts.length) h += '<p style="margin-top:10px;font-style:italic">You need no blank forms for your open files.</p>';
    if (PROPS[r]) { h += '<h3>Look around</h3>'; PROPS[r].forEach((p, i) => { h += btn(`Look at: ${p.name}`, () => examine(i), { note: (S.seenProps || {})[r + i] ? 'seen' : 'or click on it in the room' }); }); }
    h += '<h3>&nbsp;</h3>' + btn('Leave the room', leaveRoom, { note: 'Esc' });
    const p = $('#panel'); p.innerHTML = h; p.hidden = false;
    p.querySelectorAll('.act').forEach(b => b.onclick = () => { const f = panelActs[+b.dataset.k]; if (f) f(); });
  }

  // ------------------------------------------------------------------ actions
  function advance(mins) { S.t += mins; if (S.t >= 360) endDay(); renderHUD(); }
  function doAction(a) {
    if (missingFor(a).length) return;
    const go = (q) => apply(a, q);
    if (a.mg) { MG.run(a.mg, a.mgData, (ok, q) => { if (dayEnding) return; if (ok) go(q); else { advance(10); renderPanel('That went wrong. It will have to be done again.'); } }); return; }
    go(1);
  }
  function apply(a, q) {
    for (const d of a.needs) if (!a.keep.includes(d)) { S.satchel.splice(S.satchel.indexOf(d), 1); S.dirty = S.dirty.filter(x => x !== d); }
    for (const g of a.gives) { S.satchel.push(g); S.got[g] = true; S.where[g] = a.room; if (a.path === 'dirty') S.dirty.push(g); }
    S.money -= a.cost; S.done[a.id] = true;
    if (a.cost) SND.fx('coins'); if (a.gives.some(g => /SIGNED|CLS_|STAMP|REG|FEE|REF|CONSENT|STMT|LOST|RECEIPT/.test(g))) SND.fx(a.gives.some(g => /SIGNED/.test(g)) ? 'sign' : 'stamp'); else if (a.gives.length) SND.fx('page');
    if (a.who && a.who !== 'barnacle') talkUntil = now() + 2.5;
    S.cases[a.case].paths.push(a.path);
    let say = sayFor(a);
    if (a.post) { S.pending.push({ doc: a.post.doc, day: S.day + a.post.days }); say = `“It will go by the ${a.post.days === 1 ? 'fast' : 'ordinary'} mail. Expect a reply in ${a.post.days === 1 ? 'a day' : 'two days'}; collect it here.”`; }
    if (a.path === 'dirty') {
      S.debts.push({ who: a.who, due: S.day + 2, paid: false, snitched: false, case: a.case });
      idleUntil = now() + 25;
      if (S.b.on && S.b.face === S.loc.face && Math.random() < 0.4) setTimeout(() => suspicion(2, 'A goose-like cough outside the door. Mr Barnacle saw the coins change hands.'), 700);
    }
    if (a.complete) completeCase(a.case);
    advance(a.mins);
    const sealed = a.gives.find(g => /SIGNED|_REG|RECEIPT/.test(g));
    if (sealed && !dayEnding && S.loc.mode === 'room') setTimeout(() => { if (!overlay && !MG.active) MG.run('seal', DOCS[sealed], () => { if (S.loc.mode === 'room') renderPanel(); }); }, 250);
    if (S.loc.mode === 'room') renderPanel(say);
    renderHUD();
  }
  function sayFor(a) {
    const lines = {
      d_take: '“Twelve years I have been coming here. Twelve. Here it is, again.” (He spelled his own address wrong.)',
      d_fix: 'Corrected. A neat hand, if you say so yourself.', d_form: 'One blank P/7, from a stack of ten thousand.',
      d_cls: '“Patents, mechanical, class four.” She stamps it without looking.', d_imp: '“An improvement, then. Improvements need no search.” She almost smiles.',
      d_ext: 'Extract P-17: nobody has ever invented the thing before. Remarkable.', d_stamp: '“Three shillings. Exactly. Thank you.”',
      d_sign: '“Slip, extract, stamp. Hmm. Hm-hm.” He signs, with a crumb.', d_sign2: '“An improvement? Then no search. Splendid.” Signed.',
      d_bribe: 'The coins vanish into his waistcoat. The P/7 is signed. “We shall speak again,” he says.', d_reg: '“Registered, stamped, entered, blotted.”',
      d_done: 'Mr Doyce reads it twice. Then a third time. He shakes your hand with both of his.',
      j_hear: 'Jo tells it plain: he don’t know nothink, he sweeps the crossing, and they keep telling him to move on.',
      j_write: 'You write it out in your best hand and read it back to him. He nods at every line.', j_ref: '“Jo? A good lad, not to put too fine a point upon it.”',
      j_par: 'No parish has ever claimed him.', j_cls: '“Vagrant, juvenile, no settlement. Class nine.”', j_bribe: '“Class nine. And we never discussed the parish.”',
      j_fee: '“Four shillings for a licence to stand still. Exactly.”', j_fee2: 'Mr Snagsby coughs behind his hand and pays it himself. “Don’t tell my little woman.”',
      j_form: 'A blank L/1.', j_sign: '“Licence to remain. Signed. Before luncheon, as is proper.”', j_done: 'Jo holds the licence upside down and grins. He does not move on.',
      s_take: '“He is nineteen, and frightened of everything. Please.”', s_fix: 'Corrected.', s_rec: 'Record Y-09: one boy, delivered, no name.',
      s_copy: 'A fair copy, without a blot.', s_cls: '“Minor, Yorkshire, schools. Class six.”', s_lost: '“Unclaimed, mislaid, found again… Lost Property. Class one.” Her eyes glint.',
      s_ret: '“Lost property is returned to the finder. Mr Nickleby found him.” Mr Snagsby writes a receipt.', s_form: 'A blank G/2.', s_stamp: '“Two shillings.”',
      s_sign: '“Guardianship granted.”', s_bribe: '“Consent is a formality.” The coins go into her reticule.', s_done: 'Nicholas grips your hand. Smike, behind him, does not quite dare to smile.', s_done2: 'Nicholas stares at the receipt for “one young man, lost”. Then he laughs.',
      r_take: 'She speaks so quietly you have to lean in.', r_fix: 'Corrected.', r_cred: 'Creditors’ list D-23, four pages long.',
      r_stmt: '“Statement of debts. Two shillings, if you please. Even debts have fees.”', r_cls: '“Insolvency, personal, prison. Class two.”',
      r_comp: '“Compounded. At a shilling in the pound. Nobody ever checks.”', r_form: 'A blank R/3.',
      r_sign: 'Mr Barnacle signs without reading, his eyes on you.', r_bribe: '“In his out-tray by four. He signs everything in it at five.”', r_done: 'Amy Dorrit says nothing at all, which is how you know.',
    };
    return lines[a.id] || 'Done.';
  }
  function completeCase(c) {
    S.cases[c].status = 'done'; SND.fx('good');
    const clean = S.cases[c].paths.every(p => p === 'official');
    toast(`<b>${CASES[c].name}: done.</b> ${CASES[c].petitioner} goes home.`, 'good', 5);
    if (clean) setTimeout(() => suspicion(-1, 'Done entirely by the book. Mr Barnacle hears of it.'), 1600);
    else if (S.cases[c].paths.includes('loophole') && !S.cases[c].paths.includes('dirty')) setTimeout(() => suspicion(1, 'Formally impeccable. Mr Barnacle cannot fault a comma of it, and he knows exactly what you did.'), 1600);
    if (c === 'doyce') S.allies.doyce = 1; if (c === 'jo') S.allies.jo = 1;
    if (c === 'doyce') setTimeout(() => say('tuttle', 'Well, well. Mr Doyce has his patent. Twelve years he waited, and you did it in a morning. Do not let it go to your head, my boy. Tomorrow there will be more.'), 1200);
    checkActEnd();
  }
  function collectPost() {
    while (S.arrived.length && S.satchel.length < SATCHEL) { const d = S.arrived.shift(); S.satchel.push(d); S.got[d] = true; }
    renderPanel(S.arrived.length ? 'Your satchel is full; the rest waits here.' : '“For you, my dear. All of it.”'); renderHUD();
  }
  function chore(who, debt) {
    const P = PEOPLE[who]; idleUntil = now() + 999;
    MG.run(P.chore, null, (ok, q) => {
      idleUntil = now() + 25; if (dayEnding) return; advance(20);
      if (debt) { if (ok) { debt.paid = true; renderPanel('“We are quits, then.”'); } else renderPanel('“That was not what I asked. Try again.”'); return; }
      S.daily.chore[who] = 1;
      if (ok) { friend(who, q >= 2 ? 2 : 1); talkUntil = now() + 2.5; renderPanel(q >= 2 ? '“Beautifully done. One so rarely meets a careful young person.”' : '“Hm. Adequate.”'); }
      else renderPanel('“No, no, no. Leave it, I shall do it myself.”');
      renderHUD();
    });
  }
  function brew(w) {
    idleUntil = now() + 999;
    MG.run('tea', { who: w, known: !!S.teaKnown[w] }, (ok, q) => {
      idleUntil = now() + 25; if (dayEnding) return;
      if (!ok) return renderPanel();
      advance(10); S.satchel.push('TEA_' + w); S.teaQ = S.teaQ || {}; S.teaQ[w] = q;
      renderPanel(`A cup for ${PEOPLE[w].name}. Carry it carefully; it goes cold at five.`); renderHUD();
    });
  }
  function giveTea(who) {
    S.satchel.splice(S.satchel.indexOf('TEA_' + who), 1); S.daily.tea[who] = 1; idleUntil = now() + 25;
    const q = (S.teaQ || {})[who] || 0; friend(who, q >= 2 ? 1 : 0); talkUntil = now() + 2.5; advance(5);
    renderPanel(q >= 2 ? '“Exactly as I take it. How did you know?”' : q === 1 ? '“Not quite. But thank you.”' : '“…What is this?”'); renderHUD();
  }
  function gossip() {
    S.daily.gossip = 1; idleUntil = now() + 25; advance(15); talkUntil = now() + 3;
    const unknown = ['quill', 'wobbler', 'sprodgkin', 'snagsby'].filter(w => !S.teaKnown[w]);
    let line;
    if (unknown.length) { const w = unknown[0]; S.teaKnown[w] = 1; const t = PEOPLE[w].tea; line = `“${w === 'snagsby' ? 'Me? I' : PEOPLE[w].name} take${w === 'snagsby' ? '' : 's'} tea ${t.strength}, with ${t.add}, ${t.sugar === 'none' ? 'no sugar' : t.sugar + ' sugar' + (t.sugar === 'two' ? 's' : '')}. Not to put too fine a point upon it.”`; }
    else {
      const r = Object.entries(TIPS).find(([k, T]) => caseOpen(T.case) && !S.tips[k] && !S.rumours.includes(T.rumour));
      line = r ? `“${r[1].rumour} Not to put too fine a point upon it.”` : ['“Mr Barnacle never goes into the W.C. Never. Make of that what you will.”', '“Mr Wobbler sees nobody but at luncheon. Sandwiches, mind.”', '“Mr Sprodgkin signs licences only of a morning. He gets tired, poor man.”'][S.day % 3];
      if (r) S.rumours.push(r[1].rumour);
    }
    friend('snagsby', 1); renderPanel(line); renderHUD();
  }
  function tuttleTalk() {
    advance(10);
    say('tuttle', `Nobody here will tell you the whole of anything, my boy. That is the first rule.<br><br><b>Ask the one who signs.</b> He will tell you what he needs, though rarely where to get it. <b>Ask around</b> for the rest. A friend tells you the truth; anyone else says “Not my department”, or worse, sends you the wrong way with total confidence.<br><br>There are three ways through. <b>The official way</b>: every paper, in order. Long, and Mr Barnacle likes it. <b>The loophole</b>: help colleagues with their chores, bring their tea as they like it, and one day they will offer you a cleverer category. <b>The dirty way</b>: a few coins. Quick. But a bought paper has a smell, and if Mr Barnacle stops you with one in your satchel, he takes it, and remembers you.<br><br>And keep out of his sight. He sees what is in front of him. Behind a plant, a man is furniture.`);
  }
  function tuttleNote() {
    say('tuttle', `<i>A note in a shaky hand, pinned under an inkwell:</i><br><br>“Wobbler eats from one to two and signs only then. Sprodgkin signs licences before luncheon. Barnacle will sign anything if you catch him in a corridor with every paper ready; he hates to be seen hesitating. He never goes into the W.C. Snagsby knows the boy Jo. Be kind to Miss Quill; she has been here longer than the furniture. — T.”`);
  }

  let beatThisVisit = false;
  function queueBeat(who) {
    if (who === 'snagsby' && caseOpen('jo') && S.day >= 4 && !S.flags.joAsked) { S.flags.joAsked = 1; return setTimeout(joDilemma, 60); }
    const arc = ARCS[who]; if (!arc || beatThisVisit) return;
    for (const [lvl, text, flag] of arc) {
      const k = who + lvl; if (S.beats[k] || S.friend[who] < lvl) continue;
      S.beats[k] = 1; beatThisVisit = true;
      return setTimeout(() => {
        let t = text;
        if (flag === 'doyceAsk') { const st = S.cases.doyce.status; t += st === 'done' ? '<br><br>You tell him. He is quiet for a long while. “Good,” he says. “Good for him.” He offers you half a sandwich.' : '<br><br>You tell him. “Ah,” he says. “Of course.”'; if (st === 'done') friend('wobbler', 1); }
        else if (flag) S.flags[flag === 'pell' ? 'pellQuest' : flag === 'loan' ? 'loanOffered' : flag] = 1;
        SND.fx('page'); say(who, t);
      }, 60);
    }
  }
  function pellReturn() {
    S.flags.pellDone = 1; friend('quill', 2); talkUntil = now() + 3; advance(10);
    renderPanel('She reads the card three times. “Promoted. Twice. Private Secretary.” A long pause. “He never wrote.” She files the card under <i>P</i>, precisely, and does not speak again for some minutes. Then: “Thank you. You may always ask me where anything is.”');
    S.flags.quillTrue = 1; renderHUD();
  }
  function choose(who, html, options) {
    afterSay = null;
    const m = bar(who, `<div class="dlg-text">${html}</div><div class="dlg-opts">${options.map((o, i) => `<button class="dopt ${o.path || ''}" data-i="${i}"><kbd>${i + 1}</kbd><span>${o.label}${o.note ? `<small>${o.note}</small>` : ''}</span></button>`).join('')}</div>`);
    overlay = 'choice';
    const pick = (i) => { m.hidden = true; m.innerHTML = ''; overlay = null; options[i].fn(); if (S.loc.mode === 'room' && !S.ended) renderPanel(options[i].after); renderHUD(); };
    m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => pick(+b.dataset.i));
    choose.pick = pick; choose.n = options.length;
  }
  function joDilemma() {
    choose('snagsby', '“Jo’s took bad. Shivering, coughing — he’s got nowhere to sleep but a doorway. The Copying Room is warm at night and nobody goes in it, not since 1819.” He lowers his voice. “Would you let him sleep there? Mr Barnacle mustn’t ever know.”', [
      { label: 'Let Jo sleep in the Copying Room', note: 'Jo gets two more days. If Mr Barnacle finds out, it will cost you.', fn: () => { S.flags.joHidden = S.day; S.cases.jo.deadline = dl('jo') + 2; friend('snagsby', 2); SND.fx('good'); }, after: '“Bless you. Not to put too fine a point upon it — bless you.”' },
      { label: 'Say it is too dangerous', note: 'Nothing changes. Mr Snagsby will remember.', fn: () => { friend('snagsby', -1); }, after: '“No. No, you’re right, of course.” He does not look at you again today.' },
    ]);
  }
  function squeersDilemma() {
    choose('squeers', '<i>A one-eyed man in a dirty white neckcloth is waiting by your desk.</i><br><br>“Wackford Squeers, Dotheboys Hall. You have a petition about a boy of mine, Smike. A lad I fed and clothed for nothing, sir, for nothing!” He lays coins on your blotter. “Five shillings, to lose that petition down the back of something. A Christian act.”', [
      { label: 'Take the five shillings and lose the petition', note: 'Your family eats well this week. Smike goes back to Yorkshire.', path: 'dirty', fn: () => { S.money += 5; S.cases.smike.status = 'failed'; S.flags.squeersBribe = 1; SND.fx('coins'); } },
      { label: 'Push the coins back and show him the door', note: 'He will complain to Mr Barnacle, and he will never send his consent.', fn: () => { S.flags.squeersRefused = 1; S.pending = S.pending.filter(p => p.doc !== 'CONSENT'); S.arrived = S.arrived.filter(d => d !== 'CONSENT'); suspicion(1, 'Mr Squeers has complained to Mr Barnacle about “a very insolent young person”.'); } },
    ]);
  }
  function scandal() {
    const opts = [];
    if (S.allies.pancks) opts.push({ label: 'Copy your notes for Mr Pancks', note: 'He knows a man at a newspaper. If it is traced to you, you are finished.', path: 'dirty', fn: () => { S.flags.leaked = 1; suspicion(1, 'Somebody saw you at the copying desk after hours.'); } });
    opts.push({ label: 'Burn your notes in the tea-room stove', note: 'Safe. Merdle’s Bank goes on taking London’s savings.', fn: () => { S.flags.burned = 1; } });
    opts.push({ label: 'Keep them, and say nothing', note: 'For now.', fn: () => { S.flags.kept = 1; } });
    choose(null, `<i>You stand in front of your board. The red string has made a shape.</i><br><br>Merdle’s Bank is guaranteed by Lord Decimus. It is inspected by his cousin, who has never inspected anything and is asking for a pension for doing so. Half of London’s houses are mortgaged to it. And now it wants the Office’s own money.<br><br>If the bank falls, the Plornishes, the Yard, the widows — all of them fall with it.`, opts);
  }
  function barnacleDeal(a) {
    choose('barnacle', 'He looks at your half a file, then at you. “Incomplete. However.” He produces a paper of his own. “Mr Snagsby, in the Post Room, has a <i>fast mail bag</i>. He gives money to vagrants. He talks. Sign here that you have observed these… irregularities, and I shall sign your R/3. Now. As it stands.”', [
      { label: 'Sign the statement about Mr Snagsby', note: 'Amy’s father goes free today. Mr Snagsby goes to the Dead Letter Office.', path: 'dirty', fn: () => {
        S.flags.betrayed = 1; S.friend.snagsby = 0; S.done.r_sign = true; S.satchel = S.satchel.filter(d => !['FORM_R3', 'CLS_R', 'STMT', 'REPLIES'].includes(d)); S.satchel.push('R3_SIGNED'); S.got.R3_SIGNED = true; S.cases.dorrit.paths.push('dirty'); SND.fx('sign');
        toast('He signs both papers with the same pen. <b>Mr Snagsby</b> has been transferred to the Dead Letter Office, effective at once.', 'bad', 6); } },
      { label: 'Refuse', note: 'Finish the file properly, and catch him again.', fn: () => { toast('<b>Mr Barnacle:</b> “Then do not waste my time.”'); } },
    ]);
  }
  // ------------------------------------------------------------------ the Manual and the morning files
  function filesForDay(d) {
    const fixed = FILES.filter(f => f.day === d).map(f => ({ id: f.id, st: 'open' }));
    return fixed;
  }
  const FILE = (id) => FILES.find(f => f.id === id);
  function manual(mode, onPick) {
    const m = $('#modal'); const prev = overlay; overlay = 'manual';
    const body = MANUAL.map(e => `<div class="para" ${mode ? `data-p="${e.p}" tabindex="0" role="button"` : ''}><b>§ ${e.p}. ${e.title}.</b> ${e.text}</div>`).join('');
    m.innerHTML = `<div class="card manual"><h1>The Clerk’s Manual</h1><p class="mono">LONDON, 1792 · BY ORDER · ${mode ? 'CHOOSE THE PARAGRAPH YOU MEAN TO CITE' : 'READ, AND BE GUIDED'}</p>${body}<div class="row"><button class="btn" id="mOk">${mode ? 'Cite nothing' : 'Close'} <kbd>Esc</kbd></button></div></div>`;
    m.hidden = false; SND.fx('page');
    $('#mOk').onclick = () => { if (mode) { m.hidden = true; overlay = null; onPick(null); } else closeModal(); };
    if (mode) m.querySelectorAll('[data-p]').forEach(el => { const go = () => { m.hidden = true; overlay = null; onPick(MANUAL.find(x => x.p === +el.dataset.p)); }; el.onclick = go; el.onkeydown = (e) => { if (e.key === 'Enter') go(); }; });
  }
  function openFile(id) {
    const f = FILE(id), st = S.files.find(x => x.id === id);
    if (f.clue && !S.clues[f.clue]) { S.clues[f.clue] = 1; toast('<b>Something odd.</b> You note it on your board.', '', 3); }
    const m = $('#modal'); overlay = 'file'; SND.fx('page');
    const row = (k, v) => `<div class="field" style="cursor:default"><b>${k}</b><span>${v || '<i>(blank)</i>'}</span></div>`;
    m.innerHTML = `<div class="card"><p class="mono">MORNING FILE · ${st.st === 'open' ? 'AWAITING YOUR ATTENTION' : st.st.toUpperCase()}</p><h2>${f.from}</h2><p>${f.ask}</p>
      ${row('Dated', f.date)}${row('Written in', f.ink)}${row('Addressed to', f.to)}${row('Signed', f.sig)}${row('Received', f.rec)}
      ${f.note ? `<p class="facts" style="margin-top:10px">${f.note}</p>` : ''}${f.clue ? `<p class="facts" style="margin-top:10px">${f.clueText}</p>` : ''}
      <div class="row">${st.st === 'open' ? `<button class="btn" id="fObs">Obstruct it: cite the Manual <kbd>1</kbd></button><button class="btn" id="fApp">Approve and send it on <kbd>2</kbd></button>` : ''}<button class="btn" id="fNo">Put it back <kbd>Esc</kbd></button></div></div>`;
    m.hidden = false;
    $('#fNo').onclick = closeModal;
    if (st.st !== 'open') return;
    const obstruct = () => manual(true, (e) => {
      if (!e) return openFile(id);
      advance(5);
      let ok = e.kind === 'obstruct' && (e.attr === '*' ? S.archiveUsed < S.day : f.attrs.includes(e.attr));
      if (e.attr === '*' && ok) S.archiveUsed = S.day;
      if (ok) { st.st = 'obstructed'; S.zeal.obs++; SND.fx('stamp');
        const how = { nocomma: 'Returned to the petitioner, for want of a comma.', pencil: 'Declared a draft. A draft cannot be approved.', twodept: 'Referred to a third department, for its opinion. It will take years.', unsigned: 'Held until its author identifies himself to himself.', late: 'Deemed received next quarter.', '*': 'Deposited in the Archive, for review in 1846.' }[e.attr];
        say(null, `<b>§ ${e.p}.</b> ${how}${f.heart ? '<br><br><i>You think of ' + f.from.split(',')[0] + ' for a moment, and then you stop thinking of them. That is what the Office is for.</i>' : ''}${f.barnacle ? '<br><br><i>A Barnacle’s file, obstructed. That will be noticed upstairs.</i>' : ''}`);
        if (f.barnacle) setTimeout(() => suspicion(2, 'You obstructed a Barnacle. Upstairs, somebody is very surprised.'), 900);
      } else say(null, `<b>§ ${e.p}</b> does not apply to this file. ${e.kind === 'flavour' ? 'It is a beautiful paragraph, all the same.' : e.attr === '*' ? 'The Archive has already had its file today.' : 'Read the file again.'}`);
      renderPanel(); renderHUD();
    });
    const approve = () => { st.st = 'approved'; S.zeal.app++; SND.fx('sign');
      if (f.ally && !S.allies[f.ally]) { S.allies[f.ally] = 1; }
      say(null, `Approved and sent on. Somewhere in London, ${f.from.split(',')[0]} will not believe it.${f.ally ? `<br><br><b>A friend outside the Office:</b> ${ALLIES[f.ally].name}. ${ALLIES[f.ally].what}` : ''}${f.barnacle ? '<br><br><i>You approved a Barnacle’s pension. Upstairs, somebody smiles.</i>' : ''}`);
      if (f.barnacle) setTimeout(() => suspicion(-1, 'You approved a Barnacle. Upstairs, they think well of you.'), 900);
      renderPanel(); renderHUD(); };
    $('#fObs').onclick = obstruct; $('#fApp').onclick = approve;
    openFile.keys = { '1': obstruct, '2': approve };
  }
  function cite(who) {
    manual(true, (e) => {
      if (!e) return renderPanel();
      advance(5); talkUntil = now() + 2.5;
      const ok = e.kind === 'loophole' && e.room === room() && caseOpen(TIPS[e.tip].case) && !S.tips[e.tip] && e.needs.every(d => S.got[d] || held(d));
      if (ok) { S.tips[e.tip] = 1; SND.fx('stamp'); renderPanel(`${PEOPLE[who].name} reads § ${e.p} twice, looks for a way out of it, and finds none. “Very well. It is in the Manual.” <small>A loophole is open, formally impeccable. Mr Barnacle will not like it.</small>`); }
      else renderPanel(`“§ ${e.p}?” ${PEOPLE[who].name} looks at you over the top of it. “And what has that to do with anything here?”`);
    });
  }

  function offerTip(who) {
    for (const [k, T] of Object.entries(TIPS)) if (T.who === who && !S.tips[k] && caseOpen(T.case) && S.friend[who] >= T.minF && Object.keys(S.need).some(d => DOC_CASE[d] === T.case)) {
      S.tips[k] = 1; toast(`<b>A loophole.</b> ${PEOPLE[who].name} has offered you a shortcut. It is in your journal.`, 'good', 4); return T.line;
    }
    return null;
  }
  function askWhere(who) {
    const docs = Object.keys(S.need).filter(d => !S.where[d] && !S.got[d] && caseOpen(DOC_CASE[d]));
    const m = $('#modal'); overlay = 'ask';
    m.innerHTML = `<div class="card"><h2>Ask ${PEOPLE[who].name}</h2><p>Where would one get…</p><div class="grid">${docs.map(d => `<button class="act" data-d="${d}"><span class="t">${DOCS[d]} <small>${CASES[DOC_CASE[d]].name}</small></span></button>`).join('')}</div><div class="row"><button class="btn" id="aNo">Never mind</button></div></div>`;
    m.hidden = false; $('#aNo').onclick = closeModal;
    m.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      const d = b.dataset.d, true_ = ISSUER[d]; m.hidden = true; overlay = null; advance(10); idleUntil = now() + 15; talkUntil = now() + 2.5;
      const name = (r) => r === 'barnacle' ? 'Mr Barnacle Jr. himself' : `${ROOMS[r].name}, No. ${ROOMS[r].no}`;
      let line;
      if (true_ === room()) { S.where[d] = true_; line = '“That is me. You are standing in it.”'; }
      else if (S.friend[who] >= 5 || (who === 'snagsby' && S.friend[who] >= 3) || (who === 'quill' && S.flags.quillTrue)) { S.where[d] = true_; line = `“${DOCS[d]}? ${name(true_)}. Tell them I sent you.”`; }
      else if (Math.random() < 0.5) line = '“Not my department.” He or she returns to the papers, and that is that.';
      else { const rooms = Object.values(ISSUER).filter((r, i, a) => r !== true_ && r !== room() && a.indexOf(r) === i); const wrong = rooms[Math.floor(Math.random() * rooms.length)]; line = `“Try ${name(wrong)}, I believe.” <small>(Do they? They did not look up.)</small>`; S.rumours.push(`${PEOPLE[who].name} thought ${DOCS[d]} came from ${name(wrong)}.`); }
      renderPanel(line); renderHUD();
    });
  }

  // ------------------------------------------------------------------ desk tray
  function trayModal() {
    const m = $('#modal');
    const draw = () => {
      m.innerHTML = `<div class="card"><h2>Your desk tray</h2><p>The satchel holds five papers. The tray holds as many as you like, but only here.</p>
        <div class="tray"><div><span class="lbl" style="color:#6a5040">Satchel (${S.satchel.length}/${SATCHEL})</span><ul>${S.satchel.map((d, i) => `<li>${DOCS[d]}<button data-s="${i}">to tray →</button></li>`).join('') || '<li><i>empty</i></li>'}</ul></div>
        <div><span class="lbl" style="color:#6a5040">Tray (${S.tray.length})</span><ul>${S.tray.map((d, i) => `<li><button data-t="${i}" ${S.satchel.length >= SATCHEL ? 'disabled' : ''}>← take</button>${DOCS[d]}<button data-x="${i}" title="Throw away">bin</button></li>`).join('') || '<li><i>empty</i></li>'}</ul></div></div>
        <div class="row"><button class="btn" id="trayOk">Done (Esc)</button></div></div>`;
      m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { S.tray.push(S.satchel.splice(+b.dataset.s, 1)[0]); draw(); renderHUD(); });
      m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (S.satchel.length < SATCHEL) S.satchel.push(S.tray.splice(+b.dataset.t, 1)[0]); draw(); renderHUD(); });
      m.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { S.tray.splice(+b.dataset.x, 1); draw(); });
      $('#trayOk').onclick = closeModal;
    };
    m.hidden = false; overlay = 'tray'; draw();
  }

  // ------------------------------------------------------------------ dialogs / overlays (they stop the clock)
  let overlay = null, afterSay = null;
  const NAMES = { barnacle: 'Mr Barnacle Jr.', jo: 'Jo', squeers: 'Mr Wackford Squeers' };
  function portrait(who, mode = 'talk') {
    const k = who && (PEOPLE[who] ? PEOPLE[who].kind : who);
    if (!k || !CHARS[k]) return '';
    const n = CHAR_NECK[k] || -210;
    return `<svg viewBox="-62 ${n - 112} 124 150" preserveAspectRatio="xMidYMid slice">${CHARS[k][mode] || CHARS[k].idle}</svg>`;
  }
  function bar(who, inner) {
    const d = $('#dlg');
    const nm = who ? (PEOPLE[who] ? PEOPLE[who].name : NAMES[who] || '') : '';
    const pt = portrait(who);
    d.innerHTML = `<div class="dlg-frame ${pt ? '' : 'narrator'}">${pt ? `<div class="dlg-port">${pt}</div>` : ''}<div class="dlg-body">${nm ? `<div class="dlg-name">${nm}</div>` : ''}${inner}</div><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i></div>`;
    d.classList.toggle('narrow', S && S.loc.mode === 'room' && !$('#panel').hidden);
    d.hidden = false;
    const t = d.querySelector('.dlg-text'); if (t) { t.style.animation = 'none'; void t.offsetWidth; t.style.animation = `cof-typeIn ${Math.min(2.2, 0.25 + t.textContent.length / 260)}s steps(40) forwards`; }
    return d;
  }
  function say(who, html, then) {
    overlay = 'say'; afterSay = then || null;
    bar(who, `<div class="dlg-text">${html}</div><div class="dlg-opts"><button class="dopt" id="sayOk"><kbd>↵</kbd>Continue</button></div>`);
    $('#sayOk').onclick = closeModal;
  }
  function closeModal() {
    if (MG.active) return;
    const m = $('#modal'); m.hidden = true; m.innerHTML = ''; const dg = $('#dlg'); dg.hidden = true; dg.innerHTML = ''; const was = overlay; overlay = null;
    if (was === 'say' && afterSay) { const f = afterSay; afterSay = null; f(); }
    if (S.loc.mode === 'room' && !S.ended) renderPanel();
  }
  function journal(tab = 'files') {
    const m = $('#modal'); overlay = 'journal';
    const cases = Object.keys(CASES).filter(c => S.cases[c].status !== 'locked');
    let body = '';
    if (tab === 'files') body = cases.map(c => { const C = CASES[c], st = S.cases[c].status;
      const docs = Object.keys(S.need).filter(d => DOC_CASE[d] === c);
      const tips = Object.entries(TIPS).filter(([k, T]) => T.case === c && S.tips[k]);
      return `<div class="case"><h3>${C.name} <span class="state ${st === 'done' ? 'done' : st === 'failed' ? 'fail' : ''}">${st === 'open' ? 'due ' + dayName(dl(c)) + ' (day ' + dl(c) + ')' : st}</span></h3><p style="margin:0 0 4px;font-size:13.5px">${C.blurb} <i>${C.told}</i></p>
        <p class="mono" style="margin:8px 0 2px">PAPERS YOU KNOW ARE NEEDED</p><ol>${docs.map(d => `<li class="${S.got[d] ? 'got' : ''}"><b>${DOCS[d]}</b> — ${S.where[d] ? whereName(S.where[d]) : '<i>where from? ask around</i>'}${has(d) ? ' <span class="state">in satchel</span>' : S.tray.includes(d) ? ' <span class="state">in tray</span>' : ''}${S.dirty.includes(d) ? ' <span class="state fail">bought</span>' : ''}</li>`).join('')}</ol>
        <div class="tips">${tips.map(([k, T]) => `• <b>Loophole from ${PEOPLE[T.who].name}:</b> ${T.line}`).join('<br>') || '<i>No loopholes yet. Friends offer them.</i>'}</div></div>`; }).join('')
      + (S.rumours.length ? `<div class="case"><h3>Rumours</h3>${S.rumours.slice(-8).map(r => '• ' + r).join('<br>')}</div>` : '');
    if (tab === 'people') body = `<table class="t"><tr><th>Who</th><th>Friendship</th><th>Hours</th><th>Tea</th><th>Likes to hear</th></tr>${['quill', 'wobbler', 'sprodgkin', 'snagsby'].map(w => { const P = PEOPLE[w], t = P.tea;
      return `<tr><td><b>${P.name}</b><br><small>${P.title}</small></td><td>${hearts(S.friend[w])}</td><td>${P.onlyLunch ? 'receives only 1–2' : w === 'sprodgkin' ? 'signs licences 10–1; lunch 1–2' : 'lunch 1–2'}</td><td>${S.teaKnown[w] ? `${t.strength}, ${t.add}, ${t.sugar} sugar` : '<i>look at their desk, or ask Mr Snagsby</i>'}</td><td>${Object.entries((S.tastes || {})[w] || {}).map(([st, v]) => `<span style="color:${v > 0 ? '#3a6a2a' : v < 0 ? '#a8392f' : '#6a5040'}">${v > 0 ? '+' : v < 0 ? '−' : '·'} ${st}</span>`).join(', ') || '<i>talk to find out</i>'}</td></tr>`; }).join('')}</table>
      <p style="margin-top:12px"><b>Mr Barnacle Jr.</b> comes down at 11, lunches 1–2, goes home at a quarter to 4. He never enters the W.C. If he finds you idling, chatting or paying someone, suspicion rises; at 10 you are dismissed. Finishing a file entirely by the book lowers it.</p>`;
    if (tab === 'friends') {
      const al = Object.keys(S.allies);
      body = `<h3 style="font:700 22px 'Cormorant Garamond'">Friends outside the Office</h3>${al.length ? al.map(a => `<p><b>${ALLIES[a].name}.</b> ${ALLIES[a].what}</p>`).join('') : '<p><i>Nobody yet. Approve a morning file, or finish a case, and see who remembers.</i></p>'}
        <h3 style="font:700 22px 'Cormorant Garamond'">The board</h3>${Object.keys(S.clues).length ? FILES.filter(f => f.clue && S.clues[f.clue]).map(f => `<p>• ${f.clueText}</p>`).join('') : '<p><i>Nothing pinned up yet. Read your morning files carefully.</i></p>'}`;
    }
    if (tab === 'debts') { const ds = S.debts; body = ds.length ? `<table class="t"><tr><th>Owed to</th><th>For</th><th>Due</th><th>State</th></tr>${ds.map(d => `<tr><td>${PEOPLE[d.who].name}</td><td>${CASES[d.case].name}</td><td>${dayName(d.due)} (day ${d.due})</td><td>${d.paid ? 'paid' : d.snitched ? 'they talked' : 'open'}</td></tr>`).join('')}</table>` : '<p>You owe nobody anything. Yet.</p>';
      body += `<p style="margin-top:12px">Family purse: ${S.money}s. Each evening costs 3s (rent, coal, bread). Wages of 25s come on Friday evening. ${S.hungry ? `Your family has gone without ${S.hungry} time${S.hungry > 1 ? 's' : ''}.` : ''}</p>`; }
    m.innerHTML = `<div class="card" style="max-width:980px"><h1>Journal</h1><div class="tabs">${[['files', 'Files'], ['people', 'Colleagues'], ['debts', 'Debts & family'], ['friends', 'Friends & the board']].map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div>${body}<div class="row"><button class="btn" id="jOk">Close <kbd>J</kbd></button></div></div>`;
    m.hidden = false; m.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => journal(b.dataset.tab)); $('#jOk').onclick = closeModal;
  }
  function pause() {
    const m = $('#modal'); overlay = 'pause';
    m.innerHTML = `<div class="card"><h1>Paused</h1><p>The clock has stopped, which never happens in this office.</p>
      <p><b>Keys:</b> M sound on/off · ← → walk on tiptoe · ↓ crouch behind a plant · ↑ or E open a door / speak to Mr Barnacle · 1–9 choose · Esc leave a room · J journal · P pause</p>
      <div class="opt"><span>Pace</span><button data-p="1" class="${S.pace === 1 ? 'on' : ''}">Office (20 min a day)</button><button data-p="2" class="${S.pace === 2 ? 'on' : ''}">Brisk (10 min)</button></div>
      <div class="row"><button class="btn" id="pOk">Back to work</button><button class="btn" id="pNew">Start again</button><button class="btn" id="pFull">${root.classList.contains('is-full') ? 'Leave full screen' : 'Full screen'}</button>${opts.exitHref ? `<a class="btn" href="${opts.exitHref}">${opts.exitLabel || 'Leave the Office'}</a>` : ''}</div></div>`;
    m.hidden = false; $('#pFull').onclick = () => { root.classList.toggle('is-full'); fit(); pause(); }; $('#pOk').onclick = closeModal; $('#pNew').onclick = () => { try { localStorage.removeItem(SAVE); } catch (e) {} opts.restart ? opts.restart() : location.reload(); };
    m.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { S.pace = +b.dataset.p; pause(); });
  }

  // ------------------------------------------------------------------ movement & rooms
  const keys = {};
  function nearDoor() { let best = -1, bd = 70; DOOR_X.forEach((x, i) => { const d = Math.abs(player.x - x); if (d < bd) { bd = d; best = i; } }); return best; }
  function enterDoor(i) {
    const r = FACES[S.loc.face].rooms[i];
    S.loc = { mode: 'room', room: r, face: S.loc.face, x: DOOR_X[i] }; lastSay = ''; beatThisVisit = false; SND.fx('door');
    $('#scene').className = ''; void $('#scene').offsetWidth; $('#scene').className = 'fade';
    enterScene();
    if (!S.seen[r] && ROOMS[r].intro && !ROOMS[r].who) { S.seen[r] = 1; }
    if (S.b.on && S.b.room === r) barnacleMeets(true);
    if (r === 'office' && Object.keys(S.clues).length >= 3 && !S.flags.scandalAsked) { S.flags.scandalAsked = 1; setTimeout(scandal, 300); }
  }
  function leaveRoom() {
    if (MG.active) return;
    S.loc = { mode: 'corridor', face: S.loc.face, x: S.loc.x }; player.x = S.loc.x; player.walking = false; player.hidden = false; SND.fx('door');
    $('#scene').className = ''; void $('#scene').offsetWidth; $('#scene').className = 'fade';
    enterScene();
  }
  let flipping = false;
  function turnCorner(dir) {
    if (flipping) return; flipping = true; SND.fx('turn');
    const sc = $('#scene'), cn = $('#corner'); sc.className = dir > 0 ? 'flipOutL' : 'flipOutR';
    $('#prompt').style.display = 'none'; player.walking = false;
    const nf = (S.loc.face + (dir > 0 ? 1 : 3)) % 4;
    cn.innerHTML = `<small>round the corner, through the dark</small><b>Side ${FACES[nf].name}</b><span>${FACES[nf].rooms.map(r => 'No. ' + ROOMS[r].no + ' ' + ROOMS[r].name).join(' · ')}</span>`;
    cn.className = 'on';
    setTimeout(() => {
      S.loc.face = nf; player.x = dir > 0 ? 175 : 1265; player.dir = dir; S.loc.x = player.x;
      enterScene(); sc.className = dir > 0 ? 'flipInL' : 'flipInR';
      setTimeout(() => { sc.className = ''; flipping = false; }, 560);
      setTimeout(() => { cn.className = ''; }, 1500);
    }, 560);
  }
  let stepT = 0, bStep = 0, alertWas = 0;
  function corridorUpdate(dt) {
    if (now() < freezeUntil || flipping) { player.walking = false; return; }
    let v = 0; if (keys.ArrowLeft || keys.a) v -= 1; if (keys.ArrowRight || keys.d) v += 1;
    player.walking = v !== 0; if (v) { player.dir = v; player.hidden = false; }
    player.x += v * 250 * dt;
    if (v) { stepT += dt; if (stepT > 0.27) { stepT = 0; SND.fx('tiptoe'); } }
    if (player.x < 85) { player.x = 85; return turnCorner(-1); }
    if (player.x > 1355) { player.x = 1355; return turnCorner(1); }
    S.loc.x = player.x;
    // prompt
    const pr = $('#prompt'); const di = nearDoor();
    const bNear = S.b.on && !S.b.room && S.b.face === S.loc.face && Math.abs(S.b.x - player.x) < 140;
    if (bNear) { pr.style.display = 'block'; pr.style.left = S.b.x + 'px'; pr.style.top = '300px'; pr.innerHTML = '<kbd>E</kbd>Speak to Mr Barnacle'; }
    else if (di >= 0) { const r = FACES[S.loc.face].rooms[di]; pr.style.display = 'block'; pr.style.left = DOOR_X[di] + 'px'; pr.style.top = '190px'; pr.innerHTML = `<kbd>↑</kbd>No. ${ROOMS[r].no} · ${ROOMS[r].name}`; }
    else if (Math.abs(player.x - HIDE_X) < 60) { pr.style.display = 'block'; pr.style.left = HIDE_X + 'px'; pr.style.top = '300px'; pr.innerHTML = player.hidden ? 'Hidden. Keep still.' : '<kbd>↓</kbd>Crouch behind it'; }
    else if (Math.abs(player.x - NICHE_X) < 80) { pr.style.display = 'block'; pr.style.left = NICHE_X + 'px'; pr.style.top = '200px'; pr.innerHTML = 'Under repair. The upper floor is closed.'; }
    else if (player.x < 230 || player.x > 1210) { pr.style.display = 'block'; pr.style.left = (player.x < 230 ? 170 : 1270) + 'px'; pr.style.top = '220px'; pr.innerHTML = `${player.x < 230 ? '← keep walking' : 'keep walking →'} to side ${FACES[(S.loc.face + (player.x < 150 ? 3 : 1)) % 4].name}`; }
    else pr.style.display = 'none';
  }
  function tryEnter() {
    if (S.loc.mode !== 'corridor' || flipping) return;
    const bNear = S.b.on && !S.b.room && S.b.face === S.loc.face && Math.abs(S.b.x - player.x) < 140;
    if (bNear) return talkBarnacle();
    const di = nearDoor(); if (di >= 0) enterDoor(di);
  }

  // ------------------------------------------------------------------ Mr Barnacle Jr.
  function barnaclePresent() { const h = hour(); return S.day >= 2 && ((h >= 11 && h < 13) || (h >= 14 && h < 15.75)); }
  function pickTarget() {
    const f = Math.random() < 0.45 ? S.loc.face : Math.floor(Math.random() * 4);
    let d = Math.floor(Math.random() * 3); if (FACES[f].rooms[d] === 'wc') d = (d + 1) % 3;
    S.b.target = { face: f, door: Math.random() < 0.2 ? -1 : d, x: 200 + Math.random() * 1000 };
  }
  function barnacleUpdate(dt) {
    const B = S.b; const should = barnaclePresent();
    if (should && !B.on) { Object.assign(B, { on: true, face: Math.floor(Math.random() * 4), x: NICHE_X, room: null, timer: 0, alert: 0, paused: 0 }); pickTarget(); if (S.allies.pancks) toast(`A note from Pancks, slipped under your door earlier: <i>“B. comes down on side ${['I', 'II', 'III', 'IV'][B.face]}.”</i>`, '', 4); else if (B.face === S.loc.face) toast('Footsteps on the stairs. <b>Mr Barnacle Jr.</b> has come down.', '', 3); renderHUD(); }
    if (!should && B.on) { B.on = false; B.room = null; renderHUD(); if (S.loc.mode === 'corridor') drawCorridor(); }
    if (!B.on) { $('#dim').style.opacity = 0; return; }
    B.cool = Math.max(0, B.cool - dt);
    if (B.room) { B.timer -= dt; if (B.timer <= 0) { const i = FACES[B.face].rooms.indexOf(B.room); B.x = DOOR_X[i]; B.room = null; pickTarget(); renderHUD(); } return; }
    if (!B.target) pickTarget();
    const T = B.target; const sp = 105 * dt;
    if (!(B.paused > 0)) { bStep += dt; if (bStep > 0.5) { bStep = 0;
      const fd = (B.face - S.loc.face + 4) % 4;
      if (fd === 0) SND.fx('barnacle', S.loc.mode === 'corridor' ? Math.max(0.15, 1 - Math.abs(B.x - player.x) / 1300) : 0.35, S.loc.mode !== 'corridor');
      else if (fd === 1 || fd === 3) SND.fx('barnacle', 0.22, true); } }
    if (B.paused > 0) { B.paused -= dt; if (B.paused < 0.8 && !B.turned) { B.dir = -(B.dir || 1); B.turned = true; } if (B.paused <= 0) B.dir = B.dir0 || B.dir; }
    else if (Math.random() < dt * 0.12) { B.paused = 2.2; B.turned = false; B.dir0 = B.dir; }
    if (B.paused > 0) { warnCheck(B, T); return; }
    if (T.face !== B.face) {
      const diff = (T.face - B.face + 4) % 4; B.dir = diff === 3 ? -1 : 1; B.x += B.dir * sp;
      if (B.x > 1420) { B.face = (B.face + 1) % 4; B.x = 20; renderHUD(); } else if (B.x < 20) { B.face = (B.face + 3) % 4; B.x = 1420; renderHUD(); }
    } else {
      const tx = T.door >= 0 ? DOOR_X[T.door] : T.x; const dx = tx - B.x; B.dir = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) <= sp) { B.x = tx; if (T.door >= 0) { B.room = FACES[B.face].rooms[T.door]; B.timer = 10 + Math.random() * 15; renderHUD(); if (S.loc.mode === 'room' && room() === B.room) barnacleMeets(false); } else pickTarget(); }
      else B.x += B.dir * sp;
    }
    // he looks; the clerk is seen if in front of him, heard if right behind him
    const sameFace = S.loc.mode === 'corridor' && B.face === S.loc.face && !flipping && !overlay;
    if (sameFace && B.cool <= 0 && !player.hidden) {
      const dx = player.x - B.x, ahead = Math.sign(dx) === (B.dir || 1) || B.paused > 0, d = Math.abs(dx);
      if (ahead && d < 560) B.alert += dt * (d < 200 ? 1.4 : 0.75);
      else if (d < 90) B.alert += dt * 0.8;
      else B.alert = Math.max(0, B.alert - dt * 0.5);
    } else B.alert = Math.max(0, (B.alert || 0) - dt * 0.6);
    if (B.alert > 0.5 && alertWas <= 0.5) SND.fx('alert'); alertWas = B.alert;
    if (B.alert >= 1) { B.alert = 0; B.cool = 25; inspect('corridor'); }
    warnCheck(B, T);
  }
  function warnCheck(B, T) {
    const warn = S.loc.mode === 'room' && T && T.face === S.loc.face && B.face === S.loc.face && T.door >= 0 && FACES[B.face].rooms[T.door] === room() && Math.abs(DOOR_X[T.door] - B.x) < (S.allies.jo ? 600 : 280);
    $('#dim').style.opacity = warn ? .35 : 0;
    if (warn && !barnacleUpdate.warned) { barnacleUpdate.warned = true; toast('Footsteps in the corridor, coming this way…', 'bad', 2.5); }
    if (!warn) barnacleUpdate.warned = false;
  }
  function inspect(where) {
    const dirtyHeld = S.satchel.filter(d => S.dirty.includes(d));
    freezeUntil = now() + 1.8; player.walking = false; SND.fx('caught');
    if (dirtyHeld.length) {
      for (const d of dirtyHeld) { S.satchel.splice(S.satchel.indexOf(d), 1); S.dirty = S.dirty.filter(x => x !== d); delete S.got[d]; for (const a of ACTIONS) if (a.gives.includes(d)) delete S.done[a.id]; }
      suspicion(2, `“And what is <i>this</i>?” Mr Barnacle confiscates ${dirtyHeld.map(d => DOCS[d]).join(', ')}. Bought papers have a smell.`);
    } else if (!S.satchel.some(d => !d.startsWith('TEA_'))) suspicion(1, '“Creeping about empty-handed? On the Office’s time?” — Mr Barnacle Jr.');
    else { toast('<b>Mr Barnacle</b> makes you explain every paper in your satchel, one by one. <b>20 minutes lost.</b>', 'bad', 4); advance(20); }
    renderHUD();
  }
  function barnacleMeets(youCameIn) {
    if (room() === 'wc') return;
    $('#dim').style.opacity = 0; drawRoom();
    if (S.satchel.some(d => S.dirty.includes(d))) { MG.abort(); return inspect('room'); }
    if (now() < idleUntil && !youCameIn) { MG.abort(); return suspicion(1, '“Chatting? Helping with little chores? On the Office’s time?” — Mr Barnacle Jr.'); }
    toast(youCameIn ? 'Mr Barnacle Jr. is in here, looking at a shelf as if it owed him money.' : 'The door opens. <b>Mr Barnacle Jr.</b> looks at you, at the room, and at you again. Then he goes.', '', 3.5);
  }
  function talkBarnacle() {
    const acts = visibleActs('barnacle');
    if (!acts.length) { suspicion(S.satchel.length ? 0 : 1, '“Well? Speak up. No? Then why are you in my way?”'); if (S.satchel.length) toast('<b>Mr Barnacle:</b> “I am extremely busy.”'); return; }
    const a = acts[0]; const miss = missingFor(a);
    if (miss.length) {
      if (a.id === 'r_sign' && !S.flags.dealOffered && S.satchel.includes('FORM_R3')) { S.flags.dealOffered = 1; S.b.cool = 30; return barnacleDeal(a); }
      suspicion(1, '“You stop me in a corridor with half a file?” — Mr Barnacle Jr.'); return;
    }
    apply(a, 1); S.b.cool = 30;
    say('barnacle', 'He takes the R/3, reads none of it, and signs with a flourish. “Very proper. Very complete. Remember, young man: I see everything.”');
    suspicion(-1, 'A complete file, presented properly.');
  }

  // ------------------------------------------------------------------ days
  function startDay() {
    S.t = 0; lastSay = ''; S.daily = { chore: {}, tea: {}, gossip: 0, talk: {} }; S.files = filesForDay(S.day); S.zeal = { obs: 0, app: 0 };
    S.loc = { mode: 'room', room: 'office', face: 0, x: DOOR_X[1] }; player.x = DOOR_X[1];
    Object.assign(S.b, { on: false, room: null, target: null });
    const arrived = S.pending.filter(p => p.day <= S.day); S.pending = S.pending.filter(p => p.day > S.day); arrived.forEach(p => S.arrived.push(p.doc));
    save(); enterScene();
    const msgs = [];
    if (arrived.length) msgs.push('Post has come for you: ' + arrived.map(p => DOCS[p.doc]).join(', ') + '. Collect it at the Post Room.');
    for (const d of S.debts) if (!d.paid && d.due === S.day) msgs.push(`${PEOPLE[d.who].name} sends word: “a small matter between us”. Return the favour today or tomorrow.`);
    if (S.flags.joHidden) S.allies.jo = 1;
    if (S.flags.joHidden && S.flags.joHidden === S.day - 1) { if (Math.random() < 0.4) setTimeout(() => suspicion(2, 'Mr Barnacle found a boy asleep under the copying desks. He has your name from somebody.'), 900); else msgs.push('Jo slept in the Copying Room. Nobody noticed. He is a little better.'); }
    if (caseOpen('jo') && S.day >= 4 && !S.flags.joHidden) msgs.push('Jo is coughing in the Waiting Room. He looks worse than yesterday.');
    if (caseOpen('smike') && S.day >= 5 && !S.flags.squeersMet && !S.got.G2_SIGNED && !S.got.RECEIPT_S) { S.flags.squeersMet = 1; setTimeout(squeersDilemma, 700); }
    if (S.files.length) msgs.push(`${S.files.length} morning file${S.files.length > 1 ? 's' : ''} on your desk.`);
    if (msgs.length) setTimeout(() => toast(msgs.join('<br>'), '', 6), 600);
  }
  let dayEnding = false;
  function endDay() {
    if (S.ended || dayEnding) return;
    dayEnding = true; MG.abort(); S.t = 360; $('#dim').style.opacity = 0; $('#prompt').style.display = 'none';
    if (overlay && overlay !== 'evening') { $('#modal').hidden = true; overlay = null; }
    const lines = [];
    // tea goes cold
    S.satchel = S.satchel.filter(d => !d.startsWith('TEA_'));
    // deadlines
    for (const [c, C] of Object.entries(CASES)) if (caseOpen(c) && dl(c) <= S.day) { S.cases[c].status = 'failed'; lines.push(`<b>${C.name}</b> was not finished in time. ${C.petitioner} has gone, and will not come back.`); }
    // debts not paid → they talk
    for (const d of S.debts) if (!d.paid && !d.snitched && S.day >= d.due + 1) { d.snitched = true; friend(d.who, -2); S.susp = Math.min(10, S.susp + 2); lines.push(`${PEOPLE[d.who].name} mentioned your little arrangement to Mr Barnacle. <b>Suspicion +2.</b>`); }
    // money
    const z = S.zeal; let zl = '';
    if (z.obs || z.app) {
      if (z.obs) { S.money += 2 * z.obs; zl += `Zeal allowance for ${z.obs} file${z.obs > 1 ? 's' : ''} obstructed: +${2 * z.obs}s. `; }
      if (z.app > z.obs) { S.susp = Math.min(10, S.susp + 1); zl += 'Mr Barnacle has noticed a worrying tendency to approve things. <b>Suspicion +1.</b>'; }
      else if (z.obs >= 2 && !z.app) { S.susp = Math.max(0, S.susp - 1); zl += 'Mr Barnacle is pleased with your out-tray. <b>Suspicion −1.</b>'; }
      lines.push(zl);
    }
    const untouched = S.files.filter(f => f.st === 'open').length; if (untouched) lines.push(`${untouched} morning file${untouched > 1 ? 's' : ''} left untouched. Nobody notices. That, too, is how it is done.`);
    if (S.allies.plornish && S.day % 5 === 0) { S.money += 2; lines.push('A loaf and two shillings on your doorstep, from the Plornishes.'); }
    if (S.day === 7) { const cost = S.allies.bangham ? 2 : 6; S.money -= cost; lines.push(`Your son has a fever. The medicine costs ${cost}s${S.allies.bangham ? ' — Mr Bangham, the chemist, will take no more than cost.' : '.'}`); S.flags.fever = 1; }
    S.money -= 3; let pay = '';
    if (S.day % 5 === 0) { S.money += 25; pay = ' It is Friday: wages of 25s.'; if (S.flags.loan === 1) { S.money -= 5; S.flags.loan = 2; pay += ' 5s back to Mr Sprodgkin’s float.'; } }
    let fam = '';
    if (S.money < 0) { S.hungry++; fam = 'There was not enough for supper. The children went to bed hungry and did not complain, which was worse.'; }
    else fam = ['Your wife asks how the office was. You say: long.', 'Supper: bread, dripping, a little tea. The youngest falls asleep at the table.', 'The coal is nearly gone. Your wife says nothing about it, twice.', 'Your son asks what the office does. You think about it for a long time.'][S.day % 4];
    lines.push(`Evening expenses 3s.${pay} Purse: <b>${S.money}s</b>.`);
    overlay = 'evening';
    const end = S.susp >= 10 ? dismissed : (S.day >= 12 || (S.day >= 3 && ['jo', 'smike', 'dorrit'].every(c => S.cases[c].status !== 'open'))) ? ending : null;
    const m = $('#modal');
    m.innerHTML = `<div class="card"><h1>${dayName(S.day)} evening</h1><p class="mono">DAY ${S.day} · HOME, A ROOM IN BLEEDING HEART YARD</p><p><i>${fam}</i></p>${lines.map(l => `<p>${l}</p>`).join('')}
      <div class="row"><button class="btn" id="eOk">${end ? 'Continue' : 'To bed'} <kbd>Enter</kbd></button></div></div>`;
    m.hidden = false; $('#panel').hidden = true; $('#eOk').focus();
    $('#eOk').onclick = () => { m.hidden = true; overlay = null; dayEnding = false; if (end) return end(); S.day++; if (S.day === 3) return actTwo(); startDay(); };
  }
  function actTwo() {
    for (const c of ['jo', 'smike', 'dorrit']) openCase(c);
    startDay();
    say('tuttle', `<i>Wednesday. Mr Tuttle’s room is empty; his things are gone. On your desk, three new files and a note.</i><br><br>“My boy — I have retired. Forty years is enough for anyone, and too much for me. You will find three files on your desk: a boy called Jo who must not be moved on again, a young man called Smike who wants to leave a school, and Miss Dorrit’s father, who has been in the Marshalsea since before you were born. Jo first, I think. He is not well. Keep your satchel light and your conscience lighter. — T.”<br><br><i>The petitioners are waiting in Room 1.</i>`);
  }
  function checkActEnd() {
    if (S.day >= 3 && ['jo', 'smike', 'dorrit'].every(c => S.cases[c].status !== 'open')) setTimeout(() => { if (!S.ended) { overlay = null; ending(); } }, 2500);
  }
  function ending() {
    S.ended = true; save();
    const res = Object.entries(CASES).map(([c, C]) => { const st = S.cases[c]; const ways = [...new Set(st.paths.filter(p => p !== 'none'))]; return `<tr><td><b>${C.name}</b></td><td>${st.status === 'done' ? 'done' : st.status === 'failed' ? 'failed' : 'unfinished'}</td><td>${ways.join(', ') || '—'}</td></tr>`; }).join('');
    const saved = ['doyce', 'jo', 'smike', 'dorrit'].filter(c => S.cases[c].status === 'done').length;
    const dirty = S.debts.length; const verdict = saved === 4 && !dirty && !S.hungry ? 'A quiet clerk. Everyone got through, and the office did not notice you, which is the highest praise it gives.' : saved === 4 && dirty ? 'Everyone got through. Some of how they got through you would rather not tell your wife.' : dirty >= 3 ? 'You have learned how things are done here. That is what frightens you.' : S.hungry ? 'You saved strangers and let your own go hungry. Your wife does not say so.' : 'Not everyone got through. Nobody ever does.';
    const m = $('#modal'); overlay = 'end';
    m.innerHTML = `<div class="card"><h1>End of the demo</h1><p><i>${verdict}</i></p><table class="t"><tr><th>File</th><th>Result</th><th>Ways used</th></tr>${res}</table>
      ${[S.flags.betrayed ? 'You sold Mr Snagsby for a signature. He writes to you once, from the Dead Letter Office, to say there are no hard feelings. There are.' : '', S.flags.joHidden ? 'For two nights, a boy slept warm under the copying desks.' : '', S.flags.squeersBribe ? 'Five shillings from Mr Squeers bought a good dinner. Somewhere in Yorkshire, Smike went back.' : '', S.flags.pellDone ? 'Miss Quill has filed Arthur Pell under P, at last.' : '', S.flags.leaked ? 'Mr Pancks has your notes about Merdle’s Bank. Act III will begin with a newspaper.' : S.flags.burned ? 'You burned your notes about Merdle’s Bank. The stove was very warm that afternoon.' : S.flags.kept ? 'Your notes about Merdle’s Bank are in your coat. They feel heavier every day.' : Object.keys(S.clues).length ? 'Something about Merdle’s Bank is wrong. You have not yet worked out what.' : '', Object.keys(S.allies).length ? 'Friends outside the Office: ' + Object.keys(S.allies).map(a => ALLIES[a].name).join(', ') + '.' : ''].filter(Boolean).map(x => `<p><i>${x}</i></p>`).join('')}
      <p style="margin-top:12px">Suspicion ${S.susp}/10 · purse ${S.money}s · debts ${dirty} · nights without supper ${S.hungry}</p>
      <p><b>Act III</b> — the tape comes off the stairs, ten files land on your desk, and Mr Barnacle no longer goes home at a quarter to four. <i>Not in this demo.</i></p>
      <div class="row"><button class="btn" id="nNew">Play again</button></div></div>`;
    m.hidden = false; $('#nNew').onclick = () => { try { localStorage.removeItem(SAVE); } catch (e) {} opts.restart ? opts.restart() : location.reload(); };
  }
  function dismissed() {
    if (S.ended) return; S.ended = true; MG.abort(); save();
    const m = $('#modal'); overlay = 'end';
    m.innerHTML = `<div class="card"><h1>Dismissed</h1><p>Mr Barnacle Jr. calls you upstairs. He does not ask you to sit. “The Office,” he says, “has no further need of your… energy.” Your desk is cleared by four. Somebody else will have it by Monday.</p><p class="mono">SUSPICION 10/10</p><div class="row"><button class="btn" id="nNew">Try again</button></div></div>`;
    m.hidden = false; $('#nNew').onclick = () => { try { localStorage.removeItem(SAVE); } catch (e) {} opts.restart ? opts.restart() : location.reload(); };
  }

  // ------------------------------------------------------------------ title
  function title() {
    const old = load(); const m = $('#modal'); overlay = 'title';
    setScene('face0'); $('#layerBack').innerHTML = ''; $('#layerFront').innerHTML = charG('you', 'idle', 700, FLOOR_Y, CS) + charG('barnacle', 'idle', 1240, FLOOR_Y, CS, -1);
    m.innerHTML = `<div class="card" style="max-width:760px"><p class="mono">A DEMO · AFTER CHARLES DICKENS</p><h1 style="font-size:58px">The Circumlocution Office</h1>
      <p><i>“Whatever was required to be done, the Circumlocution Office was beforehand with all the public departments in the art of perceiving — HOW NOT TO DO IT.”</i></p>
      <p>You are a new clerk of the third class. Walk the corridors, carry the papers, make friends, find the loopholes — or pay. Four petitioners are waiting. Mr Barnacle Jr. is watching.</p>
      <div class="opt"><span>Pace</span><button data-p="1" class="on">Office day (20 min)</button><button data-p="2">Brisk (10 min)</button></div>
      <div class="row">${old && !old.ended ? '<button class="btn" id="tCont">Continue (day ' + old.day + ')</button>' : ''}<button class="btn" id="tNew">New game</button></div>
      ${opts.exitHref ? `<p style="margin-top:6px"><a class="btn" href="${opts.exitHref}">${opts.exitLabel || 'Leave the Office'}</a></p>` : ''}<p class="mono" style="margin-top:14px">← → TIPTOE · ↓ HIDE · ↑ DOORS · 1–9 CHOOSE · ESC LEAVE · J JOURNAL · P PAUSE</p></div>`;
    m.hidden = false; let pace = 1;
    m.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { pace = +b.dataset.p; m.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#tNew').onclick = () => { SND.start(); S = fresh(pace); openCase('doyce'); m.hidden = true; overlay = null; startDay(); intro(); };
    if ($('#tCont')) $('#tCont').onclick = () => { SND.start(); S = old; m.hidden = true; overlay = null; startDay(); };
  }
  function intro() {
    say('tuttle', `So you are the new one. Sit down — no, not there, that chair has been waiting for a form since 1811.<br><br>I am Tuttle. This was my desk for forty years and it is yours from Thursday. Until then you have me, and you have <b>Mr Doyce</b>, an engineer in the Waiting Room, who wants a patent. He has wanted it for twelve years. Get it for him by <b>tomorrow evening</b>. All he knows is that the Post Room registers patents. The rest you must find out.<br><br>Walk with <b>← →</b>, open doors with <b>↑</b>, crouch behind a plant with <b>↓</b>, choose with the <b>number keys</b>. Your satchel holds <b>five papers</b>; this desk tray holds the rest. The <b>Journal (J)</b> keeps what you have learned. Mr Barnacle Jr. does not come down today. Tomorrow he will.`,
      () => say('tuttle', 'Take his petition first: Waiting Room, No. 1, along to the left. Then ask at the Post Room. And come and see me in No. 11, round the far side, when you want to know how things are <i>really</i> done.'));
  }

  // ------------------------------------------------------------------ loop & input
  let last = performance.now();
  let rafId = 0;
  function frame(t) {
    if (dead) return;
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (S && !S.ended && !overlay) {
      S.t += dt * SPEED * S.pace;
      if (S.t >= 360) endDay();
      else {
        barnacleUpdate(dt);
        if (S.loc.mode === 'corridor') { corridorUpdate(dt); placeCorridor(); }
        else { $('#prompt').style.display = 'none'; if (roomKey() !== drawRoom.key) { drawRoom(); renderPanel(); } }
        frame.acc = (frame.acc || 0) + dt; if (frame.acc > 0.5) { frame.acc = 0; renderHUD(); if (S.loc.mode === 'room' && !MG.active) refreshPanelIfChanged(); }
      }
    } else if (S && S.loc.mode === 'corridor') { player.walking = false; placeCorridor(); }
    rafId = requestAnimationFrame(frame);
  }
  let panelSig = '';
  function refreshPanelIfChanged() { const sig = Math.floor(hour() * 4) + '|' + S.money + '|' + S.satchel.join(); if (sig !== panelSig) { panelSig = sig; renderPanel(); } }
  on(window, 'keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (overlay === 'title') return;
    if (overlay === 'file') { if (openFile.keys && openFile.keys[k]) { const f = openFile.keys[k]; openFile.keys = null; return f(); } if (k === 'Escape') { e.preventDefault(); closeModal(); } return; }
    if (overlay === 'manual') { if (k === 'Escape') { e.preventDefault(); $('#mOk').click(); } return; }
    if (overlay === 'talk') { if (/^[1-9]$/.test(k) && talk.keys) talk.keys(+k); else if (k === 'Escape' || ((k === 'Enter' || k === ' ') && !talk.keys)) { e.preventDefault(); closeModal(); } return; }
    if (overlay === 'choice') { if (/^[1-9]$/.test(k) && +k <= choose.n) choose.pick(+k - 1); return; }
    if (overlay === 'say' && (k === 'Enter' || k === ' ' || k === 'Escape')) { e.preventDefault(); return closeModal(); }
    if (overlay === 'evening' && (k === 'Enter' || k === ' ')) { e.preventDefault(); return $('#eOk').click(); }
    if (overlay && overlay !== 'end' && overlay !== 'title') {
      if ((overlay === 'journal' && k === 'j') || (overlay === 'pause' && k === 'p') || k === 'Escape') { e.preventDefault(); return closeModal(); }
      return;
    }
    if (MG.active) { if (MG.key(k)) e.preventDefault(); return; }
    if (!S || S.ended) return;
    keys[k] = true;
    if (k === 'j') return journal();
    if (k === 'p') return pause();
    if (k === 'b') return manual(false);
    if (k === 'm') { const mu = SND.toggle(); toast(mu ? 'Sound off (M)' : 'Sound on (M)', '', 1.5); if (!mu) enterScene(); return; }
    if (S.loc.mode === 'corridor') { if (k === 'ArrowUp' || k === 'w' || k === 'e') { e.preventDefault(); tryEnter(); }
      if ((k === 'ArrowDown' || k === 's') && Math.abs(player.x - HIDE_X) < 60) { e.preventDefault(); player.hidden = true; player.x = HIDE_X; } if (k === 'ArrowLeft' || k === 'ArrowRight') e.preventDefault(); }
    else {
      if (k === 'Escape' || k === 'ArrowDown' || k === 's') return leaveRoom();
      if (k === 't') { const w = ROOMS[room()].who; if (w && TASTE[w] && present(w) && !(w === 'snagsby' && S.flags.betrayed)) return talk(w); }
      if (/^[1-9]$/.test(k)) { const f = panelActs[+k - 1]; if (f) f(); }
    }
  });
  on(window, 'keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = false; });
  on(window, 'blur', () => { for (const k in keys) keys[k] = false; });
  $('#bJournal').onclick = () => { if (!overlay && S) journal(); };
  $('#bPause').onclick = () => { if (!overlay && S) pause(); };
  $('#bManual').onclick = () => { if (!overlay && S) manual(false); };

  function fit() {
    if (dead) return;
    const full = root.classList.contains('is-full');
    const w = full ? innerWidth : root.clientWidth, h = full ? innerHeight : innerHeight * 0.94;
    const k = Math.min(w / 1440, h / 760);
    const st = $('#stage'); st.style.transform = `scale(${k})`;
    st.style.left = full ? ((innerWidth - 1440 * k) / 2) + 'px' : '0px'; st.style.top = full ? ((innerHeight - 760 * k) / 2) + 'px' : '0px';
    const wr = $('#wrap'); wr.style.height = (760 * k) + 'px'; if (!full) wr.style.width = (1440 * k) + 'px';
  }
  on(window, 'resize', fit); fit();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null; if (ro) { ro.observe(root); offs.push(() => ro.disconnect()); }
  $('#chardefs').innerHTML = CHAR_DEFS;
  // touch: tap the left/right third of the corridor to walk, the middle to open a door
  let touchDir = 0;
  $('#sceneBox').addEventListener('pointerdown', (e) => { if (overlay || !S || S.loc.mode !== 'corridor') return; const r = $('#sceneBox').getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width; const px = player.x / 1440;
    if (Math.abs(fx - px) < 0.06) return tryEnter(); touchDir = fx < px ? -1 : 1; keys[touchDir < 0 ? 'ArrowLeft' : 'ArrowRight'] = true; });
  on(window, 'pointerup', () => { keys.ArrowLeft = keys.ArrowRight = false; });

  const __debug = { get S() { return S; }, set S(v) { S = v; }, startDay, endDay, enterDoor, leaveRoom, doAction: (id) => doAction(ACTIONS.find(a => a.id === id)), journal, closeModal, ending, player };
  if (opts.debug) window.__CO = Object.assign(__debug, { CO, MG, SND });
  title();
  rafId = requestAnimationFrame(frame);
  return () => { dead = true; cancelAnimationFrame(rafId); offs.forEach((f) => f()); try { MG.abort(); } catch (e) {} SND.shutdown(); root.innerHTML = ''; };
}
