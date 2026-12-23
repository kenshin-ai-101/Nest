// 花叶丛的种法：一片起伏的“灌木面”，枝从面下冒出来，叶左右互生，枝头开花。巢占着的地方与镜头前留空。
import { type V3, Rng, TAU, add, clamp, cross, dot, len, lerp, mad, mul, norm, pack4, packDir, smooth, sub, turn } from "../core/math";
import { distance } from "./profile";

export type Bush = { leaves: ArrayBuffer; leafCount: number; flowerCount: number; stems: Float32Array<ArrayBuffer>; stemCount: number; boxes: LeafBox[] };
export type LeafBox = { p: V3; axis: V3; nor: V3; size: number; flower: boolean };

/** 灌木面的高度：巢前低、两侧与身后渐渐高起来 */
const wave = (x: number, y: number) => 0.045 * Math.sin(x * 5.1 + 1.3) * Math.cos(y * 4.3) + 0.035 * Math.sin(x * 11 + y * 7) + 0.02 * Math.sin(x * 23 - y * 19);
export const crown = (x: number, y: number) =>
  -0.07 + 0.2 * smooth(0.2, 1.0, y) + 0.3 * smooth(0.22, 0.85, Math.abs(x)) * smooth(-0.3, 0.3, y) - 0.1 * smooth(-0.05, -0.42, y) + wave(x, y) * smooth(0.12, 0.45, Math.hypot(x, y));

export type BushOptions = { seed: number; shoots: number; eye: V3; clear: (p: V3) => boolean; flowers: number; nest: boolean; perches: V3[] };

