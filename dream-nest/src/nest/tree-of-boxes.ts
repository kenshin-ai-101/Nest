// 给影子射线用的包围盒树：枝条是胶囊，叶与花是三角形，同在一棵树里。
// 按深度优先摊平，每个节点记着“不进来的话下一个去哪”，着色器遍历时不需要栈。
import { type V3, add, cross, mul, norm } from "../core/math";
import type { LeafBox } from "./bush";
import type { NestGeo } from "./weave";

export type BoxTree = { nodes: Float32Array<ArrayBuffer>; prims: Float32Array<ArrayBuffer>; nodeCount: number; primCount: number };

export function buildTree(G: NestGeo, boxes: LeafBox[], stems: Float32Array): BoxTree {
  const prims: number[] = []; // 每个 12 个数
  const lo: number[] = [],
    hi: number[] = [];
  const capsule = (a: V3, b: V3, r: number) => {
    prims.push(...a, r, b[0] - a[0], b[1] - a[1], b[2] - a[2], 0, 0, 0, 0, 0);
    for (let c = 0; c < 3; c++) lo.push(Math.min(a[c], b[c]) - r), hi.push(Math.max(a[c], b[c]) + r);
  };
  // 第 8 个数：0 胶囊，1 透光的叶，2 不透光的面
  const triangle = (a: V3, b: V3, c: V3, kind = 1) => {
    prims.push(...a, 0, b[0] - a[0], b[1] - a[1], b[2] - a[2], kind, c[0] - a[0], c[1] - a[1], c[2] - a[2], 0);
    for (let k = 0; k < 3; k++) lo.push(Math.min(a[k], b[k], c[k])), hi.push(Math.max(a[k], b[k], c[k]));
  };
  // 枝条每三段并成一节
  const P = G.points;
  for (let s = 0; s < G.strandCount; s++) {
    const a = G.strands[s * 4],
      n = G.strands[s * 4 + 1];
    for (let i = 0; i < n - 1; i += 3) {
      const u = (a + i) * 4,
        v = (a + Math.min(i + 3, n - 1)) * 4;
      capsule([P[u], P[u + 1], P[u + 2]], [P[v], P[v + 1], P[v + 2]], Math.max(P[u + 3], P[v + 3]));
    }
  }
  // 巢壁里的芯子
  const at3 = (i: number): V3 => {
    const k = (i + G.strandPoints) * 4;
    return [P[k], P[k + 1], P[k + 2]];
  };
  for (let i = 0; i < G.coreIndex.length; i += 3) triangle(at3(G.coreIndex[i]), at3(G.coreIndex[i + 1]), at3(G.coreIndex[i + 2]), 2);
  for (let i = 0; i < stems.length; i += 8) capsule([stems[i], stems[i + 1], stems[i + 2]], [stems[i + 4], stems[i + 5], stems[i + 6]], stems[i + 3]);
  for (const b of boxes) {
    if (b.flower) {
      const n = norm(b.nor),
        s = norm(cross(b.axis, n)),
        c = add(b.p, mul(b.axis, b.size * 0.2));
      const q = [0, 1, 2, 3].map((k): V3 => add(c, add(mul(s, Math.cos(k * 1.5708) * b.size * 0.9), mul(n, Math.sin(k * 1.5708) * b.size * 0.9))));
      triangle(q[0], q[1], q[2]);
      triangle(q[0], q[2], q[3]);
      continue;
    }
    const side = norm(cross(b.axis, b.nor)),
      up = cross(side, b.axis);
    const at = (t: number, x: number, z: number): V3 => add(b.p, mul(add(add(mul(b.axis, t), mul(side, x)), mul(up, z)), b.size));
    const base = at(0, 0, 0),
      mid = at(0.55, 0, -0.03),
      tip = at(0.95, 0, -0.16),
      l = at(0.45, -0.28, 0.06),
      r = at(0.45, 0.28, 0.06);
    triangle(base, l, mid);
    triangle(base, mid, r);
    triangle(l, tip, mid);
    triangle(mid, tip, r);
  }

  const n = lo.length / 3;
  const L = new Float32Array(lo),
    H = new Float32Array(hi);
  const order = new Uint32Array(n).map((_, i) => i);
  const nodes: number[] = [];
  const BINS = 12;
  const half = (a: number[], b: number[]) => {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2];
    return x * y + y * z + z * x;
  };
  const cnt = new Uint32Array(BINS);
  const bl = new Float64Array(BINS * 3),
    bh = new Float64Array(BINS * 3);
  const go = (from: number, to: number) => {
    const me = nodes.length / 8;
    const a = [1e9, 1e9, 1e9],
      b = [-1e9, -1e9, -1e9],
      ca = [1e9, 1e9, 1e9],
      cb = [-1e9, -1e9, -1e9];
    for (let i = from; i < to; i++) {
      const k = order[i] * 3;
      for (let c = 0; c < 3; c++) {
        a[c] = Math.min(a[c], L[k + c]);
        b[c] = Math.max(b[c], H[k + c]);
        const m = L[k + c] + H[k + c];
        ca[c] = Math.min(ca[c], m);
        cb[c] = Math.max(cb[c], m);
      }
    }
    nodes.push(...a, 0, ...b, -1);
    const size = to - from;
    let cut = -1;
    if (size > 2) {
      // 按表面积代价挑切面
      let best = size * half(a, b),
        ax = -1,
        at = 0;
      for (let c = 0; c < 3; c++) {
        const w = cb[c] - ca[c];
        if (w < 1e-7) continue;
        cnt.fill(0);
        bl.fill(1e9);
        bh.fill(-1e9);
        for (let i = from; i < to; i++) {
          const k = order[i] * 3;
          const q = Math.min(BINS - 1, Math.floor(((L[k + c] + H[k + c] - ca[c]) / w) * BINS));
          cnt[q]++;
          for (let d = 0; d < 3; d++) {
            if (L[k + d] < bl[q * 3 + d]) bl[q * 3 + d] = L[k + d];
            if (H[k + d] > bh[q * 3 + d]) bh[q * 3 + d] = H[k + d];
          }
        }
        const right = new Float64Array(BINS);
        let u = [1e9, 1e9, 1e9],
          v = [-1e9, -1e9, -1e9],
          m = 0;
        for (let q = BINS - 1; q > 0; q--) {
          m += cnt[q];
          for (let d = 0; d < 3; d++) (u[d] = Math.min(u[d], bl[q * 3 + d])), (v[d] = Math.max(v[d], bh[q * 3 + d]));
          right[q] = m ? m * half(u, v) : 1e18;
        }
        (u = [1e9, 1e9, 1e9]), (v = [-1e9, -1e9, -1e9]), (m = 0);
        for (let q = 0; q < BINS - 1; q++) {
          m += cnt[q];
          for (let d = 0; d < 3; d++) (u[d] = Math.min(u[d], bl[q * 3 + d])), (v[d] = Math.max(v[d], bh[q * 3 + d]));
          if (!m || m === size) continue;
          const cost = m * half(u, v) + right[q + 1];
          if (cost < best || ax < 0) (best = cost), (ax = c), (at = ca[c] + (w * (q + 1)) / BINS);
        }
      }
      if (ax >= 0) {
        let i = from,
          j = to - 1;
        while (i <= j) {
          const k = order[i] * 3;
          if (L[k + ax] + H[k + ax] < at) i++;
          else {
            const t = order[i];
            order[i] = order[j];
            order[j--] = t;
          }
        }
        cut = i;
      }
      if (cut <= from || cut >= to) cut = (from + to) >> 1;
    }
    if (cut < 0) nodes[me * 8 + 7] = from * 4 + size;
    else {
      go(from, cut);
      go(cut, to);
    }
    nodes[me * 8 + 3] = nodes.length / 8;
  };
  go(0, n);
  const out = new Float32Array(n * 12);
  for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) out[i * 12 + k] = prims[order[i] * 12 + k];
  return { nodes: new Float32Array(nodes), prims: out, nodeCount: nodes.length / 8, primCount: n };
}
