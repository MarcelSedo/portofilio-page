// All styles for Miss Wren's Home. Everything is scoped under .mw-root.
// The game is laid out on a fixed 1440 x 900 stage that is scaled to fit the window.

import { ARCHIVE_STYLES } from "./archive-styles";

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
  pointer-events: auto; /* the portfolio's .scene-main switches clicks off for plain divs */
}
.mw-root *, .mw-root *::before, .mw-root *::after { box-sizing: border-box; }
.mw-root button { font: inherit; color: inherit; }
.mw-root button:focus-visible, .mw-root [tabindex]:focus-visible { outline: 2px dashed var(--brass-l); outline-offset: 3px; }
.mw-fit { position: relative; width: 100%; overflow: hidden; background: #0b0603; }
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
.mw-wren:focus-visible .mw-wren-hit { stroke: none; }
.mw-wren-hit { fill: transparent; }
.mw-torso { transform-origin: 500px 486px; transform-box: view-box; animation: mw-breathe 5s ease-in-out infinite; }
.mw-head { transform-origin: 500px 308px; transform-box: view-box; }
.mw-wren.is-gesture .mw-head { animation: mw-wrenHead 2.4s ease-in-out; }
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
.mw-curio { background: rgba(0,0,0,.35); border: 1px solid var(--brass-d); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 4px; text-align: center; font: 600 13px/1.1 var(--display); color: #f1e6cc; }
.mw-curio.is-empty { border-style: dashed; color: #6e5a3e; font-size: 30px; }

/* ===================================================================== v2 additions */
.mw-root .mw-stage, .mw-root .mw-c { touch-action: manipulation; }
.mw-deskhead { position: absolute; top: 16px; left: 24px; right: 470px; z-index: 20; display: flex; gap: 14px; align-items: flex-start; }
.mw-deskhead .mw-plate { flex-shrink: 0; }
.mw-deskhead-chips { display: flex; gap: 8px; align-items: center; margin-top: 6px; flex-wrap: nowrap; white-space: nowrap; }
.mw-medal { display: inline-flex; align-items: center; gap: 8px; padding: 3px 12px 3px 3px; border-radius: 40px; background: rgba(14,8,4,.9); border: 1.5px solid var(--brass); color: var(--brass-l) !important; cursor: pointer; font: 700 10px var(--mono) !important; letter-spacing: .08em; text-align: left; }
.mw-medal:hover { border-color: #fff3c4; box-shadow: 0 0 14px rgba(253,230,138,.35); }
.mw-medal small { display: block; font-size: 9px; color: #c9bfae; letter-spacing: .1em; }
.mw-portrait { display: block; border-radius: 50%; }
.mw-bubble { position: absolute; left: 24px; top: 92px; z-index: 45; width: 430px; display: flex; gap: 10px; align-items: flex-start; padding: 10px 14px 10px 10px; background: var(--paper); color: var(--ink); border: 1px solid var(--brass-d); box-shadow: 0 14px 30px rgba(0,0,0,.7); animation: mw-note .25s ease-out; }
.mw-bubble::before { content: ""; position: absolute; top: -9px; left: 560px; }
.mw-bubble p { margin: 0; font: italic 400 16px/1.35 var(--note); }
.mw-streak.is-hot { border-color: #f2b544; color: #fff3c4; box-shadow: 0 0 16px rgba(242,181,68,.45); }
.mw-lampbox { overflow: visible; }
.mw-minus { position: absolute; right: 10px; top: -6px; font: 700 22px var(--mono); color: #f6c2c2; text-shadow: 0 2px 6px #000; animation: mw-minus 1.4s ease-out forwards; pointer-events: none; }
@keyframes mw-minus { 0% { opacity: 0; transform: translateY(8px) scale(.8); } 15% { opacity: 1; transform: translateY(0) scale(1.15); } 100% { opacity: 0; transform: translateY(-34px) scale(1); } }
.mw-tl-card.is-new { animation: mw-drop .45s cubic-bezier(.3,1.5,.5,1); }
@keyframes mw-drop { from { opacity: 0; transform: translateY(-30px) rotate(-6deg); } }
.mw-gap-dash { width: 24px; border-top: 2px dashed var(--teal); }
.mw-active { touch-action: none; user-select: none; }
.mw-active.is-lifted { opacity: .35; }
.mw-ghost { position: absolute; z-index: 90; pointer-events: none; max-width: 260px; padding: 10px 14px; background: #f4ead2; color: var(--ink); border: 1.5px solid var(--brass); box-shadow: 0 24px 40px rgba(0,0,0,.7); font: 700 18px/1.1 var(--display); transform: rotate(4deg); }
.mw-paper { user-select: none; touch-action: none; }
.mw-paper.is-dragging { opacity: .35; }
.mw-paper.is-hinted { box-shadow: 0 0 0 4px #e07a7a, 0 0 22px rgba(224,122,122,.7); animation: mw-hintpulse 1s ease-in-out infinite; }
@keyframes mw-hintpulse { 50% { box-shadow: 0 0 0 4px rgba(224,122,122,.3), 0 0 8px rgba(224,122,122,.2); } }
.mw-tile { position: absolute; }
.mw-dot { position: absolute; top: 6px; right: 10px; width: 9px; height: 9px; border-radius: 50%; background: #e07a7a; box-shadow: 0 0 6px #e07a7a; }
.mw-nav-btn { position: relative; }

/* Miss Wren, idle */
.mw-lid { transform-box: fill-box; transform-origin: 50% 0%; transform: scaleY(0); animation: mw-blink 5.5s infinite; }
@keyframes mw-blink { 0%, 93%, 100% { transform: scaleY(0); } 95.5% { transform: scaleY(1); } }
.mw-head-in { transform-origin: 500px 308px; transform-box: view-box; animation: mw-glance 14s ease-in-out infinite; }
.mw-portrait .mw-head-in { animation: none; }
@keyframes mw-glance { 0%, 78%, 100% { transform: rotate(0); } 82%, 92% { transform: rotate(-7deg); } }
.mw-flash { animation: mw-flash 14s infinite; }
.mw-bolt { animation: mw-flash 14s infinite; }
@keyframes mw-flash { 0%, 76%, 79.5%, 100% { opacity: 0; } 77% { opacity: .75; } 77.6% { opacity: .1; } 78.3% { opacity: .6; } }
@keyframes mw-sway { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-4deg); } }
.mw-wren:hover .mw-wren-hit { fill: transparent; }

/* Patrons' letters: the exhibition room */
.mw-letter { left: 40px; top: 110px; width: 450px; height: 750px; padding: 30px 34px; }
.mw-letter .addr { font-style: italic; font-size: 14px; color: #5a4a36; margin-top: 8px; }
.mw-letter .salute { font-size: 20px; margin-top: 14px; }
.mw-letter p { font-size: 17px; line-height: 1.5; }
.mw-room { position: absolute; left: 520px; top: 110px; width: 880px; height: 360px; z-index: 3; box-shadow: 0 24px 50px rgba(0,0,0,.7); overflow: hidden; }
.mw-room-slot { position: absolute; display: grid; place-items: center; background: transparent; border: 2px dashed rgba(235,208,155,.55); cursor: pointer; padding: 6px; transition: background .15s ease, border-color .15s ease; }
.mw-room-slot.s0 { left: 64px; top: 52px; width: 220px; height: 190px; }
.mw-room-slot.s1 { left: 350px; top: 40px; width: 180px; height: 166px; }
.mw-room-slot.s2 { left: 596px; top: 52px; width: 220px; height: 190px; }
.mw-room-slot.is-full { border-color: transparent; }
.mw-room-slot.is-over, .mw-room-slot:hover { background: rgba(253,230,138,.12); border-color: #fff3c4; }
.mw-room-empty { font: 700 13px var(--mono); letter-spacing: .1em; color: rgba(255,243,196,.75); text-transform: uppercase; }
.mw-exhibit { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 6px; animation: mw-hang .35s cubic-bezier(.3,1.4,.5,1); }
@keyframes mw-hang { from { opacity: 0; transform: translateY(-16px) rotate(-3deg); } }
.mw-exhibit-obj { width: 100%; box-shadow: 0 12px 22px rgba(0,0,0,.6); }
.mw-exhibit-plaque { background: linear-gradient(#f6e3b4, #c89d54); border: 1px solid #6e4d1b; padding: 3px 8px; text-align: center; max-width: 100%; }
.mw-exhibit-plaque b { display: block; font: 700 14px/1.1 var(--display); color: #22190f; }
.mw-exhibit-plaque span { display: block; font: 500 9px var(--mono); color: #3b2608; letter-spacing: .04em; }
.mw-exhibit.is-small .mw-exhibit-plaque b { font-size: 12px; }
.mw-reaction { position: absolute; inset: 0; z-index: 5; display: flex; align-items: flex-end; gap: 10px; padding: 0 20px 0 30px; background: linear-gradient(90deg, rgba(10,6,3,.1), rgba(10,6,3,.55)); }
.mw-reaction-fig { width: 190px; height: 330px; flex-shrink: 0; animation: mw-walkin 1.1s cubic-bezier(.2,.8,.3,1); }
.mw-patron { width: 100%; height: 100%; }
@keyframes mw-walkin { from { transform: translateX(-260px); opacity: 0; } 60% { opacity: 1; } }
.mw-reaction-fig .mw-patron { animation: mw-bob 1.1s ease-in-out 2; }
@keyframes mw-bob { 50% { transform: translateY(-4px); } }
.mw-reaction-speech { align-self: center; flex: 1; background: var(--paper); color: var(--ink); border: 1px solid var(--brass-d); padding: 12px 16px; box-shadow: 0 18px 30px rgba(0,0,0,.6); animation: mw-note .3s ease-out .8s both; display: grid; grid-template-columns: 1fr auto; gap: 4px 14px; }
.mw-reaction-speech p { margin: 2px 0 0; font: italic 400 17px/1.3 var(--note); grid-column: 1; }
.mw-reaction-speech svg { grid-column: 2; grid-row: 1 / span 2; }
.mw-reaction-speech ul { grid-column: 1 / -1; margin: 4px 0 6px; padding-left: 18px; font: 400 12.5px/1.45 var(--text); color: #4d3f30; }
.mw-reaction-speech .mw-btn { grid-column: 1 / -1; justify-self: start; }
.mw-letters-pane { position: absolute; left: 520px; top: 486px; width: 880px; bottom: 28px; z-index: 3; display: flex; flex-direction: column; gap: 10px; }
.mw-cands { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.mw-cand { position: relative; display: flex; align-items: center; gap: 10px; height: 58px; padding: 6px 10px; text-align: left; background: #efe4c4; color: var(--ink) !important; border: 1px solid #b9a27a; box-shadow: 0 8px 14px rgba(0,0,0,.5); cursor: grab; touch-action: none; user-select: none; }
.mw-cand .txt { flex: 1; min-width: 0; }
.mw-cand .t { display: block; font: 700 15px/1.1 var(--display); color: #1a0f08; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mw-cand .c { display: block; font: 400 11px var(--text); color: #4d3f30; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mw-cand .s { font: 700 8.5px var(--mono); color: var(--ink-soft); letter-spacing: .06em; white-space: nowrap; }
.mw-cand.is-on { opacity: .55; border: 2px solid var(--teal); }
.mw-cand.is-struck { opacity: .35; text-decoration: line-through; cursor: not-allowed; }
.mw-cand.is-fit { border: 2px solid var(--green); opacity: 1; }
.mw-cand.is-miss { border: 2px solid var(--crimson); opacity: 1; }
.mw-theses { margin: 0; padding: 8px 12px 10px; }
.mw-thesis { margin-top: 6px; padding: 7px 10px; font-size: 12.5px !important; }
.mw-letters-foot { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: auto; }
.mw-letters-foot .mw-scrawl { font-size: 18px; }

/* ===================================================================== narrow screens */
.mw-compact .mw-fit { overflow: visible; }
.mw-c { position: relative; overflow-x: clip; min-height: 100dvh; padding-bottom: 76px; background: #140c06; }
.mw-compact .mw-nav { position: fixed; top: auto; bottom: 0; left: 0; right: 0; z-index: 80; justify-content: space-around; padding: 4px 6px calc(4px + env(safe-area-inset-bottom)); border-width: 1.5px 0 0; }
.mw-compact .mw-nav-btn { min-width: 0; flex: 1; min-height: 50px; font-size: 9px !important; }
.mw-compact .mw-nav-sep { display: none; }
.mw-compact .mw-icon-btn { width: 44px; flex-shrink: 0; }
.mw-compact .mw-overlay { position: fixed; z-index: 85; }
.mw-compact .mw-toast { position: fixed; top: 12px; z-index: 95; width: calc(100% - 24px); font-size: 12px; }
.mw-compact .mw-bubble { position: relative; left: auto; top: auto; width: auto; margin: 0 0 12px; }
.mw-compact .mw-result { position: fixed; z-index: 90; width: min(94vw, 520px); grid-template-columns: 1fr; padding: 18px; gap: 6px; max-height: 92dvh; overflow: auto; }
.mw-compact .mw-result-seal { display: flex; align-items: center; gap: 12px; }
.mw-compact .mw-result h2 { font-size: 26px; }
.mw-compact .mw-result .pts { font-size: 30px; }
.mw-compact .mw-dialog { position: fixed; z-index: 90; width: min(94vw, 520px); max-height: 88dvh; padding: 18px; }
.mw-result-seal { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; }
.mw-result-seal .tier { font: 700 11px var(--mono); letter-spacing: .12em; color: var(--green); text-align: center; }

.mw-c-study { display: flex; flex-direction: column; gap: 12px; padding: 0 12px 12px; }
.mw-c-scene { position: relative; margin: 0 -12px; height: min(118vw, 560px); overflow: hidden; }
.mw-compact .mw-plaque { position: relative; left: auto; top: auto; transform: none; width: auto; margin-top: -86px; z-index: 6; padding: 10px 14px; }
.mw-compact .mw-plaque h1 { font-size: 30px; }
.mw-compact .mw-note { position: relative; left: auto; top: auto; width: auto; transform: none; }
.mw-compact .mw-dock { position: static; grid-template-columns: 1fr; gap: 10px; }
.mw-compact .mw-dock-card b { font-size: 20px; }

.mw-c-page { padding: 10px 12px 16px; display: flex; flex-direction: column; gap: 12px; }
.mw-c-desk { background: linear-gradient(#3a2214, #24130a); min-height: 100dvh; }
.mw-c-bar { position: fixed; left: 0; right: 0; bottom: calc(59px + env(safe-area-inset-bottom)); z-index: 79; display: flex; flex-wrap: nowrap; gap: 6px; align-items: center; padding: 6px 8px; background: rgba(14,8,4,.97); border-top: 1.5px solid var(--brass); overflow-x: auto; }
.mw-c-bar .mw-btn { flex: 1; white-space: nowrap; min-height: 42px; padding: 0 10px; }
.mw-c-bar .mw-seal-btn { font-size: 11px !important; }
.mw-compact .mw-chip { font-size: 15px; padding: 5px 9px; }
.mw-compact .mw-lampbox { position: relative; left: auto; top: auto; width: 120px; padding: 4px 8px; }
.mw-compact .mw-lampbox b { font-size: 16px; }
.mw-compact .mw-active { position: relative; left: auto; top: auto; width: auto; transform: none; cursor: default; }
.mw-compact .mw-face h2 { font-size: 24px; }
.mw-c-tools { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.mw-c-shelf { display: flex; flex-direction: column; align-items: stretch; gap: 8px; }
.mw-compact .mw-tl-card { width: auto; height: auto; min-height: 72px; padding: 8px 10px 22px; }
.mw-compact .mw-tl-card .t { -webkit-line-clamp: 2; }
.mw-compact .mw-slot { width: 100%; height: 46px; flex-direction: row; gap: 10px; }
.mw-compact .mw-slot em { font-size: 11px; }
.mw-compact .mw-gap { flex-direction: column; align-items: stretch; }
.mw-compact .mw-gap-tag { align-self: center; }
.mw-compact .mw-loupe-wrap { overflow: auto; padding: 10px; display: flex; flex-direction: column; gap: 10px; }
.mw-loupe-top { position: absolute; top: 24px; left: 24px; right: 24px; display: flex; justify-content: space-between; align-items: center; }
.mw-compact .mw-loupe-top { position: relative; top: auto; left: auto; right: auto; flex-wrap: wrap; gap: 8px; }
.mw-compact .mw-loupe-card { position: relative; left: auto; top: auto; width: 100%; height: auto; padding: 18px 16px 30px; cursor: default; touch-action: none; }
.mw-compact .mw-loupe-card .mw-face h2 { font-size: 30px; }
.mw-compact .mw-lens-inner { padding: 18px 16px 30px; }
.mw-ledger-top { position: absolute; top: 24px; left: 40px; right: 40px; display: flex; justify-content: space-between; align-items: center; }
.mw-ledger-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; min-height: 70px; }
.mw-ledger-rows { margin-top: 26px; display: grid; gap: 20px; }
.mw-ledger-foot { position: absolute; left: 124px; right: 40px; bottom: 26px; display: flex; justify-content: space-between; align-items: center; }
.mw-compact .mw-ledger-wrap { overflow: auto; padding: 10px; }
.mw-compact .mw-ledger-top { position: relative; top: auto; left: auto; right: auto; margin-bottom: 10px; gap: 8px; }
.mw-compact .mw-ledger { position: relative; left: auto; top: auto; width: 100%; height: auto; transform: none; padding: 18px 14px 18px 40px; background-image: linear-gradient(90deg, transparent 26px, #c0392b 26px, #c0392b 28px, transparent 28px), repeating-linear-gradient(#fbf6e8 0 39px, #9db4cf 39px 40px); }
.mw-compact .mw-ledger h2 { font-size: 26px; }
.mw-compact .mw-ledger-head { flex-direction: column; gap: 6px; }
.mw-compact .mw-ledger-head > div:last-child { text-align: left !important; }
.mw-compact .mw-ledger-rows { margin-top: 14px; gap: 14px; }
.mw-compact .mw-ledger-row { grid-template-columns: 1fr; gap: 6px; }
.mw-compact .mw-opt { min-height: 44px; padding: 0 12px; font-size: 20px !important; }
.mw-compact .mw-scorebox { flex-direction: column; align-items: flex-start; gap: 6px; font-size: 11px; }
.mw-compact .mw-ledger-foot { position: static; margin-top: 16px; gap: 10px; flex-wrap: wrap; }

.mw-c-board { background: radial-gradient(ellipse at 50% 30%, #244a37 0%, #15301f 60%, #0b1610 100%); min-height: 100dvh; }
.mw-c-title b { display: block; font: 700 20px/1.15 var(--display); color: #f1e6cc; margin: 2px 0 8px; }
.mw-c-selbar { position: fixed; left: 8px; right: 8px; bottom: calc(118px + env(safe-area-inset-bottom)); box-shadow: 0 -6px 20px rgba(0,0,0,.6); z-index: 25; display: flex; gap: 8px; align-items: center; padding: 8px 10px; background: #0f3a2a; border: 1.5px solid var(--teal); color: #e6f6f2; font: 400 13px/1.35 var(--text); }
.mw-c-selbar b { color: #fff; }
.mw-c-selbar button { margin-left: auto; min-width: 40px; min-height: 40px; background: transparent; border: 1px solid var(--teal); color: #fff !important; font: 700 18px var(--mono) !important; cursor: pointer; }
.mw-c-branch { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid rgba(200,157,84,.4); background: rgba(10,6,3,.35); }
.mw-compact .mw-paper { position: relative; left: auto !important; top: auto !important; width: auto !important; height: auto !important; cursor: pointer; touch-action: manipulation; }
.mw-compact .mw-mov { padding: 10px; }
.mw-c-maker { display: flex; flex-direction: column; gap: 6px; padding-left: 12px; border-left: 2px solid rgba(200,157,84,.5); }
.mw-c-works { display: flex; flex-direction: column; gap: 6px; padding-left: 12px; }
.mw-compact .mw-tile { position: relative; height: auto; min-height: 48px; }
.mw-c-tray .mw-c-works { padding-left: 0; }

.mw-c-letters { background: radial-gradient(ellipse at 50% 20%, #5e3a20 0%, #3a2214 50%, #120a05 95%); min-height: 100dvh; }
.mw-c-letter { background: #f6eed8; color: var(--ink); border: 1px solid #b9a27a; }
.mw-c-letter summary { padding: 10px 12px; cursor: pointer; font: 400 15px var(--text); }
.mw-compact .mw-letter { position: relative; left: auto; top: auto; width: auto; height: auto; transform: none; box-shadow: none; border: 0; padding: 4px 16px 16px; }
.mw-compact .mw-letter-foot { position: static; margin-top: 12px; }
.mw-compact .mw-room { position: relative; left: auto; top: auto; width: 100%; height: auto; aspect-ratio: 880 / 420; }
.mw-compact .mw-room-slot.s0 { left: 2%; top: 10%; width: 31%; height: 66%; }
.mw-compact .mw-room-slot.s1 { left: 35%; top: 6%; width: 30%; height: 62%; }
.mw-compact .mw-room-slot.s2 { left: 67%; top: 10%; width: 31%; height: 66%; }
.mw-compact .mw-room-empty { font-size: 9px; }
.mw-compact .mw-reaction { position: fixed; z-index: 88; inset: 0; align-items: center; justify-content: center; flex-direction: column; padding: 16px; background: rgba(5,8,6,.88); overflow: auto; }
.mw-compact .mw-reaction-fig { width: 120px; height: 200px; }
.mw-compact .mw-reaction-speech { flex: none; width: 100%; max-width: 480px; }
.mw-compact .mw-cands { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.mw-compact .mw-cand .s { display: none; }
.mw-compact .mw-cand.is-on .s, .mw-compact .mw-cand.is-struck .s { display: block; }
.mw-compact .mw-cand .c { white-space: normal; }
.mw-compact .mw-cand { height: auto; min-height: 56px; cursor: pointer; touch-action: manipulation; }
.mw-compact .mw-cand .t { white-space: normal; }
.mw-c-sticky { position: sticky; bottom: 70px; z-index: 20; display: flex; justify-content: flex-end; padding: 6px 0; }
.mw-c-sticky .mw-btn { width: 100%; min-height: 52px; box-shadow: 0 8px 20px rgba(0,0,0,.6); }

.mw-c-gallery { background: #1a2f25; min-height: 100dvh; }
.mw-compact .mw-gal-head, .mw-compact .mw-gal-stats, .mw-compact .mw-easel, .mw-compact .mw-frame, .mw-compact .mw-caption, .mw-compact .mw-panel, .mw-compact .mw-cabinet { position: relative; left: auto; right: auto; top: auto; bottom: auto; width: auto; height: auto; max-height: none; }
.mw-compact .mw-gal-head h2 { font-size: 26px; }
.mw-compact .mw-gal-stats { gap: 16px; flex-wrap: wrap; }
.mw-compact .mw-easel { flex-direction: row; overflow-x: auto; gap: 8px; padding-bottom: 4px; }
.mw-compact .mw-easel > * { flex: 0 0 210px; }
.mw-compact .mw-easel-k { display: none; }
.mw-compact .mw-frame { padding: 10px; display: block; }
.mw-compact .mw-frame-in { width: 100%; }
.mw-compact .mw-caption span { font-size: 9px; text-align: center; }
.mw-compact .mw-loose { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 6px; }
.mw-compact .mw-loose button { flex: 0 0 72px; cursor: pointer; touch-action: manipulation; }
.mw-compact .mw-curio { min-height: 84px; font-size: 11px; }
.mw-panel-loose { top: 120px; }
.mw-panel-perk { top: 456px; }
.mw-easel .u { display: block; font: 500 10px var(--mono); margin-top: 3px; }
.mw-compact .mw-paper .k { display: block; }
.mw-compact .mw-c-desk, .mw-compact .mw-c-board, .mw-compact .mw-c-letters { padding-bottom: 72px; }

/* ===================================================================== v3: rooms, lessons, exhibits */
.mw-room-wrap { display: contents; }
.mw-room-wrap[hidden] { display: none; }

.mw-lesson-btn { display: block; margin-top: 10px; padding: 6px 12px; background: transparent; border: 1px solid var(--brass-d); color: #5a3a14 !important; font: 700 11px var(--mono) !important; letter-spacing: .06em; cursor: pointer; }
.mw-lesson-btn:hover { background: rgba(200,157,84,.18); }
.mw-lesson-btn.is-first { background: #0f3a2a; border-color: var(--teal); color: #e6f6f2 !important; animation: mw-lessonpulse 2.2s ease-in-out infinite; }
@keyframes mw-lessonpulse { 50% { box-shadow: 0 0 0 5px rgba(94,196,182,.25); } }

.mw-coach { position: absolute; left: 24px; top: 92px; z-index: 70; width: 470px; display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px 14px 12px; background: var(--paper); color: var(--ink); border: 2px solid var(--teal); box-shadow: 0 20px 44px rgba(0,0,0,.75), 0 0 0 6px rgba(94,196,182,.12); animation: mw-note .3s ease-out; }
.mw-coach .mw-portrait { flex-shrink: 0; }
.mw-coach-body { flex: 1; min-width: 0; }
.mw-coach-head { display: flex; justify-content: space-between; font: 700 10px var(--mono); letter-spacing: .1em; color: #0f3a2a; }
.mw-coach p { margin: 6px 0 0; font: italic 400 17px/1.4 var(--note); }
.mw-coach-actions { display: flex; gap: 10px; align-items: center; justify-content: flex-end; margin-top: 12px; flex-wrap: wrap; }
.mw-coach-skip { margin-right: auto; background: none; border: 0; padding: 4px 0; color: #5a4a36 !important; font: 400 12px var(--text) !important; text-decoration: underline; cursor: pointer; }
.mw-coach .mw-btn-ghost { color: var(--ink) !important; border-color: var(--brass-d); }
.mw-intro-wrap { position: absolute; inset: 0; z-index: 66; display: grid; place-items: center; background: rgba(5,8,6,.62); }
.mw-intro { position: relative; left: auto; top: auto; width: 640px; }
.mw-intro p { font-size: 18px; }

.mw-slot.is-lesson { animation: mw-lessonslot 1.4s ease-in-out infinite; }
@keyframes mw-lessonslot { 50% { box-shadow: 0 0 0 4px rgba(94,196,182,.55), 0 0 22px rgba(94,196,182,.6); } }
.mw-tool.is-lesson, .mw-btn-ghost.is-lesson { animation: mw-lessonslot 1.4s ease-in-out infinite; border-radius: 50%; }
.mw-btn-ghost.is-lesson { border-radius: 0; }
.mw-lesson-ring { display: inline-flex; border-radius: 40px; animation: mw-lessonslot 1.4s ease-in-out infinite; }

.mw-exhibit-obj svg { display: block; }
.mw-exhibit.on-plinth .mw-exhibit-obj { box-shadow: none; }
.mw-exhibit-obj { box-shadow: none !important; filter: drop-shadow(0 10px 12px rgba(0,0,0,.55)); }
.mw-room-slot.is-fit { box-shadow: inset 0 0 0 3px rgba(94,196,182,.9); }
.mw-room-slot.is-miss { box-shadow: inset 0 0 0 3px rgba(224,122,122,.9); }
.mw-letter.is-hand .salute, .mw-letter.is-hand .sig { font-family: var(--hand); font-size: 26px; }

.mw-curio { font-size: 11px; gap: 2px; }
.mw-curio svg { width: 30px; height: 30px; }
.mw-curio.is-empty { font-size: 20px; }

.mw-compact .mw-coach { position: relative; left: auto; top: auto; order: -1; width: auto; z-index: 5; padding: 10px 12px 10px 8px; scroll-margin: 12px; }
.mw-compact .mw-coach .mw-portrait { width: 44px; height: 44px; }
.mw-compact .mw-coach p { font-size: 15px; }
.mw-compact .mw-intro-wrap { position: fixed; z-index: 90; padding: 12px; }
.mw-compact .mw-intro { position: relative; left: auto; right: auto; bottom: auto; width: auto; max-width: 520px; }
.mw-compact .mw-lesson-btn { min-height: 40px; }

/* ===================================================================== v4: the Daily Folio, misfiled cards */
.mw-dock { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.mw-dock-card { padding: 12px 12px; gap: 10px; }
.mw-dock-card b { font-size: 20px; }
.mw-dock-card svg { flex-shrink: 0; width: 48px; }
.mw-dock-daily { border-color: #c89d54; background: linear-gradient(160deg, rgba(60,20,16,.96), rgba(18,11,6,.96)); }
.mw-dock-daily.is-done { border-color: var(--teal); }
.mw-dock-daily.is-done .mw-kicker { color: var(--teal); }

.mw-tl-card.is-misfiled { background: #f6d6cf; border-color: #c0392b; box-shadow: 0 0 0 3px rgba(192,57,43,.5), 0 12px 22px rgba(0,0,0,.5); animation: mw-shake .45s ease-in-out; }
@keyframes mw-shake { 20% { translate: -5px 0; } 40% { translate: 5px 0; } 60% { translate: -3px 0; } 80% { translate: 3px 0; } }

.mw-daily { position: absolute; left: 120px; right: 120px; top: 110px; bottom: 60px; z-index: 6; display: flex; flex-direction: column; gap: 16px; padding: 26px 32px; background: var(--paper); color: var(--ink); border: 2px solid var(--brass); box-shadow: 0 30px 70px rgba(0,0,0,.75); }
.mw-daily-head { display: flex; gap: 16px; align-items: center; border-bottom: 1px dashed #b9a27a; padding-bottom: 14px; }
.mw-daily-head .mw-kicker { color: #7c2424; }
.mw-daily-head h2 { margin: 4px 0 0; font: 700 38px/1.05 var(--display); color: #1a120a; }
.mw-daily-cols { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 30px; }
.mw-daily-main { display: flex; flex-direction: column; gap: 12px; font: 400 16px/1.5 var(--text); }
.mw-daily-main p { margin: 0; }
.mw-daily-rules { margin: 0; padding-left: 20px; display: grid; gap: 6px; }
.mw-daily-name { display: grid; gap: 6px; margin-top: 6px; }
.mw-daily-name span { font: 700 11px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #5a4a36; }
.mw-daily-name input { width: 100%; min-width: 0; box-sizing: border-box; font: 600 26px var(--hand); color: #1d3e8a; padding: 6px 12px; border: 0; border-bottom: 2px solid #8a7456; background: rgba(255,255,255,.5); outline: none; }
.mw-daily-name input:focus-visible { border-bottom-color: var(--teal); box-shadow: 0 3px 0 0 var(--teal); }
.mw-daily-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 6px; }
.mw-daily-actions .mw-btn-ghost { color: var(--ink) !important; border-color: var(--brass-d); }
.mw-daily-error { color: #8c2323; font-weight: 700; }
.mw-daily-quiet { color: #5a4a36; font-size: 14px; }
.mw-daily-score b { display: block; font: 700 64px/1 var(--display); color: #0f3a2a; }
.mw-daily-score span { font: 700 13px var(--mono); letter-spacing: .08em; color: #5a4a36; text-transform: uppercase; }
.mw-daily-marks { display: grid; grid-template-columns: repeat(10, 22px); gap: 4px; }
.mw-daily-marks i { width: 22px; height: 22px; border-radius: 3px; }
.mw-daily-marks i.ok { background: #3f8f5a; }
.mw-daily-marks i.miss { background: #c0392b; }
.mw-daily-board { min-height: 0; overflow: auto; background: #1a120a; color: #f1e6cc; padding: 14px 16px; border: 1.5px solid var(--brass-d); }
.mw-daily-board .mw-kicker { color: var(--brass-l); margin-bottom: 8px; }
.mw-daily-board ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.mw-daily-board li { display: grid; grid-template-columns: 34px 1fr auto; gap: 10px; align-items: baseline; padding: 5px 8px; font: 600 17px var(--display); border-bottom: 1px solid rgba(200,157,84,.18); }
.mw-daily-board li .r { font: 700 13px var(--mono); color: #c9bfae; }
.mw-daily-board li .p { font: 700 14px var(--mono); color: #fff3c4; }
.mw-daily-board li.is-me { background: rgba(94,196,182,.18); outline: 1px solid var(--teal); }
.mw-daily-board li.is-gap { margin-top: 8px; }
.mw-daily-board .mw-daily-quiet { color: #c9bfae; }

.mw-compact .mw-dock { grid-template-columns: 1fr; }
.mw-c-daily { background: #18221b; min-height: 100dvh; }
.mw-compact .mw-daily { position: relative; left: auto; right: auto; top: auto; bottom: auto; padding: 16px; }
.mw-compact .mw-daily-head h2 { font-size: 26px; }
.mw-compact .mw-daily-cols { grid-template-columns: minmax(0, 1fr); gap: 16px; }
.mw-compact .mw-daily-score b { font-size: 48px; }
.mw-compact .mw-daily-marks { grid-template-columns: repeat(10, minmax(0, 1fr)); }
.mw-compact .mw-daily-marks i { width: auto; aspect-ratio: 1; height: auto; }
.mw-compact .mw-daily-board { max-height: none; }

/* the daily panel on the scaled stage reads at a larger size */
.mw-root:not(.mw-compact) .mw-daily { left: 150px; right: 150px; top: 100px; bottom: 50px; padding: 34px 44px; gap: 22px; }
.mw-root:not(.mw-compact) .mw-daily-head h2 { font-size: 52px; }
.mw-root:not(.mw-compact) .mw-daily-head .mw-kicker { font-size: 14px; }
.mw-root:not(.mw-compact) .mw-daily-main { font-size: 22px; gap: 16px; }
.mw-root:not(.mw-compact) .mw-daily-rules { gap: 10px; }
.mw-root:not(.mw-compact) .mw-daily-name span { font-size: 14px; }
.mw-root:not(.mw-compact) .mw-daily-name input { font-size: 36px; padding: 8px 14px; }
.mw-root:not(.mw-compact) .mw-daily .mw-btn { font-size: 16px !important; padding: 14px 26px; min-height: 56px; }
.mw-root:not(.mw-compact) .mw-daily-quiet { font-size: 18px; }
.mw-root:not(.mw-compact) .mw-daily-score b { font-size: 96px; }
.mw-root:not(.mw-compact) .mw-daily-score span { font-size: 16px; }
.mw-root:not(.mw-compact) .mw-daily-marks { grid-template-columns: repeat(10, 34px); gap: 6px; }
.mw-root:not(.mw-compact) .mw-daily-marks i { width: 34px; height: 34px; }
.mw-root:not(.mw-compact) .mw-daily-board { padding: 20px 22px; }
.mw-root:not(.mw-compact) .mw-daily-board .mw-kicker { font-size: 14px; }
.mw-root:not(.mw-compact) .mw-daily-board li { font-size: 24px; padding: 8px 10px; grid-template-columns: 48px 1fr auto; }
.mw-root:not(.mw-compact) .mw-daily-board li .r, .mw-root:not(.mw-compact) .mw-daily-board li .p { font-size: 18px; }

/* ===================================================================== v5: full screen, map check, seal */
.mw-root.is-full { position: fixed; inset: 0; z-index: 2147483000; width: 100vw; height: 100dvh; overflow: auto; overscroll-behavior: contain; }
.mw-root.is-full .mw-fit { height: 100dvh; }
.mw-compact.is-full .mw-fit { height: auto; min-height: 100dvh; }
.mw-root:fullscreen { width: 100vw; height: 100vh; }
html.mw-full-page, html.mw-full-page body { overflow: hidden; }
/* the site's floating helper would sit on top of the game's buttons */
html:has(.mw-root) .wizard-launcher { display: none !important; }
html:has(.mw-root) .scene-main { padding-bottom: 0 !important; }
.mw-room-seal { position: absolute; left: 1200px; top: 404px; z-index: 6; }
.mw-room-seal .mw-btn { min-height: 52px; padding: 0 22px; font-size: 13px !important; box-shadow: 0 10px 24px rgba(0,0,0,.7); }
.mw-map-check .mw-btn { min-height: 48px; padding: 0 22px; font-size: 13px !important; }

/* ===================================================================== v6: drawn artwork */
.mw-face-thumb { background: radial-gradient(ellipse at 50% 40%, #f3e8cc, #d6c39a); border: 1px solid #b9a27a; }
.mw-work-art { display: block; width: 100%; height: 100%; }
.mw-exhibit-obj .mw-work-art { height: 128px; }
.mw-exhibit.on-plinth .mw-exhibit-obj .mw-work-art { height: 112px; }
.mw-exhibit.is-small .mw-exhibit-obj .mw-work-art { height: 64px; }
.mw-kind-art { flex-shrink: 0; width: 32px; height: 32px; display: block; }
.mw-compact .mw-kind-art { width: 30px; height: 30px; }

/* ===================================================================== v6: the Register of Keepers (Daily Folio) */
.mw-reg-desk { background:
  radial-gradient(ellipse 60% 50% at 40% 30%, rgba(255,214,140,.22), transparent 70%),
  repeating-linear-gradient(92deg, rgba(0,0,0,.08) 0 2px, transparent 2px 38px),
  linear-gradient(180deg, #5a3a20, #3a2414 60%, #24150b) !important; }
.mw-reg { position: absolute; inset: 0; z-index: 6; pointer-events: none; }
.mw-reg > * { pointer-events: auto; }
.mw-reg-book { position: absolute; left: 96px; top: 96px; width: 1060px; height: 770px; display: grid; grid-template-columns: 1fr 1fr; padding: 22px 20px 20px;
  background: linear-gradient(135deg, #5a1b1b, #3d1010 60%, #2a0b0b); border-radius: 10px;
  box-shadow: 0 40px 70px rgba(0,0,0,.75), inset 0 0 0 3px #7a2a22, inset 0 0 0 7px #2a0b0b, inset 0 0 0 8px rgba(233,196,106,.6); }
.mw-reg-plate { position: absolute; left: 50%; top: -26px; transform: translateX(-50%); z-index: 3; display: flex; align-items: baseline; gap: 14px; padding: 10px 26px;
  background: linear-gradient(#f2d58a, #c29548 60%, #a7792f); border: 1.5px solid #6e4d1b; box-shadow: 0 8px 18px rgba(0,0,0,.6), inset 0 1px 0 #fff3c4; color: #2a1a08; }
.mw-reg-plate span { font: 700 14px var(--mono); letter-spacing: .22em; }
.mw-reg-plate b { font: 700 26px var(--display); }
.mw-reg-page { position: relative; padding: 34px 40px 30px; color: #1a120a; overflow: hidden;
  background-color: #f6eed8;
  background-image: repeating-linear-gradient(transparent 0 35px, rgba(110,130,160,.28) 35px 36px), radial-gradient(ellipse at 50% 50%, transparent 60%, rgba(120,90,40,.18)); }
.mw-reg-left { border-radius: 6px 0 0 6px; box-shadow: inset -26px 0 30px -18px rgba(70,40,10,.45); }
.mw-reg-right { border-radius: 0 6px 6px 0; box-shadow: inset 26px 0 30px -18px rgba(70,40,10,.45); background-image: repeating-linear-gradient(transparent 0 35px, rgba(110,130,160,.28) 35px 36px), linear-gradient(90deg, transparent 0 40px, rgba(192,57,43,.35) 40px 41px, transparent 41px), radial-gradient(ellipse at 50% 50%, transparent 60%, rgba(120,90,40,.18)); }
.mw-reg-ribbon { position: absolute; left: 50%; top: -6px; width: 22px; height: 820px; margin-left: -11px; background: linear-gradient(90deg, #6e1414, #a3271f 50%, #6e1414); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 96%, 0 100%); box-shadow: 0 6px 10px rgba(0,0,0,.4); z-index: 2; pointer-events: none; }
.mw-reg-head { display: flex; gap: 16px; align-items: center; margin-bottom: 16px; }
.mw-reg-kicker { font: 700 13px var(--mono); letter-spacing: .14em; color: #7c2424; text-transform: uppercase; }
.mw-reg-head h2 { margin: 4px 0 0; font: 700 40px/1.05 var(--display); color: #1a120a; }
.mw-reg-left { display: flex; flex-direction: column; gap: 14px; font: 400 20px/1.5 var(--text); }
.mw-reg-left p { margin: 0; }
.mw-reg-left .mw-daily-rules { margin: 0; padding-left: 22px; display: grid; gap: 8px; }
.mw-reg-left .mw-daily-name span { font: 700 13px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: #5a4a36; }
.mw-reg-left .mw-daily-name input { font: 700 40px var(--hand); color: #1d3e8a; background: transparent; border: 0; border-bottom: 2px dashed #8a7456; padding: 2px 6px; width: 100%; box-sizing: border-box; outline: none; }
.mw-reg-left .mw-daily-name input::placeholder { color: rgba(29,62,138,.35); }
.mw-reg-left .mw-daily-name input:focus-visible { border-bottom: 2px solid var(--teal); }
.mw-reg-left .mw-btn { font-size: 15px !important; min-height: 54px; padding: 0 26px; }
.mw-reg-left .mw-btn-ghost { color: var(--ink) !important; border-color: var(--brass-d); }
.mw-reg-left .mw-daily-score b { font: 700 104px/1 var(--display); color: #0f3a2a; text-shadow: 0 2px 0 rgba(255,255,255,.6); }
.mw-reg-left .mw-daily-score span { font: 700 16px var(--mono); letter-spacing: .1em; color: #5a4a36; text-transform: uppercase; }
.mw-reg-left .mw-daily-marks { grid-template-columns: repeat(10, 30px); gap: 6px; }
.mw-reg-left .mw-daily-marks i { width: 30px; height: 30px; border-radius: 50%; box-shadow: inset 0 -3px 0 rgba(0,0,0,.25), 0 1px 2px rgba(0,0,0,.3); }
.mw-reg-left .mw-daily-marks i.ok { background: radial-gradient(circle at 35% 35%, #6fbf86, #2f7a4a); }
.mw-reg-left .mw-daily-marks i.miss { background: radial-gradient(circle at 35% 35%, #e0675a, #8c2323); }
.mw-reg-streak { font: italic 400 22px var(--note); }
.mw-reg-streak b { font: 700 30px var(--hand); color: #8c2323; }
.mw-reg-quiet { font: italic 400 20px/1.5 var(--note); color: #5a4a36; }
.mw-reg-right h3 { margin: 0; font: 700 38px var(--display); text-align: center; color: #1a120a; }
.mw-reg-right h3::after { content: "❧"; display: block; font-size: 22px; color: #8c2323; margin-top: 2px; }
.mw-reg-sub { text-align: center; font: italic 400 18px var(--note); color: #5a4a36; margin-bottom: 10px; }
.mw-reg-list { list-style: none; margin: 0; padding: 0 0 0 26px; display: grid; }
.mw-reg-list li { display: grid; grid-template-columns: 36px auto 1fr auto; align-items: end; gap: 8px; height: 36px; padding-bottom: 3px; }
.mw-reg-list .n { font: 700 28px/1 var(--hand); color: #1d3e8a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 280px; }
.mw-reg-list .dots { border-bottom: 2px dotted rgba(90,74,54,.55); margin-bottom: 7px; }
.mw-reg-list .p { font: 700 22px var(--display); color: #1a120a; font-variant-numeric: tabular-nums; }
.mw-reg-medal { width: 26px; height: 32px; align-self: center; filter: drop-shadow(0 2px 2px rgba(0,0,0,.35)); }
.mw-reg-rank { font: 700 18px var(--display); color: #5a4a36; text-align: right; padding-right: 6px; }
.mw-reg-list li.is-me { background: linear-gradient(transparent 55%, rgba(242,213,138,.75) 55% 88%, transparent 88%); }
.mw-reg-list li.is-me .n::after { content: "  ← you"; font: italic 400 16px var(--note); color: #8c2323; }
.mw-reg-list li.is-gap { margin-top: 18px; position: relative; }
.mw-reg-list li.is-gap::before { content: "⋮"; position: absolute; left: 6px; top: -22px; color: #8a7456; font-size: 18px; }
.mw-reg-folio { position: absolute; bottom: 14px; left: 0; right: 0; text-align: center; font: italic 400 15px var(--note); color: #8a7456; }
.mw-reg-watch { position: absolute; left: 1190px; top: 560px; width: 210px; display: flex; flex-direction: column; align-items: center; gap: 8px; transform: rotate(6deg); filter: drop-shadow(0 16px 18px rgba(0,0,0,.6)); }
.mw-reg-watch svg { width: 150px; }
.mw-reg-watch span { font: italic 400 18px var(--note); color: #f1e6cc; text-align: center; transform: rotate(-6deg); }
.mw-reg-watch b { display: block; font: 700 24px var(--display); color: #fff3c4; }

/* narrow screens: the register becomes one long page */
.mw-c-daily { background: linear-gradient(180deg, #5a3a20, #2a170c) !important; padding: 34px 10px 90px !important; }
.mw-compact .mw-reg { position: relative; inset: auto; }
.mw-compact .mw-reg-book { position: relative; left: auto; top: auto; width: auto; height: auto; grid-template-columns: 1fr; padding: 14px 10px 12px; }
.mw-compact .mw-reg-plate { top: -22px; padding: 6px 16px; white-space: nowrap; }
.mw-compact .mw-reg-plate span { font-size: 10px; }
.mw-compact .mw-reg-plate b { font-size: 18px; }
.mw-compact .mw-reg-page { padding: 24px 16px 34px; border-radius: 4px; box-shadow: none; }
.mw-compact .mw-reg-left { border-bottom: 2px dashed #b9a27a; font-size: 16px; }
.mw-compact .mw-reg-head h2 { font-size: 26px; }
.mw-compact .mw-reg-left .mw-daily-name input { font-size: 30px; }
.mw-compact .mw-reg-left .mw-daily-score b { font-size: 64px; }
.mw-compact .mw-reg-left .mw-daily-marks { grid-template-columns: repeat(10, minmax(0, 1fr)); }
.mw-compact .mw-reg-left .mw-daily-marks i { width: auto; height: auto; aspect-ratio: 1; }
.mw-compact .mw-reg-right h3 { font-size: 26px; }
.mw-compact .mw-reg-list { padding-left: 8px; }
.mw-compact .mw-reg-list li { grid-template-columns: 30px auto 1fr auto; }
.mw-compact .mw-reg-list .n { font-size: 24px; max-width: 170px; }
.mw-compact .mw-reg-list .p { font-size: 18px; }
.mw-compact .mw-reg-ribbon { display: none; }
.mw-compact .mw-reg-watch { position: relative; left: auto; top: auto; width: auto; margin: 22px auto 0; transform: none; flex-direction: row; justify-content: center; gap: 14px; }
.mw-compact .mw-reg-watch svg { width: 70px; }
.mw-compact .mw-reg-watch span { transform: none; text-align: left; font-size: 16px; }
.mw-compact .mw-reg-folio { position: static; margin-top: 14px; }
.mw-compact .mw-reg-list li.is-me .n::after { content: none; }

/* ===================================================================== v7: credits */
.mw-studio-line { position: absolute; left: 22px; top: 18px; z-index: 12; display: flex; align-items: center; gap: 10px; padding: 4px 10px 4px 4px; background: rgba(14,8,4,.55); border: 1px solid rgba(200,157,84,.35); color: #ebd09b !important; font: 500 10px var(--mono) !important; letter-spacing: .08em; cursor: pointer; opacity: .8; }
.mw-studio-line:hover, .mw-studio-line:focus-visible { opacity: 1; border-color: var(--brass); }
.mw-compact .mw-studio-line { position: relative; left: auto; top: auto; align-self: center; margin-top: 8px; }
.mw-link-btn { background: none; border: 0; padding: 4px 0; color: #5a3a14 !important; font: 400 13px var(--text) !important; text-decoration: underline; cursor: pointer; }
.mw-dialog:has(.mw-credits) { width: min(720px, calc(100vw - 24px)); max-width: calc(100vw - 24px); max-height: min(820px, calc(100dvh - 24px)); box-sizing: border-box; }
@media (max-width: 640px) { .mw-credits-logo { flex-direction: column; align-items: flex-start; } .mw-credits { font-size: 13px; } }
.mw-credits { font: 400 14px/1.55 var(--text); color: #2a180d; }
.mw-credits a { color: #7c2424; }
.mw-credits h4 { margin: 16px 0 4px; font: 700 12px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: #7c2424; }
.mw-credits p, .mw-credits ul { margin: 0; }
.mw-credits ul { padding-left: 18px; display: grid; gap: 4px; }
.mw-credits-logo { display: flex; align-items: center; gap: 26px; padding: 6px 0 14px; border-bottom: 1px dashed #b9a27a; }
.mw-credits-logo p { font: 400 14px/1.4 var(--text); }
.mw-credits-logo i { font: italic 600 19px var(--display); }
.mw-compact .mw-credits-logo { flex-direction: column; align-items: flex-start; }

/* v8 the Home's good name */
.mw-standing { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 8px; margin: 2px 0 6px; font: 500 10px var(--mono); letter-spacing: .12em; color: #5a4a36; }
.mw-standing .bar { height: 7px; background: #d9c9a4; border: 1px solid #8a7456; position: relative; overflow: hidden; }
.mw-standing .bar i { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, #8c6a2a, #c89d54); transition: width .8s; }
.mw-standing b { font: italic 600 13px var(--display); letter-spacing: 0; color: #2a180d; }
.mw-standing.is-low .bar i { background: linear-gradient(90deg, #6e1f1f, #a33a2a); }
.mw-standing.is-low b { color: #7c2424; }
.mw-standing-chip { font-size: 11px !important; letter-spacing: .1em; }
.mw-standing-chip.is-low { color: #f0a090 !important; border-color: #8c2323 !important; }
.mw-up { color: #1f5a3a; font-weight: 600; }
.mw-down { color: #8c2323; font-weight: 600; }
.mw-dock-card.is-shut { opacity: .62; filter: grayscale(.5); }
.mw-reaction.is-appalled .mw-reaction-speech { border-color: #8c2323; }
.mw-reaction.is-perfect .mw-reaction-speech { border-color: #c89d54; box-shadow: 0 0 0 2px rgba(200,157,84,.35), 0 18px 30px rgba(0,0,0,.6); }
.mw-reaction-speech p { font-size: 18px; }
.mw-compact .mw-standing-chip .t { display: none; }
.mw-compact .mw-standing-chip::before { content: "NAME "; opacity: .7; }

/* v9: things on the desk, points that float up off a filed card */
.mw-desk-item { cursor: pointer; }
.mw-desk-item .hit { fill: transparent; stroke: none; }
.mw-desk-item:focus { outline: none; }
.mw-desk-item:hover > g, .mw-desk-item:focus-visible > g { filter: brightness(1.18) drop-shadow(0 0 4px rgba(242,213,138,.75)); }
.mw-desk-item:focus-visible .hit { stroke: #f2d58a; stroke-width: 2; stroke-dasharray: 4 3; }
.mw-steam path { animation: mw-steam 3.4s ease-in-out infinite; }
.mw-steam path + path { animation-delay: 1.2s; }
@keyframes mw-steam { 0%, 100% { opacity: .1; transform: translateY(3px); } 50% { opacity: .6; transform: translateY(-3px); } }
.mw-desk-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.mw-desk-row button { display: grid; place-items: center; min-width: 48px; min-height: 44px; padding: 3px 4px; background: #2a1a0e; border: 1px solid #8a6a3a; border-radius: 4px; cursor: pointer; }
.mw-desk-row button:focus-visible { outline: 2px dashed #8c2323; outline-offset: 2px; }
.mw-gain { position: absolute; left: 50%; top: 40%; z-index: 3; padding: 2px 10px; font: 700 20px var(--mono); color: #fff8e6; background: #1f6b45; border: 1px solid #c89d54; border-radius: 999px; box-shadow: 0 4px 12px rgba(0,0,0,.45), 0 0 14px rgba(242,213,138,.6); pointer-events: none; white-space: nowrap; animation: mw-gain 1.5s ease-out forwards; }
@keyframes mw-gain { 0% { opacity: 0; transform: translate(-50%, 10px) scale(.7); } 15% { opacity: 1; transform: translate(-50%, 0) scale(1.15); } 30% { transform: translate(-50%, -4px) scale(1); } 100% { opacity: 0; transform: translate(-50%, -44px); } }
.mw-chip.mw-bump { animation: mw-bump .45s ease-out; }
@keyframes mw-bump { 0% { transform: scale(1); } 35% { transform: scale(1.16); box-shadow: 0 0 0 2px rgba(242,213,138,.6); } 100% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) {
  .mw-gain { animation: mw-gain-still 1.5s linear forwards; transform: translate(-50%, 0); }
  @keyframes mw-gain-still { 0%, 70% { opacity: 1; } 100% { opacity: 0; } }
  .mw-chip.mw-bump, .mw-steam path { animation: none; }
}

/* v10: Miss Wren speaks in a bubble that fades; the ledger card keeps only the Home's numbers */
.mw-wren > g { transition: filter .2s; }
.mw-wren:hover > g { filter: drop-shadow(0 0 1.2px #f2d58a) drop-shadow(0 0 1.2px #f2d58a) drop-shadow(0 0 6px rgba(242,213,138,.45)); }
.mw-wren:focus-visible > g { filter: drop-shadow(0 0 1.5px #fff6d6) drop-shadow(0 0 1.5px #f2d58a) drop-shadow(0 0 1.5px #f2d58a) drop-shadow(0 0 8px rgba(242,213,138,.7)); }
.mw-speech { position: absolute; left: 228px; top: 268px; width: 400px; z-index: 20; pointer-events: none; }
.mw-speech p { position: relative; margin: 0; padding: 14px 18px 16px; background: #fbf5e4; color: #1d140b; border: 1.5px solid #8a6a3a; border-radius: 14px; box-shadow: 0 14px 30px rgba(0,0,0,.55); font: 400 16.5px/1.45 var(--text); pointer-events: auto; cursor: pointer; animation: mw-speech-in .35s cubic-bezier(.2,1.3,.4,1), mw-speech-out .6s ease-in forwards; animation-delay: 0s, var(--mw-speech-life, 999s); }
.mw-speech p::before { content: ""; position: absolute; right: -16px; top: 58px; border: 10px solid transparent; border-left: 16px solid #8a6a3a; border-right: 0; }
.mw-speech p::after { content: ""; position: absolute; right: -13px; top: 60px; border: 8px solid transparent; border-left: 13.5px solid #fbf5e4; border-right: 0; }
.mw-speech-who { display: block; margin-bottom: 4px; font: 700 10px var(--mono); letter-spacing: .16em; color: #8c2323; text-transform: uppercase; }
@keyframes mw-speech-in { from { opacity: 0; transform: translateY(8px) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes mw-speech-out { to { opacity: 0; } }
.mw-note { width: 300px; top: 600px; transform: rotate(-1deg); }
.mw-note-head { font-size: 10px; }
.mw-c-study { position: relative; }
.mw-compact .mw-speech { left: 10px; right: 10px; top: 10px; width: auto; }
.mw-compact .mw-speech p { font-size: 15px; }
.mw-compact .mw-speech p::before { right: auto; left: 50%; top: auto; bottom: -16px; margin-left: -10px; border: 10px solid transparent; border-top: 16px solid #8a6a3a; border-bottom: 0; }
.mw-compact .mw-speech p::after { right: auto; left: 50%; top: auto; bottom: -13px; margin-left: -8px; border: 8px solid transparent; border-top: 13.5px solid #fbf5e4; border-bottom: 0; }
@media (prefers-reduced-motion: reduce) { .mw-speech p { animation: none; } }

/* v11: the treasure cabinet and the arrival of a treasure */
.mw-treasury { width: 980px; max-width: calc(100vw - 24px); max-height: 840px; padding: 18px 24px; background: linear-gradient(#2a170b, #1a0f08); color: #f1e6cc; border-color: var(--brass); }
.mw-treasury h3 { color: #f2d58a; }
.mw-treasury-lead { margin: -4px 0 14px; font: 400 14px/1.5 var(--text); color: #d8cdb5; }
.mw-treasury-glass { padding: 10px 14px; background: linear-gradient(160deg, rgba(220,235,240,.10), rgba(220,235,240,.02) 40%, rgba(220,235,240,.07)); border: 6px solid #5a3f18; box-shadow: inset 0 0 40px rgba(0,0,0,.6); display: grid; gap: 14px; }
.mw-treasury-shelf { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; padding-bottom: 8px; border-bottom: 8px solid #6b4f22; box-shadow: 0 6px 0 -2px #3b2608; }
.mw-treasure { position: relative; margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; outline: none; }
.mw-treasure svg { filter: drop-shadow(0 6px 6px rgba(0,0,0,.6)); transition: transform .2s; }
.mw-treasure:hover svg, .mw-treasure:focus-visible svg { transform: translateY(-4px) scale(1.06); }
.mw-treasure figcaption b { display: block; font: 700 14px/1.15 var(--display); color: #f6ecd4; }
.mw-treasure figcaption span { display: inline-block; margin-top: 3px; padding: 0 6px; font: 700 10px var(--mono); color: #22190f; background: #c89d54; }
.mw-treasure figcaption i { position: absolute; left: 50%; bottom: calc(100% + 6px); z-index: 2; width: 230px; transform: translateX(-50%); padding: 8px 10px; background: var(--paper); color: var(--ink); border: 1px solid var(--brass-d); font: italic 400 13px/1.4 var(--text); box-shadow: 0 10px 20px rgba(0,0,0,.6); opacity: 0; pointer-events: none; transition: opacity .15s; }
.mw-treasure:hover figcaption i, .mw-treasure:focus-visible figcaption i { opacity: 1; }
.mw-treasure:focus-visible { box-shadow: 0 0 0 2px var(--brass-l); }
.mw-treasure.is-empty { justify-content: center; min-height: 104px; }
.mw-treasure { cursor: pointer; padding: 4px; border-radius: 4px; }
.mw-treasure.is-sel { background: rgba(242,213,138,.10); box-shadow: inset 0 0 0 1px rgba(242,213,138,.45); }
.mw-treasury-detail { min-height: 46px; margin: 12px 0 0; padding: 10px 14px; background: var(--paper); color: var(--ink); border: 1px solid var(--brass-d); font: italic 400 14px/1.45 var(--text); }
.mw-treasury-detail b { font-style: normal; font-family: var(--display); font-size: 16px; }
.mw-treasure.is-empty span { display: grid; place-items: center; width: 64px; height: 64px; border: 1.5px dashed #6e5a3e; border-radius: 50%; font: 600 28px var(--display); color: #6e5a3e; }
.mw-overlay-deep { background: rgba(3,4,3,.86); z-index: 80; }
.mw-announce { z-index: 90; width: 520px; overflow: hidden; text-align: center; background: radial-gradient(circle at 50% 30%, #fbf5e4, #efe2c0); animation: mw-announce-in .6s cubic-bezier(.2,1.4,.4,1); }
.mw-announce-rays { position: absolute; left: 50%; top: 150px; width: 520px; height: 520px; margin: -260px 0 0 -260px; background: repeating-conic-gradient(rgba(242,213,138,.35) 0 8deg, transparent 8deg 20deg); border-radius: 50%; animation: mw-rays 18s linear infinite; pointer-events: none; }
.mw-announce > *:not(.mw-announce-rays) { position: relative; }
.mw-announce-art { display: grid; place-items: center; margin: 8px 0 4px; filter: drop-shadow(0 12px 14px rgba(0,0,0,.35)); animation: mw-announce-art 1s ease-out .2s both; }
.mw-announce h3 { margin: 6px 0 2px; font-size: 32px; }
.mw-announce-wren { margin: 0 0 16px; font: 400 15px/1.5 var(--text); }
.mw-announce-wren span { font: 700 10px var(--mono); letter-spacing: .14em; color: #8c2323; text-transform: uppercase; }
@keyframes mw-announce-in { from { opacity: 0; transform: translate(-50%, -46%) scale(.9); } to { opacity: 1; transform: translate(-50%, -50%); } }
@keyframes mw-announce-art { from { opacity: 0; transform: translateY(16px) scale(.8) rotate(-6deg); } to { opacity: 1; transform: none; } }
@keyframes mw-rays { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .mw-announce, .mw-announce-art, .mw-announce-rays { animation: none; } }
.mw-compact .mw-treasury-shelf { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.mw-compact .mw-announce { width: calc(100vw - 24px); }

/* v12: the title card */
.mw-title { position: absolute; inset: 0; z-index: 120; display: grid; place-items: center; background: radial-gradient(ellipse at 50% 45%, rgba(10,6,3,.55), rgba(5,3,1,.92) 75%); backdrop-filter: blur(2px); animation: mw-title-in 1.2s ease-out; }
.mw-title-card { position: relative; width: min(720px, calc(100vw - 32px)); box-sizing: border-box; padding: 46px 40px 36px; text-align: center; color: #f6ecd4; background: linear-gradient(rgba(26,15,8,.92), rgba(18,10,5,.95)); border: 2px solid var(--brass); box-shadow: 0 0 0 6px rgba(26,15,8,.9), 0 0 0 7px rgba(200,157,84,.6), 0 30px 80px rgba(0,0,0,.8); }
.mw-title-card::before, .mw-title-card::after { content: "❧"; position: absolute; top: 12px; font-size: 22px; color: var(--brass); }
.mw-title-card::before { left: 16px; transform: scaleX(-1); }
.mw-title-card::after { right: 16px; }
.mw-title-cameo { display: grid; place-items: center; margin: -8px 0 14px; }
.mw-cameo { display: block; width: 104px; height: 129px; filter: drop-shadow(0 6px 10px rgba(0,0,0,.6)); }
.mw-compact .mw-cameo { width: 76px; height: 94px; }
.mw-title-est { font: 500 12px var(--mono); letter-spacing: .3em; color: #d9b56a; }
.mw-title h1 { margin: 14px 0 0; font: 700 72px/0.95 var(--display); color: #f6ecd4; text-shadow: 0 4px 24px rgba(0,0,0,.8); }
.mw-title h1 span { display: block; margin-top: 8px; font: italic 600 38px/1.1 var(--display); color: #f2d58a; }
.mw-title-rule { display: flex; align-items: center; gap: 12px; justify-content: center; margin: 18px auto 14px; width: 60%; color: var(--brass); font-size: 18px; }
.mw-title-rule i { flex: 1; height: 1px; background: linear-gradient(90deg, transparent, var(--brass), transparent); }
.mw-title-hook { margin: 0 auto 24px; max-width: 480px; font: italic 400 18px/1.5 var(--text); color: #e9dcbd; }
.mw-title-enter { min-height: 52px; padding: 0 30px; background: #8c2323; color: #fbf5e4 !important; border: 2px solid #f2d58a; font: 700 22px var(--display) !important; cursor: pointer; box-shadow: 0 8px 20px rgba(0,0,0,.6); animation: mw-lessonpulse 2.6s ease-in-out 1.4s infinite; }
.mw-title-enter:hover { background: #a32a2a; }
.mw-title-enter:focus-visible { outline: 3px dashed #f2d58a; outline-offset: 4px; }
.mw-title-small { margin-top: 14px; font: 500 11px var(--mono); letter-spacing: .14em; color: #a8977a; text-transform: uppercase; }
.mw-title-studio { position: absolute; right: 28px; bottom: 24px; opacity: .85; }
@keyframes mw-title-in { from { opacity: 0; } to { opacity: 1; } }
.mw-compact .mw-title { position: fixed; z-index: 200; }
.mw-compact .mw-title h1 { font-size: 44px; }
.mw-compact .mw-title h1 span { font-size: 24px; }
.mw-compact .mw-title-card { padding: 34px 18px 26px; margin-bottom: 90px; }
.mw-compact .mw-title-enter { font-size: 18px !important; padding: 0 16px; }
.mw-compact .mw-title-studio { right: 50%; transform: translateX(50%); bottom: 16px; }
@media (prefers-reduced-motion: reduce) { .mw-title, .mw-title-enter { animation: none; } }

.mw-title-quiet { display: block; margin: 12px auto 0; padding: 6px 10px; background: transparent; border: 0; color: #cdbf9f !important; font: 500 14px var(--text) !important; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.mw-title-quiet:hover { color: #f2d58a !important; }
.mw-title-quiet:focus-visible { outline: 2px dashed #f2d58a; outline-offset: 2px; }

/* v13: the desk chooser, the Study's way to the desk, choosing paintings, our own scrollbars */
.mw-chooser { position: absolute; inset: 0; padding: 120px 90px 40px; background: radial-gradient(ellipse at 50% 20%, #3a2414, #160d06 75%); display: flex; flex-direction: column; gap: 22px; }
.mw-chooser-head { max-width: 900px; }
.mw-chooser-head h2 { margin: 6px 0 10px; font: 700 46px/1 var(--display); color: #f6ecd4; }
.mw-chooser-wren { display: flex; align-items: center; gap: 12px; margin: 0; font: italic 400 17px/1.45 var(--text); color: #e9dcbd; }
.mw-chooser-continue { align-self: flex-start; display: grid; gap: 2px; padding: 14px 26px; text-align: left; background: #8c2323; border: 2px solid #f2d58a; color: #fbf5e4 !important; cursor: pointer; box-shadow: 0 10px 24px rgba(0,0,0,.55); }
.mw-chooser-continue b { font: 700 24px var(--display); }
.mw-chooser-continue .mw-kicker { color: #f2d58a; }
.mw-chooser-continue:focus-visible { outline: 3px dashed #f2d58a; outline-offset: 4px; }
.mw-chooser .mw-chooser-cards { position: static; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.mw-chooser .mw-dock-card { min-height: 130px; padding: 22px 26px; gap: 22px; }
.mw-chooser .mw-dock-card svg { transform: scale(1.35); transform-origin: left center; margin-right: 18px; }
.mw-chooser .mw-dock-card b { font-size: 30px; }
.mw-chooser .mw-dock-card i { font-size: 15px; margin-top: 4px; }
.mw-chooser .mw-dialog .mw-btn-ghost { color: var(--ink) !important; background: transparent; }
.mw-compact .mw-chooser { position: static; padding: 20px 14px 30px; }
.mw-compact .mw-chooser-head h2 { font-size: 30px; }
.mw-compact .mw-chooser .mw-chooser-cards { grid-template-columns: 1fr; gap: 10px; }
.mw-compact .mw-chooser .mw-dock-card { min-height: 0; padding: 14px 16px; }
.mw-compact .mw-chooser .mw-dock-card svg { transform: none; margin: 0; }
.mw-compact .mw-chooser .mw-dock-card b { font-size: 21px; }
.mw-to-desk { position: absolute; left: 50%; top: 158px; z-index: 11; transform: translateX(-50%); width: 420px; display: grid; justify-items: center; gap: 2px; padding: 12px 34px; background: #8c2323; border: 2px solid #f2d58a; color: #fbf5e4 !important; cursor: pointer; box-shadow: 0 12px 26px rgba(0,0,0,.6); }
.mw-to-desk b { font: 700 32px/1.1 var(--display); }
.mw-to-desk b span { display: inline-block; transition: transform .2s; }
.mw-to-desk:hover b span { transform: translateX(6px); }
/* the sign hangs from the plaque on two chains */
.mw-to-desk::before, .mw-to-desk::after { content: ""; position: absolute; bottom: 100%; width: 5px; height: 34px; background: repeating-linear-gradient(180deg, #d9b970 0 5px, #5e4520 5px 7px); border-radius: 3px; }
.mw-to-desk::before { left: 44px; }
.mw-to-desk::after { right: 44px; }
.mw-compact .mw-to-desk::before, .mw-compact .mw-to-desk::after { display: none; }
.mw-to-desk .mw-kicker { color: #f2d58a; white-space: nowrap; }
.mw-to-desk:hover { background: #a32a2a; }
.mw-to-desk:focus-visible { outline: 3px dashed #f2d58a; outline-offset: 4px; }
.mw-compact .mw-to-desk { position: relative; left: auto; top: auto; transform: none; width: 100%; margin-top: 12px; }
.mw-frame-btn { cursor: pointer; }
.mw-frame-btn:focus { outline: none; }
.mw-frame-btn:hover, .mw-frame-btn:focus-visible { filter: brightness(1.15) drop-shadow(0 0 4px rgba(242,213,138,.6)); }
.mw-hang { width: 720px; }
.mw-hang-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; max-height: 460px; overflow: auto; padding: 4px; }
.mw-hang-item { display: grid; gap: 4px; padding: 8px; text-align: left; background: #fbf5e4; border: 1.5px solid #c9b48a; cursor: pointer; color: var(--ink) !important; }
.mw-hang-item:hover, .mw-hang-item:focus-visible { border-color: var(--crimson); outline: none; box-shadow: 0 0 0 2px rgba(140,35,35,.25); }
.mw-hang-item.is-on { border-color: var(--crimson); background: #f3e3c0; }
.mw-hang-thumb { display: block; height: 90px; overflow: hidden; border: 3px solid #8a6a3a; }
.mw-hang-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.mw-hang-item b { font: 700 15px/1.1 var(--display); }
.mw-hang-item i { font: italic 400 12px var(--text); color: var(--ink-soft); }
.mw-medal.is-spent { opacity: .55; }
.mw-root, .mw-root * { scrollbar-width: thin; scrollbar-color: #8a6a3a rgba(20,12,6,.6); }
.mw-root ::-webkit-scrollbar { width: 10px; height: 10px; }
.mw-root ::-webkit-scrollbar-track { background: rgba(20,12,6,.6); border-left: 1px solid rgba(200,157,84,.2); }
.mw-root ::-webkit-scrollbar-thumb { background: linear-gradient(90deg, #a07a3e, #6e4d1b); border: 2px solid rgba(20,12,6,.6); border-radius: 6px; }
.mw-root ::-webkit-scrollbar-thumb:hover { background: #c89d54; }
.mw-root ::-webkit-scrollbar-corner { background: transparent; }
.mw-medal-q { display: grid; place-items: center; width: 22px; height: 22px; margin-right: 2px; border-radius: 50%; background: var(--brass); color: #22130a; font: 700 14px var(--display); }

.mw-mmap:not(.is-compact) { position: absolute; left: 40px; top: 150px; width: 900px; height: 640px; z-index: 3; }
.mw-mlines { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.mw-mmov { position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; padding: 12px 22px; background: linear-gradient(#3b2214, #22130a); border: 2px solid var(--brass-l); box-shadow: 0 10px 22px rgba(0,0,0,.55); color: #fff3c4; }
.mw-mmap:not(.is-compact) .mw-mmov { position: absolute; left: 190px; top: 0; width: 520px; min-height: 128px; box-sizing: border-box; justify-content: center; }
.mw-mmov .k { font: 700 9px var(--mono); letter-spacing: .14em; color: var(--brass); }
.mw-mmov .n { font: 700 26px/1.05 var(--display); }
.mw-mmov .t { font: italic 400 14px/1.4 var(--text); color: #e6dac3; }
.mw-mmov.is-solved { border-color: var(--teal); box-shadow: 0 0 0 3px rgba(94,196,182,.35), 0 10px 22px rgba(0,0,0,.55); }
.mw-mcol { position: absolute; top: 210px; width: 450px; display: flex; flex-direction: column; align-items: center; gap: 58px; }
.mw-mworks { display: flex; gap: 10px; }
.mw-mslot { position: relative; box-sizing: border-box; }
.mw-mslot.is-maker { width: 340px; height: 72px; }
.mw-mslot.is-work { width: 210px; height: 66px; }
.mw-mslot.is-empty { display: grid; place-items: center; border: 2px dashed rgba(200,157,84,.6); background: rgba(20,12,6,.35); cursor: pointer; }
.mw-mslot.is-empty.is-hot { border-color: var(--teal); background: rgba(94,196,182,.14); }
.mw-mslot.is-empty:focus-visible { outline: 3px dashed var(--brass-l); outline-offset: 3px; }
.mw-mslot-label { font: 700 10px var(--mono); letter-spacing: .14em; color: rgba(230,218,195,.7); }
.mw-mslot > .mw-mpaper { width: 100%; height: 100%; }
.mw-mpaper { position: relative; box-sizing: border-box; background: #efe4c4; color: var(--ink); border: 1px solid #b9a27a; box-shadow: 0 8px 16px rgba(0,0,0,.5); cursor: grab; padding: 8px 10px; user-select: none; touch-action: none; transition: box-shadow .12s ease, transform .12s ease; }
.mw-mpaper:hover { transform: translateY(-2px); }
.mw-mpaper:focus-visible { outline: 3px dashed var(--brass-l); outline-offset: 2px; }
.mw-mpaper.is-sel { box-shadow: 0 0 0 3px var(--teal), 0 12px 22px rgba(0,0,0,.6); }
.mw-mpaper.is-pinned { border: 2px solid var(--teal); cursor: default; }
.mw-mpaper.is-pinned:hover { transform: none; }
.mw-mpaper.is-dragging { opacity: .4; }
.mw-mpaper .k { display: block; font: 700 9px var(--mono); letter-spacing: .12em; color: var(--ink-soft); text-transform: uppercase; }
.mw-mpaper.is-pinned .k { color: var(--green); }
.mw-mpaper .n { display: block; font: 700 18px/1.1 var(--display); }
.mw-mpaper.is-maker { display: flex; flex-direction: column; justify-content: center; background: #f3e9cf; border-left: 5px solid var(--crimson); }
.mw-mpaper.is-work { display: flex; align-items: center; gap: 8px; padding: 6px 8px; }
.mw-mpaper.is-work .n { font-size: 14px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.mw-mpaper .mw-kind-art { width: 40px; height: 48px; flex-shrink: 0; }
.mw-mdrawer { position: absolute; left: 980px; top: 150px; width: 420px; height: 640px; box-sizing: border-box; z-index: 3; padding: 14px; background: linear-gradient(#3b2214, #22130a); border: 1.5px solid var(--brass); overflow: auto; }
.mw-mdrawer .mw-kicker { color: var(--brass); margin-bottom: 10px; }
.mw-mdrawer-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-content: start; }
.mw-mdrawer-grid .mw-mpaper.is-maker { min-height: 64px; }
.mw-mdrawer-grid .mw-mpaper.is-work { min-height: 62px; }
.mw-mdrawer-empty { margin: 30px 0 0; text-align: center; font: italic 400 15px var(--text); color: #e6dac3; }
.mw-mmap.is-compact { display: flex; flex-direction: column; gap: 12px; }
.mw-mmap.is-compact .mw-mmov .n { font-size: 22px; }
.mw-mbranch { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid rgba(200,157,84,.4); background: rgba(20,12,6,.3); }
.mw-mmap.is-compact .mw-mslot.is-maker { width: 100%; height: 62px; }
.mw-mmap.is-compact .mw-mworks { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.mw-mmap.is-compact .mw-mslot.is-work { width: auto; height: 70px; }
.mw-mmap.is-compact .mw-mdrawer { position: static; width: auto; height: auto; overflow: visible; }
.mw-mmap.is-compact .mw-mpaper .mw-kind-art { width: 32px; height: 40px; }
.mw-mmap.is-compact .mw-mpaper.is-work .n { font-size: 13px; }
.mw-compact .mw-to-desk .mw-kicker { font-size: 9px; letter-spacing: .08em; }

.mw-dock-card.is-locked { opacity: .55; filter: grayscale(.7); }
.mw-dock-card.is-locked::after { content: "🔒"; position: absolute; right: 14px; top: 12px; font-size: 18px; filter: grayscale(1); }
.mw-badge.is-new { width: auto; padding: 0 8px; border-radius: 10px; font: 700 10px var(--mono); letter-spacing: .1em; background: var(--teal); color: #10231f; }
.mw-letter.is-brief { position: static; width: auto; height: auto; transform: none; padding: 12px 14px; display: grid; gap: 6px; font: 400 15px/1.4 var(--text); }
.mw-letter.is-brief p { margin: 0; }
.mw-letter-from { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; border-bottom: 1px solid rgba(90,74,54,.3); padding-bottom: 4px; }
.mw-letter-from b { font: 700 16px var(--display); }
.mw-letter-from span { font: 700 9px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #7c2424; }
.mw-letter-pay { font: 700 11px var(--mono); letter-spacing: .06em; text-transform: uppercase; color: #5a4a36; }
.mw-letter-pay b { color: #7c2424; }
.mw-letter-full summary { cursor: pointer; font: italic 400 13px var(--note); color: #5a4a36; }
.mw-letter-full p { font-size: 14px; margin: 4px 0 0; color: #3a2e22; }
.mw-compact .mw-letter.is-brief { border: 1px solid #b9a27a; padding: 12px 14px; }
.mw-c-bar .mw-standing-chip { display: none; }
.mw-c-bar .mw-chip { flex-shrink: 0; }
.mw-c-bar .mw-btn { flex-shrink: 0; }
/* v16: the Wren Tapestry */

/* v17: the Daily Folio, redesigned: clear fields, a clean list of keepers, the parcel and what you know */
.mw-fol { position: absolute; inset: 0; z-index: 6; display: flex; flex-direction: column; background: radial-gradient(ellipse at 40% 30%, #3b2414, #160d06 75%); color: #f1e6cc; }
.mw-fol-head { display: flex; align-items: center; gap: 18px; padding: 20px 40px 18px; padding-right: 480px; border-bottom: 1px solid rgba(200,157,84,.3); }
.mw-fol-plate { display: flex; align-items: baseline; gap: 12px; padding: 8px 20px; background: linear-gradient(#f2d58a, #c29548 60%, #a7792f); color: #2a1a08; border: 1.5px solid #6e4d1b; box-shadow: 0 6px 14px rgba(0,0,0,.5); }
.mw-fol-plate span { font: 700 12px var(--mono); letter-spacing: .2em; }
.mw-fol-plate b { font: 700 26px var(--display); }
.mw-fol-date { font: italic 400 16px var(--text); color: #e6dac3; }
.mw-fol-spacer { flex: 1; }
.mw-fol-chip { padding: 7px 12px; border: 1px solid rgba(200,157,84,.5); font: 700 11px var(--mono); letter-spacing: .1em; color: #ebd09b; white-space: nowrap; }
.mw-fol-chip b { font: 700 18px var(--display); color: #fff3c4; margin-left: 4px; }
.mw-fol-grid { flex: 1; min-height: 0; display: grid; grid-template-columns: 380px minmax(0, 1fr) 320px; gap: 28px; padding: 22px 40px 26px; }
.mw-fol-left, .mw-fol-mid, .mw-fol-right { display: flex; flex-direction: column; gap: 14px; min-height: 0; min-width: 0; }
.mw-fol-parcel-art { width: 100%; display: block; filter: drop-shadow(0 18px 18px rgba(0,0,0,.5)); }
.mw-fol-work { display: grid; justify-items: center; gap: 6px; padding: 18px; text-align: center; background: #f6eed8; color: var(--ink); border-radius: 10px; box-shadow: 0 14px 28px rgba(0,0,0,.5); }
.mw-fol-art { width: 260px; height: 130px; }
.mw-fol-work .mw-kicker { color: #8c2323; }
.mw-fol-work h3 { margin: 2px 0 0; font: 700 30px/1.05 var(--display); }
.mw-fol-work p { margin: 0; font: italic 400 16px var(--text); color: #5a4a36; }
.mw-fol-known { padding: 14px 18px 8px; background: #f6eed8; color: var(--ink); border-radius: 10px; box-shadow: 0 12px 24px rgba(0,0,0,.45); }
.mw-fol-known h3 { margin: 0 0 4px; font: 700 12px var(--mono); letter-spacing: .16em; color: #8c2323; }
.mw-fol-known dl { margin: 0; }
.mw-fol-known dl > div { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid rgba(90,74,54,.2); }
.mw-fol-known dt { font: 700 11px var(--mono); letter-spacing: .12em; color: #5a4a36; }
.mw-fol-known dd { margin: 0; padding: 3px 12px; border-radius: 20px; font: 700 18px var(--display); text-align: right; }
.mw-fol-known dd.is-hit { background: #2f7a4a; color: #fff; }
.mw-fol-known dd.is-plain { background: #efe4c8; color: #22190f; }
.mw-fol-known dd.is-clue { background: #8c2323; color: #fff; }
.mw-fol-known dd.is-wait { border: 1.5px dashed #b9a27a; color: #6a5a44; font-weight: 500; font-size: 15px; }
.mw-fol-wren { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 10px 16px; background: rgba(246,238,216,.08); border: 1px solid rgba(200,157,84,.4); border-radius: 10px; }
.mw-fol-wren p { margin: 0; font: italic 400 17px/1.4 var(--note); color: #f6eed8; }
.mw-fol-wren .mw-portrait { flex-shrink: 0; }
.mw-fol-search { position: relative; padding: 16px 18px 18px; background: #f6eed8; border-radius: 10px; box-shadow: 0 14px 28px rgba(0,0,0,.5); }
.mw-fol-search-top { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; }
.mw-fol-search-top label, .mw-fol-name label, .mw-fol-label { font: 700 13px var(--mono); letter-spacing: .16em; color: #8c2323; }
.mw-fol-search-top span { font: 700 13px var(--mono); color: #5a4a36; }
.mw-fol-search-row { display: flex; gap: 12px; }
.mw-fol-field { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; height: 58px; padding: 0 16px; background: #fff; border: 2.5px solid #22190f; border-radius: 8px; color: #5a4a36; }
.mw-fol-field:focus-within, .mw-fol-input:focus { box-shadow: 0 0 0 4px rgba(94,196,182,.5); }
.mw-fol-field input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; font: 400 21px var(--text); color: #22190f; }
.mw-fol-field input::placeholder, .mw-fol-input::placeholder { color: #8a7a66; }
.mw-fol-input { flex: 1; min-width: 0; height: 58px; box-sizing: border-box; padding: 0 16px; border: 2.5px solid #22190f; border-radius: 8px; background: #fff; font: 400 21px var(--text); color: #22190f; outline: none; }
.mw-fol-go { flex-shrink: 0; height: 58px; padding: 0 26px; border: 0; border-radius: 8px; background: #8c2323; color: #fff3c4 !important; font: 700 14px var(--mono); letter-spacing: .14em; cursor: pointer; white-space: nowrap; }
.mw-fol-go:hover:not(:disabled) { background: #a32a2a; }
.mw-fol-go:disabled { opacity: .55; cursor: default; }
.mw-fol-go:focus-visible, .mw-fol-ghost:focus-visible { outline: 3px dashed #22190f; outline-offset: 3px; }
.mw-fol-go.is-wide { align-self: flex-start; }
.mw-fol-ghost { height: 52px; padding: 0 18px; border: 2px solid #22190f; border-radius: 8px; background: transparent; color: #22190f !important; font: 700 13px var(--mono); letter-spacing: .1em; cursor: pointer; }
.mw-fol-list { position: absolute; left: 18px; right: 130px; top: calc(100% - 22px); z-index: 10; list-style: none; margin: 0; padding: 6px 0; background: #fff; border: 2px solid #22190f; border-radius: 8px; box-shadow: 0 18px 30px rgba(0,0,0,.5); max-height: 330px; overflow: auto; }
.mw-fol-list li { display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 9px 16px; cursor: pointer; color: #22190f; }
.mw-fol-list li b { font: 700 19px/1.15 var(--display); }
.mw-fol-list li i { font: italic 400 13px var(--text); color: #5a4a36; text-align: right; }
.mw-fol-list li.is-active { background: #f2d58a; }
.mw-fol-none { margin: 8px 0 0; font: italic 400 15px var(--note); color: #5a4a36; }
.mw-fol-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; margin: 0; font: 700 11px var(--mono); letter-spacing: .1em; color: #e6dac3; }
.mw-fol-legend span { display: flex; align-items: center; gap: 6px; }
.mw-fol-legend i { width: 13px; height: 13px; border-radius: 3px; }
.mw-fol-legend i.is-hit, .mw-fol-tile.is-hit, .mw-fol-share-grid i.is-hit { background: #2f7a4a; }
.mw-fol-legend i.is-warm, .mw-fol-tile.is-warm, .mw-fol-share-grid i.is-warm { background: #a9761f; }
.mw-fol-legend i.is-cold, .mw-fol-tile.is-cold, .mw-fol-share-grid i.is-cold { background: #4a3d31; }
.mw-fol-legend i.is-cold { border: 1px solid #8a7a66; }
.mw-fol-rows { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; min-height: 0; }
.mw-fol-rows li { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 6px 12px; background: #fbf5e4; color: #22190f; border: 1px solid #c9b48a; border-radius: 8px; }
.mw-fol-rows li.is-empty { min-height: 28px; padding: 0 12px; background: transparent; border: 1.5px dashed rgba(235,208,155,.35); }
.mw-fol-rows li.is-hit { border: 2px solid #2f7a4a; }
.mw-fol-num { width: 22px; flex-shrink: 0; font: 700 13px var(--mono); color: #8a6a3a; text-align: center; }
.mw-fol-rows li.is-empty .mw-fol-num { color: rgba(235,208,155,.45); }
.mw-fol-guess { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.mw-fol-guess b { font: 700 19px/1.15 var(--display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mw-fol-guess i { font: italic 400 13px var(--text); color: #5a4a36; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mw-fol-tile { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 78px; height: 46px; flex-shrink: 0; border-radius: 6px; color: #fff; }
.mw-fol-tile small { font: 700 8px var(--mono); letter-spacing: .12em; opacity: .9; }
.mw-fol-tile b { font: 700 17px/1.1 var(--display); }
.mw-fol-card { display: flex; flex-direction: column; gap: 14px; padding: 22px 26px; background: #f6eed8; color: #22190f; border-radius: 12px; box-shadow: 0 18px 34px rgba(0,0,0,.55); }
.mw-fol-card h2 { margin: 0; font: 700 40px/1 var(--display); }
.mw-fol-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.mw-fol-steps li { display: flex; gap: 14px; align-items: flex-start; }
.mw-fol-step-n { flex-shrink: 0; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: #22190f; color: #f2d58a; font: 700 20px var(--display); }
.mw-fol-steps b { display: block; font: 700 21px/1.15 var(--display); }
.mw-fol-steps i { display: block; font: 400 15px/1.45 var(--text); color: #4a3b2a; font-style: normal; }
.mw-fol-name { display: flex; flex-direction: column; gap: 8px; padding-top: 14px; border-top: 1px solid rgba(90,74,54,.25); }
.mw-fol-quiet { margin: 0; font: 400 13px/1.45 var(--text); color: #5a4a36; }
.mw-fol-reading h3 { margin: 0; font: italic 400 22px/1.35 var(--note); }
.mw-fol-opts { display: grid; gap: 8px; }
.mw-fol-opt { text-align: left; padding: 12px 14px; font: 400 16px/1.4 var(--text); color: #22190f !important; background: #fffaf0; border: 1.5px solid #c9b48a; border-radius: 8px; cursor: pointer; }
.mw-fol-opt:hover, .mw-fol-opt:focus-visible { border-color: #8c2323; outline: none; }
.mw-fol-opt[aria-disabled="true"] { cursor: default; }
.mw-fol-opt.is-right { background: #dcefdc; border-color: #2f7a4a; }
.mw-fol-opt.is-wrong { background: #f4d6d0; border-color: #8c2323; }
.mw-fol-opt.is-dim { opacity: .55; }
.mw-fol-result { border: 2px solid #2f7a4a; }
.mw-fol-score { display: flex; align-items: center; gap: 22px; }
.mw-fol-score b { font: 700 92px/0.85 var(--display); }
.mw-fol-score small { font-size: 44px; color: #8a6a3a; }
.mw-fol-share-grid { display: grid; gap: 4px; }
.mw-fol-share-grid span { display: flex; gap: 4px; }
.mw-fol-share-grid i { width: 18px; height: 18px; border-radius: 3px; }
.mw-fol-what { margin: 0; font: 400 16px var(--text); color: #4a3b2a; }
.mw-fol-what b { font-style: italic; }
.mw-fol-points { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 0; font: 700 32px var(--display); }
.mw-fol-better { padding: 5px 14px; border-radius: 16px; background: #8c2323; color: #fff3c4; font: 700 12px var(--mono); letter-spacing: .1em; }
.mw-fol-actions { display: flex; gap: 10px; }
.mw-fol-actions .mw-fol-go { height: 52px; }
.mw-fol-keepers { padding: 18px 16px; gap: 6px; overflow: auto; }
.mw-fol-keepers h3 { margin: 0; font: 700 26px var(--display); }
.mw-fol-keepers ol { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; }
.mw-fol-keepers li { display: flex; align-items: center; gap: 10px; padding: 7px 8px; border-bottom: 1px solid rgba(90,74,54,.12); }
.mw-fol-keepers li.is-me { background: #f2d58a; border-radius: 6px; border-bottom: 0; }
.mw-fol-keepers li.is-gap { margin-top: 8px; }
.mw-fol-keepers .mw-reg-medal { width: 24px; height: 30px; flex-shrink: 0; }
.mw-fol-keepers .mw-reg-rank { width: 24px; flex-shrink: 0; text-align: center; font: 700 13px var(--mono); color: #5a4a36; }
.mw-fol-keepers .n { flex: 1; min-width: 0; font: 700 18px var(--display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mw-fol-keepers .p { font: 700 14px var(--mono); }
.mw-fol .mw-daily-error { margin: 0; color: #8c2323; font: 700 14px var(--text); }
/* phones */
.mw-fol.is-compact { position: static; inset: auto; padding-bottom: 90px; }
.mw-fol.is-compact .mw-fol-head { padding: 12px 14px; }
.mw-fol.is-compact .mw-fol-plate { padding: 5px 12px; }
.mw-fol.is-compact .mw-fol-plate span { font-size: 10px; }
.mw-fol.is-compact .mw-fol-plate b { font-size: 20px; }
.mw-fol.is-compact .mw-fol-grid { display: flex; flex-direction: column; gap: 12px; padding: 12px 14px; }
.mw-fol.is-compact .mw-fol-left, .mw-fol.is-compact .mw-fol-mid { display: contents; }
.mw-fol.is-compact .mw-fol-grid > * > * { order: 5; }
.mw-fol.is-compact .mw-fol-wren { order: 1; }
.mw-fol.is-compact .mw-fol-parcel { order: 2; }
.mw-fol.is-compact .mw-fol-known { order: 3; }
.mw-fol.is-compact .mw-fol-right { order: 9; }
.mw-fol.is-compact .mw-fol-wren p { font-size: 15px; }
.mw-fol.is-compact .mw-fol-parcel-art { max-width: 240px; margin: 0 auto; }
.mw-fol.is-compact .mw-fol-known { padding: 10px 12px; }
.mw-fol.is-compact .mw-fol-known h3 { display: none; }
.mw-fol.is-compact .mw-fol-known dl { display: flex; flex-wrap: wrap; gap: 6px; }
.mw-fol.is-compact .mw-fol-known dl > div { flex-direction: column; align-items: flex-start; gap: 2px; padding: 0; border: 0; }
.mw-fol.is-compact .mw-fol-known dt { font-size: 8px; }
.mw-fol.is-compact .mw-fol-known dd { font-size: 15px; padding: 2px 9px; text-align: left; }
.mw-fol.is-compact .mw-fol-known dd.is-wait { font-size: 12px; }
.mw-fol.is-compact .mw-fol-search { padding: 12px; }
.mw-fol.is-compact .mw-fol-search-top label, .mw-fol.is-compact .mw-fol-search-top span { font-size: 11px; }
.mw-fol.is-compact .mw-fol-field, .mw-fol.is-compact .mw-fol-input, .mw-fol.is-compact .mw-fol-go { height: 52px; }
.mw-fol.is-compact .mw-fol-field { padding: 0 10px; }
.mw-fol.is-compact .mw-fol-field svg { display: none; }
.mw-fol.is-compact .mw-fol-field input, .mw-fol.is-compact .mw-fol-input { font-size: 17px; }
.mw-fol.is-compact .mw-fol-go { padding: 0 14px; font-size: 12px; }
.mw-fol.is-compact .mw-fol-list { left: 12px; right: 12px; }
.mw-fol.is-compact .mw-fol-list li { flex-direction: column; align-items: flex-start; gap: 0; }
.mw-fol.is-compact .mw-fol-list li i { text-align: left; }
.mw-fol.is-compact .mw-fol-legend { gap: 10px; font-size: 9px; }
.mw-fol.is-compact .mw-fol-rows li { gap: 6px; padding: 6px 8px; min-height: 48px; }
.mw-fol.is-compact .mw-fol-rows li.is-empty { min-height: 22px; }
.mw-fol.is-compact .mw-fol-num { width: 14px; font-size: 11px; }
.mw-fol.is-compact .mw-fol-guess b { font-size: 15px; }
.mw-fol.is-compact .mw-fol-guess i { font-size: 11px; }
.mw-fol.is-compact .mw-fol-tile { width: 50px; height: 42px; }
.mw-fol.is-compact .mw-fol-tile small { font-size: 7px; letter-spacing: .06em; }
.mw-fol.is-compact .mw-fol-tile b { font-size: 14px; }
.mw-fol.is-compact .mw-fol-card { padding: 16px; }
.mw-fol.is-compact .mw-fol-card h2 { font-size: 28px; }
.mw-fol.is-compact .mw-fol-name .mw-fol-search-row { flex-direction: column; }
.mw-fol.is-compact .mw-fol-steps b { font-size: 17px; }
.mw-fol.is-compact .mw-fol-reading h3 { font-size: 18px; }
.mw-fol.is-compact .mw-fol-opt { font-size: 14px; padding: 10px 12px; }
.mw-fol.is-compact .mw-fol-score b { font-size: 70px; }
.mw-fol.is-compact .mw-fol-points { font-size: 26px; }
.mw-fol.is-compact .mw-fol-art { width: 200px; height: 100px; }
.mw-fol.is-compact .mw-fol-keepers { overflow: visible; }
.mw-fol-plate { flex-shrink: 0; white-space: nowrap; }
.mw-fol-date { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mw-fol-field input:focus, .mw-fol-field input:focus-visible { outline: none !important; box-shadow: none; }
.mw-settings-note { margin: -4px 0 8px 30px; font: italic 400 13px/1.4 var(--text); color: var(--ink-soft); }
.mw-brand { position: absolute; inset: 0; z-index: 130; display: grid; place-items: center; padding: 24px; border: 0; background: #15110e; cursor: pointer; overflow: hidden; }
.mw-brand .mw-tt { width: min(760px, 100%); }
.mw-tt { display: block; width: 330px; max-width: 100%; height: auto; overflow: visible; }
.mw-tt-btn { flex: none; max-width: 100%; padding: 0; border: 0; background: none; cursor: pointer; --tt-spout: #15110e; }
.mw-tt-btn:focus-visible { outline: 3px solid #7c2424; outline-offset: 6px; }
.mw-credits { overflow-x: clip; }
.mw-tt .tt-puff, .mw-tt .tt-wind { opacity: 0; }
.mw-tt g { transform-box: view-box; }
.mw-tt.is-run .tt-wind { animation: mw-tt-wind .8s linear 2 both; }
.mw-tt.is-run .tt-b1 { animation: mw-tt-race .55s .12s cubic-bezier(.1,.75,.25,1) both; }
.mw-tt.is-run .tt-b2 { animation: mw-tt-race .6s .3s cubic-bezier(.1,.75,.25,1) both; }
.mw-tt.is-run .tt-b3 { animation: mw-tt-race .55s .5s cubic-bezier(.1,.75,.25,1) both; }
.mw-tt.is-run .tt-foot { animation: mw-tt-race .5s .7s cubic-bezier(.1,.75,.25,1) both; }
.mw-tt.is-run .tt-spout { animation: mw-tt-spout .34s 1.08s cubic-bezier(.3,1.6,.5,1) both; }
.mw-tt.is-run .tt-lid { animation: mw-tt-lid .62s 1.3s linear both, mw-tt-hop .16s 2.05s 6 ease-in-out; }
.mw-tt.is-run .tt-all { animation: mw-tt-land .34s 1.55s ease-out, mw-tt-rev .09s 2.02s 11 linear; }
.mw-tt.is-run .tt-puff { animation: mw-tt-puff .55s 2.05s 3 ease-out both; }
.mw-brand .mw-tt.is-run .tt-car { animation: mw-tt-away .55s 3.9s cubic-bezier(.6,-.35,.9,.5) both; }
@keyframes mw-tt-wind { from { opacity: 1; transform: translateX(-1700px); } to { opacity: 1; transform: translateX(1700px); } }
@keyframes mw-tt-race { 0% { transform: translateX(-1700px) scaleX(1.5); } 62% { transform: translateX(34px) skewX(-7deg); } 82% { transform: translateX(-9px) skewX(3deg); } 100% { transform: none; } }
@keyframes mw-tt-spout { from { opacity: 0; transform: translate(170px, -60px); } }
@keyframes mw-tt-lid { 0% { opacity: 0; transform: translateY(-190px) rotate(-3deg); } 10% { opacity: 1; } 42% { transform: none; } 60% { transform: translateY(-26px) rotate(2deg); } 78% { transform: none; } 89% { transform: translateY(-7px); } 100% { transform: none; } }
@keyframes mw-tt-hop { 50% { transform: translateY(-9px) rotate(-1.2deg); } }
@keyframes mw-tt-land { 30% { transform: translateY(7px); } }
@keyframes mw-tt-rev { 25% { transform: translate(-2.5px, 1.5px); } 75% { transform: translate(2.5px, -1.5px); } }
@keyframes mw-tt-puff { 0% { opacity: 0; transform: translate(-5px, 18px); } 30% { opacity: 1; } 100% { opacity: 0; transform: translate(12px, -26px); } }
@keyframes mw-tt-away { to { transform: translateX(1700px) skewX(-10deg); } }
@media (prefers-reduced-motion: reduce) { .mw-tt.is-run, .mw-tt.is-run * { animation: none !important; } }
.mw-brand-hint { position: absolute; bottom: 18px; left: 0; right: 0; text-align: center; font: 500 11px var(--mono); letter-spacing: .2em; color: #b9a98a; text-transform: uppercase; }
.mw-compact .mw-brand { position: fixed; z-index: 200; }

/* ===================================================================== v19: cards with a proper picture */
.mw-face-thumb { background: none; border: 0; }
.mw-work-art { filter: drop-shadow(0 4px 7px rgba(40,22,6,.45)); }
.mw-active { left: 500px; width: 384px; }
.mw-face.is-side { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 16px; }
.mw-face.is-side .mw-active-head { grid-column: 1 / -1; }
.mw-face.is-side .mw-face-thumb { margin: 10px 0 0; width: fit-content; max-width: 192px; display: flex; align-items: center; }
.mw-face.is-side .mw-work-art { width: auto; max-width: 192px; }
.mw-face.is-side .mw-face-text { align-self: center; min-width: 0; }
.mw-face.is-side h2 { margin: 6px 0 6px; font-size: 27px; overflow-wrap: break-word; }
.mw-face.is-side h2.is-long { font-size: 21px; }
.mw-loupe-card .mw-face-thumb { height: 340px; margin: 14px 0 18px; }
.mw-loupe-card .mw-face h2 { margin-top: 0; font-size: 38px; }
.mw-loupe-card .mw-face h2.is-long { font-size: 28px; }
.mw-loupe-card .mw-face .mw-small { margin-top: 14px; }
.mw-compact .mw-active { width: auto; }
.mw-compact .mw-face.is-side { column-gap: 12px; }
.mw-compact .mw-face.is-side .mw-face-thumb, .mw-compact .mw-face.is-side .mw-work-art { max-width: 126px; }
.mw-compact .mw-face.is-side h2 { font-size: 23px; margin: 2px 0 4px; }
.mw-compact .mw-face.is-side h2.is-long { font-size: 18px; }
.mw-compact .mw-loupe-card .mw-face-thumb { height: 200px; }
.mw-compact .mw-loupe-card .mw-face h2 { font-size: 26px; }
.mw-exhibit-obj .mw-work-art { height: 168px; }
.mw-exhibit.on-plinth .mw-exhibit-obj .mw-work-art { height: 150px; }
.mw-exhibit.is-small .mw-exhibit-obj .mw-work-art { height: 84px; }
.mw-fol-art { width: 190px; height: 220px; }
.mw-fol.is-compact .mw-fol-art { width: 140px; height: 160px; }

/* ===================================================================== v20: the exhibition on the desk, and the patrons' likenesses */
.mw-sil-head { transform-box: view-box; }
.mw-letter-face { float: right; width: 112px; height: 143px; margin: -8px -8px 6px 14px; filter: drop-shadow(0 6px 8px rgba(40,22,6,.35)); }
.mw-letter .addr { margin-top: 6px; }
.mw-room { left: 510px; top: 100px; width: 900px; height: 336px; overflow: visible; box-shadow: none; }
.mw-room-slot, .mw-room-slot.s0, .mw-room-slot.s1, .mw-room-slot.s2 { top: 16px; width: 256px; height: 306px; padding: 0; border: 0; display: block; }
.mw-room-slot.s0 { left: 37px; } .mw-room-slot.s1 { left: 322px; } .mw-room-slot.s2 { left: 607px; }
.mw-room-slot:hover, .mw-room-slot.is-over { background: none; }
.mw-room-empty { position: absolute; left: 58px; top: 26px; width: 140px; height: 190px; display: grid; place-items: center; border: 2px dashed rgba(235,208,155,.6); background: rgba(8,28,18,.55); font: 700 34px var(--display); letter-spacing: 0; }
.mw-room-slot:hover .mw-room-empty, .mw-room-slot.is-over .mw-room-empty { border-color: #fff3c4; background: rgba(253,230,138,.14); }
.mw-exhibit { height: 100%; gap: 0; justify-content: flex-end; }
.mw-exhibit-obj { height: 212px; display: flex; align-items: flex-end; justify-content: center; margin-bottom: 14px; }
.mw-exhibit-obj .mw-work-art, .mw-exhibit.on-plinth .mw-exhibit-obj .mw-work-art { height: auto; max-height: 206px; max-width: 214px; width: auto; }
.mw-exhibit-obj .mw-work-art { height: 206px; }
.mw-exhibit-plaque { width: 226px; min-height: 58px; display: grid; align-content: center; gap: 2px; padding: 5px 10px; background: linear-gradient(#f6eed8, #e7d7b2); border: 1px solid #b9a27a; box-shadow: 0 4px 8px rgba(0,0,0,.4); }
.mw-exhibit-plaque b { font-size: 16px; } .mw-exhibit-plaque span { font: 400 11.5px var(--text); letter-spacing: 0; color: #4d3f30; }
.mw-room-slot.is-fit, .mw-room-slot.is-miss { box-shadow: none; }
.mw-room-slot.is-fit .mw-exhibit-plaque { border: 2px solid #2f7a58; } .mw-room-slot.is-miss .mw-exhibit-plaque { border: 2px solid #a34a35; }
.mw-room-slot.is-fit .mw-exhibit-plaque::after, .mw-room-slot.is-miss .mw-exhibit-plaque::after { position: absolute; right: 8px; bottom: 50px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font: 700 15px var(--text); color: #fff; content: "✓"; background: #2f7a58; }
.mw-room-slot.is-miss .mw-exhibit-plaque::after { content: "✗"; background: #a34a35; }
.mw-letters-pane { left: 510px; top: 452px; width: 900px; bottom: 18px; gap: 12px; }
.mw-cands { grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 4px; padding: 12px 8px 0; height: 186px; }
.mw-cand { display: flex; flex-direction: column; align-items: center; gap: 0; height: 170px; padding: 0 2px; background: none; border: 0; box-shadow: none; text-align: center; color: #f1e6cc !important; }
.mw-cand .art { height: 112px; width: 100%; display: flex; align-items: flex-end; justify-content: center; margin-bottom: 12px; transition: transform .15s ease; }
.mw-cand .mw-work-art { height: 110px; width: auto; max-width: 92px; }
.mw-cand:not(:disabled):hover .art { transform: translateY(-6px); }
.mw-cand .t { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font: 700 12.5px/1.05 var(--display); color: #f6ecd3; }
.mw-cand .c { max-width: 100%; font: 400 9.5px/1.3 var(--text); color: #cdb98f; }
.mw-cand.is-on { opacity: 1; border: 0; } .mw-cand.is-on .art { opacity: .16; } .mw-cand.is-on .t, .mw-cand.is-on .c { opacity: .45; }
.mw-theses { padding: 0; border: 0; background: none; display: grid; gap: 6px; }
.mw-theses legend { padding: 0; margin-bottom: 6px; color: #ebd09b; }
.mw-thesis { margin: 0; align-items: center; min-height: 40px; padding: 7px 14px; background: linear-gradient(#f6eed8, #ead9b3); border: 1px solid #b9a27a; color: #22190f !important; font: 400 17px/1.25 var(--note) !important; box-shadow: 0 4px 8px rgba(0,0,0,.4); }
.mw-thesis .dot { flex: none; width: 14px; height: 14px; border-radius: 50%; border: 2px solid #8c2323; }
.mw-thesis:hover { background: #fff6dd; }
.mw-thesis[aria-pressed="true"] { background: #fff6dd; border-color: #8c2323; color: #22190f !important; box-shadow: 0 0 0 2px #8c2323, 0 4px 8px rgba(0,0,0,.4); }
.mw-thesis[aria-pressed="true"] .dot { background: #8c2323; }
.mw-letters-foot .mw-seal-btn { min-height: 46px; padding: 0 26px; }
.mw-reaction { left: 510px; top: 452px; right: auto; bottom: auto; width: 900px; height: 428px; inset: auto; left: 510px; top: 452px; padding: 0; background: none; display: block; }
.mw-reply { height: 100%; overflow: auto; display: grid; grid-template-columns: 190px 1fr; gap: 26px; align-items: start; padding: 24px 30px; background: linear-gradient(170deg, #f8f0da, #e7d7b2); color: #22190f; border: 1px solid #b9a27a; box-shadow: 0 20px 40px rgba(0,0,0,.6); animation: mw-note .4s ease-out .35s both; }
.mw-reply-face { display: grid; gap: 8px; text-align: center; } .mw-reply-face .mw-patron { width: 190px; height: 243px; filter: drop-shadow(0 8px 10px rgba(40,22,6,.35)); animation: none; }
.mw-reply-face span { font: 700 20px/1.1 var(--hand); color: #1d3e8a; }
.mw-reply-text { display: grid; gap: 10px; } .mw-reply-text p { margin: 0; }
.mw-reply-voice { font: italic 400 25px/1.25 var(--note); }
.mw-reply-works { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font: 400 14.5px/1.4 var(--text); }
.mw-reply-works li { padding-left: 24px; position: relative; } .mw-reply-works li::before { position: absolute; left: 0; font-weight: 700; content: "✓"; color: #2f7a58; } .mw-reply-works li.is-no::before { content: "✗"; color: #a34a35; }
.mw-reply-line { font: 400 14px/1.4 var(--text); color: #4d3f30; }
.mw-reply-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 20px; padding-top: 12px; border-top: 1px dashed rgba(110,80,30,.5); font: 500 12px var(--mono); } .mw-reply-foot b { font: 700 24px var(--display); } .mw-reply-foot .mw-btn { margin-left: auto; }
.mw-c-letters { background: #3a2214; }
.mw-letter-from .mw-patron { width: 52px; height: 66px; flex: none; } .mw-letter-from { align-items: center; justify-content: flex-start; } .mw-letter-from span { margin-left: auto; text-align: right; }
.mw-compact .mw-room { height: 210px; aspect-ratio: auto; background: linear-gradient(135deg, #2a5640, #173524); outline: 1px solid #c89d54; outline-offset: -6px; }
.mw-compact .mw-room-slot, .mw-compact .mw-room-slot.s0, .mw-compact .mw-room-slot.s1, .mw-compact .mw-room-slot.s2 { top: 12px; width: 31%; height: 186px; }
.mw-compact .mw-room-slot.s0 { left: 2.5%; } .mw-compact .mw-room-slot.s1 { left: 34.5%; } .mw-compact .mw-room-slot.s2 { left: 66.5%; }
.mw-compact .mw-room-empty { left: 14%; top: 8px; width: 72%; height: 116px; font-size: 26px; }
.mw-compact .mw-exhibit-obj { height: 126px; margin-bottom: 6px; } .mw-compact .mw-exhibit-obj .mw-work-art { height: 122px; max-width: 100%; }
.mw-compact .mw-exhibit-plaque { width: 100%; min-height: 50px; padding: 3px 4px; } .mw-compact .mw-exhibit-plaque b { font-size: 12.5px; line-height: 1; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; } .mw-compact .mw-exhibit-plaque span { font-size: 9.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mw-compact .mw-cands { grid-template-columns: repeat(3, minmax(0, 1fr)); height: auto; gap: 12px 6px; padding: 12px 8px; background: #24130a; border: 1px solid #6e501e; }
.mw-compact .mw-cand { height: auto; min-height: 0; } .mw-compact .mw-cand .art { margin-bottom: 6px; } .mw-compact .mw-cand .t { font-size: 14px; } .mw-compact .mw-cand .c { font-size: 11px; }
.mw-compact .mw-thesis { font-size: 16px !important; }
.mw-compact .mw-reaction { position: fixed; inset: 0; width: auto; height: auto; padding: 14px; background: rgba(5,8,6,.88); }
.mw-compact .mw-reply { height: auto; width: 100%; max-width: 520px; grid-template-columns: 1fr; gap: 12px; padding: 16px; margin: auto; } .mw-compact .mw-reply-face { justify-items: center; } .mw-compact .mw-reply-face .mw-patron { width: 110px; height: 141px; } .mw-compact .mw-reply-voice { font-size: 20px; }
.mw-chooser .mw-chooser-cards { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
.mw-chooser .mw-chooser-cards .mw-dock-card { flex-direction: column; align-items: stretch; gap: 18px; padding: 22px 24px 26px; text-align: left; }
.mw-dock-pic { position: relative; display: flex; justify-content: center; align-items: center; height: 230px; background: radial-gradient(ellipse at 50% 45%, #2f6048, #14301f); border: 1px solid rgba(200,157,84,.55); overflow: hidden; }
.mw-dock-pic > svg { height: 190px; transition: transform .25s ease; }
.mw-dock-pic.is-fan > svg, .mw-dock-pic.is-post > svg { width: auto; height: 176px; flex: none; margin: 0 -20px; filter: drop-shadow(0 8px 10px rgba(0,0,0,.5)); }
.mw-dock-pic.is-fan > svg:nth-child(1) { transform: rotate(-9deg) translateY(6px); } .mw-dock-pic.is-fan > svg:nth-child(2) { height: 150px; z-index: 1; } .mw-dock-pic.is-fan > svg:nth-child(3) { transform: rotate(8deg) translateY(6px); }
.mw-dock-pic.is-post > svg { margin: 0 -14px; width: 132px; } .mw-dock-pic.is-post > svg:nth-child(2) { height: 200px; width: 156px; z-index: 1; }
.mw-dock-card:not(.is-locked):hover .mw-dock-pic { border-color: #fff3c4; }
.mw-dock-card.is-locked .mw-dock-pic { filter: grayscale(1) brightness(.7); }
.mw-chooser .mw-chooser-cards b { font-size: 30px; }
.mw-compact .mw-chooser .mw-chooser-cards { grid-template-columns: 1fr; gap: 12px; }
.mw-compact .mw-chooser .mw-chooser-cards .mw-dock-card { padding: 12px; gap: 10px; }
.mw-compact .mw-dock-pic { height: 128px; } .mw-compact .mw-dock-pic > svg { height: 112px; } .mw-compact .mw-dock-pic.is-fan > svg, .mw-compact .mw-dock-pic.is-post > svg { height: 108px; width: auto; } .mw-compact .mw-dock-pic.is-fan > svg:nth-child(2) { height: 92px; } .mw-compact .mw-dock-pic.is-post > svg:nth-child(2) { height: 116px; }
.mw-compact .mw-chooser .mw-chooser-cards b { font-size: 24px; }
.mw-dock-pic > svg { width: auto; max-width: 100%; aspect-ratio: 240 / 180; }
.mw-dock-pic.is-fan > svg, .mw-dock-pic.is-post > svg { aspect-ratio: auto; max-width: none; }
.mw-letters-bubble .mw-bubble { left: 74px; top: 590px; right: auto; bottom: auto; width: 390px; max-width: 390px; }
.mw-reply { height: auto; min-height: 330px; max-height: 428px; animation-name: mw-reply-in; }
@keyframes mw-reply-in { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
.mw-compact .mw-reply { max-height: none; min-height: 0; }
.mw-letter.is-brief .mw-letter-from { display: flex; align-items: center; justify-content: flex-start; gap: 10px; }
.mw-story { position: absolute; left: 40px; bottom: 26px; width: 300px; z-index: 3; padding: 12px 14px; background: #f4ead2; color: #22190f; border-left: 5px solid #8c2323; transform: rotate(-.6deg); box-shadow: 0 8px 18px rgba(0,0,0,.4); }
.mw-story .mw-kicker { color: #8c2323; }
.mw-story p { margin: 6px 0 0; font: italic 400 14.5px/1.45 var(--text); }
.mw-compact .mw-story { position: relative; left: auto; bottom: auto; width: auto; margin-top: 12px; transform: none; }
.mw-announce-pic { display: block; max-width: 420px; max-height: 330px; border: 9px solid #a9884c; outline: 2px solid #3b2608; }
.mw-announce-by { font: 700 13px var(--mono); color: #5a4a36; margin-bottom: 12px; }
.mw-announce-go { display: flex; justify-content: center; gap: 12px; }
.mw-announce h3 { text-wrap: balance; }
.mw-announce-go .mw-btn-ghost { background: none; color: #4a3423 !important; border: 1.5px solid #a08454; }
.mw-compact .mw-announce-pic { max-width: 100%; max-height: 38dvh; }

/* ===================================================================== v26: the desk with four kinds of work */
.mw-chooser .mw-chooser-cards { gap: 22px 24px; }
.mw-chooser .mw-chooser-cards .mw-dock-daily { grid-column: 1 / -1; flex-direction: row; align-items: center; gap: 26px; padding: 12px 24px 12px 12px; }
.mw-chooser .mw-chooser-cards .mw-dock-daily .mw-dock-pic { flex: none; width: 170px; height: 108px; }
.mw-chooser .mw-chooser-cards .mw-dock-daily .mw-dock-pic > svg { height: 96px; }
.mw-chooser .mw-dock-card .mw-dock-pic.is-files > svg, .mw-chooser .mw-dock-daily .mw-dock-pic > svg { transform: none; margin: 0; }
.mw-dock-pic.is-files > svg { height: 206px; }
.mw-compact .mw-chooser .mw-dock-card i { font-size: 13.5px; }
/* the ledger keeps clear of what the monstera stands on */
.mw-root:not(.mw-compact) .mw-note { left: 34px; width: 288px; }
.mw-compact .mw-chooser { padding-bottom: 84px; }
.mw-compact .mw-chooser .mw-chooser-cards .mw-dock-card { flex-direction: row; align-items: center; gap: 14px; padding: 10px; }
.mw-compact .mw-chooser .mw-chooser-cards .mw-dock-pic { flex: none; width: 116px; height: 104px; }
.mw-compact .mw-chooser .mw-chooser-cards .mw-dock-pic > svg { height: 80px; }
.mw-compact .mw-chooser .mw-chooser-cards .mw-dock-pic.is-fan > svg, .mw-compact .mw-chooser .mw-chooser-cards .mw-dock-pic.is-post > svg { height: 82px; margin: 0 -20px; width: auto; }
.mw-compact .mw-chooser .mw-chooser-cards .mw-dock-pic.is-fan > svg:nth-child(2) { height: 66px; }
.mw-compact .mw-chooser .mw-chooser-cards .mw-dock-pic.is-post > svg:nth-child(2) { height: 92px; }
.mw-compact .mw-chooser .mw-chooser-cards .mw-dock-card.is-locked::after { right: auto; left: 16px; top: 14px; }

/* the Study on a phone: the sign over the lamp, Miss Wren under it, the way to the desk always in reach */
.mw-c-study { padding: 0 0 86px; gap: 0; }
.mw-c-scene { margin: 0; height: clamp(360px, calc(100dvh - 160px), 680px); }
.mw-compact .mw-plaque { position: absolute; left: 0; right: 0; top: 0; margin: 0; padding: 11px 14px 13px; border-width: 0 0 1.5px; }
.mw-compact .mw-speech { left: 12px; right: 12px; top: auto; bottom: auto; }
.mw-c-talk { position: absolute; left: 0; right: 0; top: 0; height: clamp(360px, calc(100dvh - 160px), 680px); pointer-events: none; z-index: 20; }
.mw-c-talk .mw-speech { bottom: 14px; }
.mw-compact .mw-speech p::before { top: -16px; bottom: auto; border: 10px solid transparent; border-bottom: 16px solid #8a6a3a; border-top: 0; }
.mw-compact .mw-speech p::after { top: -13px; bottom: auto; border: 8px solid transparent; border-bottom: 13.5px solid #fbf5e4; border-top: 0; }
.mw-c-study .mw-note { margin: 14px 12px 0; }
.mw-c-study .mw-studio-line { margin-top: 14px; }
.mw-compact .mw-to-desk { position: fixed; left: 0; right: 0; top: auto; bottom: calc(59px + env(safe-area-inset-bottom)); z-index: 70; width: auto; margin: 0; padding: 8px 20px 10px; border-width: 1.5px 0 0; box-shadow: 0 -10px 24px rgba(0,0,0,.55); }
.mw-compact .mw-to-desk b { font-size: 29px; }
` + ARCHIVE_STYLES;
