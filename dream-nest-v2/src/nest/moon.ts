// 月眠（moon）：月亮从天上落进巢里，巢合拢成茧，它在里面变成太阳；巢打开，日出，划过天空，落进雾里又成了月亮。48 秒一圈。
import type { Page } from "../core/app";
import { ADD, Gpu, HDR } from "../core/gpu";
import { type V3, add, clamp, dot, len, lerp, lerp3, mad, mod, mul, norm, smooth, sub } from "../core/math";
import type { Shell } from "../core/ui";
import { Stage, nestLook } from "./stage";

const LOOP = 48;
const BED: V3 = [0, 0, 0.044]; // 睡着时的位置
const SPHERE = 0.047;
const FAR = 7;

/** 夜空：远林褪成冷色，加上星星 */
export const NIGHT_SKY = /* wgsl */ `
fn stageSky(d: vec3f) -> vec3f {
  let day = E.ambSun.w;
  var c = farWood(d);
  let g = luma(c);
  c = mix(g * vec3f(0.55, 0.72, 1.15), c, day);
  // 星：把方向切成小格，每格至多一颗，亮的少暗的多
  let q = d * 170.0; let i = vec3i(floor(q));
  let r = rand4((u32(i.x + 512) * 73856093u) ^ (u32(i.y + 512) * 19349663u) ^ (u32(i.z + 512) * 83492791u));
  let off = length(fract(q) - 0.5 - (r.xyz - 0.5) * 0.6);
  let tw = 0.75 + 0.25 * sin(E.sun.w * TAU * floor(5.0 + r.x * 22.0) + r.y * TAU);
  c += mix(vec3f(0.7, 0.85, 1.2), vec3f(1.2, 0.9, 0.7), step(0.8, r.y)) * smoothstep(0.34, 0.02, off) * step(0.955, r.w) * (0.10 + pow(r.z, 6.0) * 1.4) * tw * smoothstep(-0.10, 0.16, d.z) * E.leafA.w;
  return c;
}`;

// page[0] 月/日的位置, 半径；page[1] 作为近处点光的强度, 合拢程度；page[2] 表面亮度, 日 0..1；page[3] 雾光强度
const RULES = {
  deform: /* wgsl */ `
const HUB = vec3f(0.0, 0.0, 0.03);
/// 绕巢心、从正下方量起的角拉长，巢沿就在头顶合拢
fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f {
  let v = p.xyz - HUB; let r = max(length(v), 1e-5);
  let a = acos(clamp(-v.z / r, -1.0, 1.0)) * mix(1.0, ${(Math.PI / 1.78).toFixed(5)}, E.page[1].w);
  let h = v.xy / max(length(v.xy), 1e-5);
  let b = min(a, PI - 0.015);
  return vec4f(HUB + vec3f(h * sin(b), -cos(b)) * r, select(p.w, -E.page[1].w, p.w == 0.0));   // 合拢时芯子化开，光从缝里透出来
}`,
  light: /* wgsl */ `
const HUB = vec3f(0.0, 0.0, 0.03);
fn uncurl(q: vec3f) -> vec3f {
  let v = q - HUB; let r = max(length(v), 1e-5);
  let a = acos(clamp(-v.z / r, -1.0, 1.0)) / mix(1.0, ${(Math.PI / 1.78).toFixed(5)}, E.page[1].w);
  return HUB + vec3f(v.xy / max(length(v.xy), 1e-5) * sin(a), -cos(a)) * r;
}
/// 从 p 到光之间穿过多厚的巢壁
fn throughWall(p: vec3f, o: vec3f, j: f32) -> f32 {
  let d = o - p; let l = length(d);
  let a = min(0.004, l * 0.5); let h = (l - a) / 10.0;
  if (l > 0.6) { return select(1.0, 0.25, o.z < p.z && length(o.xy) < 0.1); }
  var thick = 0.0;
  for (var i = 0; i < 10; i++) {
    let q = uncurl(p + d / l * (a + h * (f32(i) + j)));
    thick += h * smoothstep(0.003, -0.003, nestDistance(q));
  }
  return exp(-thick * 15.0);
}
fn orbOn(p: vec3f, n: vec3f, front: vec3f, back: vec3f, wrap: f32, px: vec2f) -> vec3f {
  if (E.page[1].x + E.page[1].y + E.page[1].z < 1e-4) { return vec3f(0.0); }
  let v = E.page[0].xyz - p; let d2 = max(dot(v, v), E.page[0].w * E.page[0].w);
  let c = dot(n, normalize(v));
  let e = E.page[1].xyz / d2 * throughWall(p, E.page[0].xyz, 0.5);
  let lit = mix(max(c, 0.0), pow(c * 0.5 + 0.5, 2.0), wrap);
  return (front * lit + back * max(-c, 0.0)) * e / PI;
}
fn extraLight(rest: vec3f, p: vec3f, n: vec3f, albedo: vec3f, through: vec3f, px: vec2f) -> vec3f { return orbOn(p, n, albedo, through * 1.3, 0.0, px); }
fn strandLight(p: vec3f, n: vec3f, albedo: vec3f, id: u32, tag: vec4f, px: vec2f) -> vec3f { return orbOn(p, n, albedo * 1.7, albedo * 0.35, 0.8, px); }`,
  sky: NIGHT_SKY,
};

