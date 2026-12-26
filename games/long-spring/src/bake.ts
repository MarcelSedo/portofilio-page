type G = CanvasRenderingContext2D;
export type Spr = { c: HTMLCanvasElement; w: number; h: number; ax: number; ay: number };

/** draw a sprite of w × h units with its anchor at (ax, ay), at S device pixels per unit */
export function bake(S: number, w: number, h: number, ax: number, ay: number, fn: (g: G) => void): Spr {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w * S));
  c.height = Math.max(1, Math.ceil(h * S));
  const g = c.getContext("2d")!;
  g.scale(S, S);
  g.translate(ax, ay);
  g.lineJoin = "round";
  g.lineCap = "round";
  fn(g);
  return { c, w, h, ax, ay };
}
