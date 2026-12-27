/**
 * The new chapter scenes, second half (7–11 and the four ends of 12), and the one entry point the game calls:
 * drawNewScene(). Each scene is drawn into its own canvas, faded out at its edges, and laid on the land.
 */
import { keep } from "./care";
import type { Spr } from "./sprites";
import type { SceneArt } from "./scenes";
import type { EndingId } from "./story";
import {
  BLOSSOM, E, HALL, NH, NW, OL, P, TAU, VOICE, aine, handInHand, bareTree, bush, doe, dog, glow, goat, hands, hare, iris, lit, man, r, ribbon, seed, sheep, sorted, spr, tufts, vignette, woman,
  type G, type Item,
} from "./scenes-v48";

/* ======================= 7 · Too many teeth: the feast, and the shadows tell what they are ======================= */
const TEETH = (() => {
  const CX = 360;
  const CY = 196;
  const lords: [number, number, string][] = [[220, 150, "#2a4a3a"], [300, 148, "#3a2a5a"], [380, 148, "#5a1e24"], [460, 150, "#2a3a5a"], [220, 262, "#4a3a1e"], [300, 264, "#2a4a3a"], [380, 264, "#3a2a5a"], [460, 262, "#5a1e24"]];
  function teeth(g: G, x: number, y: number, w: number, h: number, n: number) {
    g.fillStyle = "#1a0606";
    g.beginPath();
    g.moveTo(x - w, y);
    g.quadraticCurveTo(x, y + h * 2, x + w, y);
    g.quadraticCurveTo(x, y + h * 0.4, x - w, y);
    g.fill();
    g.fillStyle = "#f4eedc";
    for (let i = 0; i < n; i++) {
      const tx = x - w + (i + 0.5) * ((2 * w) / n);
      g.beginPath();
      g.moveTo(tx - w / n, y + h * 0.3);
      g.lineTo(tx, y + h * 1.2);
      g.lineTo(tx + w / n, y + h * 0.3);
      g.fill();
    }
  }
  function lord(g: G, x: number, y: number, c: string, front: boolean, t: number, i: number, big: boolean) {
    const bob = Math.max(0, Math.sin(t * 3 + i * 1.7)) * 2.5;
    g.save();
    g.translate(x, y);
    const k = big ? 2.1 : 1.75;
    g.scale(k, k);
    P(g, "M-11 0 C-11 -10 -8 -18 0 -19 C8 -18 11 -10 11 0 Z", c, OL, 1);
    P(g, "M-9 -14 C-4 -17 4 -17 9 -14", null, "rgba(255,200,120,0.35)", 1.4);
    if (front) {
      E(g, 0, -20, 5.4, 5, "#3a2a1e");
      g.strokeStyle = OL;
      g.lineWidth = 0.8;
      g.beginPath();
      g.ellipse(0, -20, 5.4, 5, 0, 0, TAU);
      g.stroke();
    } else {
      g.translate(0, bob * 0.4);
      E(g, 0, -21, 5, 5.4, "#d8c4a8");
      g.strokeStyle = OL;
      g.lineWidth = 0.8;
      g.beginPath();
      g.ellipse(0, -21, 5, 5.4, 0, 0, TAU);
      g.stroke();
      P(g, "M-5 -24 C-4 -28 4 -28 5 -24 C3 -25 -3 -25 -5 -24 Z", "#2a1a12");
      E(g, -2, -23, 0.8, 0.6, "#1a0606");
      E(g, 2, -23, 0.8, 0.6, "#1a0606");
      teeth(g, 0, -20, 4.2, 1.6, 7);
      if (big) P(g, "M-5 -26 L-5 -30 L-2.5 -28 L0 -31 L2.5 -28 L5 -30 L5 -26 Z", "#d8a830", OL, 0.7);
    }
    const arms = front ? "M-9 -10 L-6 -2 M9 -10 L6 -2" : "M-9 -10 L-6 3 L-3 5 M9 -10 L6 3 L3 5";
    P(g, arms, null, OL, 2.8);
    P(g, arms, null, c, 1.6);
    g.restore();
  }
  function shadowOf(g: G, x: number, y: number, t: number, i: number, big: boolean) {
    const dx = x - CX;
    const dy = y - CY;
    const L = (big ? 132 : 96) + Math.sin(t * 7 + i) * 5;
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(dy, dx));
    const sg = g.createLinearGradient(0, 0, L + 30, 0);
    sg.addColorStop(0, "rgba(6,3,3,0.55)");
    sg.addColorStop(1, "rgba(6,3,3,0.2)");
    g.fillStyle = sg;
    g.beginPath();
    g.moveTo(0, -9);
    g.lineTo(L - 18, -13);
    g.quadraticCurveTo(L + 4, -22, L + 30, -12);
    g.lineTo(L + 8, -2);
    g.lineTo(L + 32, 6);
    g.quadraticCurveTo(L + 6, 20, L - 18, 13);
    g.lineTo(0, 9);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(230,210,190,0.28)";
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const tx = L + 10 + k * 4.4;
        const yy = s < 0 ? -6.5 + k * 0.9 : 3.2 - k * 0.6;
        g.beginPath();
        g.moveTo(tx - 1.6, yy);
        g.lineTo(tx, yy + s * -3.4);
        g.lineTo(tx + 1.6, yy);
        g.fill();
      }
    g.restore();
  }
  return {
    ground(g: G) {
      g.fillStyle = "#231b18";
      g.fillRect(0, 0, NW, NH);
      g.strokeStyle = "rgba(0,0,0,0.35)";
      g.lineWidth = 1;
      for (let y = 10; y < NH; y += 26) for (let x = ((y / 26) % 2) * 20; x < NW; x += 40) g.strokeRect(x, y, 40, 26);
    },
    live(g: G, t: number) {
      const fl = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.7);
      lit(g, () => {
        g.save();
        g.translate(CX, CY);
        g.scale(1, 0.62);
        glow(g, 0, 0, 330, "255,150,70", 0.34 * fl);
        g.restore();
      });
      lords.forEach(([x, y], i) => shadowOf(g, x, y, t, i, false));
      shadowOf(g, 600, 205, t, 9, true);
      lords.slice(0, 4).forEach(([x, y, c], i) => lord(g, x, y, c, false, t, i, false));
      lord(g, 604, 214, "#4a1018", false, t, 5, true);
      E(g, 362, 236, 230, 12, "rgba(0,0,0,0.45)");
      P(g, "M150 176 L574 176 L574 236 L150 236 Z", "#6a4226", OL, 1.4);
      P(g, "M154 178 L570 178 L570 226 L154 226 Z", "#e0d6c2", OL, 1);
      P(g, "M154 226 L570 226 L570 236 L154 236 Z", "#4a2e1a", OL, 1);
      seed(12);
      for (let i = 0; i < 14; i++) E(g, 170 + r() * 390, 186 + r() * 36, 4 + r() * 7, 2 + r() * 3, "rgba(140,20,26,0.55)", r());
      for (const x of [196, 276, 356, 436, 516]) {
        E(g, x, 202, 22, 11, "#8a5a30");
        g.strokeStyle = OL;
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(x, 202, 22, 11, 0, 0, TAU);
        g.stroke();
        P(g, `M${x - 15} 200 C${x - 12} 192 ${x} 193 ${x + 4} 196 C${x + 12} 194 ${x + 15} 201 ${x + 10} 206 C${x + 2} 210 ${x - 10} 209 ${x - 15} 200 Z`, "#8a1a22", OL, 0.9);
        P(g, `M${x - 11} 199 q6 -3 11 1 q5 -2 8 1 M${x - 8} 204 q6 -2 12 0`, null, "#e8b0a8", 0.9);
        P(g, `M${x + 8} 196 l12 -6`, null, OL, 2.6);
        P(g, `M${x + 8} 196 l12 -6`, null, "#f4eedc", 1.4);
      }
      // the bread, untouched
      for (const [x, y] of [[236, 214], [316, 190], [396, 214], [476, 190], [556, 206]]) {
        E(g, x, y, 9, 5.5, "#d8a050");
        g.strokeStyle = OL;
        g.lineWidth = 0.8;
        g.beginPath();
        g.ellipse(x, y, 9, 5.5, 0, 0, TAU);
        g.stroke();
        P(g, `M${x - 4} ${y - 2} l3 4 M${x} ${y - 3} l3 4 M${x + 4} ${y - 2} l2 3`, null, "#a06828", 0.8);
      }
      E(g, CX, CY + 2, 6, 2.4, "#8a7a5a");
      P(g, `M${CX - 3} ${CY} L${CX - 3} ${CY - 16} L${CX + 3} ${CY - 16} L${CX + 3} ${CY} Z`, "#f0e8d0", OL, 0.8);
      const h = 10 + 4 * Math.sin(t * 11);
      g.beginPath();
      g.moveTo(CX - 3, CY - 16);
      g.quadraticCurveTo(CX, CY - 16 - h, CX + 1 + Math.sin(t * 7), CY - 18 - h);
      g.quadraticCurveTo(CX + 3, CY - 18, CX + 3, CY - 16);
      g.closePath();
      g.fillStyle = "#ffd060";
      g.fill();
      lit(g, () => glow(g, CX, CY - 20, 50, "255,190,90", 0.6 * fl));
      for (let i = 0; i < 10; i++) E(g, 196 + 80 * (i % 5) + Math.sin(t * 9 + i) * 10, 190 + Math.cos(t * 8 + i * 2) * 6, 0.9, 0.9, "#0a0a0a");
      lords.slice(4).forEach(([x, y, c], i) => lord(g, x, y, c, true, t, i + 4, false));
      for (const [x, y, c] of [[180, 352, "#6a5a48"], [214, 358, "#5a4a3a"], [520, 350, "#5a5a4a"], [556, 356, "#6a4a3a"], [588, 352, "#4a4a3a"]] as [number, number, string][]) {
        g.save();
        g.translate(x, y);
        g.scale(1.3, 1.3);
        E(g, 0, 1, 7, 2, "rgba(0,0,0,0.3)");
        P(g, "M-6 0 C-6 -10 -4 -20 0 -21 C4 -20 6 -10 6 0 Z", c, OL, 0.9);
        E(g, 0, -24, 3.6, 4, "#c8b090");
        g.strokeStyle = OL;
        g.lineWidth = 0.7;
        g.beginPath();
        g.ellipse(0, -24, 3.6, 4, 0, 0, TAU);
        g.stroke();
        E(g, -1.2, -24, 0.6, 0.6, OL);
        E(g, 1.2, -24, 0.6, 0.6, OL);
        E(g, 0, -21.8, 0.9, 1.2, "#1a0606");
        g.restore();
      }
      aine(g, 382, 366, { t, side: -1, up: false });
      woman(g, 360, 362, {
        hair: "#6a2a14",
        hold: (q) => {
          E(q, 0, -15, 5, 3.2, "#d8a050");
          q.strokeStyle = OL;
          q.lineWidth = 0.7;
          q.beginPath();
          q.ellipse(0, -15, 5, 3.2, 0, 0, TAU);
          q.stroke();
        },
      });
      vignette(g, "6,2,2", 0.88);
    },
  };
})();