const ORB = /* wgsl */ `
struct O { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f };
@vertex fn orbVS(@builtin(vertex_index) vi: u32) -> O {
  var c = array<vec2u, 6>(vec2u(0u, 0u), vec2u(1u, 0u), vec2u(0u, 1u), vec2u(0u, 1u), vec2u(1u, 0u), vec2u(1u, 1u));
  let k = c[vi % 6u]; let cell = vi / 6u;
  let a = f32(cell % 56u + k.x) / 56.0 * TAU; let b = f32(cell / 56u + k.y) / 28.0 * PI;
  let n = vec3f(sin(b) * cos(a), sin(b) * sin(a), cos(b));
  var o: O; o.n = n; o.p = E.page[0].xyz + n * E.page[0].w; o.pos = F.viewProj * vec4f(o.p, 1.0);
  return o;
}
@fragment fn orbFS(v: O) -> @location(0) vec4f {
  let n = normalize(v.n);
  let seas = smoothstep(0.42, 0.66, fbm(n * 1.9 + 3.0, 4));
  // 环形山：几层散点，坑底暗、坑沿亮
  var pits = 0.0;
  for (var k = 0; k < 3; k++) {
    let q = n * (4.0 + 5.0 * f32(k)) + f32(k) * 7.0; let i = floor(q);
    let r = rand4((u32(i32(i.x) + 99) * 7919u) ^ (u32(i32(i.y) + 99) * 104729u) ^ (u32(i32(i.z) + 99) * 1299709u));
    let d = length(fract(q) - 0.5 - (r.xyz - 0.5) * 0.4) / mix(0.18, 0.34, r.w);
    pits += (smoothstep(0.75, 1.0, d) * smoothstep(1.35, 1.0, d) * 0.16 - smoothstep(0.95, 0.5, d) * 0.12) * step(0.45, r.x);
  }
  let moon = (1.0 - 0.38 * seas + pits) * vec3f(1.0, 0.98, 0.95);
  let boil = 0.88 + 0.24 * fbm(n * 5.0 + vec3f(0.0, 0.0, sin(E.sun.w * TAU * 6.0)), 3);
  let e = normalize(F.eye.xyz - v.p);
  let limb = mix(0.62, 1.0, sqrt(sat(dot(n, e))));
  return vec4f(E.page[2].xyz * mix(moon, vec3f(boil), E.page[2].w) * limb, 1.0);
}
@group(1) @binding(0) var depthMS: texture_depth_multisampled_2d;
/// 夜雾里的光晕：点光沿视线的单次散射有闭式解 ∫ dt / (h² + (t - t₀)²)
@fragment fn haloFS(v: Screen) -> @location(0) vec4f {
  let ray = viewRay(v.uv); let k = length(ray); let d = ray / k;
  let end = min(viewDepth(textureLoad(depthMS, vec2i(v.pos.xy), 0)) * k, 40.0);
  let to = E.page[0].xyz - F.eye.xyz;
  let mid = dot(to, d);
  let h = sqrt(max(dot(to, to) - mid * mid, E.page[0].w * E.page[0].w * 0.35));
  return vec4f(E.page[3].xyz * (atan((end - mid) / h) + atan(mid / h)) / h, 0.0);
}`;

