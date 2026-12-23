// 把空间翻过来：三维空间的全部共形变换（莫比乌斯变换）就是五维闵氏空间里的 5×5 洛伦兹矩阵。
// 点 u 提升为类光向量 X = (u, (|u|²-1)/2, (|u|²+1)/2)，乘矩阵，再除以 X₅-X₄ 落回来；
// 那个除数的倒数正好是该处长度放大的倍数。于是翻转、双转、螺旋、漂移是同一段着色器配不同的矩阵，
// 逆变换就是矩阵的逆，用来给灌木让位。
export type M5 = number[]; // 行主序 25 个数

const I = (): M5 => Array.from({ length: 25 }, (_, i) => (i % 6 === 0 ? 1 : 0));
const mul = (a: M5, b: M5): M5 => {
  const o = new Array(25).fill(0);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) for (let k = 0; k < 5; k++) o[r * 5 + c] += a[r * 5 + k] * b[k * 5 + c];
  return o;
};
/** (i, j) 平面里转 a */
const rot = (i: number, j: number, a: number): M5 => {
  const m = I(),
    c = Math.cos(a),
    s = Math.sin(a);
  m[i * 5 + i] = m[j * 5 + j] = c;
  m[i * 5 + j] = -s;
  m[j * 5 + i] = s;
  return m;
};
/** 第 i 轴与“时间”轴之间的推进，快度 h */
const boost = (i: number, h: number): M5 => {
  const m = I();
  m[i * 5 + i] = m[24] = Math.cosh(h);
  m[i * 5 + 4] = m[20 + i] = Math.sinh(h);
  return m;
};
/** 洛伦兹矩阵的逆：转置并翻转时间分量的符号 */
export const inverse = (m: M5): M5 => {
  const o = new Array(25);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) o[r * 5 + c] = m[c * 5 + r] * (r === 4 ? -1 : 1) * (c === 4 ? -1 : 1);
  return o;
};
/** 均匀放大 k 倍也是一个推进（第 4 轴） */
const scale = (k: number) => boost(3, Math.log(k));

export const TURNS = [
  { id: "evert", name: "翻转", hint: "杯中的空气翻到无穷远，再翻回来" },
  { id: "clifford", name: "双转", hint: "一边翻一边沿 Hopf 圆滑动" },
  { id: "loxodrome", name: "螺旋", hint: "绕轴上两个不动点旋进旋出" },
  { id: "drift", name: "漂移", hint: "在双曲球里漂向地平线" },
  { id: "wring", name: "拧转", hint: "像拧毛巾，不保角，作对照" },
] as const;
export type Turn = (typeof TURNS)[number]["id"];

/** 相位 0..2π，两端都是恒等 */
export function matrixOf(kind: Turn, ph: number): M5 {
  switch (kind) {
    case "evert":
      return rot(2, 3, ph);
    case "clifford":
      return mul(rot(0, 1, ph), rot(2, 3, ph));
    case "loxodrome": {
      const h = 1.25 * Math.sin(ph / 2);
      const k = 0.72; // 不动点在圆心上下 0.72 个单位
      return mul(scale(k), mul(mul(rot(0, 1, ph), boost(2, h)), scale(1 / k)));
    }
    case "drift": {
      // 半径 2 个单位的庞加莱球里平移
      const h = 1.9 * Math.sin(ph / 2) ** 2;
      const k = 2;
      const go = mul(mul(rot(0, 1, ph), boost(0, h)), rot(0, 1, -ph));
      return mul(scale(k), mul(go, scale(1 / k)));
    }
    default:
      return I();
  }
}
export const CENTRE = [0, 0, 0.02] as const;
export const UNIT = 0.085;

/** 从 E.page[at] 起放 7 个 vec4：矩阵按列，每列 5 个数 */
export function packM5(m: M5, wring: number): number[] {
  const o: number[] = [];
  for (let c = 0; c < 5; c++) for (let r = 0; r < 5; r++) o.push(m[r * 5 + c]);
  o.push(wring, 0, 0);
  return o;
}
/** 着色器：xyz 去处，w 长度放大倍数 */
export const CONFORMAL_WGSL = /* wgsl */ `
fn m5(at: i32, i: i32) -> f32 { return E.page[at + i / 4][i % 4]; }
fn conform(p: vec3f, at: i32) -> vec4f {
  let c = vec3f(${CENTRE.join(", ")});
  let u = (p - c) / ${UNIT};
  let q = dot(u, u);
  var X = array<f32, 5>(u.x, u.y, u.z, (q - 1.0) * 0.5, (q + 1.0) * 0.5);
  var Y = array<f32, 5>(0.0, 0.0, 0.0, 0.0, 0.0);
  for (var k = 0; k < 5; k++) { for (var r = 0; r < 5; r++) { Y[r] += m5(at, k * 5 + r) * X[k]; } }
  let lam = 1.0 / max(Y[4] - Y[3], 1e-6);
  var o = vec3f(Y[0], Y[1], Y[2]) * lam * ${UNIT};
  let a = o.x * m5(at, 25);
  o = vec3f(o.x, cos(a) * o.y - sin(a) * o.z, sin(a) * o.y + cos(a) * o.z);
  return vec4f(o + c, lam);
}`;
export function conformCPU(p: readonly number[], m: M5, wring: number): [number, number, number, number] {
  const u = p.map((x, i) => (x - CENTRE[i]) / UNIT);
  const q = u[0] ** 2 + u[1] ** 2 + u[2] ** 2;
  const X = [u[0], u[1], u[2], (q - 1) / 2, (q + 1) / 2];
  const Y = [0, 1, 2, 3, 4].map((r) => X.reduce((s, x, k) => s + m[r * 5 + k] * x, 0));
  const lam = 1 / Math.max(Y[4] - Y[3], 1e-6);
  const x = Y[0] * lam * UNIT,
    y = Y[1] * lam * UNIT,
    z = Y[2] * lam * UNIT;
  const a = x * wring;
  return [x + CENTRE[0], Math.cos(a) * y - Math.sin(a) * z + CENTRE[1], Math.sin(a) * y + Math.cos(a) * z + CENTRE[2], lam];
}