/* ======================= 8 · Inside out: the red night, the black sun, the crooked houses ======================= */
const INSIDE = (() => {
  const houses: [number, number, number, number, number][] = [[120, 200, -0.16, 0.35, 1.25], [270, 150, 0.1, -0.3, 1.1], [460, 148, -0.08, 0.4, 1.35], [610, 214, 0.16, -0.25, 1.15], [110, 372, 0.12, 0.3, 1.05], [620, 384, -0.12, -0.3, 1.2]];
  let tinted: HTMLCanvasElement | null = null;
  let tintedFrom: Spr | null = null;
  function tint(s: Spr) {
    const c = document.createElement("canvas");
    c.width = s.c.width;
    c.height = s.c.height;
    const x = c.getContext("2d")!;
    x.drawImage(s.c, 0, 0);
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = "rgba(90,16,12,0.66)";
    x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function figure(g: G, x: number, y: number) {
    g.save();
    g.translate(x, y);
    g.scale(0.8, 0.8);
    P(g, "M-6 0 C-6 -12 -4 -24 0 -25 C4 -24 6 -12 6 0 Z", "#0a0606");
    E(g, -2, -20, 1.1, 0.8, "#f4f0d0");
    E(g, 2, -20, 1.1, 0.8, "#f4f0d0");
    g.fillStyle = "#f4eedc";
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(-3 + i, -16);
      g.lineTo(-2.5 + i, -14.8);
      g.lineTo(-2 + i, -16);
      g.fill();
    }
    g.restore();
  }
  function crooked(g: G, s: Spr, x: number, y: number, rot: number, sh: number, sy: number, t: number, i: number) {
    g.save();
    g.translate(x, y);
    g.rotate(rot + Math.sin(t * 0.6 + i) * 0.01);
    g.transform(1, 0, sh, 1, 0, 0);
    const k = 0.82;
    E(g, 6, 0, 66 * k, 10, "rgba(0,0,0,0.4)");
    g.drawImage(tinted!, -s.ax * k * 1, -s.ay * k * sy, s.w * k, s.h * k * sy);
    const spire = `M${-30 * k} ${-96 * k * sy} C${-40 * k} ${-130 * k * sy} ${-10 * k} ${-140 * k * sy} ${-24 * k} ${-176 * k * sy} L${-16 * k} ${-178 * k * sy} C0 ${-140 * k * sy} ${-22 * k} ${-128 * k * sy} ${-14 * k} ${-96 * k * sy} Z`;
    P(g, spire, "#3a1c16", OL, 1.2);
    P(g, `M${-34 * k} ${-170 * k * sy} L${-20 * k} ${-196 * k * sy} L${-8 * k} ${-172 * k * sy} Z`, "#2a1210", OL, 1.2);
    E(g, -22 * k, -150 * k * sy, 2.2, 3, "#ffd060");
    lit(g, () => {
      for (const [wx, wy] of [[-38, -38], [30, -38]]) glow(g, wx * k, wy * k * sy, 10, "255,200,80", 0.5);
    });
    g.restore();
    lit(g, () => glow(g, x + 8, y - 18, 16, "255,190,80", 0.3));
    figure(g, x + 8 + rot * 20, y - 3);
  }
  return {
    ground(g: G) {
      g.fillStyle = "#3a1612";
      g.fillRect(0, 0, NW, NH);
      for (let y = 4; y < NH; y += 9) {
        g.strokeStyle = `rgba(${120 + Math.round(60 * Math.sin(y * 0.05))},30,20,0.35)`;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= NW; x += 40) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 2);
        g.stroke();
      }
      lit(g, () => glow(g, 360, 240, 300, "200,60,30", 0.22));
      E(g, 360, 262, 108, 40, "#2a0e0c");
      P(g, "M252 262 C262 226 458 226 468 262 C458 300 262 300 252 262 Z", "#120606", OL, 1.6);
    },
    live(g: G, t: number, a: SceneArt) {
      const s = a.cott[0];
      if (s && (!tinted || tintedFrom !== s)) {
        tinted = tint(s);
        tintedFrom = s;
      }
      g.save();
      g.beginPath();
      g.ellipse(360, 262, 104, 36, 0, 0, TAU);
      g.clip();
      for (let y = 230; y < 300; y += 6) {
        g.strokeStyle = "rgba(170,40,26,0.35)";
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(250, y + Math.sin(t + y) * 1.5);
        g.lineTo(470, y + Math.sin(t * 1.3 + y) * 1.5);
        g.stroke();
      }
      // the black sun, seen in the water
      E(g, 372, 258, 22, 12, "#000000");
      for (let k = 0; k < 14; k++) {
        const an = (k / 14) * TAU + t * 0.2;
        E(g, 372 + Math.cos(an) * 28, 258 + Math.sin(an) * 15, 2.6, 1.8, k % 2 ? "#ff9a2a" : "#ffd060");
      }
      g.strokeStyle = "#ff7a2a";
      g.lineWidth = 1.4;
      g.beginPath();
      g.ellipse(372, 258, 24, 13.5, 0, 0, TAU);
      g.stroke();
      g.restore();
      const it: Item[] = [];
      if (s && tinted) houses.forEach(([x, y, rot, sh, sy], i) => it.push([y, () => crooked(g, s, x, y, rot, sh, sy, t, i)]));
      for (const [x, y] of [[250, 330], [470, 340], [370, 120], [30, 120], [700, 110]]) it.push([y, () => bareTree(g, x, y)]);
      it.push([380, () => {
        woman(g, 352, 378, { hair: "#6a2a14", back: true });
        aine(g, 374, 382, { back: true, t, side: -1 });
        handInHand(g, 352, 378, 374, 382, 1);
      }]);
      sorted(it);
      seed(70);
      for (let i = 0; i < 70; i++) {
        const x = (r() * NW + t * 8) % NW;
        const y = (r() * NH + t * (14 + r() * 10)) % NH;
        E(g, x, y, 1.1, 1.1, r() < 0.5 ? "rgba(255,150,60,0.8)" : "rgba(40,30,30,0.8)");
      }
      for (const [x, y] of [[200, 60], [230, 48], [480, 70], [520, 52], [560, 80]]) P(g, `M${x} ${y} q5 -4 10 0 q5 -4 10 0`, null, "#0a0404", 1.6);
      vignette(g, "10,2,2", 0.88);
    },
  };
})();

