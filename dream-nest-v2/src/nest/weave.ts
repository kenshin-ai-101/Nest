// 编一只巢：7674 根枝条。每根是在剖面坐标 (θ, s, 埋深) 里的一条带惯性的随机游走：
// 绕着轴走，慢慢爬上爬下；埋深一起一伏，于是和别的枝条交错压过；两头可能离开巢面笔直翘出去。
import { type V3, Rng, TAU, add, clamp, lerp, mad, mul, norm, pack4, sub } from "../core/math";
import { ARC, S, TABLE, distanceTable, onProfile } from "./profile";

type Kind = {
  n: number;
  len: [number, number]; // 米
  step: number;
  s: [number, number]; // 起点在剖面上的范围
  depth: [number, number]; // 埋深，正为埋进巢壁
  weave: number; // 起伏幅度
  tilt: number; // 相对“水平一圈”的倾斜
  kink: number; // 折弯的概率
  wander: number;
  r: [number, number];
  taper: number;
  stray: [number, number, number]; // 两头翘出的概率、最短、最长
  tones: [V3, number][];
  gloss: number;
};
const BARK: [V3, number][] = [[[0.115, 0.062, 0.034], 3], [[0.165, 0.1, 0.052], 3], [[0.072, 0.043, 0.027], 2], [[0.21, 0.135, 0.078], 1.5], [[0.15, 0.066, 0.032], 2], [[0.27, 0.185, 0.105], 0.9]];
const STRAW: [V3, number][] = [[[0.41, 0.275, 0.125], 2], [[0.29, 0.185, 0.082], 2], [[0.53, 0.385, 0.185], 1], [[0.165, 0.095, 0.042], 1.5]];
const ROOT: [V3, number][] = [[[0.052, 0.031, 0.02], 3], [[0.09, 0.052, 0.03], 3], [[0.135, 0.082, 0.047], 2], [[0.27, 0.175, 0.083], 0.7]];

export const KINDS: Record<string, Kind> = {
  twig: { n: 1420, len: [0.13, 0.36], step: 0.0068, s: [0.08, S.rim + 0.03], depth: [0, 0.011], weave: 0.004, tilt: 0.26, kink: 0.035, wander: 0.022, r: [0.0004, 0.00095], taper: 0.45, stray: [0.2, 0.01, 0.075], tones: BARK, gloss: 0.5 },
  loose: { n: 270, len: [0.14, 0.42], step: 0.0072, s: [0.14, S.rim + 0.05], depth: [-0.015, -0.003], weave: 0.006, tilt: 0.34, kink: 0.04, wander: 0.035, r: [0.00045, 0.001], taper: 0.45, stray: [0.34, 0.03, 0.12], tones: BARK, gloss: 0.6 },
  straw: { n: 1210, len: [0.14, 0.33], step: 0.0062, s: [0.16, S.rim + 0.05], depth: [-0.002, 0.007], weave: 0.0026, tilt: 0.24, kink: 0, wander: 0.02, r: [0.00022, 0.00044], taper: 0.6, stray: [0.14, 0.01, 0.05], tones: STRAW, gloss: 0.9 },
  lining: { n: 3170, len: [0.1, 0.28], step: 0.0058, s: [S.rim - 0.01, 0.93], depth: [-0.0015, 0.004], weave: 0.0013, tilt: 0.14, kink: 0, wander: 0.018, r: [0.00016, 0.00032], taper: 0.3, stray: [0, 0, 0], tones: ROOT, gloss: 0.7 },
  pad: { n: 1580, len: [0.05, 0.11], step: 0.0055, s: [0.86, 1], depth: [-0.002, 0.0018], weave: 0.001, tilt: 1.2, kink: 0, wander: 0.05, r: [0.00016, 0.00032], taper: 0.3, stray: [0, 0, 0], tones: ROOT, gloss: 0.7 },
  across: { n: 24, len: [0.12, 0.24], step: 0.008, s: [S.rim, S.rim], depth: [0, 0], weave: 0, tilt: 0, kink: 0, wander: 0, r: [0.0007, 0.0014], taper: 0.4, stray: [0, 0, 0], tones: BARK, gloss: 0.5 },
};
export const STRANDS = Object.values(KINDS).reduce((a, k) => a + k.n, 0);

export type NestGeo = {
  points: Float32Array<ArrayBuffer>; // xyz, 半径（后面跟着芯子的顶点）
  info: Uint32Array<ArrayBuffer>; // 每点两个 u32：枝号 | 是否末点<<31；遮蔽、深浅、光泽、类
  strands: Uint32Array<ArrayBuffer>; // 每枝：起点、点数、颜色 rgba8、类
  lengths: Float32Array<ArrayBuffer>;
  strandCount: number;
  strandPoints: number; // 枝条点的个数
  coreIndex: Uint32Array;
  coreCount: number;
};