export function growBush(o: BushOptions): Bush {
  const rng = new Rng(o.seed);
  const items: LeafBox[] = [];
  const extra: { open: number; curl: number; rnd: number }[] = [];
  const stems: number[] = [];
  const view = norm(sub([0, 0, 0.01], o.eye));
  const reach = len(sub([0, 0, 0.01], o.eye));
  const free = (p: V3, r: number) => {
    if (o.nest && distance(Math.hypot(p[0], p[1]), p[2]) < r) return false;
    if (o.nest && Math.hypot(p[0], p[1]) < 0.12 && p[2] > 0) return false; // 杯口之上
    const v = sub(p, o.eye),
      t = dot(v, view);
    if (t > 0 && t < reach) {
      const off = len(sub(v, mul(view, t)));
      if (off < 0.05 + ((o.nest ? 0.115 : 0.05) * t) / reach) return false; // 眼睛到巢之间
    }
    if (t < 0.2 && len(v) < 0.2) return false;
    return o.clear(p);
  };
  const leaf = (p: V3, axis: V3, nor: V3, size: number, flower: boolean, open: number) => {
    if (!free(p, 0.006) || !free(mad(p, axis, size * 0.75), flower ? 0.004 : 0.001)) return;
    items.push({ p, axis, nor, size, flower });
    extra.push({ open, curl: rng.u(), rnd: pack4(rng.u(), rng.u(), rng.u(), rng.u()) });
  };

  for (let i = 0; i < o.shoots; i++) {
    // 近处密，远处疏
    const y = lerp(-0.5, 1.5, Math.pow(rng.u(), 1.25)),
      x = rng.range(-1, 1) * lerp(0.62, 1.75, smooth(-0.5, 1.6, y));
    const top = crown(x, y) + rng.range(-0.16, 0.05) + (rng.u() < 0.07 ? rng.range(0.03, 0.15) : 0);
    const L = rng.range(0.24, 0.42);
    const lean: V3 = [rng.g() * 0.33 + x * 0.12, rng.g() * 0.3 - 0.08, 1];
    let d = norm(lean);
    let p = sub([x, y, top], mul(d, L * 0.93));
    const steps = 9;
    const thick = rng.range(0.0011, 0.0022);
    const nLeaves = Math.round(rng.range(8, 13));
    let made = 0;
    const phase = rng.u() * TAU;
    for (let s = 0; s < steps; s++) {
      d = norm(add(d, add(mul(rng.dir(), 0.12), [0, 0, -0.015 * s])));
      const q = mad(p, d, L / steps);
      if (free(p, 0.003) && free(q, 0.003)) stems.push(...p, thick * (1 - (s / steps) * 0.75), ...q, thick * (1 - ((s + 1) / steps) * 0.75));
      while (made < ((s + 1) / steps) * nLeaves) {
        const t = made / nLeaves;
        const at = lerp(0.18, 1, t);
        const pos = mad(p, sub(q, p), rng.u());
        const az = phase + made * Math.PI + rng.range(-0.6, 0.6);
        const side = norm([Math.cos(az), Math.sin(az), 0]);
        const axis = norm(add(add(mul(side, 1), mul(d, rng.range(0.1, 0.7))), [0, 0, rng.range(-0.55, 0.15)]));
        // 叶面大致朝天，偏向光来的一侧
        const want = norm(add([0, 0.25, 0.85], mul(rng.dir(), 0.62)));
        const nor = norm(sub(want, mul(axis, dot(want, axis))));
        const depth = crown(pos[0], pos[1]) - pos[2];
        leaf(pos, axis, nor, rng.range(0.036, 0.07) * lerp(1.12, 0.72, at), false, clamp(1 - depth / 0.26, 0.05, 1));
        made++;
      }
      p = q;
    }
    leaf(p, d, norm(cross(d, norm([rng.g(), rng.g(), 0.1]))), rng.range(0.035, 0.055), false, 1);
    if (rng.u() < o.flowers && top > crown(x, y) - 0.1) {
      // 一簇花：枝头三到七朵
      const n = 3 + Math.floor(rng.u() * 5);
      for (let k = 0; k < n; k++) {
        const out = norm(add(d, mul(rng.dir(), 1.1)));
        const c = mad(p, out, rng.range(0.012, 0.032));
        stems.push(...p, 0.0007, ...c, 0.0006);
        const nor = norm(cross(out, rng.dir()));
        leaf(c, out, nor, rng.range(0.011, 0.02), true, 1);
      }
    }
  }
  // 给小鸟落脚的枝：从灌木里伸出来，到落脚点正好是平的
  for (const q of o.perches) {
    const a = rng.u() * TAU;
    for (let s = 0; s < 14; s++) {
      const at = (k: number): V3 => {
        const u = k / 14 - 0.72;
        return [q[0] + Math.cos(a) * u * 0.34, q[1] + Math.sin(a) * u * 0.34, q[2] - 0.0022 - u * u * 0.4];
      };
      stems.push(...at(s), 0.0024 * (1.25 - s / 14), ...at(s + 1), 0.0024 * (1.25 - (s + 1) / 14));
    }
  }
  // 托着巢的几根粗枝
  for (let i = 0; o.nest && i < 11; i++) {
    const a = (i / 11) * TAU + rng.range(-0.2, 0.2);
    let p: V3 = [Math.cos(a) * 0.3, Math.sin(a) * 0.3, -0.42];
    let d = norm([-Math.cos(a) * 0.5, -Math.sin(a) * 0.5, 0.9]);
    for (let s = 0; s < 14; s++) {
      const out = norm([p[0], p[1], 0.001]);
      const near = distance(Math.hypot(p[0], p[1]), p[2]);
      d = norm(add(d, add(mul(rng.dir(), 0.13), mul(out, near < 0.03 ? 0.7 : -0.06))));
      const q = mad(p, d, 0.042);
      const r = 0.0042 * (1 - s / 18);
      if (free(p, 0.003) && free(q, 0.003)) stems.push(...p, r, ...q, r * 0.95);
      if (s > 5 && rng.u() < 0.8) {
        const side = turn(norm(cross(d, [0, 0, 1])), d, rng.u() * TAU);
        const axis = norm(add(side, mul(d, 0.4)));
        const want = norm(add([0, 0.2, 0.9], mul(rng.dir(), 0.5)));
        leaf(p, axis, norm(sub(want, mul(axis, dot(want, axis)))), rng.range(0.035, 0.06), false, 0.8);
      }
      p = q;
    }
  }

  // 花排在后面，各画各的网格
  const order = items.map((_, i) => i).sort((a, b) => +items[a].flower - +items[b].flower || len(sub(items[a].p, o.eye)) - len(sub(items[b].p, o.eye)));
  const leaves = new ArrayBuffer(items.length * 32);
  const f = new Float32Array(leaves),
    u = new Uint32Array(leaves);
  order.forEach((k, i) => {
    const it = items[k],
      e = extra[k];
    f.set([...it.p, it.size], i * 8);
    u[i * 8 + 4] = packDir(it.axis);
    u[i * 8 + 5] = packDir(it.nor);
    u[i * 8 + 6] = e.rnd;
    u[i * 8 + 7] = pack4(e.open, e.curl, it.flower ? 1 : 0, 0);
  });
  const flowerCount = items.filter((i) => i.flower).length;
  return { leaves, leafCount: items.length - flowerCount, flowerCount, stems: new Float32Array(stems), stemCount: stems.length / 8, boxes: order.map((k) => items[k]) };
}
