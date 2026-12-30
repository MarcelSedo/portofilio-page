"use client";

/**
 * Miss Wren's Home for Misplaced Masterpieces
 *
 *   import { MissWren } from "@/components/games/miss-wren/MissWren";
 *   import { cards } from "@/content/games/britain";
 *   <MissWren cards={cards} />
 *
 * This file is the shell: fonts, the scaled stage, saving, navigation and the dialogs.
 * Each room lives in its own file:
 *   Study.tsx      Miss Wren's study and the choice of expedition
 *   Timeline.tsx   Expedition I, plus the first lesson (lesson.tsx)
 *   Letters.tsx    Expedition II
 *   Archive.tsx    the Archive: cataloguing without a clock
 *   Gallery.tsx    the paintings restored with earned pieces
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Libre_Baskerville, Cormorant_Garamond, IM_Fell_English, JetBrains_Mono, Caveat } from "next/font/google";
import { PAINTINGS, normalizeCards, type CardInput } from "./data";
import { CLASSIC_FAME, DEFAULT_SETTINGS, EMPTY, STAGE_H, drawerFor, modeOpen, STORAGE_KEY, migrateProgress, perksOf, type Ctx, type Mode, type Progress, type Result, type Settings, type View } from "./core";
import { useDrag, useFit } from "./hooks";
import { useSound } from "./sound";
import { WALL_SLOTS } from "./study-art";
import { PaintingAnnounce, TitleScreen } from "./treasures";
import { DeskChooser } from "./chooser";
import { Icon } from "./parts";
import { Study } from "./Study";
import { Timeline } from "./Timeline";
import { Letters } from "./Letters";
import { Gallery } from "./Gallery";
import { Daily } from "./Daily";
import { Archive } from "./Archive";
import { Dialog, ResultCard } from "./overlays";
import { DeckContext, deckKey } from "./art";
import { STYLES } from "./styles";

const baskerville = Libre_Baskerville({ weight: ["400", "700"], style: ["normal", "italic"], subsets: ["latin"], variable: "--tt-text" });
const cormorant = Cormorant_Garamond({ weight: ["600", "700"], style: ["normal", "italic"], subsets: ["latin", "latin-ext"], variable: "--tt-display" });
const fell = IM_Fell_English({ weight: ["400"], style: ["normal", "italic"], subsets: ["latin"], variable: "--tt-note" });
const mono = JetBrains_Mono({ weight: ["400", "500", "700"], subsets: ["latin", "latin-ext"], variable: "--tt-mono" });
const caveat = Caveat({ weight: ["600", "700"], subsets: ["latin"], variable: "--tt-hand" });


/**
 * `dailyApi` is where the Daily Folio posts scores (the API routes in app/api/miss-wren/daily).
 * Pass null to play the Daily Folio for practice only, without a leaderboard.
 */
