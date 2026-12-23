// 长一棵树。先只长“线”（每根枝一条折线和它的子枝），再从梢往根累加截面积定粗细，最后才铺成网格。
// 花叶以“卡片”记录：挂点、朝向、大小、种类。卡片顺序是打乱的，所以远处只画前一部分就是均匀变稀。
import { type V3, Rng, TAU, add, clamp, cross, dot, lerp, mad, mul, norm, pack4, packDir, perp, sub, turn } from "../core/math";

export type Form = {
  height: number;
  bare: number; // 主干多高以下不分枝（占比）
  limbs: number;
  limbLen: number;
  boughs: number;
  twigs: number;
  cards: number; // 每根小枝的叶卡
  trails: number; // 每根小枝挂花穗的概率
  size: number;
  sway: number; // 主干的弯
};
export const FORMS: Record<"giant" | "middle" | "young", Form> = {
  giant: { height: 24, bare: 0.44, limbs: 9, limbLen: 7.6, boughs: 8, twigs: 7, cards: 15, trails: 1.7, size: 0.5, sway: 0.9 },
  middle: { height: 12.5, bare: 0.36, limbs: 8, limbLen: 4.2, boughs: 6, twigs: 6, cards: 13, trails: 1.0, size: 0.4, sway: 0.6 },
  young: { height: 5.4, bare: 0.22, limbs: 9, limbLen: 2.1, boughs: 5, twigs: 5, cards: 10, trails: 0.25, size: 0.3, sway: 0.25 },
};

type Branch = { pts: V3[]; kids: { at: number; b: Branch }[]; r: number[]; level: number };
export type Tree = {
  barkVerts: ArrayBuffer; // 每顶点 32 字节：pos.xyz, 半径 | 法线, 环向, 沿向, 杂项
  barkIndex: Uint32Array;
  barkCuts: number[]; // 按粗细排好序后，粗于某级的索引个数
  cards: ArrayBuffer; // 每张 32 字节：pos.xyz, 大小 | 轴向, 法向, 随机×4, 种类
  cardCount: number;
  radius: number;
  height: number;
};
const TWIG_AREA = 0.011 ** 2;

