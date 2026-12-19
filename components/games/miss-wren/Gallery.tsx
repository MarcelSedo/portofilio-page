"use client";

// The Gallery: real public-domain paintings, restored piece by piece with the pieces earned at the desk.

import React, { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { PAINTINGS, paintingUrl } from "./data";
import { fmtNum, isRestored, restoredCount, totalPieces, type Progress } from "./core";
import { makeGeom, pieceCentre, piecePath, type PuzzleGeom } from "./puzzle";
import { ChroniclePageArt, TheChronicle, isPainted } from "./chronicle";
import { CHRONICLE } from "./chronicle-art";
import type { SoundName } from "./core";

export function Gallery(props: {
  compact: boolean;
  progress: Progress;
  perks: Set<string>;
  setProgress: (pr: Progress) => void;
  flash: (ok: boolean, text: string) => void;
  sound: (name: SoundName) => void;
  toStage: (x: number, y: number) => { x: number; y: number };
  failedImages: Record<string, boolean>;
  onImageFail: (id: string) => void;
  initial?: string;
}) {
  const { compact, progress, perks, flash, toStage, failedImages } = props;
  const ctx = props;
  const [galId, setGalId] = useState<string>(props.initial ?? PAINTINGS[0].id);
  const [looseSel, setLooseSel] = useState<number | null>(null);
  const [pieceDrag, setPieceDrag] = useState<{ idx: number; x: number; y: number } | null>(null);
  const [cabinetOpen, setCabinetOpen] = useState(false);
  const cabinetDialog = cabinetOpen ? <TheChronicle owned={progress.curios} compact={compact} onClose={() => setCabinetOpen(false)} /> : null;

  const galIndex = Math.max(0, PAINTINGS.findIndex((p) => p.id === galId));
  const painting = PAINTINGS[galIndex];
  const geom: PuzzleGeom = useMemo(() => makeGeom(painting.id, painting.cols, painting.rows), [painting]);
  const aspect = painting.cols / painting.rows;
  const picW = aspect >= 568 / 418 ? 568 : 418 * aspect;
  const picH = aspect >= 568 / 418 ? 568 / aspect : 418;
  const placedSet = useMemo(() => new Set(progress.placed[painting.id] ?? []), [progress.placed, painting.id]);
  const looseList = progress.loose[painting.id] ?? [];
  const imgHref = failedImages[painting.id] ? null : paintingUrl(painting);
  const frameSvgRef = useRef<SVGSVGElement | null>(null);

  const placePiece = (idx: number) => {
    const before = isRestored(progress, painting);
    const pr = {
      ...progress,
      placed: { ...progress.placed, [painting.id]: [...(progress.placed[painting.id] ?? []), idx] },
      loose: { ...progress.loose, [painting.id]: (progress.loose[painting.id] ?? []).filter((k) => k !== idx) },
    };
    ctx.setProgress(pr);
    ctx.sound("piece");
    setLooseSel(null);
    if (!before && isRestored(pr, painting)) flash(true, `${painting.title} is restored! ${painting.perk.name}: ${painting.perk.text}`);
  };

  const onPieceDown = (e: RPointerEvent<HTMLButtonElement>, idx: number) => {
    if (compact) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setLooseSel(idx);
    setPieceDrag({ idx, ...toStage(e.clientX, e.clientY) });
  };
  const onPieceMove = (e: RPointerEvent<HTMLButtonElement>) => {
    if (pieceDrag) setPieceDrag({ ...pieceDrag, ...toStage(e.clientX, e.clientY) });
  };
  const onPieceUp = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!pieceDrag) return;
    const svg = frameSvgRef.current;
    if (svg) {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * picW;
      const py = ((e.clientY - r.top) / r.height) * picH;
      const c = pieceCentre(geom, pieceDrag.idx, picW, picH);
      const tol = Math.max(picW / geom.cols, picH / geom.rows) * 0.7;
      if (Math.hypot(px - c.x, py - c.y) <= tol) placePiece(pieceDrag.idx);
      else if (px >= 0 && py >= 0 && px <= picW && py <= picH) flash(false, "That piece belongs elsewhere: look for the glowing gap.");
    }
    setPieceDrag(null);
  };

    const found = PAINTINGS.reduce((n, p) => n + (progress.placed[p.id]?.length ?? 0) + (progress.loose[p.id]?.length ?? 0), 0);
    const all = PAINTINGS.reduce((n, p) => n + totalPieces(p), 0);
    const cw = picW / geom.cols;
    const ch = picH / geom.rows;
    const pieceSvg = (idx: number, size: number, tag: string) => {
      const col = idx % geom.cols;
      const row = Math.floor(idx / geom.cols);
      const d = piecePath(geom, idx, picW, picH);
      const clip = `mw-clip-${painting.id}-${idx}-${tag}`;
      return (
        <svg width={size} height={size * (ch / cw)} viewBox={`${col * cw - cw * 0.32} ${row * ch - ch * 0.32} ${cw * 1.64} ${ch * 1.64}`} aria-hidden="true" style={{ overflow: "visible" }}>
          <defs>
            <clipPath id={clip}>
              <path d={d} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>
            <rect x={0} y={0} width={picW} height={picH} fill={painting.tint[(col + row) % 3]} />
            {imgHref && <image href={imgHref} x={0} y={0} width={picW} height={picH} preserveAspectRatio="xMidYMid slice" />}
          </g>
          <path d={d} fill="none" stroke="#ebd09b" strokeWidth={Math.max(cw, ch) / 40} />
        </svg>
      );
    };
    const unlockedCount = progress.paintings;
    const easel = (
      <div className="mw-easel" role="list" aria-label="Paintings">
        <div className="mw-kicker mw-easel-k">ON THE EASEL</div>
        {PAINTINGS.map((p, i) => {
          const have = progress.placed[p.id]?.length ?? 0;
          const tot = totalPieces(p);
          const loose = progress.loose[p.id]?.length ?? 0;
          if (i >= unlockedCount)
            return (
              <div key={p.id} role="listitem">
                <span className="r">
                  <span>{p.title}</span>
                  <span>{tot} PIECES</span>
                </span>
                <span className="u">
                  {i === unlockedCount ? "FINISH YOUR PAINTING; A WELL-PLEASED PATRON WILL SEND THIS ONE" : "STILL IN A CRATE SOMEWHERE"}
                </span>
              </div>
            );
          const done = have >= tot;
          return (
            <button
              key={p.id}
              type="button"
              role="listitem"
              className={done ? "is-done" : ""}
              aria-pressed={p.id === galId}
              onClick={() => {
                setGalId(p.id);
                setLooseSel(null);
              }}
            >
              <span className="r">
                <span>{p.title}</span>
                <span>{done ? `${tot} ✓` : `${have} / ${tot}${loose ? ` · +${loose}` : ""}`}</span>
              </span>
              <span className="bar">
                <i style={{ width: `${(have / tot) * 100}%` }} />
              </span>
            </button>
          );
        })}
      </div>
    );
    const picture = (
      <div className="mw-frame">
        <div className="mw-frame-in" style={compact ? undefined : { width: picW, height: picH }}>
          <svg
            ref={frameSvgRef}
            width={compact ? "100%" : picW}
            height={compact ? undefined : picH}
            viewBox={`0 0 ${picW} ${picH}`}
            role="img"
            aria-label={`${painting.title} by ${painting.artist}: ${placedSet.size} of ${totalPieces(painting)} pieces in place`}
          >
            <defs>
              <linearGradient id="mw-tint" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={painting.tint[0]} />
                <stop offset=".55" stopColor={painting.tint[1]} />
                <stop offset="1" stopColor={painting.tint[2]} />
              </linearGradient>
            </defs>
            <rect width={picW} height={picH} fill="url(#mw-tint)" />
            {imgHref && <image href={imgHref} width={picW} height={picH} preserveAspectRatio="xMidYMid slice" onError={() => props.onImageFail(painting.id)} />}
            {Array.from({ length: totalPieces(painting) }, (_, i) =>
              placedSet.has(i) ? (
                <path key={i} d={piecePath(geom, i, picW, picH)} fill="none" stroke="#1a0f08" strokeWidth=".7" opacity=".4" />
              ) : (
                <path
                  key={i}
                  d={piecePath(geom, i, picW, picH)}
                  fill="#120c07"
                  stroke="#c89d54"
                  strokeWidth={looseSel === i ? 2.4 : 0.9}
                  strokeDasharray={looseSel === i ? undefined : "3 2"}
                  className={looseSel === i ? "mw-gap-hi" : undefined}
                  onClick={() => looseSel === i && placePiece(i)}
                  style={{ cursor: looseSel === i ? "pointer" : "default" }}
                />
              )
            )}
          </svg>
        </div>
      </div>
    );
    const loose = (
      <section className="mw-panel mw-panel-loose" aria-label="Loose pieces">
        <div className="mw-kicker" style={{ display: "flex", justifyContent: "space-between" }}>
          <span>LOOSE PIECES</span>
          <span style={{ color: "#ebd09b" }}>{looseList.length}</span>
        </div>
        <div className="mw-loose">
          {looseList.slice(0, compact ? 40 : 12).map((idx) => (
            <button
              key={idx}
              type="button"
              aria-pressed={looseSel === idx}
              aria-label={`Piece ${idx + 1}. Its gap glows in the painting`}
              onPointerDown={(e) => onPieceDown(e, idx)}
              onPointerMove={onPieceMove}
              onPointerUp={onPieceUp}
              onClick={() => setLooseSel(idx)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (looseSel === idx) placePiece(idx);
                  else setLooseSel(idx);
                }
              }}
              style={{ opacity: pieceDrag?.idx === idx ? 0.25 : 1 }}
            >
              {pieceSvg(idx, 62, "t")}
            </button>
          ))}
          {looseList.length === 0 && <p style={{ margin: 0 }}>No loose pieces. File cards, map branches and answer letters to earn more.</p>}
        </div>
        {looseList.length > (compact ? 40 : 12) && <p>and {looseList.length - (compact ? 40 : 12)} more in the box</p>}
      </section>
    );
    const perkPanel = (
      <section className="mw-panel mw-panel-perk">
        <div className="mw-kicker">WHEN RESTORED, IT GRANTS</div>
        <div style={{ marginTop: 4, font: "700 20px/1.15 var(--display)", color: "#f1e6cc" }}>{painting.perk.name}</div>
        <p>{painting.perk.text}</p>
        {perks.size > 0 && (
          <p style={{ borderTop: "1px dashed #6e501e", paddingTop: 8 }}>
            Active:{" "}
            {PAINTINGS.filter((p) => isRestored(progress, p))
              .map((p) => p.perk.name)
              .join(", ")}
          </p>
        )}
      </section>
    );
    const cabinet = (
      <button type="button" className="mw-cabinet-btn" onClick={() => setCabinetOpen(true)}>
        <span className="mw-cabinet-peek" aria-hidden="true">
          {CHRONICLE.slice(0, 4).map((p) => (
            <ChroniclePageArt key={p.key} page={p} painted={isPainted(p, progress.curios)} width={34} label={false} />
          ))}
        </span>
        <span>
          <span className="mw-kicker">
            PAGES PAINTED · {CHRONICLE.filter((p) => isPainted(p, progress.curios)).length} / {CHRONICLE.length}
          </span>
          <b>Open the Wren Chronicle</b>
        </span>
      </button>
    );
    const head = (
      <>
        <header className="mw-gal-head">
          <div className="mw-kicker">THE GALLERY · REAL PAINTINGS, RESTORED PIECE BY PIECE</div>
          <h2>Every work you file earns pieces</h2>
        </header>
        <div className="mw-gal-stats">
          <span>
            PAINTINGS<b>{restoredCount(progress)} / {PAINTINGS.length}</b>
          </span>
          <span>
            PIECES FOUND<b>{fmtNum(found)} / {fmtNum(all)}</b>
          </span>
          <span>
            CHRONICLE<b>{CHRONICLE.filter((p) => isPainted(p, progress.curios)).length} / {CHRONICLE.length}</b>
          </span>
        </div>
      </>
    );
    const caption = (
      <div className="mw-caption">
        <span>
          {painting.title.toUpperCase()} · {painting.artist.toUpperCase()} · PUBLIC DOMAIN, VIA WIKIMEDIA COMMONS
        </span>
      </div>
    );
    if (compact)
      return (
        <div className="mw-c-page mw-c-gallery">
          {head}
          {easel}
          {picture}
          {caption}
          {loose}
          {perkPanel}
          {cabinet}
          {cabinetDialog}
        </div>
      );
    return (
      <>
        <div className="mw-gallery" />
        {head}
        {easel}
        {picture}
        {caption}
        {loose}
        {perkPanel}
        {cabinet}
        {cabinetDialog}
        {pieceDrag && (
          <div className="mw-floating" style={{ left: pieceDrag.x - (cw * 1.64) / 2, top: pieceDrag.y - (ch * 1.64) / 2 }}>
            {pieceSvg(pieceDrag.idx, cw * 1.64, "drag")}
          </div>
        )}
      </>
    );
}
