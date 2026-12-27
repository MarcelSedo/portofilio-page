/**
 * Pictures that are painted once and kept live in the memory of the graphics card. When its driver restarts (sleep, an update,
 * a second screen, a tired laptop), the browser wipes them all without a word: the land goes blank and only what is drawn
 * afresh in every picture is left. Every store of kept pictures signs up here with `keep`, and is emptied when that happens.
 */
const stores = new Set<() => void>();
export function keep(clear: () => void) {
  stores.add(clear);
  return () => void stores.delete(clear);
}
export function forgetPictures() {
  for (const f of stores) f();
}

/** one pixel painted long ago: if it is gone, everything is gone */
let witness: HTMLCanvasElement | null = null;
function paintWitness() {
  witness = document.createElement("canvas");
  // big enough to be kept where the others are
  witness.width = witness.height = 300;
  const g = witness.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 300, 300);
}
let eye: CanvasRenderingContext2D | null = null;
export function picturesLost(): boolean {
  if (!witness) {
    paintWitness();
    return false;
  }
  if (!eye) {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    eye = c.getContext("2d", { willReadFrequently: true })!;
  }
  eye.clearRect(0, 0, 1, 1);
  eye.drawImage(witness, 150, 150, 1, 1, 0, 0, 1, 1);
  if (eye.getImageData(0, 0, 1, 1).data[3] > 200) return false;
  paintWitness();
  return true;
}

const backs = new Set<() => void>();
let due = -1e9;
function wiped() {
  // several signs of the same loss come together: paint once
  const now = performance.now();
  if (now - due < 400) return;
  due = now;
  paintWitness();
  forgetPictures();
  for (const f of [...backs]) f();
}
const look = () => {
  if (!document.hidden && picturesLost()) wiped();
};
const wake = () => void setTimeout(look, 60);
let timer: ReturnType<typeof setInterval> | undefined;

/** tell `back` when the pictures have been wiped and can be painted again. Looks after the page wakes, and every second or so */
export function watchPictures(canvas: HTMLCanvasElement | null, back: () => void) {
  if (!backs.size) {
    picturesLost();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    timer = setInterval(look, 1200);
  }
  backs.add(back);
  canvas?.addEventListener("contextrestored", wiped);
  return () => {
    backs.delete(back);
    canvas?.removeEventListener("contextrestored", wiped);
    if (backs.size) return;
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("focus", wake);
    clearInterval(timer);
  };
}
