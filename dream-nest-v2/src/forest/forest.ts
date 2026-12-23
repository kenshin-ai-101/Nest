// 梦林（index）：一段 18 米的林子首尾相接，眼睛 18 秒走完一段，末帧接回首帧。
import type { Page } from "../core/app";
import { FRAME_WGSL, Frame } from "../core/frame";
import { ADD, DEPTH, Gpu, HDR } from "../core/gpu";
import { type V3, Rng, clamp, cross, dot, lerp, mod, norm, smooth } from "../core/math";
import { Post, plainLook } from "../core/post";
import { type Shell, query } from "../core/ui";
import air from "./air.wgsl?raw";
import { Bird } from "./bird";
import { drawFoliage } from "./foliage";
import { MOODS, blend } from "./moods";
import motes from "./motes.wgsl?raw";
import shafts from "./shafts.wgsl?raw";
import sky from "./sky.wgsl?raw";
import sunmap from "./sunmap.wgsl?raw";
import { FORMS, type Tree, growTree } from "./tree";
import trees from "./trees.wgsl?raw";
import world from "./world.wgsl?raw";

const L = 18; // 一段林子的长度，也是一圈的秒数
const MAP_W = 4096,
  MAP_H = 2048;
const HALF_X = 32,
  TOP = 26;
const VOL = [256, 128, 64] as const;
const MOTES = 16000;

type Species = { tree: Tree; kind: number; cards: GPUBuffer; bark: GPUBuffer; index: GPUBuffer };
type Stand = { sp: number; x: number; y: number; yaw: number; scale: number; phase: number };

/** 在一段林子里种树：同类之间保持间距，间距跨过接缝计算 */
function plant(seed: number): Stand[] {
  const rng = new Rng(seed);
  const out: Stand[] = [];
  const gap = (x: number, y: number, s: Stand) => {
    const dy = Math.abs(y - s.y);
    return Math.hypot(x - s.x, Math.min(dy, L - dy));
  };
  const put = (sp: number, x: number, y: number, s = 1) => out.push({ sp, x, y, yaw: rng.u() * 6.283, scale: s * rng.range(0.92, 1.1), phase: rng.u() * 6.283 });
  // 林道两侧先立几棵主角
  put(0, -5.4, 4.2, 1.04);
  put(1, 5.9, 10.5, 1.0);
  put(2, -7.2, 13.6, 0.96);
  const scatter = (n: number, species: number[], x0: number, x1: number, apart: number, against: (s: Stand) => boolean) => {
    let tries = 0;
    for (let k = 0; k < n && tries < 4000; tries++) {
      const x = rng.sign() * lerp(x0, x1, rng.u()),
        y = rng.u() * L;
      if (out.some((s) => against(s) && gap(x, y, s) < apart)) continue;
      put(species[k % species.length], x, y);
      k++;
    }
  };
  scatter(8, [0, 1, 2], 6, 27, 6.2, (s) => s.sp < 3);
  scatter(8, [3, 4], 6.2, 22, 4.2, () => true);
  scatter(16, [5, 6], 3.6, 15, 2.3, () => true);
  return out;
}