/* ======================= 9 · His eyes: the wall, the sheep, the children, and his eyes over all ======================= */
const EYES = (() => {
  return {
    ground(g: G) {
      g.fillStyle = "#3a4a3a";
      g.fillRect(0, 0, NW, NH);
      tufts(g, 170, 3, "#2e3e30", "#2e3e30");
      g.fillStyle = "rgba(10,12,20,0.55)";
      g.fillRect(0, 0, NW, NH);
    },
    live(g: G, t: number) {
      const blink = Math.max(0, Math.sin(t * 0.7) - 0.92) * 12;
      const open = Math.max(0.05, 1 - blink);
      const look = Math.sin(t * 0.35) * 10 + 12;
      for (const ex of [248, 472]) {
        const ey = 110;
        lit(g, () => glow(g, ex, ey, 120, "255,180,40", 0.18 * open));
        P(g, `M${ex - 96} ${ey - 4} Q${ex} ${ey - 66} ${ex + 96} ${ey - 10}`, null, "rgba(6,8,10,0.7)", 8);
        g.save();
        g.beginPath();
        g.moveTo(ex - 86, ey);
        g.quadraticCurveTo(ex, ey - 50 * open, ex + 86, ey);
        g.quadraticCurveTo(ex, ey + 44 * open, ex - 86, ey);
        g.closePath();
        g.clip();
        const gr = g.createRadialGradient(ex + look, ey, 4, ex + look, ey, 64);
        gr.addColorStop(0, "#fff0a0");
        gr.addColorStop(0.55, "#e8a020");
        gr.addColorStop(1, "#7a3a00");
        g.fillStyle = gr;
        g.fillRect(ex - 90, ey - 55, 180, 110);
        g.strokeStyle = "rgba(120,50,0,0.5)";
        g.lineWidth = 1;
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * TAU;
          g.beginPath();
          g.moveTo(ex + look + Math.cos(a) * 12, ey + Math.sin(a) * 12);
          g.lineTo(ex + look + Math.cos(a) * 40, ey + Math.sin(a) * 34);
          g.stroke();
        }
        E(g, ex + look, ey, 6, 40, "#0a0604");
        E(g, ex + look - 14, ey - 14, 6, 4, "rgba(255,255,240,0.7)");
        g.restore();
        g.strokeStyle = "rgba(20,10,0,0.9)";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(ex - 86, ey);
        g.quadraticCurveTo(ex, ey - 50 * open, ex + 86, ey);
        g.quadraticCurveTo(ex, ey + 44 * open, ex - 86, ey);
        g.stroke();
      }
      for (let k = 0; k < 3; k++) E(g, 360 + Math.sin(t * 0.2 + k) * 40, 168 + k * 14, 420, 12, `rgba(150,160,170,${(0.12 + 0.04 * k).toFixed(2)})`);
      const it: Item[] = [];
      it.push([236, () => {
        seed(8);
        for (let row = 0; row < 2; row++)
          for (let x = 110; x < 620; x += 16) {
            const y = 236 - row * 9 + Math.sin(x / 70) * 6;
            g.save();
            g.translate(x + (row ? 8 : 0), y);
            P(g, "M-8 -6 L7 -7 L8 4 L-7 5 Z", row ? "#727068" : "#5e5a54", OL, 1);
            if (r() < 0.15) P(g, "M-3 -2 a2 2 0 1 1 2 2", null, "rgba(220,220,200,0.35)", 0.7);
            g.restore();
          }
      }]);
      [[180, 264, 1], [214, 270, -1], [250, 262, 1], [520, 266, -1], [556, 272, 1], [590, 262, -1]].forEach(([x, y, f], i) => it.push([y, () => sheep(g, x, y, f, i)]));
      it.push([276, () => {
        aine(g, 382, 280, { t, side: 1 });
        woman(g, 404, 276, { hair: "#6a2a14", warm: false });
        handInHand(g, 404, 276, 382, 280, -1);
      }]);
      it.push([300, () => {
        g.save();
        g.translate(640, 312);
        g.scale(1.5, 1.5);
        E(g, 0, 1, 8, 2.4, "rgba(0,0,0,0.3)");
        P(g, "M-7 0 C-7 -12 -5 -24 0 -25 C5 -24 7 -12 7 0 Z", "#4a4038", OL, 1);
        E(g, 0, -28, 4, 4.4, "#c8b090");
        g.strokeStyle = OL;
        g.lineWidth = 0.7;
        g.beginPath();
        g.ellipse(0, -28, 4, 4.4, 0, 0, TAU);
        g.stroke();
        P(g, "M-5 -30 C-4 -35 4 -35 5 -30 Z", "#3a2a1a");
        // it is the king: his crown, the eyes in the sky are his, and he smiles with teeth that are not his
        P(g, "M-4.6 -32 L-4.6 -37 L-2.4 -34.6 L0 -38 L2.4 -34.6 L4.6 -37 L4.6 -32 Z", "#e0b23a", OL, 0.6);
        lit(g, () => glow(g, 0, -28, 9, "255,200,60", 0.5));
        E(g, -1.6, -28, 0.9, 0.7, "#ffc83a");
        E(g, 1.6, -28, 0.9, 0.7, "#ffc83a");
        P(g, "M-2.4 -25.6 Q0 -24 2.4 -25.6 L2 -24.6 L1.2 -25.2 L0.4 -24.4 L-0.4 -25.2 L-1.2 -24.4 L-2 -25.2 Z", "#f4efe2", OL, 0.35);
        P(g, "M7 -18 L10 6 M10 -30 L10 6 Q14 -34 9 -32", null, OL, 1.8);
        g.restore();
      }]);
      it.push([350, () => {
        seed(11);
        for (let i = 0; i < 9; i++) {
          const x = 150 + (r() - 0.5) * 44;
          const y = 350 - r() * 12;
          P(g, `M${(x - 8).toFixed(1)} ${y.toFixed(1)} C${(x - 6).toFixed(1)} ${(y - 7).toFixed(1)} ${(x + 6).toFixed(1)} ${(y - 7).toFixed(1)} ${(x + 8).toFixed(1)} ${y.toFixed(1)} C${(x + 4).toFixed(1)} ${(y + 4).toFixed(1)} ${(x - 4).toFixed(1)} ${(y + 4).toFixed(1)} ${(x - 8).toFixed(1)} ${y.toFixed(1)} Z`, r() < 0.5 ? "#7a1a22" : "#9a2a32", OL, 0.7);
        }
        P(g, "M136 342 l16 -6 M150 346 l14 -8", null, "#e2dac8", 2);
      }]);
      sorted(it);
      for (let k = 0; k < 4; k++) E(g, ((t * 12 + k * 200) % 900) - 90, 290 + k * 36, 260, 14, "rgba(150,160,175,0.12)");
      vignette(g, "4,6,12", 0.85);
    },
  };
})();

