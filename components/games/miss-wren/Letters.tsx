"use client";

// Expedition III: Patrons' Letters. Each patron asks for a small exhibition; hang three works
// in the room, choose a line for the evening and seal the reply. The patron comes to see it.

import React, { useEffect, useRef, useState } from "react";
import { CURIOS, KIND_INFO, LETTERS } from "./data";
import { generateLetter } from "./generate";
import { HINT_COST, LETTER_SESSION, fmtNum, fmtTime, grantPieces, milestoneCurio, piecesOwed, type Ctx, type LetterSession, type Progress } from "./core";
import { PAINTINGS } from "./data";
import { POST_STOPS, RANK_NAMES, clampStanding, exhibitionDelta, payFor, tierOf, verdictOf } from "./standing";
import { patronByName } from "./patrons";
import { useTicker } from "./hooks";
import { Bubble, DeskHeader, Medallion, StatusBar, focusOnMount } from "./kit";
import { ExhibitObject } from "./parts";
import { WorkArt } from "./art";
import { Gauge, PatronFigure, RoomScene } from "./scenes";
import { RoomIntro } from "./lesson";

const SLOT_NAMES = ["Left wall", "The plinth", "Right wall"];

export function Letters({ ctx }: { ctx: Ctx }) {
  const { compact, perks, flash, say, drag } = ctx;
  const [ls, setLs] = useState<LetterSession>(() => {
    const total = LETTER_SESSION + (perks.has("letterTime") ? 30 : 0) + (perks.has("lamp10") ? 10 : 0);
    return {
      letter: generateLetter(ctx.progress.letters, ctx.progress.standing),
      slots: [null, null, null],
      thesis: null,
      struck: [],
      time: total,
      total,
      reaction: null,
      answered: 0,
      perfects: 0,
      points: 0,
      pieces: 0,
      curios: [],
      answeredSpecial: [...ctx.progress.letters],
      standing: ctx.progress.standing,
      startStanding: ctx.progress.standing,
      gift: false,
      shunned: false,
      over: ctx.progress.standing < POST_STOPS,
      resolved: false,
    };
  });
  const [intro, setIntro] = useState(!ctx.progress.seen.includes("intro-letters"));

  useTicker(ctx.active && !intro && !ls.reaction && !ls.over, () => setLs((s) => (s.over ? s : { ...s, time: s.time - 1, over: s.time - 1 <= 0 })));

  const L = ls.letter;

  const hang = (cand: number, slot?: number) => {
    if (ls.reaction || ls.over || ls.struck.includes(cand)) return;
    const slots = ls.slots.map((x) => (x === cand ? null : x));
    const target = slot ?? slots.findIndex((x) => x === null);
    if (target < 0) return flash(false, "All three places are taken. Click a work in the room to take it down.");
    slots[target] = cand;
    ctx.sound("place");
    setLs({ ...ls, slots });
  };
  const takeDown = (slot: number) => {
    if (ls.reaction) return;
    const slots = [...ls.slots];
    slots[slot] = null;
    setLs({ ...ls, slots });
  };

  /** Would a perfect answer now finish the painting(s) already in the Gallery? Then the patron sends a new one. */
  const giftReady = (extra: number) => !ls.gift && ctx.progress.paintings < PAINTINGS.length && piecesOwed(ctx.progress) - extra <= 0;

  // Pieces (and a new painting, when a patron sends one) go to the Gallery the moment they are earned.
  const banked = useRef({ pieces: 0, gift: false });
  const { bank } = ctx;
  useEffect(() => {
    const more = ls.pieces - banked.current.pieces;
    const gift = ls.gift && !banked.current.gift;
    if (more <= 0 && !gift) return;
    banked.current = { pieces: ls.pieces, gift: ls.gift };
    bank((pr) => grantPieces(gift ? { ...pr, paintings: Math.min(PAINTINGS.length, pr.paintings + 1) } : pr, Math.max(0, more)).pr);
  }, [ls.pieces, ls.gift, bank]);

  const seal = () => {
    if (ls.reaction || ls.over) return;
    const picked = ls.slots.filter((x): x is number => x !== null);
    if (picked.length < 3 || ls.thesis === null) return;
    const c = L.check(picked);
    const thesisOk = L.theses[ls.thesis].right;
    const verdict = verdictOf(c.fitting, thesisOk, c.perfect);
    const perfect = verdict === "perfect";
    const points = verdict === "awful" ? 0 : c.fitting * 80 + (thesisOk ? 120 : 0) + (perfect ? 100 : 0);
    let pieces = payFor(verdict, L.pieces);
    if (perks.has("doublePieces")) pieces *= 2;
    const delta = exhibitionDelta(verdict, L.rank);
    const standing = clampStanding(ls.standing + delta);
    const gift = perfect && giftReady(pieces);
    const curio = perfect && L.curio && !ctx.progress.curios.includes(L.curio) && !ls.curios.includes(L.curio) ? L.curio : null;
    const special = perfect && LETTERS.some((x) => x.id === L.id);
    // the exhibition opens: the door bell, then a quiet verdict
    ctx.sound("seal");
    const later = (ms: number, n: Parameters<typeof ctx.sound>[0]) => window.setTimeout(() => ctx.sound(n), ms);
    later(300, "bell");
    if (verdict === "perfect") {
      later(1900, "clink");
      later(2500, "chime");
    } else if (verdict === "good") later(1900, "right");
    else if (verdict === "poor") later(1900, "page");
    else later(1900, "wrong");
    setLs({
      ...ls,
      reaction: { verdict, delta: standing - ls.standing, gift, perfect, fitting: c.fitting, thesisOk, note: c.note, points, pieces, curio },
      answered: ls.answered + 1,
      perfects: ls.perfects + (perfect ? 1 : 0),
      points: ls.points + points,
      pieces: ls.pieces + pieces,
      curios: curio ? [...ls.curios, curio] : ls.curios,
      answeredSpecial: special && !ls.answeredSpecial.includes(L.id) ? [...ls.answeredSpecial, L.id] : ls.answeredSpecial,
      standing,
      gift: ls.gift || gift,
    });
  };

  const next = () => {
    if (ls.standing < POST_STOPS) {
      ctx.sound("wrong");
      return setLs({ ...ls, reaction: null, over: true, shunned: true });
    }
    if (ls.time <= 0) return setLs({ ...ls, reaction: null, over: true });
    ctx.sound("page");
    setLs({ ...ls, letter: generateLetter(ls.answeredSpecial, ls.standing), slots: [null, null, null], thesis: null, struck: [], reaction: null });
  };

  // Miss Wren explains how the exhibition works; she will not choose for you.
  const adviceIdx = useRef(0);
  const askWren = () => {
    const lines = [
      "Read the letter twice, dear. The words in bold are what the patron truly wants.",
      "Click a work, or drag it, to hang it in the room: two walls and the plinth. Click it in the room to take it down.",
      "Then choose a line for the evening: the sentence that honestly ties your three works together.",
      "When you're content, seal and send. A perfect exhibition earns the most pieces and raises the Home's good name.",
      "Mind the grand patrons. They pay handsomely, and a loud one who is disappointed tells all of Bloomsbury.",
    ];
    say(lines[adviceIdx.current++ % lines.length]);
  };

  /* ------------------------------------------------------------------ the end */
  const { finish } = ctx;
  useEffect(() => {
    if (!ls.over || ls.resolved || ls.reaction) return;
    setLs((s) => ({ ...s, resolved: true }));
    const s = ls;
    finish((progress) => {
      const record = s.points > progress.best.letters;
      let pr: Progress = {
        ...progress,
        score: progress.score + s.points,
        expeditions: progress.expeditions + 1,
        letters: s.answeredSpecial,
        curios: [...progress.curios, ...s.curios.filter((c) => !progress.curios.includes(c))],
        best: { ...progress.best, letters: Math.max(progress.best.letters, s.points) },
        standing: clampStanding(progress.standing + (s.standing - s.startStanding)),
      };
      // the pieces and any new painting were banked letter by letter
      const mc = milestoneCurio(pr);
      pr = mc.pr;
      return {
        pr,
        result: {
          kicker: "EXPEDITION III · PATRONS' LETTERS",
          title: s.answered === 0 ? "No post tonight" : s.shunned ? "Word has got about" : record ? "A new record for the Home!" : "The post has stopped for the night",
          tier: s.perfects >= 4 ? "KEEPER OF EXHIBITIONS" : s.perfects >= 2 ? "CURATOR" : s.answered === 0 || s.shunned ? "UNDER A CLOUD" : "VISITING CURATOR",
          points: s.points,
          pieces: s.pieces,
          lines: [
            ...(s.answered === 0
              ? ["The Home is under a cloud and nobody writes to it. Honest work on the Timeline, the Map or the Daily Folio will mend its name."]
              : s.shunned
              ? ["The Home's name fell so low that the evening post stopped. Earn it back on the Timeline, the Map or the Daily Folio."]
              : []),
            `${s.answered} letter${s.answered === 1 ? "" : "s"} answered, ${s.perfects} to perfection`,
            s.curios.length ? `Patrons sent ${s.curios.length} treasure${s.curios.length > 1 ? "s" : ""}` : "No treasures this evening",
            `Your record: ${fmtNum(Math.max(progress.best.letters, s.points))} points`,
          ],
          curio: s.curios[0] ?? mc.curio,
          record,
          standing: { from: progress.standing, to: pr.standing },
          painting: s.gift ? PAINTINGS[Math.min(PAINTINGS.length, progress.paintings) - 1]?.title : undefined,
        },
      };
    });
  }, [ls, finish]);

  /* ================================================================== views */

  const bold = (text: string) => text.split(/(\*[^*]+\*)/g).map((part, i) => (part.startsWith("*") ? <b key={i}>{part.slice(1, -1)}</b> : <React.Fragment key={i}>{part}</React.Fragment>));
  const curio = L.curio ? CURIOS.find((cc) => cc.id === L.curio) : null;
  const patron = patronByName(L.patron);
  const voices = ls.reaction ? patron.voice[ls.reaction.verdict] : [];
  const voiceLine = voices[(L.id.length + ls.answered) % Math.max(1, voices.length)] ?? "";
  const filled = ls.slots.filter((x) => x !== null).length;
  const stats = (
    <>
      <div className="mw-chip" role="timer">
        {fmtTime(ls.time)}
      </div>
      <div className="mw-chip" style={{ fontSize: 13 }}>
        {fmtNum(ls.points)} PTS · {ls.answered} SENT
      </div>
      <div className={`mw-chip mw-standing-chip${ls.standing < 35 ? " is-low" : ""}`} title="The Home's good name">
        <span className="t">{tierOf(ls.standing).name.toUpperCase()} · </span>
        {ls.standing}
      </div>
    </>
  );
  const medallion = <Medallion cost={0} advice compact={compact} onAsk={askWren} />;

  const letterCard = (
    <article className={`mw-letter${L.hand ? " is-hand" : ""}`}>
      <div className="mw-kicker" style={{ color: "#7c2424" }}>
        LETTER No. {ls.answered + 1} · FROM {RANK_NAMES[L.rank].toUpperCase()}
      </div>
      <p className="addr">{L.address}</p>
      <p className="salute">My dear Miss Wren,</p>
      {L.body.map((b, i) => (
        <p key={i}>{bold(b)}</p>
      ))}
      <div className="sig">{L.patron}</div>
      <div className="mw-letter-foot">
        <div className="mw-kicker" style={{ color: "#5a4a36" }}>
          THE PATRON WILL PAY
        </div>
        <div style={{ marginTop: 4 }}>
          {L.pieces} puzzle pieces for a perfect answer, most of them for a near miss, one for a poor try
          {giftReady(L.pieces) ? (
            <>
              {" "}
              and, since your painting is nearly whole, <b>a new painting for the Gallery</b>
            </>
          ) : null}
          {curio ? (
            <>
              {" "}
              and a treasure: <b>{curio.name}</b>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );

  // On a phone the letter is cut to what the patron actually asks for; the full letter is one tap away.
  const request = L.body.length >= 3 ? L.body.slice(1, -1) : L.body;
  const letterBrief = (
    <article className={`mw-letter is-brief${L.hand ? " is-hand" : ""}`}>
      <div className="mw-letter-from">
        <b>{L.patron}</b>
        <span>{RANK_NAMES[L.rank]}</span>
      </div>
      {request.map((b, i) => (
        <p key={i}>{bold(b)}</p>
      ))}
      <div className="mw-letter-pay">
        Pays <b>{L.pieces}</b> pieces
        {giftReady(L.pieces) ? " + a painting" : ""}
        {curio ? ` + ${curio.name}` : ""}
      </div>
      {request.length < L.body.length && (
        <details className="mw-letter-full">
          <summary>The whole letter</summary>
          {L.body.map((b, i) => (
            <p key={i}>{bold(b)}</p>
          ))}
        </details>
      )}
    </article>
  );

  const room = (
    <div className="mw-room">
      <RoomScene />
      {ls.slots.map((ci, k) => {
        const cd = ci !== null ? L.candidates[ci] : null;
        return (
          <button
            key={k}
            type="button"
            data-drop={`room:${k}`}
            className={`mw-room-slot s${k}${drag.over === `room:${k}` ? " is-over" : ""}${cd ? " is-full" : ""}${ls.reaction && cd ? (cd.fits ? " is-fit" : " is-miss") : ""}`}
            onClick={() => cd && !drag.justDropped() && takeDown(k)}
            aria-label={cd ? `${SLOT_NAMES[k]}: ${cd.title}. Click to take it down` : `${SLOT_NAMES[k]}: empty`}
          >
            {cd ? <ExhibitObject title={cd.title} creator={cd.creator} kind={cd.kind} small={compact} plinth={k === 1} /> : <span className="mw-room-empty">{SLOT_NAMES[k]}</span>}
          </button>
        );
      })}
      {ls.reaction && (
        <div className={`mw-reaction is-${ls.reaction.verdict}`} role="status">
          <div className="mw-reaction-fig">
            <PatronFigure patron={patron} mood={ls.reaction.verdict === "perfect" ? "pleased" : ls.reaction.verdict === "awful" ? "appalled" : "cool"} />
          </div>
          <div className="mw-reaction-speech">
            <div className="mw-kicker" style={{ color: "#7c2424" }}>
              {L.patron.toUpperCase()}
            </div>
            <p>“{voiceLine}”</p>
            <Gauge value={(ls.reaction.fitting + (ls.reaction.thesisOk ? 1 : 0)) / 4} size={compact ? 120 : 150} />
            <ul>
              <li>{ls.reaction.note}</li>
              <li className={ls.reaction.delta >= 0 ? "mw-up" : "mw-down"}>
                The Home’s good name {ls.reaction.delta >= 0 ? "rises" : "falls"}: {ls.reaction.delta >= 0 ? "+" : "−"}
                {Math.abs(ls.reaction.delta)} ({tierOf(ls.standing).name})
                {ls.standing < POST_STOPS ? ". Nobody else will write tonight." : ""}
              </li>
              {ls.reaction.gift && <li className="mw-up">With the reply comes a crate: a new painting for the Gallery.</li>}
              <li>{ls.reaction.thesisOk ? "Your line for the evening was sound." : "Your line for the evening did not convince."}</li>
              <li>
                +{ls.reaction.points} points, {ls.reaction.pieces} piece{ls.reaction.pieces === 1 ? "" : "s"}
                {ls.reaction.curio ? `, and a treasure: ${CURIOS.find((x) => x.id === ls.reaction!.curio)?.name}` : ""}
              </li>
            </ul>
            <button type="button" className="mw-btn" ref={focusOnMount} onClick={next}>
              {ls.time > 0 && ls.standing >= POST_STOPS ? "Next letter →" : "Close the post"}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const candidates = (
    <div className="mw-cands" role="list" aria-label="Works in the drawers">
      {L.candidates.map((cd, ci) => {
        const placed = ls.slots.includes(ci);
        const struck = ls.struck.includes(ci);
        const done = !!ls.reaction;
        return (
          <button
            key={ci}
            type="button"
            role="listitem"
            className={`mw-cand${placed ? " is-on" : ""}${struck ? " is-struck" : ""}${done && cd.fits ? " is-fit" : ""}${done && placed && !cd.fits ? " is-miss" : ""}${drag.dragging === `cand-${ci}` ? " is-dragging" : ""}`}
            disabled={struck || done}
            onPointerDown={(e) => !placed && !struck && drag.start(e, `cand-${ci}`, cd.title, (target) => target.startsWith("room:") && hang(ci, Number(target.slice(5))))}
            onClick={() => !drag.justDropped() && (placed ? takeDown(ls.slots.indexOf(ci)) : hang(ci))}
            aria-pressed={placed}
          >
            <WorkArt variant="tile" title={cd.title} creator={cd.creator} kind={cd.kind} className="mw-kind-art" />
            <span className="txt">
              <span className="t">{cd.title}</span>
              <span className="c">{cd.creator}</span>
            </span>
            <span className="s">{struck ? "✗" : placed ? "ON SHOW" : KIND_INFO[cd.kind].label}</span>
          </button>
        );
      })}
    </div>
  );

  const theses = (
    <fieldset className="mw-theses" disabled={!!ls.reaction}>
      <legend>A LINE FOR THE EVENING · CHOOSE ONE</legend>
      {L.theses.map((th, ti) => (
        <button key={ti} type="button" className={`mw-thesis${ls.reaction && th.right ? " is-right" : ""}`} aria-pressed={ls.thesis === ti} onClick={() => setLs({ ...ls, thesis: ti })}>
          <span style={{ color: "#5ec4b6" }}>{ls.thesis === ti ? "◉" : "○"}</span>
          {th.text}
        </button>
      ))}
    </fieldset>
  );

  const sealBtn = (
    <button type="button" className="mw-btn mw-seal-btn" disabled={filled < 3 || ls.thesis === null || !!ls.reaction} onClick={seal}>
      Seal &amp; send ({filled}/3)
    </button>
  );

  const introView = intro && (
    <RoomIntro
      title="Patrons’ Letters"
      lines={[
        "The evening post brings letters from our patrons, dear, and each of them wants a little exhibition.",
        "Read the letter closely: it says what they want and what they cannot abide. Hang three works in the room by dragging or clicking them, then choose the line you would say to their guests.",
        "Seal it and the patron will come to look. You have three minutes of post; the clock waits while they make up their mind.",
        "Mind the Home’s good name, dear. A careless exhibition is talked about for weeks, and the great houses only write to a Home they trust.",
      ]}
      onBegin={() => {
        setIntro(false);
        ctx.markSeen("intro-letters");
      }}
    />
  );

  if (compact)
    return (
      <div className="mw-c-page mw-c-letters">
        <StatusBar>
          {stats}
          {sealBtn}
        </StatusBar>
        <Bubble text={ctx.wrenSays} />
        {letterBrief}
        {room}
        <div className="mw-c-tools">{medallion}</div>
        {candidates}
        {theses}
        {introView}
      </div>
    );

  return (
    <>
      <div className="mw-board" style={{ background: "radial-gradient(ellipse at 40% 50%, #5e3a20 0%, #3a2214 50%, #120a05 95%)" }} />
      <DeskHeader kicker="EXPEDITION III · PATRONS' LETTERS">
        {stats}
        {medallion}
      </DeskHeader>
      <Bubble text={ctx.wrenSays} />
      {letterCard}
      {room}
      {!ls.reaction && <div className="mw-room-seal">{sealBtn}</div>}
      <div className="mw-letters-pane">
        {candidates}
        {theses}
        <div className="mw-letters-foot">
          <span className="mw-scrawl">Drag works into the room, or click them. Click a work in the room to take it down.</span>
        </div>
      </div>
      {introView}
    </>
  );
}
