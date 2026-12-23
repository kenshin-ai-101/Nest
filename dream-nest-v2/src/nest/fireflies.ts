// 流萤（fireflies）：夜里没有别的灯，1200 只萤火虫沿着枝条织这只巢，每一只都真的照亮周围、真的投下影子。24 秒一圈。
import type { Page } from "../core/app";
import { FRAME_WGSL } from "../core/frame";
import { ADD, type Gpu, HDR } from "../core/gpu";
import { type V3, len, norm, sub } from "../core/math";
import { type Shell, query } from "../core/ui";
import source from "./fireflies.wgsl?raw";
import { NIGHT_SKY } from "./moon";
import { Stage, nestLook } from "./stage";
import { buildTree } from "./tree-of-boxes";

const LOOP = 24;
const MOST = 4096;
const SIDE = 16;
const part = (name: string) => {
  const [head, ...rest] = source.split(/^\/\/#/m);
  return head + rest.find((r) => r.startsWith(name + "\n"))!.slice(name.length);
};

const RULES = {
  sway: "const FLUTTER = 0.0;", // 影子用的叶子不动，画面里的也就别各自颤
  light: /* wgsl */ `
@group(2) @binding(0) var litSurf: texture_2d<f32>;
@group(2) @binding(1) var litFront: texture_2d<f32>;
@group(2) @binding(2) var litBack: texture_2d<f32>;
struct Lit { front: vec4f, back: vec3f };
/// 从低分辨率的光照缓冲里取：四个邻居里挑同一片表面的
fn litAt(p: vec3f, n: vec3f, px: vec2f) -> Lit {
  let size = vec2f(textureDimensions(litSurf)); let q = px / vec2f(F.right.w, F.up.w) * size - 0.5;
  let i = vec2i(floor(q)); let f = q - floor(q); let far = length(p - F.eye.xyz);
  var o = Lit(vec4f(0.0), vec3f(0.0)); var w = 0.0;
  for (var k = 0; k < 4; k++) {
    let c = vec2i(k & 1, k >> 1); let at = clamp(i + c, vec2i(0), vec2i(size) - 1); let S = textureLoad(litSurf, at, 0);
    if (S.x <= 0.0) { continue; }
    let b = mix(1.0 - f, f, vec2f(c)); let g = (S.x - far) / 0.004;
    let e = (b.x * b.y + 0.02) * (exp(-g * g) + 1e-4) * (0.05 + pow(max(dot(openNormal(S.y), n), 0.0), 4.0));
    o.front += textureLoad(litFront, at, 0) * e; o.back += textureLoad(litBack, at, 0).rgb * e; w += e;
  }
  let k = 1.0 / max(w, 1e-9); o.front *= k; o.back *= k;
  return o;
}
fn extraLight(rest: vec3f, p: vec3f, n: vec3f, albedo: vec3f, through: vec3f, px: vec2f) -> vec3f {
  let l = litAt(p, n, px); return (albedo * l.front.rgb + through * 1.4 * l.back) / PI + l.front.rgb * 0.03 * l.front.a / (l.front.a + 1.0);
}
fn strandLight(p: vec3f, n: vec3f, albedo: vec3f, id: u32, tag: vec4f, px: vec2f) -> vec3f {
  let l = litAt(p, n, px); return albedo * 1.9 * l.front.rgb / PI + l.front.rgb * 0.05 * l.front.a / (l.front.a + 1.0);
}`,
  sky: NIGHT_SKY,
};

export function firefliesPage(g: Gpu, shell: Shell): Page {
  const S = new Stage(g, shell, { rules: RULES, eye: [0.02, -0.5, 0.27], at: [0, 0.03, 0.02], bush: { flowers: 0.32, eye: [0.02, -0.5, 0.27] }, extra: "ntt", surfaces: true });
  const tree = buildTree(S.geo!, S.bush.boxes, S.bush.stems);
  const nodes = g.storage(tree.nodes),
    prims = g.storage(tree.prims);
  const flies = g.storage(MOST * 32),
    cells = g.storage(SIDE ** 3 * 8 * 8);
  const need = g.uniform(32);

  const LF = g.layout("usswu", "compute"),
    LG = g.layout("usw", "compute"),
    LT = g.layout("uussssswnnttoo", "compute"),
    LS = g.layout("unttoo", "compute"),
    LD = g.layout("usm", "render");
  const fly = g.compute(part("fly"), "fly", g.pipeLayout(LF)),
    grid = g.compute(part("grid"), "grid", g.pipeLayout(LG)),
    trace = g.compute(part("trace"), "trace", g.pipeLayout(LT)),
    smoothen = g.compute(part("smooth"), "smoothen", g.pipeLayout(LS));
  const drawM = g.module(FRAME_WGSL + part("draw"));
  const L0 = g.layout("u", "render");
  const dots = g.device.createRenderPipeline({
    layout: g.pipeLayout(L0, LD),
    vertex: { module: drawM, entryPoint: "dotVS" },
    fragment: { module: drawM, entryPoint: "dotFS", targets: [{ format: HDR, blend: ADD }] },
  });
  const bFly = g.group(LF, [need, S.out, S.strands, flies, S.frame.u]),
    bGrid = g.group(LG, [need, flies, cells]),
    bFrame = g.group(L0, [S.frame.u]);
  const steps = [1, 2, 4].map((k) => {
    const u = g.uniform(4);
    u.v(0, k).push();
    return u;
  });

  // 随画面大小重建的部分；两套轮换，一套是上一帧
  type Side = { surf: GPUTexture; front: GPUTexture; back: GPUTexture; kept: GPUBuffer };
  let w = 0,
    h = 0,
    sides: Side[] = [],
    depth: GPUTexture,
    spare: GPUTexture[] = [],
    bTrace: GPUBindGroup[] = [],
    bSmooth: GPUBindGroup[][] = [],
    lit: GPUBindGroup[] = [],
    bDots: GPUBindGroup;
  const build = () => {
    for (const s of sides) s.surf.destroy(), s.front.destroy(), s.back.destroy(), s.kept.destroy();
    spare.forEach((t) => t.destroy());
    depth?.destroy();
    const T = () => g.target(w, h, HDR, { storage: true });
    sides = [0, 1].map(() => ({ surf: g.target(w, h, "rgba32float"), front: T(), back: T(), kept: g.storage(w * h * 16) }));
    depth = g.target(w, h, "depth32float");
    spare = [T(), T(), T(), T()];
    const V = (t: GPUTexture) => t.createView();
    const [fa, ba, fb, bb] = spare.map(V);
    bTrace = [0, 1].map((i) => {
      const now = sides[i],
        was = sides[1 - i];
      return g.group(LT, [need, S.frame.u, nodes, prims, flies, cells, was.kept, now.kept, V(now.surf), V(was.surf), V(was.front), V(was.back), V(now.front), V(now.back)]);
    });
    bSmooth = [0, 1].map((i) => {
      const s = V(sides[i].surf);
      return [
        g.group(LS, [steps[0], s, V(sides[i].front), V(sides[i].back), fa, ba]),
        g.group(LS, [steps[1], s, fa, ba, fb, bb]),
        g.group(LS, [steps[2], s, fb, bb, fa, ba]),
      ];
    });
    lit = [0, 1].map((i) => g.group(S.extraLayout!, [V(sides[i].surf), brute ? V(sides[i].front) : fa, brute ? V(sides[i].back) : ba]));
    bDots = g.group(LD, [need, flies, S.post.depthMS.createView()]);
  };

  const state = { time: 0, play: true, speed: 1, count: 1200, weave: 0.82, bright: 1, shadow: true, mist: 1, exposure: 1 };
  shell.slider(state, "time", "时刻", 0, LOOP, 0.01, () => (state.play = false));
  shell.slider(state, "speed", "快慢", 0, 3, 0.05);
  shell.toggle(state, "play", "播放");
  shell.slider(state, "count", "萤火虫", 50, MOST, 1);
  shell.slider(state, "weave", "编织的比例", 0, 1, 0.01);
  shell.slider(state, "bright", "亮度", 0.1, 4, 0.01);
  shell.toggle(state, "shadow", "投影");
  shell.slider(state, "mist", "光晕", 0, 3, 0.01);
  shell.slider(state, "exposure", "曝光", 0.3, 2, 0.01);

  const L = S.light;
  Object.assign(L, {
    sun: norm([-0.35, 0.8, 0.5]) as V3,
    sunCol: [0.03, 0.05, 0.085] as V3, // 一点点月光，只够看出轮廓
    ambUp: [0.012, 0.02, 0.036] as V3,
    ambLow: [0.003, 0.006, 0.008] as V3,
    ambSun: [0.006, 0.01, 0.018] as V3,
    haze: [0.16, 0.26, 0.36] as V3,
    day: 0,
    stars: 0.7,
    wind: 0.3,
  });
  const brute = query.has("brute"); // ?brute：不抽样，逐灯逐影算，拿来对照
  let turn = 0,
    prev = new Float32Array(16),
    prevEye: V3 = [0, 0, 0];
  let now = 0;
  S.before = (enc) => {
    // 对焦与 Stage 里的薄透镜一致
    const s = Math.max(len(sub(S.focusOn, S.orbit.eye)), 0.1);
    const inf = ((((0.035 / S.fstop) * 0.035) / (s - 0.035)) / 0.036) * Math.min(S.post.w, S.post.h) * 0.5;
    if (!turn) (prev = new Float32Array(S.frame.viewProj)), (prevEye = S.frame.eye);
    need.v(0, (((state.time % LOOP) + LOOP) % LOOP) / LOOP, state.count, state.weave, 0.0048 * state.bright);
    need.v(1, turn, (state.shadow ? 1 : 0) + (brute ? 2 : 0), w, h).set(8, prev).v(6, ...prevEye).v(7, s, inf, Math.min(inf * 2.4, 46), 0.22 * state.mist);
    need.push();
    prev = new Float32Array(S.frame.viewProj);
    prevEye = [...S.frame.eye];
    S.surfaces(enc, sides[now].surf.createView(), depth.createView());
    const c = enc.beginComputePass();
    const run = (p: GPUComputePipeline, b: GPUBindGroup, x: number, y = 1, z = 1) => {
      c.setPipeline(p);
      c.setBindGroup(0, b);
      c.dispatchWorkgroups(x, y, z);
    };
    run(fly, bFly, Math.ceil(state.count / 64));
    run(grid, bGrid, SIDE / 4, SIDE / 4, SIDE / 4);
    const gx = Math.ceil(w / 8),
      gy = Math.ceil(h / 8);
    run(trace, bTrace[now], gx, gy);
    for (const b of brute ? [] : bSmooth[now]) run(smoothen, b, gx, gy);
    c.end();
    turn++;
  };
  S.post.over = (enc, to) => {
    const p = enc.beginRenderPass({ colorAttachments: [{ view: to, loadOp: "load", storeOp: "store" }] });
    p.setPipeline(dots);
    p.setBindGroup(0, bFrame);
    p.setBindGroup(1, bDots);
    p.draw(6, Math.round(state.count));
    p.end();
  };
  const look = nestLook();
  return {
    loop: LOOP,
    state,
    warm: (on) => void (S.warming = on),
    resize(W, H) {
      if (!S.resize(W, H)) return;
      const k = Math.min(1, Math.sqrt(1.1e6 / (W * H)));
      w = Math.max(8, Math.round(W * k));
      h = Math.max(8, Math.round(H * k));
      turn = 0;
      build();
    },
    draw(enc, out, dt, n) {
      state.count = Math.round(state.count);
      now = turn & 1;
      S.extraGroup = lit[now];
      S.post.look = { ...look, exposure: 1.35 * state.exposure, white: [0.98, 1, 1.02], cool: [0.9, 0.98, 1.12], warm: [1.02, 1, 0.94], bloom: 0.26, crush: 0.03, saturation: 1.1 };
      S.render(enc, out, state.time, (((state.time % LOOP) + LOOP) % LOOP) / LOOP, dt, n);
    },
  };
}