/* ======================= 10 · To see the sea: dawn, the sea, and the broken bridge ======================= */
const SEA = (() => {
  const rx = (y: number) => 360 + 40 * Math.sin(y / 60);
  const half = (y: number) => 30 + (y - 150) * 0.06 + 60 * Math.pow(Math.max(0, 200 - y) / 50, 2);
  const by = 250;
  return {
    ground(g: G, a: SceneArt) {
      const sky = g.createLinearGradient(0, 0, 0, 90);
      sky.addColorStop(0, "#3a3a6a");
      sky.addColorStop(0.6, "#d87a6a");
      sky.addColorStop(1, "#ffc890");
      g.fillStyle = sky;
      g.fillRect(0, 0, NW, 90);
      lit(g, () => {
        for (let k = 0; k < 9; k++) {
          const an = -Math.PI + (k / 8) * Math.PI;
          g.fillStyle = "rgba(255,230,170,0.08)";
          g.beginPath();
          g.moveTo(400, 84);
          g.lineTo(400 + Math.cos(an - 0.06) * 500, 84 + Math.sin(an - 0.06) * 500);
          g.lineTo(400 + Math.cos(an + 0.06) * 500, 84 + Math.sin(an + 0.06) * 500);
          g.fill();
        }
      });
      g.save();
      g.beginPath();
      g.rect(0, 0, NW, 84);
      g.clip();
      E(g, 400, 84, 38, 38, "#fff0c0");
      E(g, 400, 84, 30, 30, "#ffe090");
      g.restore();
      const sea = g.createLinearGradient(0, 84, 0, 150);
      sea.addColorStop(0, "#e8a080");
      sea.addColorStop(0.3, "#6a8ab0");
      sea.addColorStop(1, "#3a6a90");
      g.fillStyle = sea;
      g.fillRect(0, 84, NW, 70);
      g.fillStyle = "#d8c08a";
      g.beginPath();
      g.moveTo(0, 150);
      for (let x = 0; x <= NW; x += 30) g.lineTo(x, 148 + Math.sin(x * 0.03) * 4);
      g.lineTo(NW, 164);
      g.lineTo(0, 164);
      g.fill();
      g.fillStyle = "#5a7a40";
      g.fillRect(0, 160, NW, NH - 160);
      tufts(g, 140, 21, "#4a6a34", "#4a6a34", 165);
      seed(22);
      for (let i = 0; i < 90; i++) E(g, r() * NW, 170 + r() * (NH - 170), 1.8, 1.4, ["#c070e0", "#e8a0d0", "#ffffff", "#ffe46a"][i % 4]);
      const rv = g.createLinearGradient(0, 138, 0, 170);
      rv.addColorStop(0, "#46739a");
      rv.addColorStop(1, "#3a6a90");
      g.fillStyle = rv;
      g.beginPath();
      g.moveTo(rx(138) - half(138), 138);
      for (let y = 138; y <= NH; y += 5) g.lineTo(rx(y) - half(y), y);
      for (let y = NH; y >= 138; y -= 5) g.lineTo(rx(y) + half(y), y);
      g.closePath();
      g.fill();
      g.strokeStyle = OL;
      g.lineWidth = 1.4;
      for (const sgn of [-1, 1]) {
        g.beginPath();
        for (let y = 152; y <= NH; y += 4) {
          const x = rx(y) + sgn * half(y);
          if (y === 152) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }
      // the road to the bridge, with waves drawn in the dust
      const road = "M40 410 C110 360 180 320 250 262 L296 252";
      P(g, road, null, "#a88a5a", 26);
      P(g, road, null, "#bba070", 20);
      for (const [x, y] of [[120, 354], [160, 326], [200, 298]]) P(g, `M${x - 14} ${y} q4 -5 8 0 q4 5 8 0 q4 -5 8 0`, null, "#6a5030", 1.4);
      const tr = a.land.tree;
      spr(g, tr[0], 80, 230, 1.2);
      spr(g, tr[1 % tr.length], 600, 220, 1.1);
      spr(g, tr[2 % tr.length], 660, 300, 1.3);
      E(g, 690, 206, 1.4, 1, "#ffc83a");
      E(g, 696, 206, 1.4, 1, "#ffc83a");
    },
    live(g: G, t: number) {
      lit(g, () => {
        for (let y = 88; y < 150; y += 5) {
          const w = 10 + (y - 84) * 0.9;
          g.fillStyle = `rgba(255,220,150,${Math.max(0, 0.5 - (y - 88) / 150).toFixed(2)})`;
          g.fillRect(400 - w / 2 + Math.sin(t * 2 + y) * 3, y, w, 1.6);
        }
      });
      g.strokeStyle = "rgba(230,240,250,0.45)";
      g.lineWidth = 1;
      for (let y = 96; y < 150; y += 10)
        for (let x = (y % 20) * 2; x < NW; x += 46) {
          g.beginPath();
          g.moveTo(x + Math.sin(t + y) * 3, y);
          g.quadraticCurveTo(x + 6, y - 3, x + 12, y);
          g.stroke();
        }
      g.strokeStyle = "rgba(220,235,250,0.5)";
      for (let y = 170; y < NH; y += 12) {
        const x = rx(y) + Math.sin(t * 1.5 + y) * 6;
        g.beginPath();
        g.moveTo(x - 12, y);
        g.quadraticCurveTo(x - 4, y - 4, x + 4, y);
        g.stroke();
      }
      for (let y = 158; y < 180; y += 7) {
        g.beginPath();
        g.moveTo(rx(y) - half(y) + 6, y);
        g.quadraticCurveTo(rx(y), y - 4, rx(y) + half(y) - 6, y);
        g.stroke();
      }
      const bl = rx(by) - 58;
      const br = rx(by) + 58;
      const gap0 = rx(by) - 12;
      const gap1 = rx(by) + 20;
      E(g, rx(by), by + 14, 90, 10, "rgba(0,0,0,0.3)");
      const span = (x0: number, x1: number) => {
        E(g, (x0 + x1) / 2, by + 22, (x1 - x0) / 2, 8, "rgba(10,20,30,0.35)");
        P(g, `M${x0} ${by - 16} L${x1} ${by - 16} L${x1} ${by + 12} L${x0} ${by + 12} Z`, "#9a948a", OL, 1.3);
        seed(x0);
        for (let y = by - 10; y < by + 8; y += 6)
          for (let x = x0 + ((y / 6) % 2) * 5; x < x1 - 4; x += 10) P(g, `M${(x + 1).toFixed(1)} ${y} l8 0 l0 5 l-8 0 Z`, r() < 0.5 ? "#8a847a" : "#a8a296", "rgba(28,20,16,0.35)", 0.6);
        for (const yy of [by - 18, by + 10]) {
          P(g, `M${x0} ${yy} L${x1} ${yy} L${x1} ${yy + 6} L${x0} ${yy + 6} Z`, "#6a645a", OL, 1);
          g.strokeStyle = "rgba(28,20,16,0.5)";
          g.lineWidth = 0.8;
          for (let x = x0 + 6; x < x1; x += 12) {
            g.beginPath();
            g.moveTo(x, yy);
            g.lineTo(x, yy + 6);
            g.stroke();
          }
        }
        P(g, `M${x0} ${by + 16} L${x1} ${by + 16} L${x1} ${by + 24} L${x0} ${by + 24} Z`, "#5a544a", OL, 1);
      };
      span(bl - 40, gap0);
      span(gap1, br + 40);
      P(g, `M${gap0} ${by - 12} l-4 6 l5 4 l-3 6 l4 6 M${gap1} ${by - 12} l3 5 l-4 5 l5 6 l-2 6`, null, OL, 1.4);
      for (let k = 0; k < 4; k++) {
        const f = (t * 0.6 + k / 4) % 1;
        const x = gap0 + 6 + k * 4;
        E(g, x, by + f * 40, 3, 2.4, `rgba(110,104,96,${(1 - f).toFixed(2)})`);
        g.strokeStyle = `rgba(230,240,250,${(0.6 * (1 - f)).toFixed(2)})`;
        g.beginPath();
        g.ellipse(x, by + 42, 4 + f * 12, 1.6 + f * 4, 0, 0, TAU);
        g.stroke();
      }
      // he found us at the bridge: at its far end, dark against the dawn, the crown and the eyes and the teeth
      {
        const kx = bl - 92;
        const ky = by - 4;
        g.save();
        g.translate(kx, ky);
        g.scale(1.3, 1.3);
        E(g, 0, 1, 9, 2.4, "rgba(0,0,0,0.35)");
        P(g, "M-8 0 C-9 -12 -6 -25 0 -26 C6 -25 9 -12 8 0 Z", "#1a1620", OL, 1);
        P(g, "M-6 -20 C-12 -14 -13 -8 -12 -2 M6 -20 C12 -14 13 -8 12 -2", null, "#1a1620", 3);
        E(g, 0, -30, 4.4, 4.8, "#1a1620");
        P(g, "M-4.6 -33 L-4.6 -38.4 L-2.4 -35.8 L0 -39.4 L2.4 -35.8 L4.6 -38.4 L4.6 -33 Z", "#c89a2a", OL, 0.6);
        lit(g, () => glow(g, 0, -30, 8, "255,200,60", 0.3 + 0.1 * Math.sin(t * 2)));
        E(g, -1.7, -30.4, 1, 0.75, "#ffc83a");
        E(g, 1.7, -30.4, 1, 0.75, "#ffc83a");
        P(g, "M-2.6 -27.4 L2.6 -27.4 L2 -26.2 L1.2 -27 L0.4 -26 L-0.4 -27 L-1.2 -26 L-2 -27 Z", "#f4efe2", null);
        g.restore();
      }
      woman(g, gap0 - 32, by + 2, { hair: "#b4501c", back: true, k: 1.2 });
      aine(g, gap0 - 14, by + 2, { back: true, t, side: -1, k: 1.15 });
      handInHand(g, gap0 - 32, by + 2, gap0 - 14, by + 2, 1, 1.2, 1.15);
      vignette(g, "20,16,30");
    },
  };
})();

/* ======================= 11 · Her name: the ribbon caught on a reed in the stream ======================= */
const NAME = (() => {
  const sy = (x: number) => 220 + 28 * Math.sin(x / 110) + 10 * Math.sin(x / 37);
  const petals = [...Array(30)].map(() => ({ x: Math.random() * 720, o: Math.random() }));
  return {
    ground(g: G, a: SceneArt) {
      g.fillStyle = "#6aa04a";
      g.fillRect(0, 0, NW, NH);
      lit(g, () => glow(g, 140, 20, 420, "255,240,190", 0.3));
      tufts(g, 170, 4, "#5a9040", "#5a9040");
      seed(5);
      for (let i = 0; i < 120; i++) E(g, r() * NW, r() * NH, 1.8, 1.4, ["#ffffff", "#ffe46a", "#ffffff", "#a8c0ff"][i % 4]);
      g.beginPath();
      for (let x = 0; x <= NW; x += 8) g.lineTo(x, sy(x) - 34 - 6 * Math.sin(x / 23));
      for (let x = NW; x >= 0; x -= 8) g.lineTo(x, sy(x) + 34 + 5 * Math.sin(x / 29));
      g.closePath();
      g.fillStyle = "#7aa8c8";
      g.fill();
      g.strokeStyle = "#6a4a2e";
      g.lineWidth = 6;
      g.stroke();
      g.strokeStyle = OL;
      g.lineWidth = 1.6;
      g.stroke();
      for (const [x, dy] of [[120, -6], [190, 8], [262, -4], [334, 6], [406, -2], [540, 6], [610, -6]]) {
        const y = sy(x) + dy;
        E(g, x, y + 3, 15, 7, "rgba(0,0,0,0.25)");
        E(g, x, y, 14, 7, "#9a988e");
        g.strokeStyle = OL;
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(x, y, 14, 7, 0, 0, TAU);
        g.stroke();
        P(g, `M${x - 3} ${y.toFixed(1)} a3 2 0 1 1 3 2 a1.5 1 0 1 1 -1 -1.4`, null, "rgba(230,230,220,0.6)", 0.8);
        g.strokeStyle = "rgba(255,255,255,0.6)";
        g.beginPath();
        g.ellipse(x, y + 3, 17, 8, 0, 0.2, Math.PI - 0.2);
        g.stroke();
      }
      const ry = sy(470);
      P(g, `M470 ${(ry + 18).toFixed(1)} L468 ${(ry - 26).toFixed(1)} M474 ${(ry + 18).toFixed(1)} L478 ${(ry - 22).toFixed(1)}`, null, "#3a7a3a", 2);
      E(g, 468, ry - 30, 2, 5, "#5a3a1e");
      for (const [x, y, s] of [[60, 300, 1.3], [90, 312, 1.2], [640, 150, 1.2], [668, 162, 1.3], [560, 300, 1.1], [300, 292, 1.2], [330, 300, 1.1]]) iris(g, x, y, s);
      bush(g, 70, 150, 36);
      bush(g, 240, 120, 30);
      bush(g, 650, 330, 38);
      bush(g, 520, 120, 30);
      const tr = a.land.tree;
      spr(g, tr[0], 690, 110, 1.2);
      spr(g, tr[2 % tr.length], 30, 410, 1.3);
    },
    live(g: G, t: number) {
      g.save();
      g.beginPath();
      for (let x = 0; x <= NW; x += 8) g.lineTo(x, sy(x) - 34 - 6 * Math.sin(x / 23));
      for (let x = NW; x >= 0; x -= 8) g.lineTo(x, sy(x) + 34 + 5 * Math.sin(x / 29));
      g.closePath();
      g.clip();
      g.strokeStyle = "rgba(240,250,255,0.6)";
      g.lineWidth = 1.2;
      for (let k = 0; k < 40; k++) {
        const x = ((k * 53 + t * 30) % (NW + 60)) - 30;
        const y = sy(x) + ((k * 17) % 60) - 30;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 8, y - 3, x + 16, y);
        g.stroke();
      }
      E(g, 460, sy(460) + 4, 70, 18, "rgba(255,230,140,0.25)");
      g.restore();
      const y0 = sy(470) - 10;
      const rp: [number, number][] = [];
      for (let k = 0; k <= 16; k++) {
        const f = k / 16;
        rp.push([470 + f * 96, y0 + f * 10 + Math.sin(f * 5 - t * 3) * 5 * f]);
      }
      ribbon(g, rp, 4.2, t, true);
      E(g, 470, y0, 3, 2.4, "#1e8a4a");
      lit(g, () => glow(g, 490, y0 + 4, 40, "255,230,140", 0.35 + 0.1 * Math.sin(t * 2)));
      {
        const a = 0.28 + 0.18 * Math.sin(t * 0.9);
        g.save();
        g.globalAlpha = a;
        g.globalCompositeOperation = "lighter";
        g.translate(520, sy(520) + 30);
        g.scale(1, -0.8);
        aine(g, 0, 0, { t, k: 1.2 });
        g.restore();
      }
      woman(g, 410, sy(406) - 2, {
        hair: "#6a2a14",
        t,
        hold: (q) => {
          P(q, "M5 -18 L12 -16", null, OL, 2.4);
          P(q, "M5 -18 L12 -16", null, "#ecc8a6", 1.2);
        },
      });
      for (const p of petals) {
        const x = (p.x + t * 20 + p.o * 100) % NW;
        E(g, x, sy(x) + Math.sin(p.o * 20) * 24, 2, 1.3, "rgba(255,255,255,0.9)");
      }
      vignette(g, "30,50,40");
    },
  };
})();