export function growTree(form: Form, seed: number): Tree {
  const rng = new Rng(seed * 7919 + 17);
  const cards: { p: V3; axis: V3; nor: V3; size: number; kind: number; deep: number }[] = [];
  const top = form.height;

  const line = (p0: V3, d0: V3, length: number, steps: number, lift: number, wander: number, level: number): Branch => {
    const pts: V3[] = [p0];
    let p = p0,
      d = norm(d0);
    const curl = rng.dir();
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      // 向上长一段再往下垂：lift 由正到负
      const pull = lift * (0.9 - 1.7 * t * t);
      d = norm(add(add(d, [0, 0, pull / steps]), add(mul(rng.dir(), wander), mul(cross(curl, d), (wander * 1.6) / steps))));
      p = mad(p, d, length / steps);
      pts.push(p);
    }
    return { pts, kids: [], r: [], level };
  };
  /** 枝在第 i 点的走向：取它前后的邻点相减，端点处退成单边 */
  const dirAt = ({ pts }: Branch, i: number) => {
    const behind = pts[i - 1] ?? pts[i],
      ahead = pts[i + 1] ?? pts[i];
    return norm(sub(ahead, behind));
  };

  const dress = (b: Branch) => {
    // 小枝：左右交替的叶卡，末梢一张；再垂下几串花穗
    const n = form.cards;
    for (let i = 0; i < n; i++) {
      const f = lerp(0.12, 1, (i + rng.u() * 0.6) / n) * (b.pts.length - 1);
      const k = Math.min(Math.floor(f), b.pts.length - 2);
      const p = mad(b.pts[k], sub(b.pts[k + 1], b.pts[k]), f - k);
      const d = dirAt(b, k);
      const side = mul(norm(cross(d, [0, 0, 1])), i & 1 ? 1 : -1);
      const axis = norm(add(add(mul(d, 0.7), mul(side, i === n - 1 ? 0.1 : 0.95)), add([0, 0, rng.range(-0.35, 0.3)], mul(rng.dir(), 0.35))));
      const flat = norm(add([0, 0, 1], mul(rng.dir(), 0.75)));
      const nor = norm(sub(flat, mul(axis, dot(flat, axis))));
      cards.push({ p, axis, nor, size: form.size * rng.range(0.75, 1.25), kind: 0, deep: 0 });
    }
    let trails = form.trails * rng.range(0.4, 1.6);
    while (trails > rng.u()) {
      trails -= 1;
      const k = 1 + Math.floor(rng.u() * (b.pts.length - 1));
      const p0 = b.pts[Math.min(k, b.pts.length - 1)];
      const links = 1 + Math.floor(rng.u() * 2.4);
      const s = form.size * rng.range(1.2, 2.0);
      for (let j = 0; j < links; j++) {
        const axis = norm([rng.range(-0.1, 0.1), rng.range(-0.1, 0.1), -1]);
        const a = rng.u() * TAU;
        const nor = norm(sub([Math.cos(a), Math.sin(a), 0], mul(axis, dot([Math.cos(a), Math.sin(a), 0], axis))));
        cards.push({ p: [p0[0] + rng.range(-0.04, 0.04), p0[1] + rng.range(-0.04, 0.04), p0[2] - j * s * 0.62], axis, nor, size: s * (1 - 0.18 * j), kind: 1, deep: 0 });
      }
    }
  };

  // 主干：缓缓地扭
  const steps = 16;
  const trunk = line([0, 0, 0], [rng.range(-0.06, 0.06), rng.range(-0.06, 0.06), 1], top * 0.86, steps, 0.25, (0.035 * form.sway * 10) / steps + 0.02, 0);
  const golden = 2.39996;
  const a0 = rng.u() * TAU;
  for (let i = 0; i < form.limbs; i++) {
    const t = i / (form.limbs - 1);
    const f = lerp(form.bare / 0.86, 0.97, Math.pow(t, 0.8)) * steps;
    const k = clamp(Math.floor(f), 1, steps - 1);
    const at = mad(trunk.pts[k], sub(trunk.pts[k + 1] ?? trunk.pts[k], trunk.pts[k]), f - k);
    const az = a0 + i * golden + rng.range(-0.3, 0.3);
    const rise = lerp(0.42, 1.15, t);
    const L = form.limbLen * lerp(1, 0.5, t * t) * rng.range(0.85, 1.12);
    const limb = line(at, [Math.cos(az), Math.sin(az), rise], L, 9, 0.85, 0.075, 1);
    trunk.kids.push({ at: k, b: limb });
    for (let j = 0; j < form.boughs; j++) {
      const u = lerp(0.3, 1, (j + 0.5 * rng.u()) / form.boughs);
      const m = clamp(Math.round(u * 9), 1, 9);
      const d = dirAt(limb, m);
      const side = turn(perp(d), d, 0);
      const flat = norm(cross(d, [0, 0, 1]));
      const out = norm(add(mul(d, 0.62), add(mul(Math.abs(d[2]) > 0.95 ? side : flat, j & 1 ? 0.85 : -0.85), [0, 0, rng.range(-0.1, 0.45)])));
      const bl = L * 0.42 * lerp(1.1, 0.6, u) * rng.range(0.8, 1.2);
      const bough = line(limb.pts[m], out, bl, 6, 0.55, 0.11, 2);
      limb.kids.push({ at: m, b: bough });
      for (let q = 0; q < form.twigs; q++) {
        const v = lerp(0.22, 1, (q + 0.5 * rng.u()) / form.twigs);
        const mm = clamp(Math.round(v * 6), 1, 6);
        const dd = dirAt(bough, mm);
        const fl = norm(cross(dd, [0, 0, 1]));
        const o2 = norm(add(mul(dd, 0.6), add(mul(fl, q & 1 ? 0.8 : -0.8), mul(rng.dir(), 0.35))));
        const tw = line(bough.pts[mm], o2, bl * 0.55 * rng.range(0.7, 1.2), 4, 0.1, 0.13, 3);
        bough.kids.push({ at: mm, b: tw });
        dress(tw);
      }
    }
  }

  // 粗细：每个节点的截面 = 从这里往外的所有子枝截面之和 + 自己的一点
  const thicken = (b: Branch): number => {
    const n = b.pts.length;
    const area = new Array<number>(n).fill(0);
    for (const k of b.kids) area[k.at] += thicken(k.b);
    let s = TWIG_AREA;
    for (let i = n - 1; i >= 0; i--) {
      s += area[i] * 0.52;
      const flare = b.level === 0 ? 1 + 0.75 * Math.exp(-b.pts[i][2] / (top * 0.035)) : 1;
      b.r[i] = Math.sqrt(s) * flare;
    }
    return s;
  };
  thicken(trunk);

  // ---- 网格
  type Tube = { b: Branch; thick: number };
  const tubes: Tube[] = [];
  const walk = (b: Branch) => {
    tubes.push({ b, thick: b.r[0] });
    b.kids.forEach((k) => walk(k.b));
  };
  walk(trunk);
  tubes.sort((x, y) => y.thick - x.thick);
  let nv = 0,
    ni = 0;
  const sides = (t: Tube) => (t.b.level === 0 ? 14 : t.b.level === 1 ? 8 : t.b.level === 2 ? 5 : 3);
  for (const t of tubes) {
    const s = sides(t),
      n = t.b.pts.length;
    nv += (s + 1) * n;
    ni += s * (n - 1) * 6;
  }
  const vb = new ArrayBuffer(nv * 32);
  const vf = new Float32Array(vb),
    vu = new Uint32Array(vb);
  const ib = new Uint32Array(ni);
  let v = 0,
    ix = 0;
  const cuts = [0, 0, 0, 0];
  for (const t of tubes) {
    const s = sides(t),
      { pts, r } = t.b;
    const base = v;
    let n0 = perp(dirAt(t.b, 0));
    let along = 0;
    for (let i = 0; i < pts.length; i++) {
      const d = dirAt(t.b, i);
      n0 = norm(sub(n0, mul(d, dot(n0, d)))); // 平行移动，免得管子自己拧
      const b0 = cross(d, n0);
      if (i) along += Math.hypot(...sub(pts[i], pts[i - 1]));
      for (let k = 0; k <= s; k++) {
        const a = (k / s) * TAU;
        const n = add(mul(n0, Math.cos(a)), mul(b0, Math.sin(a)));
        // 主干带几道浅浅的筋，根部更明显
        const rib = t.b.level === 0 ? 1 + (0.05 + 0.22 * Math.exp(-pts[i][2] / 1.1)) * Math.sin(a * 5 + pts[i][2] * 0.35) : 1;
        const rad = i === pts.length - 1 ? r[i] * 0.4 : r[i] * rib;
        const p = mad(pts[i], n, rad);
        vf.set([p[0], p[1], p[2], r[i]], v * 8);
        vu[v * 8 + 4] = packDir(n);
        vf[v * 8 + 5] = k / s;
        vf[v * 8 + 6] = along;
        vf[v * 8 + 7] = t.b.level;
        v++;
      }
    }
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < s; k++) {
        const a = base + i * (s + 1) + k,
          c = a + s + 1;
        ib.set([a, a + 1, c, c, a + 1, c + 1], ix);
        ix += 6;
      }
    cuts[t.b.level] = ix;
  }
  for (let i = 1; i < 4; i++) cuts[i] = Math.max(cuts[i], cuts[i - 1]);

  // ---- 卡片：越靠树冠里面越暗（用到冠心的相对距离近似），再打乱
  let R = 0;
  for (const c of cards) R = Math.max(R, Math.hypot(c.p[0], c.p[1]));
  const zMid = top * (form.bare + 1) * 0.5,
    zHalf = top * (1 - form.bare) * 0.55;
  for (const c of cards) c.deep = clamp(1 - Math.hypot(c.p[0] / R, c.p[1] / R, (c.p[2] - zMid) / zHalf));
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng.u() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  const cb = new ArrayBuffer(cards.length * 32);
  const cf = new Float32Array(cb),
    cu = new Uint32Array(cb);
  let hi = 0;
  cards.forEach((c, i) => {
    cf.set([...c.p, c.size], i * 8);
    cu[i * 8 + 4] = packDir(c.axis);
    cu[i * 8 + 5] = packDir(c.nor);
    cu[i * 8 + 6] = pack4(rng.u(), rng.u(), rng.u(), c.deep);
    cf[i * 8 + 7] = c.kind;
    hi = Math.max(hi, c.p[2]);
  });
  return { barkVerts: vb, barkIndex: ib, barkCuts: cuts, cards: cb, cardCount: cards.length, radius: R + 1, height: hi + 0.6 };
}
