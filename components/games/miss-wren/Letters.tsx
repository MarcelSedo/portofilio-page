"use client";

// Expedition II: Patrons' Letters. Each patron asks for a small exhibition: put three works on the easels,
// choose a line for the evening and seal the reply. The patron writes back about what you chose.

import React, { useEffect, useRef, useState } from "react";
import { KIND_INFO, LETTERS } from "./data";
import { generateLetter } from "./generate";
import { HINT_COST, LETTER_SESSION, fmtNum, fmtTime, grantPieces, piecesOwed, type Ctx, type LetterSession, type Progress } from "./core";
import { PAINTINGS } from "./data";
import { POST_STOPS, RANK_NAMES, clampStanding, exhibitionDelta, payFor, tierOf, verdictOf } from "./standing";
import { patronByName } from "./patrons";
import { useTicker } from "./hooks";
import { Bubble, DeskHeader, Medallion, StatusBar, focusOnMount } from "./kit";
import { ExhibitObject } from "./parts";
import { WorkArt } from "./art";
import { ExhibitionScene, PatronFigure } from "./scenes";
import { RoomIntro } from "./lesson";

const SLOT_NAMES = ["First easel", "Second easel", "Third easel"];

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
  const opinionCost = perks.has("freeOpinion") ? 0 : HINT_COST.letters;

  const hang = (cand: number, slot?: number) => {
    if (ls.reaction || ls.over || ls.struck.includes(cand)) return;
    const slots = ls.slots.map((x) => (x === cand ? null : x));
    const target = slot ?? slots.findIndex((x) => x === null);
    if (target < 0) return flash(false, "All three places are taken. Click one to take it down.");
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

  /**
   * The first patron you please sends the second painting straight away. After that a new one comes with a
   * perfect answer, once every piece of the paintings already in the Gallery has been found.
   */
  const firstGift = ctx.progress.paintings === 1;
  const giftReady = (extra: number) => !ls.gift && ctx.progress.paintings < PAINTINGS.length && (firstGift || piecesOwed(ctx.progress) - extra <= 0);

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
    const line = L.open?.holds(picked, ls.thesis);
    const thesisOk = line ? line.ok : L.theses[ls.thesis].right;
    const verdict = verdictOf(c.fitting, thesisOk, c.perfect);
    const perfect = verdict === "perfect";
    const points = verdict === "awful" ? 0 : c.fitting * 80 + (thesisOk ? 120 : 0) + (perfect ? 100 : 0) + (perfect && line?.whole ? 100 : 0);
    let pieces = payFor(verdict, L.pieces);
    if (perks.has("doublePieces")) pieces *= 2;
    // where the answer is a matter of opinion, a miss is forgiven more easily
    const full = exhibitionDelta(verdict, L.rank);
    const kind = full < 0 && perks.has("kinderPost") ? full / 2 : full;
    const delta = Math.round(L.open && full < 0 ? kind / 2 : kind);
    const standing = clampStanding(ls.standing + delta);
    const gift = (perfect || (firstGift && verdict === "good")) && giftReady(pieces);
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
      reaction: { verdict, delta: standing - ls.standing, gift, perfect, fitting: c.fitting, thesisOk, note: line ? line.note : `${c.note} ${thesisOk ? "Your line for the evening was sound." : "Your line for the evening did not convince."}`, points, pieces },
      answered: ls.answered + 1,
      perfects: ls.perfects + (perfect ? 1 : 0),
      points: ls.points + points,
      pieces: ls.pieces + pieces,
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

  // On an open letter Miss Wren gives her own reading of a work; on the others she explains how it is done.
  const adviceIdx = useRef(0);
  const askWren = () => {
    const n = adviceIdx.current++;
    if (L.open && !ls.reaction && !ls.over) {
      const shown = ls.slots.filter((x): x is number => x !== null);
      if (!shown.length) return say("Put something on an easel and ask me again. I shall tell you what I see in it.");
      if (opinionCost) setLs((s) => ({ ...s, time: Math.max(1, s.time - opinionCost) }));
      return say(L.open.clue(shown[n % shown.length]));
    }
    const lines = [
      "Read the letter twice. The words in bold are what the patron truly wants.",
      "Click a work on the shelf, or drag it, to put it on an easel. Click it there to take it down.",
      "The line for the evening should honestly tie your three works together.",
      "Mind the grand patrons, dear. They pay handsomely, and a disappointed one tells all of Bloomsbury.",
    ];
    say(lines[n % lines.length]);
  };

  /* ------------------------------------------------------------------ the end */
  const { finish } = ctx;
  useEffect(() => {
    if (!ls.over || ls.resolved || ls.reaction) return;
    setLs((s) => ({ ...s, resolved: true }));
    const s = ls;
    finish((progress) => {
      const record = s.points > progress.best.letters;
      const pr: Progress = {
        ...progress,
        score: progress.score + s.points,
        expeditions: progress.expeditions + 1,
        letters: s.answeredSpecial,
        best: { ...progress.best, letters: Math.max(progress.best.letters, s.points) },
        standing: clampStanding(progress.standing + (s.standing - s.startStanding)),
      };
      // the pieces and any new painting were banked letter by letter
      return {
        pr,
        result: {
          kicker: "EXPEDITION II · PATRONS' LETTERS",
          title: s.answered === 0 ? "No post tonight" : s.shunned ? "Word has got about" : record ? "A new record for the Home!" : "The post has stopped for the night",
          tier: s.perfects >= 4 ? "KEEPER OF EXHIBITIONS" : s.perfects >= 2 ? "CURATOR" : s.answered === 0 || s.shunned ? "UNDER A CLOUD" : "VISITING CURATOR",
          points: s.points,
          pieces: s.pieces,
          lines: [
            ...(s.answered === 0
              ? ["The Home is under a cloud and nobody writes to it. Honest work on the Timeline or the Daily Folio will mend its name."]
              : s.shunned
              ? ["The Home's name fell so low that the evening post stopped. Earn it back on the Timeline or the Daily Folio."]
              : []),
            `${s.answered} letter${s.answered === 1 ? "" : "s"} answered, ${s.perfects} to perfection`,
            `Your record: ${fmtNum(Math.max(progress.best.letters, s.points))} points`,
          ],
          record,
          standing: { from: progress.standing, to: pr.standing },
          painting: s.gift ? PAINTINGS[Math.min(PAINTINGS.length, progress.paintings) - 1]?.title : undefined,
        },
      };
    });
  }, [ls, finish]);

  /* ================================================================== views */

  const bold = (text: string) => text.split(/(\*[^*]+\*)/g).map((part, i) => (part.startsWith("*") ? <b key={i}>{part.slice(1, -1)}</b> : <React.Fragment key={i}>{part}</React.Fragment>));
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
      <div className="mw-letter-face">
        <PatronFigure patron={patron} mood="cool" />
      </div>
      <div className="mw-kicker" style={{ color: "#7c2424" }}>
        LETTER No. {ls.answered + (ls.reaction ? 0 : 1)} · FROM {RANK_NAMES[L.rank].toUpperCase()}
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
          {L.pieces} puzzle pieces for a perfect answer, most of them for a near miss, a few for a poor try
          {giftReady(L.pieces) ? (
            <>
              {" "}
              and {firstGift ? "for a good one" : "for a perfect one, since your painting is nearly whole"}, <b>a new painting for the Gallery</b>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );

  // On a phone the letter is cut to what the patron actually asks for; the full letter is one tap away.
  const request = L.open ? L.body.slice(0, 2) : L.body.length >= 3 ? L.body.slice(1, -1) : L.body;
  const letterBrief = (
    <article className={`mw-letter is-brief${L.hand ? " is-hand" : ""}`}>
      <div className="mw-letter-from">
        <PatronFigure patron={patron} mood="cool" />
        <b>{L.patron}</b>
        <span>{RANK_NAMES[L.rank]}</span>
      </div>
      {request.map((b, i) => (
        <p key={i}>{bold(b)}</p>
      ))}
      <div className="mw-letter-pay">
        Pays <b>{L.pieces}</b> pieces
        {giftReady(L.pieces) ? " + a painting" : ""}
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

  const remarkOf = (ci: number) => L.open?.remark(ci) ?? { ok: L.candidates[ci].fits, text: "" };
  const room = (
    <div className="mw-room">
      {ls.slots.map((ci, k) => {
        const cd = ci !== null ? L.candidates[ci] : null;
        return (
          <button
            key={k}
            type="button"
            data-drop={`room:${k}`}
            className={`mw-room-slot s${k}${drag.over === `room:${k}` ? " is-over" : ""}${cd ? " is-full" : ""}${ls.reaction && ci !== null ? (remarkOf(ci).ok ? " is-fit" : " is-miss") : ""}`}
            onClick={() => cd && !drag.justDropped() && takeDown(k)}
            aria-label={cd ? `${SLOT_NAMES[k]}: ${cd.title}. Click to take it down` : `${SLOT_NAMES[k]}: empty`}
          >
            {cd ? <ExhibitObject title={cd.title} creator={cd.creator} kind={cd.kind} /> : <span className="mw-room-empty">{["I", "II", "III"][k]}</span>}
          </button>
        );
      })}
    </div>
  );

  const reaction = ls.reaction && (
    <div className={`mw-reaction is-${ls.reaction.verdict}`} role="status">
      <div className="mw-reply">
        <div className="mw-reply-face">
          <PatronFigure patron={patron} mood={ls.reaction.verdict === "perfect" ? "pleased" : ls.reaction.verdict === "awful" ? "appalled" : "cool"} />
          <span>{L.patron}</span>
        </div>
        <div className="mw-reply-text">
          <p className="mw-reply-voice">“{voiceLine}”</p>
          {L.open && (
            <ul className="mw-reply-works">
              {ls.slots.map((ci) => {
                if (ci === null) return null;
                const m = remarkOf(ci);
                return (
                  <li key={ci} className={m.ok ? "is-ok" : "is-no"}>
                    <b>{L.candidates[ci].title}.</b> {m.text}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mw-reply-line">{ls.reaction.note}</p>
          {ls.reaction.gift && <p className="mw-reply-line mw-up">With the reply comes a crate: a new painting for the Gallery.</p>}
          <div className="mw-reply-foot">
            <span>
              <b>+{ls.reaction.pieces}</b> pieces
            </span>
            <span>
              <b>+{ls.reaction.points}</b> points
            </span>
            <span className={ls.reaction.delta >= 0 ? "mw-up" : "mw-down"}>
              <b>
                {ls.reaction.delta >= 0 ? "+" : "−"}
                {Math.abs(ls.reaction.delta)}
              </b>{" "}
              good name
            </span>
            <button type="button" className="mw-btn" ref={focusOnMount} onClick={next}>
              {ls.time > 0 && ls.standing >= POST_STOPS ? "Next letter →" : "Close the post"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const candidates = (
    <div className="mw-cands" role="list" aria-label="Works in the drawers">
      {L.candidates.map((cd, ci) => {
        const placed = ls.slots.includes(ci);
        return (
          <button
            key={`${L.id}-${ci}`}
            type="button"
            role="listitem"
            title={`${cd.title}, ${cd.creator}`}
            className={`mw-cand${placed ? " is-on" : ""}${drag.dragging === `cand-${ci}` ? " is-dragging" : ""}`}
            disabled={!!ls.reaction}
            onPointerDown={(e) => !placed && drag.start(e, `cand-${ci}`, cd.title, (target) => target.startsWith("room:") && hang(ci, Number(target.slice(5))))}
            onClick={() => !drag.justDropped() && (placed ? takeDown(ls.slots.indexOf(ci)) : hang(ci))}
            aria-pressed={placed}
          >
            <span className="art">
              <WorkArt title={cd.title} creator={cd.creator} kind={cd.kind} className="mw-work-art" />
            </span>
            <span className="t">{cd.title}</span>
            <span className="c">{cd.creator}</span>
          </button>
        );
      })}
    </div>
  );

  const theses = (
    <fieldset className="mw-theses" disabled={!!ls.reaction}>
      <legend>{L.open ? "WHAT WILL YOU TELL THE GUESTS? CHOOSE A LINE THAT IS TRUE OF YOUR THREE" : "A LINE FOR THE EVENING · CHOOSE ONE"}</legend>
      {L.theses.map((th, ti) => (
        <button key={ti} type="button" className={`mw-thesis${ls.reaction && th.right ? " is-right" : ""}`} aria-pressed={ls.thesis === ti} onClick={() => setLs({ ...ls, thesis: ti })}>
          <span className="dot" aria-hidden="true" />
          {th.text}
        </button>
      ))}
    </fieldset>
  );

  const sealBtn = (
    <button type="button" className="mw-btn mw-seal-btn" disabled={filled < 3 || ls.thesis === null || !!ls.reaction} onClick={seal}>
      {compact ? "Seal" : "Seal & send"} ({filled}/3)
    </button>
  );

  const introView = intro && (
    <RoomIntro
      title="Patrons’ Letters"
      lines={[
        "The evening post brings letters, dear, and every patron wants a little exhibition.",
        "Some know exactly what they want. Others describe a mood and one thing that must not come up, and then there is more than one good answer. Choose three works from the shelf, and a line for the guests that is true of them.",
        "Seal it, and the patron writes back about each work. You have three minutes of post; the clock waits while you read the reply.",
        "If a work is a mystery to you, put it on an easel and ask me what I see in it.",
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
        {candidates}
        <div className="mw-c-tools">{medallion}</div>
        {theses}
        {reaction}
        {introView}
      </div>
    );

  return (
    <>
      <ExhibitionScene />
      <DeskHeader kicker="EXPEDITION II · PATRONS' LETTERS">
        {stats}
        {medallion}
      </DeskHeader>
      <div className="mw-letters-bubble">
        <Bubble text={ctx.wrenSays} />
      </div>
      {letterCard}
      {room}
      {ls.reaction ? (
        reaction
      ) : (
        <div className="mw-letters-pane">
          {candidates}
          {theses}
          <div className="mw-letters-foot">
            <span className="mw-scrawl">{L.open ? `Miss Wren will tell you what she sees in a work${opinionCost ? ` (−${opinionCost}s)` : ""}` : "Drag works onto the easels, or click them"}</span>
            {sealBtn}
          </div>
        </div>
      )}
      {introView}
    </>
  );
}