/* ======================= 12 · Where she went: four ends ======================= */
const ENDS = (() => {
  const crown: [number, number, number][] = [[300, 120, 36], [346, 96, 42], [402, 92, 40], [452, 110, 36], [488, 140, 26], [262, 150, 26], [320, 150, 34], [380, 136, 40], [436, 146, 32], [356, 118, 26], [412, 120, 26]];
  const fallP = [...Array(40)].map(() => ({ x: Math.random() * 720, o: Math.random() }));
  const flies = [...Array(26)].map(() => ({ x: Math.random() * 720, y: 60 + Math.random() * 320, p: Math.random() * 9 }));
  function tree(g: G, t: number, bare: boolean) {
    E(g, 378, 236, 120, 30, bare ? "rgba(0,0,0,0.25)" : "rgba(30,50,20,0.35)");
    const bark = bare ? "#5a5650" : "#6a4a32";
    P(g, "M340 238 C350 232 356 226 358 212 C362 192 348 180 356 160 C362 146 354 136 362 124 L392 122 C398 136 388 148 396 162 C404 180 392 196 398 212 C400 226 410 232 424 238 C408 242 394 236 384 240 C374 244 356 236 340 238 Z", bark, OL, 1.4);
    P(g, "M352 238 c-10 2 -18 8 -24 6 M416 238 c10 2 16 8 24 4", null, OL, 4);
    P(g, "M352 238 c-10 2 -18 8 -24 6 M416 238 c10 2 16 8 24 4", null, bark, 2.4);
    if (bare) {
      const br = "M370 140 C350 126 320 132 292 122 M388 136 C410 120 440 128 472 116 M378 130 C374 112 384 100 376 86 M300 124 l-14 -12 M296 123 l-8 8 M462 118 l12 -14 M470 117 l10 6 M377 90 l-8 -12 M377 92 l9 -10 M340 129 l-4 -16 M424 124 l4 -16";
      P(g, br, null, OL, 5);
      P(g, br, null, bark, 3);
    } else {
      const br = "M370 140 C350 126 320 132 292 122 M388 136 C410 120 440 128 472 116 M378 130 C374 112 384 100 376 86";
      P(g, br, null, OL, 6);
      P(g, br, null, bark, 3.6);
      for (const [x, y, R] of crown) E(g, x, y, R + 1.6, R * 0.78 + 1.6, OL);
      for (const [x, y, R] of crown) E(g, x, y, R, R * 0.78, "#f0b8c8");
      for (const [x, y, R] of crown) E(g, x - R * 0.18, y - R * 0.2, R * 0.7, R * 0.48, "#fbe4ea");
      seed(77);
      for (let i = 0; i < 300; i++) {
        const [x, y, R] = crown[Math.floor(r() * crown.length)];
        const a = r() * TAU;
        const d = Math.sqrt(r()) * R * 0.9;
        E(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.78, 1.4, 1.2, r() < 0.3 ? "#ffffff" : r() < 0.55 ? "#8aba5a" : "#e890a8");
      }
    }
    // the ribbon, hung over the boughs like a garland, two ends hanging
    const sw = Math.sin(t * 1.6) * 3;
    const anc: [number, number][] = bare ? [[296, 124], [340, 118], [404, 118], [466, 120]] : [[268, 134], [334, 122], [404, 124], [468, 134]];
    const gp: [number, number][] = [];
    for (let i = 0; i < anc.length - 1; i++) {
      const [a0, b0] = anc[i];
      const [a1, b1] = anc[i + 1];
      for (let k = 0; k <= 10; k++) {
        const f = k / 10;
        gp.push([a0 + (a1 - a0) * f, b0 + (b1 - b0) * f + Math.sin(f * Math.PI) * (12 + sw * 0.4)]);
      }
    }
    ribbon(g, gp, 3, t, false);
    for (const [ax, ay, dir] of [[anc[1][0], anc[1][1], -1], [anc[3][0], anc[3][1], 1]]) {
      const tp: [number, number][] = [];
      for (let k = 0; k <= 10; k++) {
        const f = k / 10;
        tp.push([ax + dir * Math.sin(f * 2.2 + t * 1.4) * 6 * f + dir * f * 6, ay + f * 52]);
      }
      ribbon(g, tp, 3, t, true);
    }
    for (const [ax, ay] of anc) {
      P(g, `M${ax} ${ay} c-6 -6 -10 2 -3 2 Z M${ax} ${ay} c6 -6 10 2 3 2 Z`, "#2bbf6a", OL, 0.8);
      E(g, ax, ay, 2.4, 2, "#1e8a4a");
    }
  }
  function ground(g: G, R: number, dark: boolean) {
    g.fillStyle = dark ? "#3e3e3c" : "#4a4a46";
    g.fillRect(0, 0, NW, NH);
    tufts(g, 140, 9, "#3a3a36", "#3a3a36");
    if (R <= 0) return;
    g.save();
    g.beginPath();
    g.ellipse(372, 236, R, R * 0.56, 0, 0, TAU);
    g.clip();
    g.fillStyle = "#5f9a44";
    g.fillRect(0, 0, NW, NH);
    tufts(g, 220, 10, "#4e8838", "#4e8838");
    seed(10);
    for (let i = 0; i < 300; i++) E(g, r() * NW, r() * NH, 1.9, 1.5, ["#ffffff", "#ffe46a", "#ff9ac0", "#c070e0", "#5a8af0", "#e8435a"][i % 6]);
    g.restore();
    if (R < 600) {
      g.strokeStyle = "rgba(216,255,200,0.55)";
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(372, 236, R, R * 0.56, 0, 0, TAU);
      g.stroke();
    }
  }
  function animals(g: G): Item[] {
    return [
      [304, () => dog(g, 226, 304, 0, true)],
      [310, () => sheep(g, 540, 310, -1, 1)],
      [332, () => sheep(g, 580, 332, -1, 2)],
      [270, () => goat(g, 590, 270, -1, "#d8cfc0")],
      [250, () => doe(g, 160, 250, 1)],
      [348, () => hare(g, 190, 348, 1)],
      [364, () => hare(g, 500, 364, -1)],
    ];
  }
  function petals(g: G, t: number, col: string) {
    for (const p of fallP) E(g, (p.x + t * 14 + p.o * 80) % NW, ((p.o * 400 + t * 18) % (NH - 60)) + 40, 2, 1.3, col);
  }
  function flyGlow(g: G, t: number, rgb: string) {
    lit(g, () => {
      for (const f of flies) {
        const b = Math.pow(Math.max(0, Math.sin(t * 1.6 + f.p)), 3);
        glow(g, f.x + Math.sin(t * 0.4 + f.p) * 30, f.y + Math.sin(t * 0.5 + f.p * 2) * 16, 10, rgb, 0.5 * b);
      }
    });
  }
  const scenes: Record<EndingId | "strangers" | "limbo", { ground: (g: G) => void; live: (g: G, t: number) => void }> = {
    /* spring everywhere; he is a man again; the children run round the tree */
    together: {
      ground: (g) => {
        ground(g, 900, false);
        lit(g, () => glow(g, 380, 60, 420, "255,220,150", 0.35));
      },
      live: (g, t) => {
        tree(g, t, false);
        const it = animals(g);
        {
          const a = t * 0.9 + 0.6;
          const x = 372 + Math.cos(a) * 190;
          const y = 272 + Math.sin(a) * 58;
          it.push([y, () => aine(g, x, y - Math.abs(Math.sin(t * 8)) * 3, { back: Math.sin(a) > 0, t })]);
        }
        it.push([352, () => {
          woman(g, 352, 352, { hair: "#6a2a14", t });
          man(g, 392, 352);
          hands(g, 360, 330, 384, 330);
        }]);
        sorted(it);
        lit(g, () => {
          seed(5);
          for (let i = 0; i < 14; i++) {
            const a = (t * 0.2 + r()) % 1;
            const x = 392 + (r() - 0.5) * 160 * (1 - a);
            const y = 360 - a * 130 + (r() - 0.5) * 20;
            glow(g, x, y, 9, "255,240,190", 0.8 * a);
            E(g, x, y, 1.6, 1.6, `rgba(255,250,220,${a.toFixed(2)})`);
          }
        });
        petals(g, t, "rgba(255,220,232,0.95)");
        flyGlow(g, t, "255,240,170");
        vignette(g, "40,30,20");
      },
    },
    /* spring everywhere; she gives the last of her heart to the ground; Áine is in the light and the wind */
    alone: {
      ground: (g) => {
        ground(g, 900, false);
        lit(g, () => glow(g, 380, 60, 420, "255,220,150", 0.35));
      },
      live: (g, t) => {
        const pulse = 0.6 + 0.4 * Math.sin(t * 1.5);
        lit(g, () => {
          seed(31);
          for (let k = 0; k < 7; k++) {
            const a = -0.3 + (k * (Math.PI + 0.6)) / 6;
            let x = 372;
            let y = 320;
            g.beginPath();
            g.moveTo(x, y);
            for (let s = 0; s < 8; s++) {
              x += Math.cos(a) * 22 + (r() - 0.5) * 10;
              y += Math.sin(a) * 9 + 6 + (r() - 0.5) * 6;
              g.lineTo(x, y);
            }
            g.strokeStyle = `rgba(200,60,60,${(0.18 * pulse).toFixed(2)})`;
            g.lineWidth = 1.6;
            g.stroke();
          }
          glow(g, 372, 322, 30, "255,80,70", 0.3 * pulse);
        });
        tree(g, t, false);
        const it = animals(g);
        it.push([322, () => woman(g, 372, 322, {
          hair: "#6a2a14",
          t,
          hold: (q) => {
            E(q, 0, -16, 2.6, 2.2, "#e84a4a");
            lit(q, () => glow(q, 0, -16, 10, "255,90,70", 0.6));
          },
        })]);
        sorted(it);
        const ax = 180 + ((t * 26) % 330);
        const ay = 196 - Math.sin(t * 0.8) * 8;
        g.save();
        g.globalAlpha = 0.6;
        g.globalCompositeOperation = "lighter";
        glow(g, ax, ay - 18, 34, "255,250,220", 0.6);
        aine(g, ax, ay - Math.abs(Math.sin(t * 8)) * 3, { t });
        g.restore();
        lit(g, () => {
          for (let k = 0; k < 30; k++) {
            const f = (t * 0.5 + k / 30) % 1;
            E(g, ax - f * 120 + Math.sin(k) * 8, ay - 20 + Math.sin(f * 9 + k) * 10, 1.8, 1.2, `rgba(255,230,240,${(0.8 * (1 - f)).toFixed(2)})`);
          }
        });
        petals(g, t, "rgba(255,220,232,0.95)");
        vignette(g, "40,30,20");
      },
    },
    /* they keep it all and leave the land as it is; the dark under the road turns over */
    strangers: {
      ground: (g) => {
        ground(g, 170, true);
        g.fillStyle = "rgba(120,120,130,0.18)";
        g.fillRect(0, 0, NW, NH);
        const road = "M372 320 C360 350 300 370 250 392 C210 410 180 420 150 440";
        P(g, road, null, "#6a665e", 30);
        P(g, road, null, "#7a766e", 24);
        for (const [x, y] of [[60, 80], [130, 330], [640, 90], [600, 360], [520, 240], [180, 200]]) bareTree(g, x, y);
      },
      live: (g, t) => {
        tree(g, t, false);
        seed(50);
        for (let k = 0; k < 5; k++) {
          const x = 180 + k * 44 + (r() - 0.5) * 10;
          const y = 420 - k * 20;
          const s = 0.5 + 0.5 * Math.sin(t * 0.8 + k);
          P(g, `M${(x - 30).toFixed(1)} ${y + 8} q10 -6 18 2 q8 6 16 -2 q8 -6 14 4`, null, `rgba(0,0,0,${(0.35 + 0.3 * s).toFixed(2)})`, 2);
          E(g, x, y + 16 + Math.sin(t + k) * 2, 18 + s * 6, 4, `rgba(0,0,0,${(0.2 * s).toFixed(2)})`);
        }
        const wk = Math.sin(t * 4);
        aine(g, 226, 388 - wk, { back: true, t, side: 1 });
        woman(g, 250, 384 + wk, { hair: "#6a2a14", back: true, warm: false });
        handInHand(g, 250, 384 + wk, 226, 388 - wk, -1);
        man(g, 282, 380 - wk, true);
        hands(g, 256, 362, 276, 358);
        for (let k = 0; k < 4; k++) E(g, ((t * 10 + k * 220) % 900) - 90, 90 + k * 80, 280, 14, "rgba(170,170,180,0.12)");
        vignette(g, "10,10,14", 0.88);
      },
    },
    /* alone with the truth: the memories drift off in pale bubbles; the dark spreads like ink */
    limbo: {
      ground: (g) => {
        ground(g, 0, true);
        g.fillStyle = "rgba(150,150,160,0.25)";
        g.fillRect(0, 0, NW, NH);
      },
      live: (g, t) => {
        tree(g, t, true);
        woman(g, 372, 330, { hair: "#6a2a14", warm: false, t });
        const icons: ((q: G) => void)[] = [
          (q) => P(q, "M-6 2 C-3 -4 2 4 6 -2", null, "#2bbf6a", 2.4),
          (q) => {
            P(q, "M-2 4 L-2 -2 L2 -2 L2 4 Z", "#f0e8d0", OL, 0.6);
            P(q, "M0 -2 Q-1 -6 0 -8 Q1 -6 0 -2 Z", "#ffc040");
          },
          (q) => P(q, "M-4 -3 L4 -3 L3 2 C2 4 -2 4 -3 2 Z", "#1a1a1a", OL, 0.6),
          (q) => E(q, 0, 0, 4, 2.4, "#ffffff"),
          (q) => {
            E(q, 0, 0, 4, 2.6, "#e8e2d4");
            E(q, 4, -1, 1.6, 1.8, "#2a2420");
          },
          (q) => P(q, "M-6 0 q3 -3 6 0 q3 3 6 0", null, "#3a6a90", 1.6),
          (q) => P(q, "M0 3 C-6 -1 -4 -5 0 -2 C4 -5 6 -1 0 3 Z", "#e84a4a"),
          (q) => {
            E(q, 0, 0, 4, 3, "#17151c");
            E(q, 3, -1, 0.8, 0.6, "#ffc83a");
          },
        ];
        icons.forEach((ic, k) => {
          const f = (t * 0.06 + k / icons.length) % 1;
          const a = k * 0.8 + 1.2;
          const x = 372 + Math.cos(a) * (40 + f * 220);
          const y = 270 + Math.sin(a) * (20 + f * 90) - f * 50;
          g.save();
          g.globalAlpha = Math.min(1, 0.25 + 1.1 * (1 - f));
          g.fillStyle = "rgba(235,240,250,0.55)";
          g.strokeStyle = "rgba(250,252,255,0.95)";
          g.lineWidth = 1.4;
          g.beginPath();
          g.arc(x, y, 17, 0, TAU);
          g.fill();
          g.stroke();
          E(g, x - 6, y - 7, 4, 2.6, "rgba(255,255,255,0.9)");
          g.translate(x, y);
          g.scale(1.5, 1.5);
          ic(g);
          g.restore();
        });
        seed(81);
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * TAU;
          const R = 60 + r() * 40 + Math.sin(t * 0.4 + k) * 6;
          E(g, 372 + Math.cos(a) * 360, 236 + Math.sin(a) * 220, R, R * 0.7, "#08080a");
        }
        for (let k = 0; k < 5; k++) E(g, ((t * 8 + k * 200) % 900) - 90, 120 + k * 60, 300, 16, "rgba(190,190,200,0.14)");
        petals(g, t, "rgba(200,200,205,0.7)");
        vignette(g, "6,6,8", 0.9);
      },
    },
  };
  return scenes;
})();