/** 表里双线性取距离，比逐段求快得多 */
const near = (t: Float32Array, rho: number, z: number) => {
  const x = clamp((rho / TABLE.rho) * (TABLE.w - 1), 0, TABLE.w - 1.001),
    y = clamp(((z - TABLE.z0) / (TABLE.z1 - TABLE.z0)) * (TABLE.h - 1), 0, TABLE.h - 1.001);
  const i = Math.floor(x),
    j = Math.floor(y),
    a = j * TABLE.w + i;
  return lerp(lerp(t[a], t[a + 1], x - i), lerp(t[a + TABLE.w], t[a + TABLE.w + 1], x - i), y - j);
};

/** 巢面不是完美的旋转体：几道缓坡让它歪一点 */
const lump = (th: number, s: number) => 0.0042 * Math.sin(th * 2 + 0.7) * Math.sin(s * 5) + 0.0034 * Math.sin(th * 3 - 1.1 + s * 6) + 0.0018 * Math.sin(th * 7 + s * 19) + 0.0011 * Math.sin(th * 13 - s * 31);
const place = (th: number, s: number, depth: number): V3 => {
  const [r, z, nr, nz] = onProfile(s);
  const o = lump(th, s) - depth;
  const rr = r + nr * o;
  return [rr * Math.cos(th), rr * Math.sin(th) * 0.97, z + nz * o + 0.0035 * Math.sin(th * 3 + 1) * clamp(z / 0.05)];
};

