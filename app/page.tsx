import type { Metadata } from "next";
import Link from "next/link";
import { profile } from "@/content/profile";
import { FolkPerch } from "@/components/folk/FolkPerch";

export const metadata: Metadata = { title: "Quest Log – Marcel Šedo" };

/*
 * Zig-zag layout: the cards are signposts that alternate sides,
 * so the middle stays clear for the tall pixel-art forest behind them.
 *
 * The forest folk: when a card covers one of them (phone, tablet…), it sits on the card's top edge (FolkPerch).
 * A figure always sits OUTSIDE the card's link, never inside it (an interactive element inside another is an error).
 */

// A card = the RPG window from globals.css (.quest-card: orange pixel frame,
// hover / active / focus states, respects prefers-reduced-motion).
const cardBase = "quest-card flex w-full flex-col p-7 no-underline";

const h2 = "m-0 mb-3 font-pixel text-base leading-relaxed tracking-wide text-amber contrast-more:text-white";
// The small label above the heading. It comes AFTER the heading in the code and is moved up with
// `order-first`, so the card's name still starts with its heading (WCAG 2.5.3: what you see is what a voice command finds).
const kicker = "order-first m-0 mb-2 font-pixel text-[10px] tracking-widest text-teal contrast-more:text-white";
const textMuted = "m-0 text-sm leading-relaxed text-slate-300 contrast-more:text-slate-100";
// the call to action looks like a button, but it is only text inside the link (aria-hidden).
const cta = "quest-cta mt-6 self-start px-3 py-2 font-pixel text-[11px] !text-[#0b1226]";

// The card's wrapper: its width and side (zig-zag), and room for a figure
const left = "perch-host perch-roomy w-full md:w-5/12 self-start";
const right = "perch-host perch-roomy w-full md:w-5/12 self-end";

// The two buttons in the opening screen: real links, big enough to tap (at least 44 px)
const heroPrimary =
  "inline-flex min-h-11 items-center bg-amber px-5 py-3 font-pixel text-[11px] leading-relaxed text-[#0b1226] no-underline hover:bg-amber-hover focus-visible:outline focus-visible:outline-4 focus-visible:outline-white";
const heroSecondary =
  "inline-flex min-h-11 items-center border-2 border-amber px-5 py-3 font-pixel text-[11px] leading-relaxed text-amber no-underline hover:border-amber-hover hover:text-amber-hover focus-visible:outline focus-visible:outline-4 focus-visible:outline-white contrast-more:text-white";

export default function QuestLog() {
  return (
    // a <div>, not <main>: <main id="main"> is already in the layout, and a page has only one
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-16 sm:px-8 sm:py-24">
      {/* The header: full width but compact (the character's opening screen) */}
      <div className="perch-host mb-24">
        <FolkPerch id="elf" side="left" />
        <header className="hero-frame flex flex-col items-center p-8 text-center">
          <h1 className="m-0 text-4xl font-bold text-white md:text-5xl">{profile.name}</h1>
          <p className="mt-3 font-pixel text-sm leading-relaxed text-amber">{profile.className}</p>
          <p className="hero-line mt-6 max-w-2xl text-balance text-white">
            I build interfaces people can find their way through, and I&apos;d like to build them for Britain.
          </p>
          <p className="mt-5 max-w-2xl leading-relaxed text-slate-300 contrast-more:text-slate-100">
            I run ID‑SK, Slovakia&apos;s GOV.UK-style design system, from design to code to accessibility. Before that I
            designed game levels, so I know where people get lost.
          </p>
          <p className="mt-3 max-w-2xl leading-relaxed text-slate-300 contrast-more:text-slate-100">
            Britain is where I holiday and where my games are set. Open to UK roles, remote or relocating.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/portfolio" className={heroPrimary}>
              See my work
            </Link>
            <a href="/Marcel-Sedo-CV.pdf" className={heroSecondary}>
              Download CV (PDF)
            </a>
          </div>
        </header>
      </div>

      {/* Signposts: zig-zag with flex and self-start / self-end */}
      <nav aria-label="Where to go" className="flex w-full flex-col gap-24 md:gap-32">
        {/* Left: experience */}
        <div className={left}>
          <FolkPerch id="knight" side="right" />
          <Link href="/experience" className={cardBase}>
            <h2 id="nav-exp" className={h2}>EXPERIENCE</h2>
            <p className={kicker}>THE MAIN QUEST</p>
            <p className={textMuted}>
              From databases and film festivals to game levels, a non-profit&apos;s websites built solo, and now ID‑SK:
              the national design system, aligned with GOV.UK, and the React library behind it.
            </p>
            <span className={cta} aria-hidden="true">
              Open the quest log →
            </span>
          </Link>
        </div>

        {/* Right: the games (there is no fifth figure in the forest, so this card has none) */}
        <div className={right}>
          <Link href="/portfolio" className={cardBase}>
            <h2 id="nav-games" className={h2}>GAMES & PORTFOLIO</h2>
            <p className={kicker}>PLAY RIGHT NOW</p>
            <p className={textMuted}>
              Restore lost masterpieces with Miss Wren, ride through The Long Spring, solve Emma&apos;s rainy day at
              Hartfield. Designed, written, drawn and coded by me, and every one works with a keyboard.
            </p>
            <span className={cta} aria-hidden="true">
              Play →
            </span>
          </Link>
        </div>

        {/* Left: about */}
        <div className={left}>
          <FolkPerch id="fairy" side="right" />
          <Link href="/about" className={cardBase}>
            <h2 id="nav-about" className={h2}>ABOUT</h2>
            <p className={kicker}>CHARACTER SHEET</p>
            <p className={textMuted}>
              Philosopher, former level designer, incurable Britophile. Stats, backstory and inventory, plus a love
              letter to Britain and a quiz.
            </p>
            <span className={cta} aria-hidden="true">
              Meet the character →
            </span>
          </Link>
        </div>

        {/* Right: notes */}
        <div className={right}>
          <FolkPerch id="traveller" side="left" />
          <Link href="/notes" className={cardBase}>
            <h2 id="nav-notes" className={h2}>NOTES</h2>
            <p className={kicker}>FROM THE TRAVELLER&apos;S BAG</p>
            <p className={textMuted}>
              Letters about Britain, film reviews and reading notes on British literature, from Shakespeare to
              Ishiguro.
            </p>
            <span className={cta} aria-hidden="true">
              Read the notes →
            </span>
          </Link>
        </div>

        {/* Left: contact */}
        <div className={left}>
          <FolkPerch id="wisp" side="right" />
          <Link href="/contact" className={cardBase}>
            <h2 id="nav-contact" className={h2}>CONTACT</h2>
            <p className={kicker}>OPEN TO UK ROLES & REMOTE</p>
            <p className={textMuted}>
              Looking for a design engineer, building a design system, or stuck on accessibility? Remote from
              Bratislava today, happy to relocate (I&apos;d need visa sponsorship). Send a raven.
            </p>
            <span className={cta} aria-hidden="true">
              Send a raven →
            </span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