/* ======================= 3 · The court: the golden time, the court round the two of them and the child ======================= */
const COURT = (() => {
  const CX = 360;
  const CY = 250;
  const hairs = ["#6a2a14", "#1e1410", "#d8b060", "#4a2a18", "#e0c890", "#2a1a12", "#8a4a20", "#c07030", "#5a3018", "#1a1210"];
  const fws = [["#ffffff", "#ffe46a", "#c070e0"], ["#ff9ac0", "#ffffff", "#5a8af0"], ["#ffe46a", "#e8435a", "#ffffff"], ["#c070e0", "#ffffff", "#ff9a2a"]];
  seed(33);
  const daisies = [...Array(70)].map(() => [r() * NW, 40 + r() * (NH - 40), r()]);
  // the young apple trees the signs grew, in a ring round the green
  const trees: [number, number, number][] = [[90, 120, 1.1], [200, 70, 0.9], [360, 50, 1.0], [520, 70, 0.95], [630, 120, 1.1], [70, 300, 1.15], [650, 300, 1.1], [160, 380, 1.0], [560, 385, 1.05]];
  // the court, in a ring round them: [angle, woman?]
  const court: [number, boolean][] = [...Array(12)].map((_, i) => [(i / 12) * TAU + 0.26, i % 3 !== 1]);
  const motes = [...Array(70)].map(() => ({ x: r() * NW, y: r() * NH, p: r() * 9, z: 0.6 + r() }));
  function appleTree(g: G, x: number, y: number, k: number, t: number) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    E(g, 4, 2, 24, 6, "rgba(60,40,0,0.25)");
    P(g, "M-3 0 C-2 -16 -3 -30 -1 -42 L1 -42 C3 -30 2 -16 3 0 Z", "#7a5030", OL, 1);
    const sw = Math.sin(t * 0.8 + x) * 1.5;
    for (const [dx, dy, rr] of [[-14, -46, 15], [12, -50, 16], [0 + sw, -60, 17], [-5, -40, 12], [9, -38, 11]] as [number, number, number][]) {
      E(g, dx, dy, rr, rr * 0.9, "#5e9a3a");
      g.strokeStyle = OL;
      g.lineWidth = 0.8;
      g.beginPath();
      g.ellipse(dx, dy, rr, rr * 0.9, 0, 0, TAU);
      g.stroke();
    }
    seed(Math.floor(x * 7 + y));
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU;
      const d = r() * 17;
      E(g, Math.cos(a) * d * 1.1 + sw * 0.5, -50 + Math.sin(a) * d * 0.8, 2, 2, r() < 0.4 ? "#ffffff" : "#f4b8c6");
    }
    g.restore();
  }
  /** a man of the court: like the king, but bare-headed and in his own colours */
  const cloaks = ["#3a4a8a", "#8a3a2a", "#6a4a2a", "#2a6a5a"];
  function courtier(g: G, x: number, y: number, i: number, back: boolean) {
    g.save();
    g.translate(x, y);
    g.scale(1.4, 1.4);
    E(g, 0, 1, 9, 2.6, "rgba(0,0,0,0.3)");
    const c = cloaks[i % cloaks.length];
    P(g, "M-8 0 C-8 -12 -6 -26 0 -27 C6 -26 8 -12 8 0 C3 1 -3 1 -8 0 Z", c, OL, 0.9);
    E(g, -3, 0, 2.4, 1.2, "#5a3a22");
    E(g, 3, 0, 2.4, 1.2, "#5a3a22");
    // arms up: cheering
    const up = Math.sin(i * 1.7) > 0;
    const d = up ? "M-5 -24 L-9 -36 M5 -24 L9 -36" : "M-5 -24 L-8 -12 M5 -24 L8 -12";
    P(g, d, null, OL, 2.8);
    P(g, d, null, c, 1.6);
    const hair = hairs[(i * 3) % hairs.length];
    E(g, 0, -31, 4, 4.4, back ? hair : "#e0c0a0");
    g.strokeStyle = OL;
    g.lineWidth = 0.7;
    g.beginPath();
    g.ellipse(0, -31, 4, 4.4, 0, 0, TAU);
    g.stroke();
    if (!back) P(g, "M-4.2 -33 C-3 -37 3 -37 4.2 -33 C2 -35 -2 -35 -4.2 -33 Z", hair);
    g.restore();
  }
  function bundle(g: G, x: number, y: number) {
    g.save();
    g.translate(x, y);
    g.scale(0.5, 0.5);
    g.translate(-x, -y);
    lit(g, () => glow(g, x, y, 26, "255,248,200", 0.7));
    P(g, `M${x + 9} ${y - 1} C${x + 5} ${y - 7} ${x - 6} ${y - 7} ${x - 10} ${y - 4} C${x - 13} ${y} ${x - 11} ${y + 5} ${x - 6} ${y + 5} C${x} ${y + 6} ${x + 6} ${y + 4} ${x + 9} ${y + 2} Z`, "#f8f2e4", OL, 0.8);
    E(g, x - 11, y - 2, 4, 3.6, "#c0561e");
    g.strokeStyle = OL;
    g.lineWidth = 0.6;
    g.beginPath();
    g.ellipse(x - 11, y - 2, 4, 3.6, 0, 0, TAU);
    g.stroke();
    g.restore();
  }
  function bunting(g: G, t: number) {
    const cols = ["#e8435a", "#ffe46a", "#5a8af0", "#ffffff", "#2bbf6a", "#c070e0"];
    for (const [x0, y0, x1, y1] of [[120, 70, 360, 30], [360, 30, 600, 70]]) {
      const n = 10;
      const pts: [number, number][] = [];
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        pts.push([x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * 22]);
      }
      g.strokeStyle = OL;
      g.lineWidth = 1;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
      for (let i = 0; i < n; i++) {
        const [x, y] = pts[i];
        const [x2, y2] = pts[i + 1];
        const sw = Math.sin(t * 2.4 + i + x0) * 2;
        P(g, `M${x + 2} ${y} L${x2 - 2} ${y2} L${(x + x2) / 2 + sw} ${(y + y2) / 2 + 11} Z`, cols[i % 6], OL, 0.6);
      }
    }
  }
  return {
    ground(g: G) {
      const gr = g.createLinearGradient(0, 0, 0, NH);
      gr.addColorStop(0, "#7aa83e");
      gr.addColorStop(1, "#5e8e30");
      g.fillStyle = gr;
      g.fillRect(0, 0, NW, NH);
      g.save();
      g.translate(CX, CY);
      g.scale(1, 0.55);
      glow(g, 0, 0, 340, "255,226,120", 0.6);
      g.restore();
      tufts(g, 160, 11, "#8ab848", "#6a9a38");
      // the green itself, worn by dancing, and the signs still faintly golden in the grass round it
      g.strokeStyle = "rgba(255,230,140,0.35)";
      g.lineWidth = 22;
      g.beginPath();
      g.ellipse(CX, CY + 4, 150, 66, 0, 0, TAU);
      g.stroke();
      for (const [x, y, k] of daisies) E(g, x, y - 2, 1.8, 1.4, k < 0.6 ? "#ffffff" : "#f6c0cc");
    },
    live(g: G, t: number) {
      lit(g, () => {
        g.save();
        g.translate(CX, CY);
        g.scale(1, 0.5);
        glow(g, 0, -20, 240, "255,220,130", 0.35 + 0.05 * Math.sin(t * 2));
        g.restore();
      });
      const it: Item[] = [];
      for (const [x, y, k] of trees) it.push([y, () => appleTree(g, x, y, k, t)]);
      // the court, in a ring, turning slowly, cheering: hands up and down
      const rot = t * 0.18;
      court.forEach(([a0, isW], i) => {
        const a = a0 + rot;
        const x = CX + Math.cos(a) * 150;
        const y = CY + 6 + Math.sin(a) * 66;
        const hop = Math.abs(Math.sin(t * 3.2 + i * 1.3)) * 3;
        it.push([y, () => (isW ? woman(g, x, y - hop, { hair: hairs[i % hairs.length], fw: fws[i % 4], back: Math.sin(a) > 0, t: t + i, k: 1.25 }) : courtier(g, x, y - hop, i + Math.floor(t * 1.6), Math.sin(a) > 0))]);
      });
      // in the middle: Brigid with the child in her arms, the king close beside her
      it.push([CY + 1, () => {
        woman(g, CX - 9, CY, { hair: "#b4501c", t, k: 1.5, hold: (q) => bundle(q, 0, -16) });
        man(g, CX + 13, CY + 1);
        hands(g, CX + 5, CY - 40, CX + 1, CY - 36);
      }]);
      sorted(it);
      bunting(g, t);
      // petals on the air, and gold
      lit(g, () => {
        for (const m of motes) {
          const x = (m.x + t * 10 * m.z) % (NW + 10) - 5;
          const y = (m.y + t * 6 * m.z + Math.sin(t * 1.2 + m.p) * 6 + NH) % (NH + 10) - 5;
          E(g, x, y, m.z * 1.2, m.z * 0.8, `rgba(255,240,190,${(0.4 + 0.3 * Math.sin(t * 3 + m.p)).toFixed(2)})`);
        }
      });
      for (let i = 0; i < 26; i++) {
        const f = (t * 0.12 + i / 26) % 1;
        const x = 60 + ((i * 97) % 600) + Math.sin(t + i) * 14;
        const y = -10 + f * (NH + 20);
        g.save();
        g.translate(x, y);
        g.rotate(t * 2 + i);
        E(g, 0, 0, 2.6, 1.4, i % 3 ? "#f4c8d6" : "#ffffff");
        g.restore();
      }
      vignette(g, "40,30,6", 0.45);
    },
  };
})();

