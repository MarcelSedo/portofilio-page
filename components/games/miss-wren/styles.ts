// All styles for Miss Wren's Home. Everything is scoped under .mw-root.
// The game is laid out on a fixed 1440 x 900 stage that is scaled to fit the window.

export const STYLES = `
.mw-root {
  --walnut: #1a0f08; --brass: #c89d54; --brass-l: #ebd09b; --brass-d: #6e501e;
  --paper: #f1e6cc; --paper-2: #e4d3ae; --ink: #22190f; --ink-soft: #5a4a36;
  --crimson: #8c2323; --green: #0f3a2a; --teal: #5ec4b6;
  --display: var(--tt-display, "Cormorant Garamond", Georgia, serif);
  --text: var(--tt-text, "Libre Baskerville", Georgia, serif);
  --note: var(--tt-note, "IM Fell English", Georgia, serif);
  --mono: var(--tt-mono, "JetBrains Mono", ui-monospace, monospace);
  --hand: var(--tt-hand, "Caveat", "Segoe Print", cursive);
  width: 100%; background: #0b0603; color: #eee3cf; font-family: var(--text);
}
.mw-root *, .mw-root *::before, .mw-root *::after { box-sizing: border-box; }
.mw-root button { font: inherit; color: inherit; }
.mw-root button:focus-visible, .mw-root [tabindex]:focus-visible { outline: 2px dashed var(--brass-l); outline-offset: 3px; }
.mw-fit { position: relative; width: 100%; aspect-ratio: 1440 / 900; max-height: 100dvh; min-height: 320px; overflow: hidden; background: #0b0603; }
.mw-stage { position: absolute; left: 0; top: 0; width: 1440px; height: 900px; transform-origin: 0 0; overflow: hidden; background: #120a05; }
.mw-scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.mw-abs { position: absolute; }

/* ---------- menu */
.mw-nav { position: absolute; top: 16px; right: 24px; z-index: 30; display: flex; align-items: center; gap: 6px; background: linear-gradient(#3b2214, #22130a); border: 1.5px solid var(--brass); padding: 6px 8px; box-shadow: 0 10px 24px rgba(0,0,0,.7); }
.mw-nav-btn { display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 64px; min-height: 52px; justify-content: center; background: transparent; border: 1px solid transparent; color: var(--brass-l) !important; font: 500 10px var(--mono) !important; letter-spacing: .06em; cursor: pointer; }
.mw-nav-btn:hover { border-color: var(--brass-d); }
.mw-nav-btn[aria-current="page"] { background: rgba(200,157,84,.2); border-color: var(--brass-l); color: #fff3c4 !important; }
.mw-nav-sep { width: 1px; height: 40px; background: var(--brass-d); }
.mw-icon-btn { width: 44px; height: 44px; display: grid; place-items: center; background: transparent; border: 1px solid var(--brass-d); color: var(--brass-l) !important; cursor: pointer; }
.mw-icon-btn:hover { border-color: var(--brass-l); }

/* ---------- shared bits */
.mw-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 44px; padding: 0 18px; border: 1.5px solid var(--brass-l); background: linear-gradient(#e5c68b, #c29548); color: var(--ink) !important; font: 700 11px var(--mono) !important; letter-spacing: .06em; text-transform: uppercase; cursor: pointer; }
.mw-btn:disabled { opacity: .45; cursor: not-allowed; }
.mw-btn-ghost { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 16px; border: 1.5px solid var(--brass-d); background: rgba(14,8,4,.6); color: var(--brass-l) !important; font: 700 11px var(--mono) !important; letter-spacing: .06em; text-transform: uppercase; cursor: pointer; }
.mw-btn-ink { min-height: 48px; padding: 0 22px; background: #120c06; border: 2px solid #120c06; color: #fff3c4 !important; font: 700 12px var(--mono) !important; letter-spacing: .06em; cursor: pointer; }
.mw-btn-paper { min-height: 48px; padding: 0 18px; background: #fff; border: 2px solid #3a2a1a; color: #120c06 !important; font: 700 12px var(--mono) !important; letter-spacing: .06em; cursor: pointer; }
.mw-chip { background: rgba(14,8,4,.9); border: 1px solid var(--brass-d); padding: 6px 12px; font: 700 18px var(--mono); color: #f1e6cc; white-space: nowrap; }
.mw-chip small { font-size: 10px; color: var(--brass); letter-spacing: .1em; }
.mw-kicker { font: 500 10px var(--mono); letter-spacing: .14em; color: var(--brass); text-transform: uppercase; }
.mw-plate { background: rgba(14,8,4,.92); border: 1.5px solid var(--brass); padding: 8px 14px; box-shadow: 0 10px 24px rgba(0,0,0,.7); }
.mw-plate-title { font: 700 22px/1.1 var(--display); color: #f1e6cc; }
.mw-scrawl { font: 700 20px/1.1 var(--hand); color: var(--brass-l); pointer-events: none; }
.mw-pin { position: absolute; top: -8px; left: 50%; margin-left: -8px; width: 16px; height: 16px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #ffb3a6, #8c2323 70%); box-shadow: 0 2px 3px rgba(0,0,0,.6); }
.mw-pin.is-brass { background: radial-gradient(circle at 35% 35%, #f6e3b4, #8f6d34 70%); }
.mw-toast { position: absolute; left: 50%; top: 96px; transform: translateX(-50%); z-index: 40; padding: 8px 16px; font: 500 12px var(--mono); border: 1px solid; animation: mw-in .2s ease-out; max-width: 820px; text-align: center; }
.mw-toast.is-ok { background: rgba(15,42,34,.95); border-color: var(--teal); color: #c9ebe4; }
.mw-toast.is-err { background: rgba(80,20,20,.95); border-color: #e07a7a; color: #f6c2c2; }
@keyframes mw-in { from { opacity: 0; transform: translate(-50%, -6px); } to { opacity: 1; transform: translate(-50%, 0); } }

/* ---------- study */
.mw-plaque { position: absolute; top: 18px; left: 50%; transform: translateX(-50%); width: 560px; text-align: center; padding: 12px 30px 14px; background: linear-gradient(160deg, rgba(26,15,8,.96), rgba(14,8,4,.97)); border: 1.5px solid var(--brass); box-shadow: 0 12px 28px rgba(0,0,0,.75), inset 0 0 0 4px #1a0f08, inset 0 0 0 5px rgba(235,208,155,.35); z-index: 5; }
.mw-plaque h1 { margin: 4px 0 2px; font: 700 38px/1 var(--display); color: #f1e6cc; }
.mw-plaque div:last-child { font: italic 600 22px/1.1 var(--display); color: var(--brass-l); }
.mw-note { position: absolute; left: 60px; top: 560px; width: 340px; z-index: 6; background: var(--paper); color: var(--ink); padding: 12px 14px; border: 1px solid var(--brass-d); box-shadow: 0 12px 28px rgba(0,0,0,.7); transform: rotate(-1deg); animation: mw-note .2s ease-out; }
@keyframes mw-note { from { opacity: 0; transform: translateY(6px) rotate(-1deg); } to { opacity: 1; transform: rotate(-1deg); } }
.mw-note-head { display: flex; justify-content: space-between; align-items: center; font: 500 9px var(--mono); letter-spacing: .1em; color: #7c2424; }
.mw-note-head button { border: 0; background: transparent; font: 700 16px/1 var(--mono); color: var(--ink-soft) !important; cursor: pointer; min-width: 28px; min-height: 28px; }
.mw-note p { margin: 4px 0 0; font: italic 400 16px/1.32 var(--note); }
.mw-dock { position: absolute; left: 36px; right: 36px; bottom: 22px; z-index: 6; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.mw-dock-card { position: relative; display: flex; align-items: center; gap: 14px; padding: 14px 16px; text-align: left; background: rgba(18,11,6,.94); border: 1.5px solid var(--brass-d); box-shadow: 0 10px 22px rgba(0,0,0,.75); color: #f1e6cc !important; cursor: pointer; transition: transform .16s ease, border-color .16s ease; }
.mw-dock-card:hover { transform: translateY(-4px); border-color: var(--brass-l); }
.mw-dock-card b { display: block; font: 700 22px/1.1 var(--display); }
.mw-dock-card i { display: block; font: normal 400 12px var(--text); color: #c9bfae; }
.mw-badge { position: absolute; top: -10px; right: -10px; min-width: 28px; height: 28px; border-radius: 14px; background: var(--crimson); border: 1.5px solid var(--brass-l); color: #fff; font: 700 12px/25px var(--mono); text-align: center; }
.mw-wren { cursor: pointer; }
.mw-wren:focus { outline: none; }
.mw-wren:focus-visible .mw-wren-hit { stroke: var(--brass-l); stroke-width: 2; stroke-dasharray: 4 4; }
.mw-wren-hit { fill: transparent; }
.mw-torso { transform-origin: 500px 486px; transform-box: view-box; animation: mw-breathe 5s ease-in-out infinite; }
.mw-head { transform-origin: 500px 308px; transform-box: view-box; }
.mw-forearmR { transform-origin: 578px 446px; transform-box: view-box; }
.mw-wren.is-gesture .mw-head { animation: mw-wrenHead 2.4s ease-in-out; }
.mw-wren.is-gesture .mw-forearmR { animation: mw-wrenArm 2.4s ease-in-out; }
@keyframes mw-breathe { 0%,100% { transform: scale(1,1); } 50% { transform: scale(1,1.008); } }
@keyframes mw-wrenHead { 0%,100% { transform: rotate(0); } 35%,70% { transform: rotate(-8deg); } }
@keyframes mw-wrenArm { 0%,100% { transform: rotate(0); } 35%,70% { transform: rotate(-30deg); } }
.mw-flame { transform-origin: 500px 188px; transform-box: view-box; animation: mw-flicker 3.2s ease-in-out infinite; }
@keyframes mw-flicker { 0%,100% { transform: scale(1); } 30% { transform: scale(1.05,.96); } 60% { transform: scale(.97,1.04); } }
.mw-rain { animation: mw-rainfall .55s linear infinite; }
.mw-rain2 { animation: mw-rainfall .8s linear infinite; }
@keyframes mw-rainfall { from { transform: translate(8px,-48px); } to { transform: translate(0,0); } }
.mw-gutter { animation: mw-gutter .9s ease-in-out infinite; }
@keyframes mw-gutter { 0%,100% { opacity: .45; } 50% { opacity: .15; } }

/* ---------- card faces */
.mw-face { position: relative; color: var(--ink); }
.mw-face-thumb { position: relative; height: 96px; margin: 10px 0 8px; }
.mw-face-tag { position: absolute; bottom: -9px; left: 50%; transform: translateX(-50%); background: #efe4c4; border: 1px solid #8a7456; font: 500 8px var(--mono); padding: 1px 6px; color: var(--ink-soft); white-space: nowrap; }
.mw-face h2 { margin: 16px 0 2px; font: 700 26px/1.05 var(--display); color: #1a0f08; }
.mw-face .mw-by { margin: 0; font: 700 13px var(--text); color: var(--ink); }
.mw-face .mw-small { margin: 10px 0 0; font: 400 7px/1.45 var(--text); color: #8a7456; }
.mw-year-q { font: 700 11px var(--mono); color: #7c2424; border: 1.5px solid #7c2424; padding: 2px 7px; }

/* ---------- desk: timeline */
.mw-active { position: absolute; left: 560px; top: 122px; width: 320px; z-index: 8; transform: rotate(-1.5deg); background: linear-gradient(160deg, #f4ead2, #e4d3ae); border: 1.5px solid var(--brass); box-shadow: 0 22px 40px rgba(0,0,0,.7); padding: 14px 16px; cursor: grab; }
.mw-active:active { cursor: grabbing; }
.mw-active-head { display: flex; justify-content: space-between; align-items: center; font: 500 10px var(--mono); letter-spacing: .08em; color: var(--ink-soft); }
.mw-active-foot { margin-top: 8px; padding-top: 8px; border-top: 1px dashed rgba(110,80,30,.4); display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.mw-active-foot span { font: 600 19px var(--hand); color: #1d3e8a; }
.mw-tool { position: absolute; z-index: 7; background: transparent; border: 0; cursor: pointer; }
.mw-tool:hover { filter: drop-shadow(0 0 12px rgba(253,230,138,.6)); background: rgba(253,230,138,.08); }
.mw-lampbox { position: absolute; left: 40px; top: 410px; width: 210px; z-index: 8; background: rgba(14,8,4,.88); border: 1px solid var(--brass-d); padding: 8px 10px; }
.mw-lampbox b { display: block; font: 700 22px var(--mono); color: #fff3c4; }
.mw-bar { height: 6px; background: #2a170b; border: 1px solid var(--brass-d); margin-top: 4px; }
.mw-bar i { display: block; height: 100%; background: linear-gradient(90deg, #f2b544, #fff3c4); transition: width .9s linear; }
.mw-rail { position: absolute; left: 30px; top: 596px; width: 1380px; height: 168px; z-index: 8; display: flex; align-items: center; gap: 10px; padding: 0 16px; }
.mw-rail-scroll { flex: 1; display: flex; align-items: center; gap: 10px; overflow-x: auto; padding: 18px 8px; scroll-behavior: smooth; scrollbar-width: thin; scrollbar-color: var(--brass) #160c06; }
.mw-rail-inner { display: flex; align-items: center; gap: 10px; margin: 0 auto; }
.mw-slot { flex-shrink: 0; width: 60px; height: 128px; background: rgba(15,42,34,.7); border: 1.5px dashed var(--teal); color: var(--teal) !important; font: 700 20px var(--mono) !important; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; transition: transform .14s ease, background .14s ease; }
.mw-slot em { font: 500 8.5px var(--mono); font-style: normal; color: var(--brass-l); }
.mw-slot:hover, .mw-slot.is-over { transform: translateY(-3px); background: rgba(94,196,182,.25); border-style: solid; }
.mw-gap { flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
.mw-gap-tag { font: 500 9px var(--mono); color: var(--teal); background: #0c1612; border: 1px solid rgba(94,196,182,.5); padding: 1px 5px; }
.mw-tl-card { position: relative; flex-shrink: 0; width: 150px; height: 128px; padding: 10px; background: #f1e6cc; color: var(--ink); box-shadow: 0 10px 20px rgba(0,0,0,.6); border: 1px solid #b9a27a; }
.mw-tl-card .y { font: 700 18px var(--mono); color: var(--green); }
.mw-tl-card .t { font: 700 16px/1.1 var(--display); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.mw-tl-card .c { font: 400 10.5px var(--text); color: var(--ink-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mw-stamp { position: absolute; right: 7px; bottom: 6px; font: 700 8.5px var(--mono); padding: 1px 4px; border: 1.5px solid; transform: rotate(-6deg); }
.mw-stamp.ok { color: var(--green); border-color: var(--green); }
.mw-stamp.err { color: #7c2424; border-color: #7c2424; }
.mw-stamp.gilt { color: #8f6d34; border-color: #c89d54; background: #fff3c4; }
.mw-arrow { flex-shrink: 0; width: 44px; height: 44px; display: grid; place-items: center; background: #24130a; border: 1px solid var(--brass); color: var(--brass-l) !important; cursor: pointer; }
.mw-desk-foot { position: absolute; left: 30px; right: 30px; top: 790px; z-index: 8; display: flex; justify-content: space-between; align-items: center; }
.mw-hint { font: 500 10px var(--mono); letter-spacing: .1em; color: var(--brass-l); background: rgba(14,8,4,.8); padding: 5px 10px; border: 1px solid var(--brass-d); }

/* ---------- overlays */
.mw-overlay { position: absolute; inset: 0; z-index: 50; background: rgba(5,8,6,.72); }
.mw-loupe-card { position: absolute; left: 400px; top: 110px; width: 640px; height: 700px; padding: 28px 34px; background: linear-gradient(160deg, #f4ead2, #e4d3ae); border: 2px solid var(--brass); box-shadow: 0 34px 70px rgba(0,0,0,.8); cursor: none; overflow: hidden; }
.mw-loupe-card .mw-face h2 { font-size: 44px; }
.mw-loupe-card .mw-face .mw-by { font-size: 17px; }
.mw-loupe-card .mw-face-thumb { height: 230px; margin: 18px 0 30px; }
.mw-loupe-card .mw-face .mw-small { font-size: 7px; margin-top: 22px; }
.mw-lens { position: absolute; width: 300px; height: 300px; border-radius: 50%; overflow: hidden; pointer-events: none; border: 14px solid var(--brass); box-shadow: 0 0 0 3px #6e4d1b, 0 26px 50px rgba(0,0,0,.7), inset 0 0 40px rgba(255,255,255,.35); background: #f2e8cf; }
.mw-lens-inner { position: absolute; width: 640px; height: 700px; padding: 28px 34px; transform-origin: 0 0; background: linear-gradient(160deg, #f4ead2, #e4d3ae); }
.mw-lens-shine { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle at 32% 28%, rgba(255,255,255,.4), rgba(255,255,255,0) 40%); }
.mw-side { position: absolute; width: 300px; }
.mw-side p { margin: 10px 0 0; font: 400 14px/1.55 var(--text); color: #d8cdb5; }

.mw-ledger { position: absolute; left: 150px; top: 96px; width: 1140px; height: 740px; padding: 26px 40px 26px 124px; transform: rotate(-.6deg); color: #1a120a; background-color: #fbf6e8; background-image: linear-gradient(90deg, transparent 96px, #c0392b 96px, #c0392b 98px, transparent 98px), repeating-linear-gradient(#fbf6e8 0 39px, #9db4cf 39px 40px); box-shadow: 0 40px 80px rgba(0,0,0,.7); border: 1px solid #b9a27a; }
.mw-ledger h2 { margin: 2px 0 0; font: 700 38px/1 var(--display); color: #120c06; }
.mw-ledger-row { display: grid; grid-template-columns: 200px 1fr; align-items: center; gap: 16px; min-height: 58px; }
.mw-ledger-row > span { font: 700 14px var(--mono); letter-spacing: .06em; color: #120c06; text-transform: uppercase; }
.mw-opts { display: flex; flex-wrap: wrap; gap: 10px; }
.mw-opt { min-height: 48px; padding: 0 18px; background: #fff; border: 2px solid #3a2a1a; color: #1a120a !important; font: 700 23px var(--hand) !important; cursor: pointer; }
.mw-opt:disabled { cursor: default; }
.mw-opt.is-right { background: var(--green); border-color: var(--green); color: #fbf6e8 !important; }
.mw-opt.is-wrong { background: var(--crimson); border-color: var(--crimson); color: #fff !important; text-decoration: line-through; }
.mw-opt.is-answer { border: 3px solid var(--green); color: var(--green) !important; }
.mw-opt.is-dim { opacity: .45; }
.mw-scorebox { margin-top: 26px; padding: 14px 18px; background: #fff; border: 2px solid #120c06; display: flex; justify-content: space-between; align-items: center; gap: 20px; font: 700 13px var(--mono); color: #120c06; }

.mw-result { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 680px; z-index: 60; background: linear-gradient(165deg, #f4ead2, #e4d3ae); color: var(--ink); border: 2px solid var(--brass); box-shadow: 0 30px 60px rgba(0,0,0,.8); padding: 26px 30px; display: grid; grid-template-columns: 170px 1fr; gap: 24px; }
.mw-result h2 { margin: 4px 0 0; font: 700 34px/1.05 var(--display); }
.mw-result .pts { margin-top: 6px; font: 700 40px var(--mono); color: var(--green); }
.mw-result ul { margin: 10px 0 0; padding-left: 18px; font: 400 13px/1.6 var(--text); color: #4d3f30; }
.mw-result-actions { margin-top: 16px; display: flex; gap: 10px; flex-wrap: wrap; }
.mw-result .mw-btn-ghost { color: var(--ink) !important; background: transparent; }

.mw-dialog { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 560px; max-height: 760px; overflow: auto; z-index: 60; padding: 24px 26px; border: 2px solid var(--brass); background: var(--paper); color: var(--ink); box-shadow: 0 24px 60px rgba(0,0,0,.88); }
.mw-dialog h3 { margin: 0 0 10px; font: 700 28px var(--display); color: #2a180d; }
.mw-dialog ol, .mw-dialog ul { margin: 0 0 14px; padding-left: 20px; display: grid; gap: 8px; font-size: 14px; line-height: 1.45; }
.mw-check { display: flex; align-items: center; gap: 10px; font-size: 14px; margin-bottom: 12px; cursor: pointer; min-height: 32px; }
.mw-check input { width: 18px; height: 18px; accent-color: var(--green); }
.mw-pills { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 14px; }
.mw-pills button { min-height: 36px; padding: 0 10px; border: 1px solid var(--brass-d); background: var(--paper-2); color: var(--ink) !important; font: 500 11px var(--mono) !important; cursor: pointer; }
.mw-pills button[aria-pressed="true"] { background: #2a180d; color: var(--brass-l) !important; }
.mw-dialog-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 10px; }
.mw-danger { min-height: 40px; padding: 0 12px; border: 1.5px solid var(--crimson); background: transparent; color: var(--crimson) !important; font: 700 11px var(--mono) !important; cursor: pointer; }

/* ---------- map */
.mw-board { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 45%, #244a37 0%, #15301f 55%, #0b1610 100%); }
.mw-board::after { content: ""; position: absolute; inset: 14px; border: 2px solid var(--brass); pointer-events: none; }
.mw-board-head { position: absolute; top: 28px; left: 40px; right: 470px; z-index: 5; }
.mw-board-head h2 { margin: 2px 0 0; font: 700 26px/1.1 var(--display); color: #f1e6cc; }
.mw-board-stats { position: absolute; top: 96px; right: 40px; z-index: 5; display: flex; gap: 10px; align-items: center; }
.mw-paper { position: absolute; z-index: 3; background: #efe4c4; color: var(--ink); border: 1px solid #b9a27a; box-shadow: 0 10px 20px rgba(0,0,0,.55); cursor: grab; text-align: left; padding: 8px 10px; transition: box-shadow .12s ease, transform .12s ease; }
.mw-paper:hover { transform: translateY(-2px); }
.mw-paper.is-sel { box-shadow: 0 0 0 3px var(--teal), 0 14px 26px rgba(0,0,0,.6); }
.mw-paper.is-over { box-shadow: 0 0 0 4px rgba(94,196,182,.55), 0 14px 26px rgba(0,0,0,.6); background: #e3f3ee; }
.mw-paper.is-pinned { border: 2px solid var(--teal); }
.mw-paper.mw-mov { background: linear-gradient(#3b2214, #22130a); color: #fff3c4; border: 2px solid var(--brass-l); text-align: center; display: flex; flex-direction: column; justify-content: center; cursor: default; }
.mw-paper.mw-mov.is-pinned { border-color: var(--teal); }
.mw-paper .k { font: 700 9px var(--mono); letter-spacing: .12em; color: var(--ink-soft); text-transform: uppercase; }
.mw-paper.is-pinned .k { color: var(--green); }
.mw-mov .k { color: var(--brass); }
.mw-mov.is-pinned .k { color: var(--teal); }
.mw-paper .n { font: 700 19px/1.12 var(--display); }
.mw-mov .n { font-size: 21px; }
.mw-tile { display: flex; align-items: center; gap: 8px; height: 54px; padding: 6px 8px; }
.mw-tile .n { font-size: 15px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.mw-kind { flex-shrink: 0; width: 22px; height: 30px; border: 1px solid #6e4d1b; }
.mw-tray { position: absolute; left: 40px; right: 40px; top: 600px; height: 170px; z-index: 2; background: linear-gradient(#3b2214, #22130a); border: 1.5px solid var(--brass); padding: 14px 20px; display: flex; gap: 22px; align-items: center; }
.mw-tray-label { width: 270px; flex-shrink: 0; }
.mw-tray-label p { margin: 6px 0 0; font: 400 13px/1.5 var(--text); color: #e6dac3; }
.mw-tray-slots { position: relative; flex: 1; height: 100%; }

/* ---------- letters */
.mw-letter { position: absolute; left: 60px; top: 70px; width: 520px; height: 770px; transform: rotate(-1.5deg); background: linear-gradient(170deg, #f6eed8, #e7d7b2); color: var(--ink); border: 1px solid #b9a27a; box-shadow: 0 30px 60px rgba(0,0,0,.7); padding: 40px 44px; z-index: 3; }
.mw-letter p { margin: 12px 0 0; font: 400 19px/1.55 var(--note); }
.mw-letter .sig { margin-top: 22px; font: 700 32px var(--hand); color: #1d3e8a; }
.mw-letter-foot { position: absolute; left: 44px; right: 44px; bottom: 34px; padding-top: 12px; border-top: 1px dashed rgba(110,80,30,.45); font: 400 14px/1.4 var(--text); }
.mw-desk-pane { position: absolute; left: 640px; top: 44px; right: 50px; bottom: 40px; z-index: 3; display: flex; flex-direction: column; gap: 16px; }
.mw-cands { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.mw-cand { position: relative; text-align: left; height: 150px; padding: 12px; background: #efe4c4; color: var(--ink) !important; border: 1px solid #b9a27a; box-shadow: 0 12px 22px rgba(0,0,0,.6); cursor: pointer; display: flex; flex-direction: column; }
.mw-cand.is-on { border: 2px solid var(--teal); box-shadow: 0 0 0 4px rgba(94,196,182,.25), 0 12px 22px rgba(0,0,0,.6); background: #f1e6cc; }
.mw-cand.is-fit { border: 2px solid var(--green); }
.mw-cand.is-miss { border: 2px solid var(--crimson); }
.mw-cand .k { font: 500 9px var(--mono); color: var(--ink-soft); letter-spacing: .1em; text-transform: uppercase; }
.mw-cand .t { margin-top: 4px; font: 700 20px/1.1 var(--display); color: #1a0f08; }
.mw-cand .c { font: 400 12px var(--text); color: #4d3f30; }
.mw-cand .s { margin-top: auto; font: 700 10px var(--mono); color: var(--ink-soft); }
.mw-theses { margin: 0; padding: 14px 16px; border: 1px solid var(--brass-d); background: rgba(14,8,4,.85); }
.mw-theses legend { font: 500 10px var(--mono); letter-spacing: .12em; color: var(--brass-l); padding: 0 6px; }
.mw-thesis { display: flex; gap: 10px; width: 100%; text-align: left; padding: 9px 12px; margin-top: 8px; background: rgba(241,230,204,.06); border: 1px solid rgba(200,157,84,.35); color: #e6dac3 !important; font: 400 13px/1.4 var(--text) !important; cursor: pointer; }
.mw-thesis[aria-pressed="true"] { background: rgba(94,196,182,.16); border-color: var(--teal); color: #fff !important; }
.mw-thesis.is-right { border-color: #7ee2a8; background: rgba(34,120,74,.28); }

/* ---------- gallery */
.mw-gallery { position: absolute; inset: 0; background: #1a2f25; background-image: radial-gradient(ellipse at 50% 40%, rgba(253,230,138,.12), rgba(0,0,0,.55) 80%); }
.mw-gal-head { position: absolute; top: 26px; left: 40px; right: 470px; z-index: 3; }
.mw-gal-head h2 { margin: 4px 0 0; font: 700 32px/1 var(--display); color: #f1e6cc; }
.mw-gal-stats { position: absolute; top: 96px; left: 40px; display: flex; gap: 22px; font: 500 10px var(--mono); letter-spacing: .1em; color: var(--brass); z-index: 3; }
.mw-gal-stats b { display: block; font: 700 22px var(--display); color: #f1e6cc; letter-spacing: 0; }
.mw-easel { position: absolute; left: 40px; top: 160px; width: 300px; display: flex; flex-direction: column; gap: 7px; z-index: 3; max-height: 500px; overflow: auto; }
.mw-easel button, .mw-easel div { text-align: left; padding: 8px 12px; background: rgba(14,8,4,.85); border: 1px solid var(--brass-d); color: #f1e6cc !important; cursor: pointer; }
.mw-easel button[aria-pressed="true"] { background: rgba(200,157,84,.18); border: 1.5px solid var(--brass-l); }
.mw-easel button.is-done { border-color: var(--teal); }
.mw-easel div { border-style: dashed; color: #a89678 !important; cursor: default; }
.mw-easel .r { display: flex; justify-content: space-between; font: 700 16px var(--display); gap: 8px; }
.mw-easel .r span:last-child { font: 700 10px var(--mono); color: var(--brass-l); white-space: nowrap; }
.mw-easel .bar { display: block; height: 5px; margin-top: 5px; background: #2a170b; }
.mw-easel .bar i { display: block; height: 100%; background: var(--brass); }
.mw-easel .is-done .bar i { background: var(--teal); }
.mw-frame { position: absolute; left: 380px; top: 120px; width: 620px; height: 470px; padding: 26px; background: linear-gradient(135deg, #f6e3b4, #c89d54 40%, #6e4d1b 100%); box-shadow: 0 30px 60px rgba(0,0,0,.75), inset 0 0 0 3px #6e4d1b; z-index: 3; display: grid; place-items: center; }
.mw-frame-in { position: relative; background: #0e0905; }
.mw-frame svg { display: block; }
.mw-gap-hi { animation: mw-pulse 1.1s ease-in-out infinite; }
@keyframes mw-pulse { 0%,100% { stroke-opacity: 1; } 50% { stroke-opacity: .25; } }
.mw-caption { position: absolute; left: 380px; top: 604px; width: 620px; display: flex; justify-content: center; z-index: 3; }
.mw-caption span { padding: 4px 12px; background: #efe4c4; border: 1px solid #8a7456; color: var(--ink); font: 500 11px var(--mono); }
.mw-panel { position: absolute; left: 1040px; width: 360px; padding: 14px 16px; background: rgba(14,8,4,.88); border: 1px solid var(--brass); z-index: 3; }
.mw-panel p { margin: 6px 0 0; font: 400 13px/1.55 var(--text); color: #e6dac3; }
.mw-loose { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; min-height: 84px; }
.mw-loose button { width: 78px; height: 78px; padding: 0; background: transparent; border: 1px dashed transparent; cursor: grab; touch-action: none; }
.mw-loose button[aria-pressed="true"] { border-color: var(--brass-l); background: rgba(200,157,84,.15); }
.mw-floating { position: absolute; z-index: 70; pointer-events: none; filter: drop-shadow(0 18px 20px rgba(0,0,0,.6)); }
.mw-cabinet { position: absolute; left: 40px; right: 40px; bottom: 26px; height: 170px; z-index: 3; background: linear-gradient(#3b2214, #22130a); border: 1.5px solid var(--brass); padding: 14px 20px; display: flex; gap: 14px; }
.mw-cabinet-grid { flex: 1; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 10px; }
.mw-curio { background: rgba(0,0,0,.35); border: 1px solid var(--brass-d); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 4px; text-align: center; font: 600 13px/1.1 var(--display); color: #f1e6cc; }
.mw-curio.is-empty { border-style: dashed; color: #6e5a3e; font-size: 30px; }
`;