export function MissWren({
  cards,
  dailyApi = "/api/miss-wren/daily",
  dailySoon = false,
}: {
  cards: CardInput[];
  dailyApi?: string | null;
  dailySoon?: boolean;
}) {
  const deck = useMemo(() => normalizeCards(cards), [cards]);
  const known = useMemo(() => new Map(deck.map((c) => [deckKey(c.kind, c.title, c.creator), { year: c.year, genre: c.genre }])), [deck]);
  const [full, setFull] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const nativeFull = useRef(false);
  const { ref: fitRef, fit } = useFit(full);
  const compact = fit.compact;
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [progress, setProgress] = useState<Progress>(EMPTY);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  const [view, setView] = useState<View>("study");
  /** an evening that has been started and not yet finished (the room stays mounted and its clock waits) */
  const [runOpen, setRunOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("timeline");
  const [lesson, setLesson] = useState(false);
  /** bumping the key deals a fresh round; null means no round has started yet */
  const [roundKey, setRoundKey] = useState<number | null>(null);
  const [galleryFocus, setGalleryFocus] = useState<string | undefined>(undefined);

  const [dialog, setDialog] = useState<"guide" | "settings" | "credits" | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  /** how many paintings the player has already been told about; a newer one is announced once the evening is over */
  const [announced, setAnnounced] = useState<number | null>(null);
  // The title card, once per visit
  const [titleOn, setTitleOn] = useState(false);
  useEffect(() => {
    try {
      if (!window.sessionStorage.getItem("mw-title-seen")) setTitleOn(true);
    } catch {
      setTitleOn(true);
    }
  }, []);
  const [ringBell, setRingBell] = useState(false);
  const enterHome = (withSound: boolean) => {
    try {
      window.sessionStorage.setItem("mw-title-seen", "1");
    } catch {
      /* fine */
    }
    setTitleOn(false);
    if (withSound) {
      setSettings((st) => ({ ...st, sound: true }));
      setRingBell(true);
    }
  };
  const [wrenSays, setWrenSays] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const perks = useMemo(() => perksOf(progress), [progress]);
  const sound = useSound(settings.sound);
  // the doorbell rings once sound has been switched on from the title card
  useEffect(() => {
    if (ringBell && settings.sound) {
      sound("bell");
      setRingBell(false);
    }
  }, [ringBell, settings.sound, sound]);
  // Room sounds: now and then, never two at once, only while the game is on screen.
  useEffect(() => {
    if (!settings.sound || !settings.ambience || titleOn) return;
    const pool: Parameters<typeof sound>[0][] = ["spoon", "page", "spoon", "sip"];
    let timer = 0;
    const next = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState === "visible") sound(pool[Math.floor(Math.random() * pool.length)]);
        next();
      }, 35000 + Math.random() * 45000);
    };
    next();
    return () => window.clearTimeout(timer);
  }, [settings.sound, settings.ambience, titleOn, sound]);
  // a fanfare when a new painting is announced
  const announcing = !result && !titleOn && view !== "desk" && announced !== null && progress.paintings > announced ? PAINTINGS[progress.paintings - 1] : null;
  useEffect(() => {
    if (announcing) sound("treasure");
  }, [announcing, sound]);

  /* ---------- saving */
  useEffect(() => {
    let opened = EMPTY.paintings;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { progress?: Partial<Progress>; settings?: Partial<Settings> };
        if (parsed.progress?.v === 1) {
          const pr = migrateProgress(parsed.progress);
          setProgress(pr);
          opened = pr.paintings;
        }
        if (parsed.settings) setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      }
    } catch {
      /* storage unavailable */
    }
    setAnnounced(opened);
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ progress, settings }));
    } catch {
      /* storage unavailable */
    }
  }, [progress, settings, loaded]);

  /* ---------- messages */
  const flash = useCallback((ok: boolean, text: string) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 2600);
  }, []);
  const say = useCallback((text: string) => {
    setWrenSays(text);
    window.setTimeout(() => setWrenSays((t) => (t === text ? null : t)), 4200);
  }, []);
  useEffect(() => {
    setToast(null);
    setWrenSays(null);
  }, [view, mode, roundKey]);

  /* ---------- stage coordinates and dragging */
  const toStage = useCallback(
    (clientX: number, clientY: number) => {
      const r = stageRef.current?.getBoundingClientRect();
      if (!r) return { x: clientX, y: clientY };
      return { x: (clientX - r.left) / fit.scale, y: (clientY - r.top) / fit.scale };
    },
    [fit.scale]
  );
  const { api: drag, ghost } = useDrag(toStage, !compact);

  /* ---------- full screen: the browser's own where it exists, otherwise the game simply covers the window (iPhone) */
  const toggleFull = async () => {
    const next = !full;
    setFull(next);
    try {
      const root = rootRef.current;
      if (next && root?.requestFullscreen && !document.fullscreenElement) {
        await root.requestFullscreen({ navigationUI: "hide" });
        nativeFull.current = true;
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      nativeFull.current = false;
    }
  };
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement && nativeFull.current) {
        nativeFull.current = false;
        setFull(false);
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("mw-full-page", full);
    return () => document.documentElement.classList.remove("mw-full-page");
  }, [full]);

  /* ---------- the timeline's drawer of cards */
  const pool = useMemo(() => {
    if (lesson) return deck;
    const floor = drawerFor(progress.expeditions).fame;
    const f = deck.filter((c) => (!settings.classicsOnly || c.fame >= floor) && (settings.kind === "all" || c.kind === settings.kind));
    if (f.length >= 12) return f;
    const wide = deck.filter((c) => (!settings.classicsOnly || c.fame >= CLASSIC_FAME) && (settings.kind === "all" || c.kind === settings.kind));
    return wide.length >= 12 ? wide : deck;
  }, [deck, settings, lesson, progress.expeditions]);

  /* ---------- ending an expedition */
  const finish = useCallback<Ctx["finish"]>(
    (build) => {
      setRunOpen(false);
      const out = build(progressRef.current);
      progressRef.current = out.pr;
      setProgress(out.pr);
      if (out.result) {
        setResult(out.result);
        sound(out.result.points > 0 ? "chime" : "page");
      }
      if (out.note) {
        const note = out.note;
        window.setTimeout(() => flash(true, note), 60);
      }
    },
    [flash, sound]
  );
  const bank = useCallback<Ctx["bank"]>((build) => {
    const pr = build(progressRef.current);
    progressRef.current = pr;
    setProgress(pr);
  }, []);
  const markSeen = useCallback((id: string) => {
    setProgress((p) => (p.seen.includes(id) ? p : { ...p, seen: [...p.seen, id] }));
  }, []);

  /* ---------- navigation */
  const startMode = useCallback((m: Mode, asLesson = false) => {
    // the first visit to a kind of work that has just opened takes its "new" badge away
    setProgress((p) => (p.seen.includes(`open-${m}`) ? p : { ...p, seen: [...p.seen, `open-${m}`] }));
    setRunOpen(!asLesson);
    setMode(m);
    setLesson(asLesson);
    setResult(null);
    setView("desk");
    setRoundKey((k) => (k ?? 0) + 1);
  }, []);
  const start = (m: Mode) => {
    if (!modeOpen(progress, m)) return setView("pick");
    // The very first visit to the Timeline starts with Miss Wren's lesson.
    if (m === "timeline" && !progress.seen.includes("lesson") && progress.expeditions === 0) startMode("timeline", true);
    else startMode(m);
  };
  const goDesk = () => setView("pick");
  // Leaving an evening half done has a price: the letters cost the Home a little of its good name.
  const abandon = (next: Mode) => {
    if (mode === "letters") setProgress((p) => ({ ...p, standing: Math.max(0, p.standing - 5) }));
    setRunOpen(false);
    start(next);
  };

  /** the Gallery, at the first painting that has pieces waiting */
  const toLoosePieces = () => {
    setGalleryFocus(PAINTINGS.find((p) => (progressRef.current.loose[p.id]?.length ?? 0) > 0)?.id);
    setView("gallery");
  };

  const ctx: Ctx = {
    compact,
    active: view === "desk" && !result && !dialog,
    progress,
    perks,
    settings,
    flash,
    say,
    wrenSays,
    drag,
    finish,
    bank,
    markSeen,
    sound,
  };

  const looseTotal = PAINTINGS.reduce((n, p) => n + (progress.loose[p.id]?.length ?? 0), 0);

  const nav = (
    <nav className="mw-nav" aria-label="Main menu">
      <button type="button" className="mw-nav-btn" aria-current={view === "study" ? "page" : undefined} onClick={() => setView("study")}>
        <Icon name="home" />
        STUDY
      </button>
      <button type="button" className="mw-nav-btn" aria-current={view === "desk" || view === "pick" ? "page" : undefined} onClick={goDesk}>
        <Icon name="desk" />
        DESK
      </button>
      <button type="button" className="mw-nav-btn" aria-current={view === "gallery" ? "page" : undefined} onClick={() => setView("gallery")}>
        <Icon name="gallery" />
        GALLERY
        {looseTotal > 0 && <span className="mw-dot" aria-label={`${looseTotal} loose pieces`} />}
      </button>
      <span className="mw-nav-sep" />
      <button type="button" className="mw-icon-btn" aria-label={full ? "Leave full screen" : "Full screen"} aria-pressed={full} onClick={() => void toggleFull()}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
        </svg>
      </button>
      <button
        type="button"
        className="mw-icon-btn"
        aria-label={settings.sound ? "Turn sound off" : "Turn sound on"}
        aria-pressed={settings.sound}
        onClick={() => setSettings({ ...settings, sound: !settings.sound })}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" fillOpacity=".15" />
          {settings.sound ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" />}
        </svg>
      </button>
      <button type="button" className="mw-icon-btn" aria-label="Guide" onClick={() => setDialog("guide")}>
        <Icon name="guide" />
      </button>
      <button type="button" className="mw-icon-btn" aria-label="Settings" onClick={() => setDialog("settings")}>
        <Icon name="gear" />
      </button>
    </nav>
  );

  const room =
    roundKey === null ? null : mode === "timeline" ? (
      <Timeline
        key={`tl-${roundKey}`}
        ctx={ctx}
        pool={pool}
        lesson={lesson}
        onLessonEnd={(next) => (next === "play" ? startMode("timeline") : setView("study"))}
      />
    ) : mode === "daily" ? (
      <Daily key={`daily-${roundKey}`} ctx={ctx} deck={deck} api={dailyApi} />
    ) : mode === "archive" ? (
      <Archive
        key={`arc-${roundKey}`}
        ctx={ctx}
        deck={deck}
        onNext={() => startMode("archive")}
        onGallery={toLoosePieces}
        onStudy={() => setView("study")}
      />
    ) : (
      <Letters key={`let-${roundKey}`} ctx={ctx} />
    );

  const content = (
    <>
      {view === "study" && (
        <Study
          compact={compact}
          progress={progress}
          dailySoon={dailySoon}
          deck={deck}
          sound={sound}
          failedImages={failedImages}
          onDesk={goDesk}
          onCredits={() => setDialog("credits")}
          onHang={(slot, id) =>
            setProgress((p) => {
              const hung = [...(p.hung ?? [])];
              while (hung.length < WALL_SLOTS.length) hung.push("");
              for (let i = 0; i < hung.length; i++) if (hung[i] === id) hung[i] = "";
              hung[slot] = id;
              return { ...p, hung };
            })
          }
        />
      )}
      {view === "pick" && (
        <DeskChooser progress={progress} open={runOpen && roundKey !== null ? mode : null} onPick={start} onContinue={() => setView("desk")} onAbandon={abandon} dailySoon={dailySoon} />
      )}
      {/* The room stays mounted while you look at the Study or the Gallery, so a round is not lost; its clock waits. */}
      <div className="mw-room-wrap" hidden={view !== "desk"}>
        {room}
      </div>
      {view === "gallery" && (
        <Gallery
          key={galleryFocus ?? "gallery"}
          compact={compact}
          progress={progress}
          perks={perks}
          setProgress={setProgress}
          flash={flash}
          sound={sound}
          toStage={toStage}
          failedImages={failedImages}
          onImageFail={(id) => setFailedImages((f) => ({ ...f, [id]: true }))}
          initial={galleryFocus}
        />
      )}
      {toast && (
        <div className={`mw-toast ${toast.ok ? "is-ok" : "is-err"}`} role="status">
          {toast.text}
        </div>
      )}
      {result && (
        <ResultCard
          result={result}
          compact={compact}
          onAgain={() => startMode(mode)}
          onGallery={() => {
            setResult(null);
            toLoosePieces();
          }}
          onStudy={() => {
            setResult(null);
            setView("study");
          }}
        />
      )}
      {titleOn && <TitleScreen onEnter={enterHome} logo={null} />}
      {announcing && (
        <PaintingAnnounce
          painting={announcing}
          failed={!!failedImages[announcing.id]}
          onClose={() => setAnnounced(progress.paintings)}
          onLook={() => {
            setAnnounced(progress.paintings);
            setGalleryFocus(announcing.id);
            setView("gallery");
          }}
        />
      )}
      {dialog && (
        <Dialog
          kind={dialog}
          settings={settings}
          setSettings={setSettings}
          expeditions={progress.expeditions}
          onClose={() => setDialog(null)}
          onCredits={() => setDialog("credits")}
          onLesson={() => startMode("timeline", true)}
          onReset={() => {
            setProgress(EMPTY);
            setAnnounced(EMPTY.paintings);
            progressRef.current = EMPTY;
            setRoundKey(null);
            setView("study");
            flash(true, "The archive has been swept clean.");
          }}
        />
      )}
    </>
  );

  return (
    <DeckContext.Provider value={known}>
      <div ref={rootRef} className={`mw-root ${compact ? "mw-compact" : ""} ${full ? "is-full" : ""} ${baskerville.variable} ${cormorant.variable} ${fell.variable} ${mono.variable} ${caveat.variable}`}>
        <style>{STYLES}</style>
        <div className="mw-fit" ref={fitRef} style={compact || full ? undefined : { height: STAGE_H * fit.scale }}>
          {compact ? (
            <div className="mw-c">
              {content}
              {nav}
            </div>
          ) : (
            <div className="mw-stage" ref={stageRef} style={{ transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})` }}>
              {content}
              {nav}
              {ghost && (
                <div className="mw-ghost" style={{ left: ghost.x + 12, top: ghost.y + 12 }}>
                  {ghost.label}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DeckContext.Provider>
  );
}

/** Old names, so existing imports keep working. */
export const TimeTraveller = MissWren;
export const Archivist = MissWren;

export default MissWren;
