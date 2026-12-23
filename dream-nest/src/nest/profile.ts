// 巢的形状：不用三维公式，而是一条闭合的二维剖面曲线（半径 ρ、高度 z）绕轴一周。
// 枝条就写在“剖面弧长 s + 绕轴角 θ + 埋深 d”这个坐标系里；到剖面的有符号距离烘成一张小表，着色器里直接查。
import { clamp } from "../core/math";

/** 外底 → 外壁 → 巢沿 → 内壁 → 杯底，首尾都在轴上 */
const KNOTS: [number, number][] = [
  [0.0, -0.074], [0.045, -0.071], [0.088, -0.054], [0.119, -0.022], [0.129, 0.012], [0.122, 0.040],
  [0.106, 0.054], [0.090, 0.047], [0.079, 0.022], [0.062, -0.004], [0.034, -0.0185], [0.0, -0.022],
];
const N = 400;
const curve: [number, number][] = [];
const arc: number[] = [0];
{
  const at = (i: number) => KNOTS[Math.max(0, Math.min(KNOTS.length - 1, i))];
  const M = KNOTS.length - 1;
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * M,
      k = Math.min(Math.floor(u), M - 1),
      t = u - k;
    const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    curve.push([Math.max(0, f(0)), f(1)]);
    if (i) arc.push(arc[i - 1] + Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]));
  }
}
export const ARC = arc[N];
/** 几个有名字的位置（弧长占比） */
export const S = (() => {
  let rim = 0,
    wide = 0;
  curve.forEach(([r, z], i) => {
    if (z > curve[rim][1]) rim = i;
    if (r > curve[wide][0]) wide = i;
  });
  return { rim: arc[rim] / ARC, wide: arc[wide] / ARC };
})();

/** 弧长占比 s 处的点与外法线（ρ, z, nρ, nz） */
export function onProfile(s: number): [number, number, number, number] {
  const want = clamp(s) * ARC;
  let lo = 0,
    hi = N;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (arc[m] <= want) lo = m;
    else hi = m;
  }
  const k = clamp((want - arc[lo]) / Math.max(arc[hi] - arc[lo], 1e-9));
  const p = curve[lo],
    q = curve[hi];
  const a = curve[Math.max(0, lo - 3)],
    b = curve[Math.min(N, hi + 3)];
  let tx = b[0] - a[0],
    tz = b[1] - a[1];
  const l = Math.hypot(tx, tz);
  (tx /= l), (tz /= l);
  return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, tz, -tx];
}

/** 到巢实体的有符号距离，里面为负 */
export function distance(rho: number, z: number): number {
  let best = 1e9,
    inside = false;
  for (let i = 0; i < N; i++) {
    const [ax, az] = curve[i],
      [bx, bz] = curve[i + 1];
    const ex = bx - ax,
      ez = bz - az,
      px = rho - ax,
      pz = z - az;
    const h = clamp((px * ex + pz * ez) / Math.max(ex * ex + ez * ez, 1e-12));
    best = Math.min(best, Math.hypot(px - ex * h, pz - ez * h));
    if (az > z !== bz > z && rho < ax + ((z - az) / (bz - az)) * ex) inside = !inside;
  }
  // 轴上那一段也算边界（剖面在 ρ=0 处闭合）
  const [, z0] = curve[0],
    [, z1] = curve[N];
  if (z0 > z !== z1 > z && rho < 0) inside = !inside;
  return inside ? -best : best;
}

export const TABLE = { w: 96, h: 96, rho: 0.24, z0: -0.16, z1: 0.16 };
export function distanceTable(): Float32Array<ArrayBuffer> {
  const { w, h, rho, z0, z1 } = TABLE;
  const t = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) t[j * w + i] = distance((i / (w - 1)) * rho, z0 + ((z1 - z0) * j) / (h - 1));
  return t;
}
export const TABLE_WGSL = /* wgsl */ `
fn nestCell(i: vec2i) -> f32 { let c = clamp(i, vec2i(0), vec2i(${TABLE.w - 1}, ${TABLE.h - 1})); return nestTable[c.y * ${TABLE.w} + c.x]; }
/// 到巢壁的有符号距离（米），里面为负
fn nestDistance(p: vec3f) -> f32 {
  let q0 = vec2f(length(p.xy) / ${TABLE.rho} * ${TABLE.w - 1}.0, (p.z - (${TABLE.z0})) / ${(TABLE.z1 - TABLE.z0).toFixed(4)} * ${TABLE.h - 1}.0);
  let q = clamp(q0, vec2f(0.0), vec2f(${TABLE.w - 1}.0, ${TABLE.h - 1}.0));
  let i = vec2i(floor(q)); let f = q - floor(q);
  let a = mix(nestCell(i), nestCell(i + vec2i(1, 0)), f.x);
  let b = mix(nestCell(i + vec2i(0, 1)), nestCell(i + vec2i(1, 1)), f.x);
  return mix(a, b, f.y) + length(q0 - q) * ${(TABLE.rho / (TABLE.w - 1)).toFixed(6)};
}`;
