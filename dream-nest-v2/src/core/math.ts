// 小型数学库：列主序 4x4 矩阵、三维向量、可复现的随机数。全部坐标系 z 朝上，深度范围 0..1。
export type V3 = [number, number, number];
export type M4 = Float32Array<ArrayBuffer>;
export const TAU = Math.PI * 2;

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const mad = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mod = (x: number, m: number) => ((x % m) + m) % m;

/** 任取一个与 n 垂直的单位向量 */
export const perp = (n: V3): V3 => norm(Math.abs(n[2]) < 0.9 ? cross(n, [0, 0, 1]) : cross(n, [1, 0, 0]));
/** 绕单位轴 k 转 a 弧度 */
export const turn = (v: V3, k: V3, a: number): V3 => {
  const c = Math.cos(a),
    s = Math.sin(a),
    d = dot(k, v) * (1 - c),
    x = cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d];
};

export function mat(): M4 {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}
export function mulM(a: M4, b: M4): M4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
/** 视图矩阵；right/up/fwd 一并返回 */
export function view(eye: V3, at: V3, upHint: V3 = [0, 0, 1]) {
  const f = norm(sub(at, eye));
  const r = norm(cross(f, Math.abs(dot(f, upHint)) > 0.999 ? [0, 1, 0] : upHint));
  const u = cross(r, f);
  const m = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]);
  return { m, r, u, f };
}
export function perspective(tanY: number, aspect: number, near: number, far: number): M4 {
  const m = new Float32Array(16);
  m[0] = 1 / (tanY * aspect);
  m[5] = 1 / tanY;
  m[10] = far / (near - far);
  m[11] = -1;
  m[14] = (near * far) / (near - far);
  return m;
}
/** 正交投影：半宽 hx、半高 hy，深度 [n, f] */
export function ortho(hx: number, hy: number, n: number, f: number): M4 {
  const m = new Float32Array(16);
  m[0] = 1 / hx;
  m[5] = 1 / hy;
  m[10] = 1 / (n - f);
  m[14] = n / (n - f);
  m[15] = 1;
  return m;
}

/** 可复现的随机源（splitmix 式 32 位混合） */
export class Rng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  u(): number {
    this.s = (this.s + 0x9e3779b9) >>> 0;
    let z = this.s;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    return ((z ^ (z >>> 15)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) {
    return a + (b - a) * this.u();
  }
  /** 标准正态 */
  g(): number {
    return Math.sqrt(-2 * Math.log(1 - this.u())) * Math.cos(TAU * this.u());
  }
  sign() {
    return this.u() < 0.5 ? -1 : 1;
  }
  dir(): V3 {
    const z = this.range(-1, 1),
      a = this.u() * TAU,
      r = Math.sqrt(1 - z * z);
    return [r * Math.cos(a), r * Math.sin(a), z];
  }
}

/** 单位向量压成一个 u32（八面体映射，各 16 位） */
export function packDir(v: V3): number {
  const s = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) || 1;
  let x = v[0] / s,
    y = v[1] / s;
  if (v[2] < 0) {
    const ox = x;
    x = (1 - Math.abs(y)) * (ox >= 0 ? 1 : -1);
    y = (1 - Math.abs(ox)) * (y >= 0 ? 1 : -1);
  }
  const q = (t: number) => Math.round((t * 0.5 + 0.5) * 65535);
  return (q(x) | (q(y) << 16)) >>> 0;
}
export const pack4 = (a: number, b: number, c: number, d: number) => {
  const q = (t: number) => Math.round(clamp(t) * 255);
  return (q(a) | (q(b) << 8) | (q(c) << 16) | (q(d) << 24)) >>> 0;
};