/** 树冠羞避图：r = 到最近两棵大树分界线的距离，g = 到林道中线的距离；沿 y 循环 */
function shyness(g: Gpu, stands: Stand[]) {
  const W = 192,
    H = 64;
  const px = new Uint8Array(W * H * 4);
  const big = stands.filter((s) => s.sp < 3);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = ((i + 0.5) / W - 0.5) * 64,
        y = ((j + 0.5) / H) * L;
      let a = 1e9,
        b = 1e9;
      for (const s of big)
        for (const k of [-L, 0, L]) {
          const d = Math.hypot(x - s.x, y - s.y - k);
          if (d < a) (b = a), (a = d);
          else if (d < b) b = d;
        }
      const lane = Math.abs(x - 0.7 * Math.sin((y / L) * Math.PI * 2));
      px[(j * W + i) * 4] = clamp((b - a) / 2 / 4) * 255;
      px[(j * W + i) * 4 + 1] = clamp(lane / 8) * 255;
    }
  const t = g.device.createTexture({ size: [W, H], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  g.device.queue.writeTexture({ texture: t }, px, { bytesPerRow: W * 4 }, [W, H]);
  return t;
}

export async function forest(g: Gpu, shell: Shell): Promise<Page> {
  const elev = (+(query.get("sun") ?? 53) * Math.PI) / 180;
  const sun: V3 = [0, Math.cos(elev), Math.sin(elev)];
  const frame = new Frame(g);
  const post = new Post(g, frame, false);
  const W = g.uniform(27 * 4);

  // ---- 长树
  const rest = () => new Promise((r) => setTimeout(r));
  const seeds: [keyof typeof FORMS, number][] = [["giant", 3], ["giant", 8], ["giant", 21], ["middle", 5], ["middle", 13], ["young", 2], ["young", 9]];
  const species: Species[] = [];
  for (const [form, seed] of seeds) {
    const tree = growTree(FORMS[form], seed);
    species.push({
      tree,
      kind: form === "giant" ? 0 : form === "middle" ? 1 : 2,
      cards: g.storage(new Uint8Array(tree.cards)),
      bark: g.storage(new Uint8Array(tree.barkVerts)),
      index: g.index(tree.barkIndex),
    });
    await rest();
  }
  const stands = plant(+(query.get("seed") ?? 7));
  const atlas = drawFoliage(g);
  const shy = shyness(g, stands);

  // ---- 太阳空间：把一段林子连同它的高度投下来
  const V = norm(cross(sun, [1, 0, 0]));
  let v0 = 1e9,
    v1 = -1e9,
    d0 = 1e9,
    d1 = -1e9;
  for (const y of [0, L])
    for (const z of [-1, TOP]) {
      const v = dot([0, y, z], V),
        d = -dot([0, y, z], sun);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
      d0 = Math.min(d0, d);
      d1 = Math.max(d1, d);
    }
  d0 -= 1;
  const hv = (v1 - v0) / 2 + 0.2;
  W.v(0, ...sun, L).v(2, HALF_X, (v0 + v1) / 2, hv, d0);

  // ---- 管线
  const front = g.target(MAP_W, MAP_H, DEPTH);
  const layers = g.target(MAP_W, MAP_H, HDR);
  const vol = g.volume(...VOL, "rgba8unorm");
  const volView = vol.createView();
  const base = FRAME_WGSL + world;
  const TREES = base + sunmap + trees;
  const sv = { SUNVIEW: 1 };
  const P = {
    bark: g.render({ code: TREES, vs: "barkVS", fs: "barkFS", cull: "none" }),
    card: g.render({ code: TREES, vs: "cardVS", fs: "cardFS", a2c: true }),
    barkZ: g.render({ code: TREES, vs: "barkVS", fs: null, samples: 1, constants: sv }),
    cardZ: g.render({ code: TREES, vs: "cardVS", fs: "cardFront", targets: [], samples: 1, constants: sv }),
    barkN: g.render({ code: TREES, vs: "barkVS", fs: "barkLayers", samples: 1, depth: null, blend: ADD, constants: sv }),
    cardN: g.render({ code: TREES, vs: "cardVS", fs: "cardLayers", samples: 1, depth: null, blend: ADD, constants: sv }),
    sky: g.render({ code: base + sky, vs: "fullscreen", fs: "skyFS", depth: { write: false, compare: "less-equal" } }),
    motes: g.render({
      code: base + motes,
      depth: { write: false, compare: "less" },
      blend: { color: { srcFactor: "one", dstFactor: "one-minus-src-alpha" }, alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" } },
    }),
    bake: g.compute(base + sunmap + air, "bake"),
    march: g.screen(base + shafts, [HDR], "march"),
    lay: g.screen(base + shafts, [HDR], "lay", { color: { srcFactor: "one", dstFactor: "src-alpha" }, alpha: { srcFactor: "zero", dstFactor: "one" } }),
  };
  const maxInst = 1200;
  const instData = new Float32Array(maxInst * 8);
  const insts = g.storage(instData.byteLength);
  const sunInstData = new Float32Array(stands.length * 6 * 8);
  const sunInsts = g.storage(sunInstData.byteLength);
  const F = frame.u;
  const fz = front.createView(),
    fl = layers.createView();
  const lit = { 0: F, 1: W, 2: fz, 3: fl };
  const G0 = {
    bark: g.bind(P.bark, 0, lit),
    card: g.bind(P.card, 0, lit),
    barkZ: g.bind(P.barkZ, 0, { 0: F, 1: W }),
    cardZ: g.bind(P.cardZ, 0, { 0: F, 1: W }),
    barkN: g.bind(P.barkN, 0, { 0: F, 1: W, 2: fz }),
    cardN: g.bind(P.cardN, 0, { 0: F, 1: W, 2: fz }),
    sky: g.bind(P.sky, 0, { 0: F, 1: W }),
    motes: g.bind(P.motes, 0, { 0: F, 1: W }),
    bake: g.bind(P.bake, 0, { 1: W, 2: fz, 3: fl }),
  };
  const G1motes = g.bind(P.motes, 1, [volView, g.linear]);
  const G1bake = g.bind(P.bake, 1, [volView]);
  const at = atlas.createView({ dimension: "2d-array" }),
    sh = shy.createView();
  const perSpecies = species.map((s) => {
    const B = (p: GPURenderPipeline, i: GPUBuffer) => g.bind(p, 1, { 0: i, 1: s.bark });
    const C = (p: GPURenderPipeline, i: GPUBuffer) => g.bind(p, 1, { 0: i, 2: s.cards, 5: sh, 6: g.linearRepeat, 3: at, 4: g.aniso });
    return { bark: B(P.bark, insts), card: C(P.card, insts), barkZ: B(P.barkZ, sunInsts), cardZ: C(P.cardZ, sunInsts), barkN: B(P.barkN, sunInsts), cardN: C(P.cardN, sunInsts) };
  });
  const bird = new Bird(g, F, W, volView);

  // 太阳图里的副本：凡影子可能落进这一段的都要画
  const reach = Math.ceil(TOP / Math.tan(elev) / L) + 1;
  const sunRuns: { sp: number; first: number; count: number }[] = [];
  {
    let n = 0;
    species.forEach((_, sp) => {
      const first = n;
      for (const s of stands)
        if (s.sp === sp)
          for (let k = -1; k <= reach && n < stands.length * 6; k++) sunInstData.set([s.x, s.y + k * L, 0, s.yaw, s.scale, s.phase, species[sp].kind, 0], n++ * 8);
      sunRuns.push({ sp, first, count: n - first });
    });
    g.write(sunInsts, sunInstData);
  }

  // ---- 状态
  const state = {
    time: 0, play: true, speed: 1,
    mood: clamp(+(query.get("mood") ?? 0), 0, 2.999),
    haze: 1, shafts: 1, sway: 0.7, mist: 0.75, wind: 1, dust: 1, feather: 1, exposure: 1, near: query.has("bird"),
  };
  let from = Math.floor(state.mood),
    to = Math.min(2, Math.ceil(state.mood)),
    k = state.mood - from,
    turning = false;
  if (k === 0) to = from;
  const mark = shell.choices(MOODS, (i) => {
    if (i === to) return;
    // 从现在看到的样子出发
    from = k > 0.5 ? to : from;
    to = i;
    k = 0;
    turning = true;
  });
  mark(k > 0.5 ? to : from);
  shell.slider(state, "haze", "雾浓度", 0, 2.5, 0.01);
  shell.slider(state, "shafts", "光束", 0, 2.5, 0.01);
  shell.slider(state, "mist", "雾团", 0, 1, 0.01);
  shell.slider(state, "wind", "风", 0, 2.5, 0.01);
  shell.slider(state, "dust", "微粒", 0, 1, 0.01);
  shell.slider(state, "feather", "羽毛透光", 0, 2.5, 0.01);
  shell.slider(state, "exposure", "曝光", 0.3, 2, 0.01);
  shell.toggle(state, "near", "近看飞鸟");
  shell.toggle(state, "play", "播放");

  let mapsAt = -1; // 太阳图对应的季节进度
  let half!: GPUTexture, gMarch!: GPUBindGroup, gLay!: GPUBindGroup;

  const drawSunMaps = (enc: GPUCommandEncoder) => {
    const go = (p: GPURenderPassEncoder, bp: GPURenderPipeline, cp: GPURenderPipeline, b0: GPUBindGroup, c0: GPUBindGroup, b: "barkZ" | "barkN", c: "cardZ" | "cardN") => {
      p.setPipeline(bp);
      p.setBindGroup(0, b0);
      for (const r of sunRuns) {
        const s = species[r.sp];
        p.setBindGroup(1, perSpecies[r.sp][b]);
        p.setIndexBuffer(s.index, "uint32");
        p.drawIndexed(s.tree.barkCuts[2], r.count, 0, 0, r.first);
      }
      p.setPipeline(cp);
      p.setBindGroup(0, c0);
      for (const r of sunRuns) {
        p.setBindGroup(1, perSpecies[r.sp][c]);
        p.draw(6 * Math.floor(species[r.sp].tree.cardCount * 0.62), r.count, 0, r.first);
      }
    };
    const a = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: fz, depthLoadOp: "clear", depthStoreOp: "store", depthClearValue: 1 } });
    go(a, P.barkZ, P.cardZ, G0.barkZ, G0.cardZ, "barkZ", "cardZ");
    a.end();
    const b = enc.beginRenderPass({ colorAttachments: [{ view: fl, loadOp: "clear", storeOp: "store" }] });
    go(b, P.barkN, P.cardN, G0.barkN, G0.cardN, "barkN", "cardN");
    b.end();
    const c = enc.beginComputePass();
    c.setPipeline(P.bake);
    c.setBindGroup(0, G0.bake);
    c.setBindGroup(1, G1bake);
    c.dispatchWorkgroups(VOL[0] / 4, VOL[1] / 4, VOL[2] / 4);
    c.end();
  };

  return {
    loop: L,
    state,
    resize(w, h) {
      if (!post.resize(w, h)) return;
      half?.destroy();
      half = g.target(w / 2, h / 2);
      const D = post.depthMS.createView();
      gMarch = g.bind(P.march, 0, { 0: F, 1: W, 2: volView, 3: g.linear, 4: D });
      gLay = g.bind(P.lay, 0, { 0: F, 4: D, 5: half.createView() });
    },
    draw(enc, out, dt, n) {
      const u = mod(state.time, L) / L;
      if (turning) {
        k += dt / 3.2;
        if (k >= 1) (k = 0), (from = to), (turning = false);
      }
      const m = blend(MOODS[from], MOODS[to], smooth(0.1, 0.9, k));

      // ---- 眼睛：匀速前行，微微起伏，目光轻轻跟着鸟
      const a = u * Math.PI * 2;
      const y = u * L;
      const eye: V3 = [0.32 * Math.sin(a), y, 1.7 + 0.05 * Math.sin(a * 2)];
      const aspect = post.w / post.h;
      const wide = smooth(0.55, 1.7, aspect);
      const tall = lerp(43, 26.5, wide); // 半视场（竖向，度）
      const pitch = ((lerp(41, 45, wide) + 1.2 * Math.cos(a)) * Math.PI) / 180;
      const yaw = 0.045 * Math.sin(a - 0.4);
      const look: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch)];
      bird.pose(u, eye, sun, [0, 1, 0], L);
      const aim: V3 = state.near ? bird.at : [eye[0] + look[0], eye[1] + look[1], eye[2] + look[2]];
      frame.set(eye, aim, Math.tan(((state.near ? tall * 0.36 : tall) * Math.PI) / 180), post.w, post.h, 0.25, 120, state.time, n);

      // ---- 世界参数
      const mk = (i: number, s: (typeof MOODS)[number]) => {
        W.v(15 + i * 4, ...s.leaves.a, s.leaves.layer).v(16 + i * 4, ...s.leaves.b, s.leaves.keep);
        W.v(17 + i * 4, ...s.trails.a, s.trails.layer).v(18 + i * 4, ...s.trails.b, s.trails.keep);
      };
      MOODS.forEach((s, i) => mk(i, s));
      W.v(1, ...V, u).v(3, d1 - d0, from, to, k);
      W.v(4, ...m.sunCol, m.through);
      W.v(5, m.shaft[0] * state.shafts, m.shaft[1] * state.shafts, m.shaft[2] * state.shafts, m.haze * state.haze);
      W.v(6, ...m.air, m.g).v(7, ...m.ambUp, state.sway).v(8, ...m.ambLow, state.mist);
      W.v(9, ...m.skyTop, m.stars).v(10, ...m.skyLow, m.aurora).v(11, ...m.skyGlow, m.disc);
      W.v(12, ...m.bark, state.wind);
      W.v(13, ...m.mote, lerp(from, to, smooth(0.3, 0.7, k))).v(14, bird.at[0], bird.at[1], bird.at[2], m.feather * state.feather);
      W.push();

      const at = turning ? from + to * 10 + k * 0.99 + 1 : from + to * 10 + k;
      if (at !== mapsAt) {
        drawSunMaps(enc);
        mapsAt = at;
      }

      // ---- 选树：近、中、远三档，各档从近到远
      type Copy = { s: Stand; y: number; d: number };
      const bins: Copy[][] = species.flatMap(() => [[], [], []]);
      for (const s of stands) {
        const t = species[s.sp].tree;
        const far = species[s.sp].kind === 2 ? 36 : 64;
        for (let c = -1; c <= 4; c++) {
          const yy = s.y + c * L;
          const d = Math.hypot(s.x - eye[0], yy - eye[1]);
          if (d > far || !frame.sees([s.x, yy, t.height * 0.5 * s.scale], Math.hypot(t.radius, t.height * 0.5) * s.scale)) continue;
          bins[s.sp * 3 + (d < 17 ? 0 : d < 36 ? 1 : 2)].push({ s, y: yy, d });
        }
      }
      let q = 0;
      const runs: { sp: number; lod: number; first: number; count: number; d: number }[] = [];
      bins.forEach((b, i) => {
        if (!b.length) return;
        b.sort((p, r) => p.d - r.d);
        const first = q;
        for (const c of b) if (q < maxInst) instData.set([c.s.x, c.y, 0, c.s.yaw, c.s.scale, c.s.phase, species[c.s.sp].kind, species[c.s.sp].kind === 2 ? c.d * 1.7 : c.d], q++ * 8);
        runs.push({ sp: Math.floor(i / 3), lod: i % 3, first, count: q - first, d: b[0].d });
      });
      runs.sort((p, r) => p.lod - r.lod || p.d - r.d);
      g.write(insts, instData);

      // ---- 画
      const p = post.begin(enc);
      bird.draw(p);
      p.setPipeline(P.bark);
      p.setBindGroup(0, G0.bark);
      for (const r of runs) {
        const s = species[r.sp];
        p.setBindGroup(1, perSpecies[r.sp].bark);
        p.setIndexBuffer(s.index, "uint32");
        p.drawIndexed(s.tree.barkCuts[3 - r.lod], r.count, 0, 0, r.first);
      }
      p.setPipeline(P.card);
      p.setBindGroup(0, G0.card);
      for (const r of runs) {
        const share = species[r.sp].kind === 2 ? 1 : [1, 0.86, 0.36][r.lod];
        p.setBindGroup(1, perSpecies[r.sp].card);
        p.draw(6 * Math.floor(species[r.sp].tree.cardCount * share), r.count, 0, r.first);
      }
      p.setPipeline(P.sky);
      p.setBindGroup(0, G0.sky);
      p.draw(3);
      if (state.dust > 0) {
        p.setPipeline(P.motes);
        p.setBindGroup(0, G0.motes);
        p.setBindGroup(1, G1motes);
        p.draw(6, Math.floor(MOTES * state.dust));
      }
      p.end();

      const s1 = enc.beginRenderPass({ colorAttachments: [{ view: half.createView(), loadOp: "clear", storeOp: "store" }] });
      s1.setPipeline(P.march);
      s1.setBindGroup(0, gMarch);
      s1.draw(3);
      s1.end();
      const s2 = enc.beginRenderPass({ colorAttachments: [{ view: post.hdr.createView(), loadOp: "load", storeOp: "store" }] });
      s2.setPipeline(P.lay);
      s2.setBindGroup(0, gLay);
      s2.draw(3);
      s2.end();

      post.look = { ...plainLook(), bloom: 0.16, threshold: 1.1, vignette: 0.34, grain: 0.016, contrast: 1.12, ...m.look };
      post.look.exposure *= state.exposure;
      post.run(enc, n, out);
    },
  };
}