/* ======================= the entry point ======================= */
type Scene = { ground: (g: G, a: SceneArt) => void; live: (g: G, t: number, a: SceneArt) => void };
const NEW: Record<number, Scene> = { 1: HALL, 12: COURT, 4: BLOSSOM, 5: VOICE, 6: TEETH, 7: INSIDE, 8: EYES, 9: SEA, 10: NAME };
/** the chapters that have a new scene (chapter 12 has four, by the end) */
export const hasNewScene = (i: number) => i === 11 || NEW[i] !== undefined;

const Q = 2;
const grounds = new Map<string, HTMLCanvasElement>();
let frameC: HTMLCanvasElement | null = null;
keep(() => {
  grounds.clear();
  frameC = null;
});
function canvas() {
  const c = document.createElement("canvas");
  c.width = NW * Q;
  c.height = NH * Q;
  return c;
}
/** the fade at the edges, as the baked scenes have it */
function fade(g: G) {
  g.save();
  g.globalCompositeOperation = "destination-in";
  g.translate(360, 205);
  g.scale(1, 0.64);
  const m = g.createRadialGradient(0, 0, 200, 0, 0, 350);
  m.addColorStop(0, "rgba(0,0,0,1)");
  m.addColorStop(0.7, "rgba(0,0,0,0.9)");
  m.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = m;
  g.fillRect(-420, -420, 840, 840);
  g.restore();
}
/**
 * draws scene i (in scene units: the caller has translated so that (0, 0) is the scene's own origin, as liveScene does),
 * at its place: the 720 × 410 frame is laid with its middle at (360, 300).
 */
export function drawNewScene(g: G, i: number, art: SceneArt, t: number, ending: EndingId = "together") {
  const sc: Scene | undefined = i === 11 ? { ground: (q) => ENDS[ending].ground(q), live: (q, tt) => ENDS[ending].live(q, tt) } : NEW[i];
  if (!sc) return;
  const key = i === 11 ? `e-${ending}` : `s-${i}`;
  let bg = grounds.get(key);
  if (!bg) {
    bg = canvas();
    const q = bg.getContext("2d")!;
    q.scale(Q, Q);
    sc.ground(q, art);
    grounds.set(key, bg);
  }
  frameC ??= canvas();
  const f = frameC.getContext("2d")!;
  f.setTransform(1, 0, 0, 1, 0, 0);
  f.clearRect(0, 0, frameC.width, frameC.height);
  f.drawImage(bg, 0, 0);
  f.setTransform(Q, 0, 0, Q, 0, 0);
  f.lineJoin = "round";
  f.lineCap = "round";
  sc.live(f, t, art);
  fade(f);
  g.drawImage(frameC, 0, 300 - NH / 2, NW, NH);
}
