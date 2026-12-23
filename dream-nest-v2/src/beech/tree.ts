// 一棵水青冈。先从干顶弓出几根粗壮的大枝，里半段是光的，外半段挂着大小不一的叶云；
// 叶云里撒满“光点”，枝梢朝着各自最近的光点一步步长过去，够到就熄掉，
// 长完再从梢往根累加粗细。光点聚成一团一团，所以枝条内侧是光的，叶子成云地长在外头，正是密林里水青冈的样子。
import { type V3, Rng, TAU, add, clamp, cross, dot, len, lerp, mad, mul, norm, pack4, packDir, perp, smooth as smoothstep, sub } from "../core/math";
import type { Tree } from "../forest/tree";

export type BeechForm = {
  height: number;
  fork: number; // 多高开始分叉（占比）
  radius: number; // 树冠半径
  trunk: number; // 干的半径
  limbs: number; // 几根大枝
  rise: [number, number]; // 大枝离竖直多少弧度：最上一根、最下一根
  bare: number; // 大枝靠里多长一段不长叶
  cloud: [number, number]; // 叶云半径
  flat: number; // 叶云压扁多少：林下的小树把叶摊成一层层
  lights: number; // 每团多少个光点
  step: number;
  shoots: number; // 每个梢节点长几根叶枝
  shoot: number; // 叶枝长
  size: number; // 叶卡大小
  tip: number; // 末梢半径
};
export const BEECH: Record<"tall" | "middle" | "sapling", BeechForm> = {
  tall: { height: 25, fork: 0.42, radius: 7.6, trunk: 0.38, limbs: 7, rise: [0.2, 0.72], bare: 0.42, cloud: [1.0, 1.75], flat: 0.62, lights: 60, step: 0.44, shoots: 2.8, shoot: 0.95, size: 0.44, tip: 0.0095 },
  middle: { height: 11.5, fork: 0.26, radius: 4.6, trunk: 0.17, limbs: 7, rise: [0.3, 0.9], bare: 0.32, cloud: [0.7, 1.2], flat: 0.5, lights: 40, step: 0.32, shoots: 2.6, shoot: 0.7, size: 0.38, tip: 0.007 },
  sapling: { height: 5.6, fork: 0.16, radius: 1.8, trunk: 0.055, limbs: 8, rise: [0.35, 1.05], bare: 0.22, cloud: [0.42, 0.75], flat: 0.3, lights: 22, step: 0.2, shoots: 2.0, shoot: 0.46, size: 0.3, tip: 0.0045 },
};

type Knot = { p: V3; up: number; kids: number[]; r: number; reach: number; buds: boolean; least: number }; // up：父节点；reach：到最远梢还有几步；buds：能不能再抽枝；least：至少多粗

