/**
 * The voice that reads the verses.
 *
 * 1. A recorded voice, if there is one: every text has its own file, `/long-spring/voice/<voiceId(text)>.mp3`
 *    (the list of texts and their file names is in voice-lines.md). A real reader can record them one by one;
 *    a line without its file falls back to the browser's voice.
 * 2. Otherwise the best voice the browser has: the "natural" (neural) British and Irish women's voices first
 *    (Edge: Libby, Sonia, Maisie, Emily; Chrome: Google UK English Female; Safari: the premium and enhanced ones),
 *    read slowly, line by line, with a breath between the lines.
 */

/** the file name of a recorded line: a short hash of its words (punctuation and case do not count) */
export function voiceId(text: string): string {
  const norm = text.toLowerCase().replace(/[^a-z0-9áéíóú]+/g, " ").trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < norm.length; i++) {
    h ^= norm.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `v-${h.toString(16).padStart(8, "0")}`;
}

const VOICE_DIR = "/long-spring/voice/";
/** files known to be missing, so a missing one is asked for only once */
const missing = new Set<string>();

/** the browser's best voice for a quiet woman's reading, by a score: natural first, then British or Irish, then a woman's name */
export function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const en = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (!en.length) return null;
  const women = ["Libby", "Sonia", "Maisie", "Emily", "Hollie", "Bella", "Abbi", "Olivia", "Ava", "Jenny", "Aria", "Moira", "Fiona", "Serena", "Kate", "Tessa", "Martha", "Stephanie", "Karen", "Samantha", "Hazel", "Susan", "Female"];
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    if (/natural|neural|online|premium|enhanced/i.test(v.name)) s += 100;
    if (/en[-_](GB|IE)/i.test(v.lang)) s += 30;
    else if (/en[-_](AU|NZ|ZA)/i.test(v.lang)) s += 10;
    const w = women.findIndex((n) => v.name.includes(n));
    if (w >= 0) s += 40 - w * 0.5;
    if (/google uk english female/i.test(v.name)) s += 60;
    if (/male\b/i.test(v.name) && !/female/i.test(v.name)) s -= 80;
    if (!v.localService) s += 5;
    return s;
  };
  return [...en].sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** the browser's voice: line by line, slowly, a breath between lines */
function speakTts(text: string, onEnd?: () => void): () => void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return () => {};
  }
  const sy = window.speechSynthesis;
  sy.cancel();
  const v = pickVoice();
  const natural = !!v && /natural|neural|online|premium|enhanced/i.test(v.name);
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  let done = false;
  let timer = 0;
  const finish = () => {
    if (!done) {
      done = true;
      onEnd?.();
    }
  };
  const say = (k: number) => {
    if (done) return;
    if (k >= lines.length) return finish();
    const u = new SpeechSynthesisUtterance(lines[k]);
    // the natural voices sound right a little slower; the old robotic ones a little lower and slower still
    u.rate = natural ? 0.86 : 0.8;
    u.pitch = natural ? 1 : 0.96;
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else u.lang = "en-GB";
    u.onend = () => {
      timer = window.setTimeout(() => say(k + 1), /[.;:!?]$/.test(lines[k]) ? 520 : 260);
    };
    u.onerror = () => finish();
    sy.speak(u);
  };
  say(0);
  return () => {
    done = true;
    clearTimeout(timer);
    sy.cancel();
  };
}

/** read a text aloud: the recorded file if it exists, else the browser's voice; returns a function that stops it */
export function speak(text: string, onEnd?: () => void): () => void {
  if (typeof window === "undefined") {
    onEnd?.();
    return () => {};
  }
  const id = voiceId(text);
  if (missing.has(id)) return speakTts(text, onEnd);
  let stopped = false;
  let stopTts: (() => void) | null = null;
  const a = new Audio(`${VOICE_DIR}${id}.mp3`);
  a.preload = "auto";
  a.onended = () => {
    if (!stopped) onEnd?.();
  };
  a.onerror = () => {
    missing.add(id);
    if (!stopped && !stopTts) stopTts = speakTts(text, onEnd);
  };
  a.play().catch((e: unknown) => {
    // not there, or the browser would not play it: the browser's voice reads it
    if (stopped || stopTts) return;
    if (!(e instanceof DOMException && e.name === "NotAllowedError")) missing.add(id);
    stopTts = speakTts(text, onEnd);
  });
  return () => {
    stopped = true;
    a.pause();
    stopTts?.();
  };
}
