"use client";
/**
 * A painted book played over the game: the prologue, or a memory's pages at the end of its chapter.
 */
import { watchPictures } from "../care";
import { useEffect, useRef, useState } from "react";
import type { Book } from "../book/books";
import { createBook, drawPage, drawTitle, fontsReady } from "../book/engine";

type Player = ReturnType<typeof createBook>;

export function BookPlayer({
  book, withTitle, calm, onDone, label, endLabel, endNote, auto,
}: {
  /** nothing to press at the end: it goes on by itself (the prologue) */
  auto?: boolean;
  book: Book; withTitle: boolean; calm: boolean; onDone: () => void; label: string;
  /** the button that waits at the end of the book (Ride on, Close) */
  endLabel: string;
  /** a word under it, if there is one */
  endNote?: string;
}) {
  const cv = useRef<HTMLCanvasElement>(null);
  // the graphics card forgot the pages: the book is made again
  const [again, setAgain] = useState(0);
  useEffect(() => watchPictures(null, () => setAgain((n) => n + 1)), []);
  const player = useRef<Player | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const skipBtn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(true);
  const [page, setPage] = useState<[number, number]>([0, 1]);
  const [verse, setVerse] = useState("");
  const [ended, setEnded] = useState(false);
  const endBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    let gone = false;
    const reduced = calm || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fontsReady().then(() => {
      if (gone) return;
      player.current = createBook(c, book, {
        reduced,
        withTitle,
        onPage: (i, n) => setPage([i, n]),
        onVerse: (text) => setVerse(text),
        onEnd: () => (auto ? done.current() : setEnded(true)),
      });
    });
    box.current?.focus({ preventScroll: true });
    return () => {
      gone = true;
      player.current?.destroy();
    };
  }, [book, withTitle, calm, auto, again]);

  useEffect(() => {
    if (ended) endBtn.current?.focus({ preventScroll: true });
  }, [ended]);

  // the book always lies inside what can be seen: if the stage runs past the bottom (or top) of the window,
  // as it does on a big screen with the page zoomed, the book shrinks to the part of the stage in view
  useEffect(() => {
    const b = box.current;
    const host = b?.parentElement;
    if (!b || !host) return;
    const fit = () => {
      const r = host.getBoundingClientRect();
      const vh = window.innerHeight;
      const top = Math.max(0, -r.top);
      const bottom = Math.max(0, r.bottom - vh);
      // only when enough of the stage shows; otherwise leave it whole and let the page scroll
      const ok = r.height - top - bottom > 260;
      b.style.top = ok ? `${top}px` : "";
      b.style.bottom = ok ? `${bottom}px` : "";
    };
    if (host.getBoundingClientRect().bottom > window.innerHeight) b.scrollIntoView({ block: "nearest" });
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("scroll", fit, { passive: true });
    document.addEventListener("fullscreenchange", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("scroll", fit);
      document.removeEventListener("fullscreenchange", fit);
    };
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        done.current();
      } else if (e.target instanceof HTMLButtonElement && (e.code === "Enter" || e.code === "Space" || e.code === "Tab")) {
        // a focused button still works; nothing else in the game reaches the book: the scene plays until Esc or Skip
        return;
      } else if (e.code !== "Tab") e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);

  const offset = withTitle ? 1 : 0;
  const alt = page[0] - offset >= 0 ? book.pages[page[0] - offset]?.alt : `${book.title.num ? `Chapter ${book.title.num}: ` : ""}${book.title.name}`;
  return (
    <div className="ls-intro ls-book" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={box}>
      <div className="ls-book-stage">
        <canvas ref={cv} className="ls-book-cv" role="img" aria-label={alt ?? book.title.name} />
      </div>
      {ended && (
        <div className="ls-book-end">
          <button type="button" className="ls-btn is-go" ref={endBtn} onClick={() => done.current()}>
            {endLabel}
          </button>
          {endNote && <p className="ls-book-endnote">{endNote}</p>}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {verse}
      </p>
      <div className="ls-intro-bar">
        <span className="ls-intro-dots" aria-hidden="true">
          {Array.from({ length: page[1] }, (_, k) => (
            <span key={k} className={k === page[0] ? "is-on" : k < page[0] ? "is-done" : ""} />
          ))}
        </span>
        <button type="button" className="ls-chipbtn" aria-label="Previous page" onClick={() => player.current?.prev()}>
          ◂
        </button>
        <button
          type="button"
          className="ls-chipbtn"
          onClick={() => {
            const p = player.current;
            if (!p) return;
            if (p.running) p.pause();
            else p.play();
            setRunning(p.running);
          }}
        >
          {running ? "❚❚ Pause" : "▶ Play"}
        </button>
        <button type="button" className="ls-chipbtn" aria-label="Next page" onClick={() => player.current?.next()}>
          ▸
        </button>
        <button
          type="button"
          className="ls-chipbtn"
          ref={skipBtn}
          onClick={() => done.current()}
        >
          Skip ▸▸
        </button>
      </div>
    </div>
  );
}

/** the still title page of a chapter's book, for the card at the start of the chapter */
export function BookTitle({ book }: { book: Book }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let gone = false;
    const draw = () => {
      if (!gone && cv.current) drawTitle(cv.current, book);
    };
    draw();
    fontsReady().then(draw);
    return () => {
      gone = true;
    };
  }, [book]);
  return <canvas ref={cv} className="ls-book-title" role="img" aria-label={`${book.title.num ? `Chapter ${book.title.num}: ` : ""}${book.title.name}`} />;
}

/** the finished last page of a memory's book, still, with a button to watch it play */
export function BookStill({ book, onPlay, label }: { book: Book; onPlay: () => void; label: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let gone = false;
    const draw = () => {
      if (!gone && cv.current) drawPage(cv.current, book, 0);
    };
    fontsReady().then(draw);
    return () => {
      gone = true;
    };
  }, [book]);
  return (
    <button type="button" className="ls-book-still" onClick={onPlay} aria-label={label}>
      <canvas ref={cv} aria-hidden="true" />
      <span className="ls-book-play" aria-hidden="true">▶</span>
    </button>
  );
}