export function growBeech(form: BeechForm, seed: number): Tree {
  const rng = new Rng(seed * 104729 + 31);
  const H = form.height,
    forkZ = H * form.fork;
  const knots: Knot[] = [];
  const grow = (p: V3, up: number, buds = true, least = 0) => {
    knots.push({ p, up, kids: [], r: 0, reach: 0, buds, least });
    if (up >= 0) knots[up].kids.push(knots.length - 1);
    return knots.length - 1;
  };

  // ---- 主干：微微倾斜，一两个缓弯
  const lean = rng.u() * TAU,
    bow = rng.u() * TAU;
  let last = -1;
  const boleSteps = Math.ceil((forkZ + H * 0.1) / form.step);
  for (let i = 0; i <= boleSteps; i++) {
    const z = i * form.step,
      t = z / H;
    const x = Math.cos(lean) * 0.05 * z + Math.cos(bow) * Math.sin(t * 5.2) * H * 0.012;
    const y = Math.sin(lean) * 0.05 * z + Math.sin(bow) * Math.sin(t * 5.2 + 0.6) * H * 0.012;
    last = grow([x, y, z], last, false, form.trunk * (1 - 0.3 * (i / boleSteps)));
  }

  // ---- 大枝：从干顶一段上绕着分出，先斜着挑起，再往外弓，末段又抬头找光；半路各自再分一两回叉
  const lights: V3[] = [];
  const cloud = (mid: V3, R: number) => {
    const n = Math.round(form.lights * (R / form.cloud[1]) ** 2 + 6);
    for (let i = 0; i < n; i++) {
      const d = rng.dir(),
        r = R * Math.cbrt(rng.u());
      // 压成两三层平台
      const layer = (Math.round(((d[2] * r) / R) * 2.2) / 2.2) * R;
      lights.push(add(mid, [d[0] * r, d[1] * r, lerp(d[2] * r, layer, 0.6) * form.flat]));
    }
  };
  const limb = (from: number, d0: V3, length: number, thick: number, order: number) => {
    const n = Math.max(5, Math.round(length / form.step));
    const wave = rng.u() * TAU,
      pace = rng.range(1.0, 1.7);
    let k = from,
      d = d0;
    const chain: number[] = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const side = norm(cross(d, [0, 0, 1]));
      const out = norm([d[0], d[1], 0.001]);
      const sway = Math.sin(wave + t * TAU * pace) * 0.075;
      const lift = lerp(-0.022, 0.05, smoothstep(0.3, 0.9, t));
      d = norm(add(add(d, mul(side, sway)), add(mul(out, 0.035 * (1 - t)), mul(rng.dir(), 0.05))));
      const q = knots[k].p,
        edge = Math.max(0, Math.hypot(q[0], q[1]) / form.radius - 0.55);
      d = norm(add(d, [-q[0] / form.radius * edge * 0.16, -q[1] / form.radius * edge * 0.16, lift + edge * 0.1]));
      const p = mad(knots[k].p, d, form.step);
      if (p[2] > H * 0.97) d = norm([d[0], d[1], 0.05]);
      k = grow(p, k, t > form.bare, thick * Math.pow(1 - 0.93 * t, 0.85));
      chain.push(k);
    }
    // 分叉
    const forks = order === 0 ? (rng.u() < 0.45 ? 2 : 1) : order === 1 && rng.u() < 0.5 ? 1 : 0;
    for (let f = 0; f < forks; f++) {
      const at = Math.floor(n * rng.range(0.28, 0.6)),
        K = chain[at];
      const w = norm(sub(knots[K].p, knots[knots[K].up].p));
      const a = perp(w),
        b = cross(w, a),
        turn = rng.u() * TAU,
        open = rng.range(0.45, 0.8);
      const go = norm(add(mul(w, Math.cos(open)), mul(add(mul(a, Math.cos(turn)), mul(b, Math.sin(turn))), Math.sin(open))));
      limb(K, norm([go[0], go[1], Math.max(go[2], 0.3)]), length * rng.range(0.42, 0.62), knots[K].least * 0.72, order + 1);
    }
    // 叶云挂在外半段，大小不一，中间留出空当
    for (let t = Math.max(0.58, form.bare + 0.12); t <= 1.02; t += rng.range(0.17, 0.27)) {
      const K = knots[chain[Math.min(n - 1, Math.floor(t * n))]];
      const R = rng.range(...form.cloud) * lerp(0.75, 1.08, t);
      const o = rng.dir();
      cloud(add(K.p, [o[0] * R * 0.75, o[1] * R * 0.75, (Math.abs(o[2]) * 0.6 + 0.1) * R]), R);
    }
  };
  const spin0 = rng.u() * TAU;
  for (let c = 0; c < form.limbs; c++) {
    const t = c / (form.limbs - 1); // 0 最下，1 干顶
    const root = Math.round(boleSteps * lerp(forkZ / (forkZ + H * 0.1) - 0.1, 1, Math.min(1, t * 1.25)));
    const az = spin0 + c * 2.39996 + rng.range(-0.35, 0.35);
    const up = lerp(form.rise[1], form.rise[0], t) * rng.range(0.85, 1.15);
    const z0 = knots[root].p[2];
    const length = Math.min((H - z0) / Math.max(0.3, Math.cos(up * 0.8)), form.radius / Math.max(0.2, Math.sin(up))) * rng.range(0.86, 1.06);
    limb(root, [Math.cos(az) * Math.sin(up), Math.sin(az) * Math.sin(up), Math.cos(up)], length, form.trunk * lerp(0.5, 0.62, t) * rng.range(0.8, 1.05), 0);
  }

  // ---- 向光生长。每个光点只记最近的节点，新节点长出来时更新，不必每步全查一遍
  const near = new Float32Array(lights.length).fill(1e9),
    who = new Int32Array(lights.length).fill(-1);
  const done = new Uint8Array(lights.length);
  const eaten = (form.step * 1.55) ** 2;
  const notice = (from: number) => {
    for (let l = 0; l < lights.length; l++) {
      if (done[l]) continue;
      const q = lights[l];
      for (let k = from; k < knots.length; k++) {
        const p = knots[k].p;
        if (!knots[k].buds) continue;
        const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2;
        if (d < near[l]) (near[l] = d), (who[l] = k);
      }
      if (near[l] < eaten) done[l] = 1;
    }
  };
  notice(0);
  const pull = new Map<number, V3>();
  for (let round = 0; round < 160; round++) {
    pull.clear();
    for (let l = 0; l < lights.length; l++) {
      if (done[l] || who[l] < 0) continue;
      const k = who[l];
      const d = norm(sub(lights[l], knots[k].p));
      pull.set(k, add(pull.get(k) ?? [0, 0, 0], d));
    }
    if (!pull.size) break;
    const from = knots.length;
    for (const [k, v] of pull) {
      const K = knots[k];
      const was: V3 = K.up >= 0 ? norm(sub(K.p, knots[K.up].p)) : [0, 0, 1];
      // 惯性让枝条走弧线，向上的一点拉力让大枝先陡后平
      const high = clamp((K.p[2] - forkZ) / (H - forkZ));
      const d = norm(add(add(mul(norm(v), 1), mul(was, 0.75)), add([0, 0, lerp(0.16, 0.02, high)], mul(rng.dir(), 0.16))));
      const p = mad(K.p, d, form.step);
      // 同一个地方反复冒芽就停
      if (K.kids.some((c) => len(sub(knots[c].p, p)) < form.step * 0.35)) {
        for (let l = 0; l < lights.length; l++) if (who[l] === k) done[l] = 1;
        continue;
      }
      grow(p, k);
    }
    notice(from);
  }

  // ---- 粗细：r^e 相加（e 比 2 小一点，干就壮一些）
  const e = 1.86;
  for (let k = knots.length - 1; k >= 0; k--) {
    const K = knots[k];
    let s = K.kids.length ? 0 : form.tip ** e;
    for (const c of K.kids) {
      s += knots[c].r ** e;
      K.reach = Math.max(K.reach, knots[c].reach + 1);
    }
    K.r = Math.max(K.least, Math.pow(s + (form.tip * 0.45) ** e, 1 / e));
  }
  const foot = H * 0.02;
  for (let k = 0; k <= boleSteps; k++) knots[k].r = Math.min(knots[k].r, form.trunk * 1.15),
    knots[k].r *= 1 + 0.8 * Math.exp(-knots[k].p[2] / (foot * 1.6)) + 0.12 * Math.exp(-(((knots[k].p[2] - forkZ) / (H * 0.05)) ** 2));

  // 磨掉一步一折的棱角
  for (let pass = 0; pass < 3; pass++) {
    const to = knots.map((K, i) => {
      if (i <= boleSteps || K.up < 0 || !K.kids.length) return K.p;
      const c = K.kids.reduce((a, b) => (knots[a].r > knots[b].r ? a : b));
      return add(mul(K.p, 0.4), mul(add(knots[K.up].p, knots[c].p), 0.3));
    });
    to.forEach((p, i) => (knots[i].p = p));
  }

  // ---- 拆成一根根枝：每个岔口最粗的接着走，其余另起一根
  type Tube = { pts: V3[]; r: number[]; bole: boolean };
  const tubes: Tube[] = [];
  const start: [number, number][] = [[-1, 0]];
  while (start.length) {
    const [parent, first] = start.pop()!;
    const pts: V3[] = [],
      r: number[] = [];
    if (parent >= 0) {
      pts.push(knots[parent].p);
      r.push(Math.min(knots[parent].r * 0.8, knots[first].r * 1.25));
    }
    let k = first;
    for (;;) {
      pts.push(knots[k].p);
      r.push(knots[k].r);
      const kids = [...knots[k].kids].sort((a, b) => knots[b].r - knots[a].r);
      if (!kids.length) break;
      for (const c of kids.slice(1)) start.push([k, c]);
      k = kids[0];
    }
    tubes.push({ pts, r, bole: parent < 0 });
  }

  // ---- 叶枝：长在离梢几步以内的节点上，左右交替，摊成平面
  const cards: { p: V3; axis: V3; nor: V3; size: number; deep: number; fall: number }[] = [];
  let flip = 1;
  for (const K of knots) {
    if (K.up < 0 || K.reach > 3 || !K.buds) continue;
    const d = norm(sub(K.p, knots[K.up].p));
    let n = form.shoots * (K.reach === 0 ? 1.5 : 1);
    while (n > rng.u()) {
      n -= 1;
      flip = -flip;
      const side = norm(add(cross(d, [0, 0, 1]), mul(rng.dir(), 0.12)));
      let go = norm(add(add(mul(d, K.reach === 0 && n < 1 ? 1.2 : 0.55), mul(side, flip)), [0, 0, rng.range(-0.12, 0.22) - d[2] * 0.5]));
      const L = form.shoot * rng.range(0.6, 1.25);
      const pts: V3[] = [K.p],
        r: number[] = [form.tip * 0.6];
      for (let i = 1; i <= 3; i++) {
        go = norm(add(go, add(mul(rng.dir(), 0.14), [0, 0, -0.07])));
        pts.push(mad(pts[i - 1], go, L / 3));
        r.push(form.tip * (0.6 - 0.14 * i));
      }
      tubes.push({ pts, r, bole: false });
      const m = 5;
      for (let i = 0; i < m; i++) {
        const f = lerp(0.35, 3, (i + rng.u() * 0.5) / (m - 0.5));
        const j = Math.min(2, Math.floor(f));
        const p = mad(pts[j], sub(pts[j + 1], pts[j]), f - j);
        const along = norm(sub(pts[j + 1], pts[j]));
        const s2 = norm(cross(along, [0, 0, 1]));
        const end = i === m - 1;
        const ax = norm(add(add(mul(along, end ? 1 : 0.62), mul(s2, (i & 1 ? 1 : -1) * (end ? 0.1 : 0.85))), [0, 0, rng.range(-0.22, 0.1)]));
        const flat = norm(add([0, 0, 1], mul(rng.dir(), 0.42)));
        cards.push({ p, axis: ax, nor: norm(sub(flat, mul(ax, dot(flat, ax)))), size: form.size * rng.range(0.78, 1.2), deep: 0, fall: 0 });
      }
    }
  }

  // ---- 铺网格
  const rank = (r: number) => (r > 0.1 ? 0 : r > 0.032 ? 1 : r > 0.012 ? 2 : 3);
  const at = (t: Tube) => (t.bole ? 0 : Math.max(1, rank(t.r[Math.min(1, t.r.length - 1)])));
  tubes.sort((a, b) => at(a) - at(b));
  const sides = (t: Tube) => (t.bole ? 20 : [14, 10, 6, 3][rank(t.r[Math.min(1, t.r.length - 1)])]);
  let nv = 0,
    ni = 0;
  for (const t of tubes) (nv += (sides(t) + 1) * t.pts.length), (ni += sides(t) * (t.pts.length - 1) * 6);
  const vb = new ArrayBuffer(nv * 32),
    vf = new Float32Array(vb),
    vu = new Uint32Array(vb),
    ib = new Uint32Array(ni);
  const cuts = [0, 0, 0, 0];
  let v = 0,
    ix = 0;
  for (const t of tubes) {
    const S = sides(t),
      n = t.pts.length,
      base = v,
      level = at(t);
    const way = (i: number) => norm(sub(t.pts[Math.min(n - 1, i + 1)], t.pts[i > 0 ? i - 1 : 0]));
    let u0 = perp(way(0)),
      along = 0;
    for (let i = 0; i < n; i++) {
      const d = way(i);
      u0 = norm(sub(u0, mul(d, dot(u0, d))));
      const w0 = cross(d, u0);
      if (i) along += len(sub(t.pts[i], t.pts[i - 1]));
      for (let s = 0; s <= S; s++) {
        const a = (s / S) * TAU;
        const nor = add(mul(u0, Math.cos(a)), mul(w0, Math.sin(a)));
        // 树脚的板根；往上只剩极浅的起伏，水青冈的干是光滑的
        const z = t.pts[i][2];
        const wob = t.bole ? 1 + 0.2 * Math.exp(-z / foot) * Math.sin(a * 6 + seed) + 0.025 * Math.sin(a * 2 + z * 0.7 + seed) : 1;
        const p = mad(t.pts[i], nor, i === n - 1 ? t.r[i] * 0.3 : t.r[i] * wob);
        vf.set([p[0], p[1], p[2], t.r[i]], v * 8);
        vu[v * 8 + 4] = packDir(nor);
        vf[v * 8 + 5] = s / S;
        vf[v * 8 + 6] = along;
        vf[v * 8 + 7] = level;
        v++;
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let s = 0; s < S; s++) {
        const a = base + i * (S + 1) + s,
          c = a + S + 1;
        ib.set([a, a + 1, c, c, a + 1, c + 1], ix);
        ix += 6;
      }
    cuts[level] = ix;
  }
  for (let i = 1; i < 4; i++) cuts[i] = Math.max(cuts[i], cuts[i - 1]);

  // ---- 叶卡：越靠里越暗；顺序打乱，远处只画前一部分
  let R = 0;
  for (const c of cards) R = Math.max(R, Math.hypot(c.p[0], c.p[1]));
  const midZ = (forkZ + H) / 2,
    halfZ = (H - forkZ) / 2;
  for (const c of cards) c.deep = clamp(1 - Math.hypot(c.p[0] / R, c.p[1] / R, (c.p[2] - midZ) / halfZ));
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng.u() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  const cb = new ArrayBuffer(cards.length * 32),
    cf = new Float32Array(cb),
    cu = new Uint32Array(cb);
  let hi = 0;
  cards.forEach((c, i) => {
    cf.set([...c.p, c.size], i * 8);
    cu[i * 8 + 4] = packDir(c.axis);
    cu[i * 8 + 5] = packDir(c.nor);
    cu[i * 8 + 6] = pack4(rng.u(), rng.u(), rng.u(), c.deep);
    cf[i * 8 + 7] = clamp((c.p[2] - forkZ) / (H - forkZ)); // 在树冠里多高
    hi = Math.max(hi, c.p[2]);
  });
  return { barkVerts: vb, barkIndex: ib, barkCuts: cuts, cards: cb, cardCount: cards.length, radius: R + 0.8, height: hi + 0.6 };
}