const C = {
  moon: [0.68, 0.8, 1.0] as V3,
  sun: [1.0, 0.76, 0.46] as V3,
  ray: [14.5, 10.2, 6.8] as V3,
  night: [0.044, 0.060, 0.098] as V3,
  dawn: [0.62, 0.38, 0.5] as V3,
};
const toward = (az: number, el: number): V3 => {
  const a = (az * Math.PI) / 180,
    e = (el * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)];
};
const DUSK = toward(-7, 5.2), // 日落、月悬的方向，在巢后的雾里
  NOON = toward(160, 68);
const arc = (a: V3, b: V3, t: number): V3 => {
  const w = Math.acos(clamp(dot(a, b), -1, 1)),
    s = Math.sin(w);
  return s < 1e-4 ? a : norm(add(mul(a, Math.sin((1 - t) * w) / s), mul(b, Math.sin(t * w) / s)));
};

/** 一天里的任一时刻 */
function dayAt(T: number) {
  const t = mod(T, LOOP);
  const far = mad(BED, DUSK, FAR);
  const quad = (a: V3, b: V3, c: V3, s: number) => lerp3(lerp3(a, b, s), lerp3(b, c, s), s);
  let at: V3;
  if (t < 4) at = far;
  else if (t < 15) at = quad(far, [0.3, 1.9, 0.62], BED, 1 - (1 - smooth(4, 15, t)) ** 1.7);
  else if (t < 30) at = add(BED, [0, 0, 0.0025 * Math.sin((t - 15) * 1.25) * smooth(15, 16, t) * smooth(30, 29, t)]);
  else if (t < 35) at = quad(BED, [0, 0, 1.5], mad(BED, NOON, FAR), smooth(30, 35, t) ** 1.35);
  else if (t < 44) at = mad(BED, arc(NOON, DUSK, smooth(35, 44, t)), FAR);
  else at = far;
  const d = len(sub(at, BED));
  const away = smooth(0.6, 3.2, d); // 近处是点光，远了交给平行光
  const close = smooth(16, 20, t) * (1 - smooth(26, 30, t));
  const sun = smooth(20, 26, t) * (1 - smooth(44, 47.6, t));
  const day = smooth(25.5, 33, t) * (1 - smooth(41, 47.2, t));
  return { t, at, d, away, close, sun, day, radius: SPHERE + d * 0.043 };
}