export function weave(seed = 24): NestGeo {
  const rng = new Rng(seed);
  const table = distanceTable();
  const pts: number[] = [];
  const info: number[] = [];
  const strands: number[] = [];
  const lengths: number[] = [];
  let count = 0;

  const commit = (line: V3[], k: Kind, id: number) => {
    // 一点点不在巢面上的微弯
    const amp = k.r[0] * 0.7;
    let off: V3 = [0, 0, 0];
    const start = pts.length / 4;
    const total = k.tones.reduce((a, t) => a + t[1], 0);
    let pick = rng.u() * total,
      tone = k.tones[0][0];
    for (const [c, w] of k.tones) {
      if (pick < w) {
        tone = c;
        break;
      }
      pick -= w;
    }
    const bright = rng.range(0.75, 1.28);
    const r0 = rng.range(...k.r) * (id === 0 && rng.u() < 0.08 ? 1.7 : 1);
    let l = 0;
    line.forEach((p0, i) => {
      off = add(mul(off, 0.8), mul(rng.dir(), amp));
      const p = add(p0, off);
      const t = i / (line.length - 1);
      const r = r0 * (1 - k.taper * t) * (i === line.length - 1 ? 0.6 : 1);
      if (i) l += Math.hypot(...sub(p, pts.slice(-4, -1) as V3));
      pts.push(p[0], p[1], p[2], r);
      // 遮蔽：埋在壁里多深，以及杯里能看到多少天
      const rho = Math.hypot(p[0], p[1]);
      const d = near(table, rho, p[2]);
      const inCup = rho < 0.095 && p[2] < 0.045 ? clamp((0.045 - p[2]) / 0.07) : 0;
      const under = clamp((-0.02 - p[2]) / 0.06) * 0.35;
      const open = lerp(0.2, 1, clamp(1 + d / 0.0075)) * (1 - 0.62 * inCup) * (1 - under);
      info.push((count | (i === line.length - 1 ? 0x80000000 : 0)) >>> 0, pack4(open, rng.u(), k.gloss, id / 8));
    });
    const c = tone.map((x) => Math.sqrt(clamp(x * bright)));
    strands.push(start, line.length, pack4(c[0], c[1], c[2], rng.u()), id);
    lengths.push(l);
    count++;
  };

  Object.entries(KINDS).forEach(([name, k], id) => {
    for (let i = 0; i < k.n; i++) {
      if (name === "across") {
        // 横搭在巢沿上的几根
        const a = rng.u() * TAU,
          b = a + rng.sign() * rng.range(0.6, 1.7);
        const p0: V3 = [Math.cos(a) * rng.range(0.085, 0.125), Math.sin(a) * rng.range(0.085, 0.125), 0.053 + rng.u() * 0.006];
        const p1: V3 = [Math.cos(b) * rng.range(0.085, 0.125), Math.sin(b) * rng.range(0.085, 0.125), 0.053 + rng.u() * 0.006];
        const line: V3[] = [];
        for (let j = 0; j <= 16; j++) {
          const t = lerp(-0.2, 1.2, j / 16);
          line.push(add(add(p0, mul(sub(p1, p0), t)), [0, 0, 0.006 * Math.sin(Math.PI * clamp(t))]));
        }
        commit(line, k, id);
        continue;
      }
      const L = rng.range(...k.len),
        n = Math.max(6, Math.round(L / k.step));
      let th = rng.u() * TAU,
        s = rng.range(...k.s),
        tilt = rng.g() * k.tilt;
      const spin = rng.sign(),
        depth = rng.range(...k.depth);
      const lam = rng.range(0.035, 0.1),
        ph = rng.u() * TAU;
      let drift = 0;
      const line: V3[] = [];
      const fan = name === "pad" ? rng.u() * TAU : 0;
      let pad: V3 = [Math.cos(th) * 0.045 * Math.sqrt(rng.u()), Math.sin(th) * 0.045 * Math.sqrt(rng.u()), 0];
      let dir = fan;
      for (let j = 0; j < n; j++) {
        const wavy = depth + k.weave * Math.sin((j * k.step * TAU) / lam + ph);
        if (name === "pad") {
          // 杯底靠近轴，绕圈没有意义：直接在平面上走，再落到杯底
          dir += rng.g() * 0.09;
          pad = add(pad, [Math.cos(dir) * k.step, Math.sin(dir) * k.step, 0]);
          const rho = Math.min(Math.hypot(pad[0], pad[1]), 0.075);
          const a = Math.atan2(pad[1], pad[0]);
          let q = 1;
          while (q > S.rim + 0.05 && onProfile(q)[0] < rho) q -= 0.012;
          line.push(place(a, q, wavy));
          continue;
        }
        line.push(place(th, s, wavy));
        if (rng.u() < k.kink) tilt += rng.g() * 0.3;
        drift = drift * 0.9 + rng.g() * k.wander;
        tilt = clamp(tilt * 0.985 + drift, -1.1, 1.1);
        const rho = Math.max(onProfile(s)[0], 0.028);
        th += (spin * Math.cos(tilt) * k.step) / rho;
        s += (Math.sin(tilt) * k.step) / ARC;
        // 留在自己的地盘里：碰到边界就折回来
        if (s < k.s[0] || s > k.s[1]) {
          tilt = -tilt * 0.6;
          s = clamp(s, k.s[0], k.s[1]);
        }
      }
      // 两头翘出去
      const [p, a, b] = k.stray;
      for (const end of [0, 1]) {
        if (rng.u() >= p) continue;
        const m = line.length;
        const tip = end ? line[m - 1] : line[0],
          inner = end ? line[m - 3] : line[2];
        const out = norm([tip[0], tip[1], tip[2] > 0.03 ? 0.09 : 0.01]);
        let d = norm(add(norm(sub(tip, inner)), mul(out, rng.range(-0.05, 0.3))));
        let q = tip;
        const steps = Math.round((a + (b - a) * rng.u() ** 1.6) / k.step);
        for (let j = 0; j < steps; j++) {
          d = norm(add(d, [0, 0, -0.012]));
          q = mad(q, d, k.step);
          if (end) line.push(q);
          else line.unshift(q);
        }
      }
      commit(line, k, id);
    }
  });
  const strandPoints = pts.length / 4;

  // ---- 芯子：剖面收进去一层的旋转面，挡住枝条之间漏过来的光
  const RINGS = 56,
    SPOKES = 96;
  const coreIndex: number[] = [];
  for (let i = 0; i <= RINGS; i++)
    for (let j = 0; j < SPOKES; j++) {
      const p = place((j / SPOKES) * TAU, i / RINGS, 0.0095);
      pts.push(...p, 0);
      info.push(0x40000000, pack4(0.25, 0, 0, 1));
      if (i < RINGS) {
        const a = i * SPOKES + j,
          b = i * SPOKES + ((j + 1) % SPOKES);
        coreIndex.push(a, b, a + SPOKES, a + SPOKES, b, b + SPOKES);
      }
    }
  return {
    points: new Float32Array(pts),
    info: new Uint32Array(info),
    strands: new Uint32Array(strands),
    lengths: new Float32Array(lengths),
    strandCount: count,
    strandPoints,
    coreIndex: new Uint32Array(coreIndex),
    coreCount: pts.length / 4 - strandPoints,
  };
}
