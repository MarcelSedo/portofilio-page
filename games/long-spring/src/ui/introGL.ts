/**
 * The intro pictures, gently alive. Each picture has a mask of up to four groups (the figure, the deer, the orbs…);
 * a group moves as one piece — a breath, a sway, a turn, a glow — while the frame and the background stay where they are.
 * The edges of each group are soft, so nothing is cut out and nothing leaves a hole: the picture bends a little, like cloth.
 */

/** how one group moves; distances in pixels of the 1600-wide picture, angles in radians */
export type Move = {
  /** the point it turns and grows about, as a fraction of the picture */
  p: [number, number];
  tx?: number;
  ty?: number;
  rot?: number;
  /** a steady turning, radians a second (the sun) */
  spin?: number;
  /** breathing: grows and shrinks about p */
  sc?: number;
  /** only grows, never below its size (so it never uncovers what is under it) */
  grow?: number;
  /** squeezes up and down (a mouth) */
  sy?: number;
  /** grows brighter and dimmer */
  glow?: number;
  /** cycles a second */
  f?: number;
  ph?: number;
};

const VS = `
attribute vec2 aPos;
attribute vec2 aUv;
varying vec2 vUv;
void main() { vUv = aUv; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FS = `
precision mediump float;
uniform sampler2D uImg;
uniform sampler2D uMask;
uniform vec2 uSize;
uniform vec4 uA[4];
uniform vec4 uB[4];
uniform float uAlpha;
varying vec2 vUv;
void main() {
  vec2 p = vUv * uSize;
  vec3 m1 = texture2D(uMask, vec2(vUv.x, vUv.y * 0.5)).rgb;
  float m4 = texture2D(uMask, vec2(vUv.x, 0.5 + vUv.y * 0.5)).r;
  vec2 off = vec2(0.0);
  float lit = 0.0;
  for (int i = 0; i < 4; i++) {
    float w = i == 0 ? m1.r : i == 1 ? m1.g : i == 2 ? m1.b : m4;
    vec2 q = p - uA[i].xy - uA[i].zw;
    float c = cos(-uB[i].x);
    float s = sin(-uB[i].x);
    q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
    q /= uB[i].yz;
    off += w * (uA[i].xy + q - p);
    lit += w * uB[i].w;
  }
  vec3 col = texture2D(uImg, clamp((p + off) / uSize, 0.0, 1.0)).rgb;
  col *= 1.0 + lit;
  gl_FragColor = vec4(col * uAlpha, uAlpha);
}`;

type Tex = { img: WebGLTexture; mask: WebGLTexture | null; w: number; h: number };

export class IntroGL {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private buf: WebGLBuffer;
  private tex = new Map<number, Tex>();
  private loc: Record<string, WebGLUniformLocation | null> = {};
  private aPos: number;
  private aUv: number;

  static create(cv: HTMLCanvasElement): IntroGL | null {
    try {
      const gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: false, antialias: false });
      if (!gl) return null;
      return new IntroGL(gl);
    } catch {
      return null;
    }
  }

  private constructor(gl: WebGLRenderingContext) {
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    this.prog = p;
    this.buf = gl.createBuffer()!;
    this.aPos = gl.getAttribLocation(p, "aPos");
    this.aUv = gl.getAttribLocation(p, "aUv");
    for (const n of ["uImg", "uMask", "uSize", "uA", "uB", "uAlpha"]) this.loc[n] = gl.getUniformLocation(p, n);
  }

  private upload(im: HTMLImageElement) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /** the textures for slide k, once its picture (and mask, if any) have loaded */
  private ready(k: number, im: HTMLImageElement, mask: HTMLImageElement | null): Tex | null {
    let t = this.tex.get(k);
    if (!t) {
      if (!im.complete || !im.naturalWidth) return null;
      t = { img: this.upload(im), mask: null, w: im.naturalWidth, h: im.naturalHeight };
      this.tex.set(k, t);
    }
    if (!t.mask && mask && mask.complete && mask.naturalWidth) t.mask = this.upload(mask);
    return t;
  }

  clear(W: number, H: number) {
    const gl = this.gl;
    gl.viewport(0, 0, W, H);
    gl.clearColor(0.039, 0.031, 0.024, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /**
   * draws slide k into the rectangle (x, y, w, h) of a W×H canvas (device pixels), at time t (seconds),
   * with alpha a; moves may be empty (then it is the still picture)
   */
  draw(k: number, im: HTMLImageElement, mask: HTMLImageElement | null, moves: Move[], t: number, a: number, r: { x: number; y: number; w: number; h: number }, W: number, H: number) {
    const gl = this.gl;
    const tx = this.ready(k, im, mask);
    if (!tx) return false;
    gl.useProgram(this.prog);
    const X = (px: number) => (px / W) * 2 - 1;
    const Y = (py: number) => 1 - (py / H) * 2;
    const x0 = X(r.x);
    const x1 = X(r.x + r.w);
    const y0 = Y(r.y);
    const y1 = Y(r.y + r.h);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, y0, 0, 0, x1, y0, 1, 0, x0, y1, 0, 1, x1, y1, 1, 1]), gl.STREAM_DRAW);
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(this.aUv);
    gl.vertexAttribPointer(this.aUv, 2, gl.FLOAT, false, 16, 8);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tx.img);
    gl.uniform1i(this.loc.uImg, 0);
    gl.activeTexture(gl.TEXTURE1);
    // without its mask nothing moves: the mask texture is the picture's own, but every move is zero
    gl.bindTexture(gl.TEXTURE_2D, tx.mask ?? tx.img);
    gl.uniform1i(this.loc.uMask, 1);
    gl.uniform2f(this.loc.uSize, tx.w, tx.h);
    // the moves are written for a picture 1600 wide
    const k1600 = tx.w / 1600;
    const A = new Float32Array(16);
    const B = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      const m = tx.mask ? moves[i] : undefined;
      const s = m ? Math.sin((t * (m.f ?? 0.15) + (m.ph ?? 0)) * Math.PI * 2) : 0;
      const up = (s + 1) / 2;
      A[i * 4] = (m?.p[0] ?? 0.5) * tx.w;
      A[i * 4 + 1] = (m?.p[1] ?? 0.5) * tx.h;
      A[i * 4 + 2] = (m?.tx ?? 0) * s * k1600;
      A[i * 4 + 3] = (m?.ty ?? 0) * s * k1600;
      const sc = 1 + (m?.sc ?? 0) * s + (m?.grow ?? 0) * up;
      B[i * 4] = (m?.rot ?? 0) * s + (m?.spin ?? 0) * t;
      B[i * 4 + 1] = sc;
      B[i * 4 + 2] = sc * (1 + (m?.sy ?? 0) * up);
      B[i * 4 + 3] = (m?.glow ?? 0) * up;
    }
    gl.uniform4fv(this.loc.uA, A);
    gl.uniform4fv(this.loc.uB, B);
    gl.uniform1f(this.loc.uAlpha, a);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }

  dispose() {
    const gl = this.gl;
    for (const t of this.tex.values()) {
      gl.deleteTexture(t.img);
      if (t.mask) gl.deleteTexture(t.mask);
    }
    this.tex.clear();
  }
}