export function moonPage(g: Gpu, shell: Shell): Page {
  const S = new Stage(g, shell, { rules: RULES, eye: [0, -0.57, 0.235], at: [0, 0.05, 0.08], bush: { flowers: 0.36, eye: [0, -0.57, 0.235] } });
  const orb = g.render({ code: S.code + ORB, vs: "orbVS", fs: "orbFS", layout: g.pipeLayout(S.L0) });
  const LD = g.layout("m", "render");
  const halo = g.device.createRenderPipeline({
    layout: g.pipeLayout(S.L0, LD),
    vertex: { module: g.module(S.code + ORB), entryPoint: "fullscreen" },
    fragment: { module: g.module(S.code + ORB), entryPoint: "haloFS", targets: [{ format: HDR, blend: ADD }] },
  });
  let depth!: GPUBindGroup;
  S.drawExtra = (p) => {
    p.setPipeline(orb);
    p.draw(56 * 28 * 6);
  };
  S.after = (enc) => {
    const p = enc.beginRenderPass({ colorAttachments: [{ view: S.post.hdr.createView(), loadOp: "load", storeOp: "store" }] });
    p.setPipeline(halo);
    p.setBindGroup(0, S.group0);
    p.setBindGroup(1, depth);
    p.draw(3);
    p.end();
  };
  const look = nestLook(),
    base = { ...S.light },
    tint = { ...S.tint };
  const state = { time: 0, play: true, speed: 1, mist: 1, night: 1, exposure: 1 };
  shell.slider(state, "time", "时刻", 0, LOOP, 0.01, () => (state.play = false));
  shell.slider(state, "speed", "快慢", 0, 3, 0.05);
  shell.toggle(state, "play", "播放");
  shell.slider(state, "mist", "夜雾", 0, 3, 0.01);
  shell.slider(state, "night", "夜色亮度", 0.3, 3, 0.01);
  shell.slider(state, "exposure", "曝光", 0.3, 2, 0.01);
  let was: V3 = [0, 0, 0],
    closed = -1;
  return {
    loop: LOOP,
    state,
    resize(w, h) {
      if (S.resize(w, h)) depth = g.group(LD, [S.post.depthMS.createView()]);
    },
    draw(enc, out, dt, n) {
      const q = dayAt(state.time);
      const L = S.light;
      const point = mul(lerp3(mul(C.moon, 0.085), mul(C.sun, 0.42), q.sun), (1 - q.away) * (1 + 1.7 * q.close));
      const face = lerp3(mul(C.moon, 2.6), mul(C.sun, 10 + 46 * q.away), q.sun);
      S.page(0, ...q.at, q.radius);
      S.page(1, ...point, q.close);
      S.page(2, ...face, q.sun);
      S.page(3, ...mul(point, (0.0125 * state.mist * (1 - 0.75 * q.day) * (1 - 0.62 * q.close)) as number), 0);
      S.page(15, q.close * 0.3);

      const dir = q.d < 0.35 ? DUSK : norm(sub(q.at, BED));
      L.sun = dir;
      L.sunCol = mul(lerp3(mul(C.moon, 0.62), C.ray, q.sun), q.away);
      // 天光：深蓝的夜，玫瑰色的黎明，然后才是白天
      const sky = q.day < 0.5 ? lerp3(C.night, C.dawn, q.day * 2) : lerp3(C.dawn, [1, 1, 1], q.day * 2 - 1);
      const tinted = (c: V3): V3 => [c[0] * sky[0], c[1] * sky[1], c[2] * sky[2]];
      const lift = lerp(2.1 * state.night, 1, q.day);
      L.ambUp = mul(tinted(base.ambUp), lift);
      L.ambLow = mul(tinted(base.ambLow), lift);
      L.ambSun = mul(tinted(base.ambSun), lift);
      const early = 1 - Math.abs(q.day * 2 - 1);
      L.haze = lerp3([0.42, 0.56, 0.92], base.haze, q.day);
      L.haze = add(L.haze, mul([0.22, -0.04, 0.0], early));
      L.day = q.day;
      L.nestAmb = lerp(6.5, base.nestAmb, q.day);
      L.stars = 1 - smooth(0, 0.4, q.day);
      L.dapple = base.dapple * q.day;
      S.tint = { ...tint };
      if (len(sub(dir, was)) > 1e-4) {
        S.lightMoved = true;
        was = dir;
      }
      if (q.close !== closed) {
        S.nestMoved = true;
        closed = q.close;
      }
      S.focusOn = q.d > 0.5 ? lerp3(BED, q.at, 0.1) : BED;
      S.post.look = {
        ...look,
        exposure: look.exposure * state.exposure * lerp(1.7, 1, q.day),
        white: lerp3([0.98, 0.99, 1.06], look.white, q.day),
        bloom: lerp(0.3, 0.2, q.day),
        crush: lerp(0.03, 0.07, q.day),
      };
      S.render(enc, out, state.time, q.t / LOOP, dt, n);
    },
  };
}
