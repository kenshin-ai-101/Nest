// 口袋（pocket）：小鸟落在枝上，不捡树枝，直接把四周的空间拉过来折成一只碗，合拢成口袋，缩没了，再松开。
// 三只鸟，每只 12 秒，36 秒一圈。
import type { Page } from "../core/app";
import type { Gpu } from "../core/gpu";
import { type V3, add, cross, lerp, lerp3, mad, mod, mul, norm, smooth, sub, turn } from "../core/math";
import type { Shell } from "../core/ui";
import { Stage, nestLook } from "./stage";

const TURN = 12;
const PERCH: V3[] = [[0.13, -0.045, 0.045], [-0.135, 0.0, 0.03], [-0.02, 0.13, 0.055]];

// page[0] = 碗心 xyz, 拉力；page[1] = 张角, 壳半径, 壁厚系数, 够得着的半径
const RULES = {
  warp: /* wgsl */ `
/// 折向碗的强度：够得着的范围里全折，往外渐渐放开，空间只被拉长、不会撕开
fn grip(r: f32) -> f32 { return E.page[0].w * (1.0 - smoothstep(0.62, 1.0, r / max(E.page[1].w, 1e-3))); }
fn warp(p: vec3f) -> vec3f {
  let B = E.page[0].xyz; let K = E.page[1];
  let v = p - B; let r = max(length(v), 1e-5);
  let w = grip(r);
  if (w <= 0.0) { return p; }
  // 从正下方量起的角：0 在碗底，张角之内铺满；开方让下面的枝叶沿碗壁爬上去
  let below = acos(clamp(-v.z / r, -1.0, 1.0));
  let ang = mix(below, K.x * pow(below / PI, 0.58), w);
  let rad = mix(r, K.y * (1.0 + r * K.z), w);          // 越远的压在壁的越外层
  let flat0 = v.xy / max(length(v.xy), 1e-5);
  return B + vec3f(flat0 * sin(ang), -cos(ang)) * rad;
}`,
  sky: /* wgsl */ `
fn stageSky(d0: vec3f) -> vec3f {
  // 远处也被拉过来：视线朝碗心弯，相当于看到更外面的天
  let c = normalize(E.page[0].xyz - F.eye.xyz);
  let a = acos(clamp(dot(d0, c), -1.0, 1.0));
  let side = normalize(d0 - c * dot(d0, c) + vec3f(1e-5, 0.0, 0.0));
  let b = a * (1.0 + 4.5 * E.page[0].w * min(E.page[1].w, 1.0) * exp(-a * a * 4.0));
  return farWood(c * cos(b) + side * sin(b));
}`,
};

const BIRD = /* wgsl */ `
struct Finch { x: vec4f, y: vec4f, z: vec4f, at: vec4f };  // 轴与位置；w: 翅根角, 翅尖角, 收拢, 大小
@group(1) @binding(0) var<uniform> B: Finch;
struct O { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) l: vec3f, @location(2) uv: vec2f, @location(3) @interpolate(flat) part: u32 };
const CR = array<vec2u, 6>(vec2u(0u, 0u), vec2u(1u, 0u), vec2u(0u, 1u), vec2u(0u, 1u), vec2u(1u, 0u), vec2u(1u, 1u));
fn put(l: vec3f, uv: vec2f, part: u32) -> O {
  var o: O;
  o.p = B.at.xyz + (B.x.xyz * l.x + B.y.xyz * l.y + B.z.xyz * l.z) * B.at.w;
  o.pos = F.viewProj * vec4f(o.p, 1.0); o.l = l; o.uv = uv; o.part = part;
  return o;
}
/// 侧影：t 从尾根到喙尖；返回 (x, 半径, 中心高)
fn outline(t: f32) -> vec3f {
  let body = 0.0195 * pow(sin(PI * sat(t / 0.80)), 0.72) * (1.0 - 0.25 * smoothstep(0.35, 0.75, t));
  let head = 0.0128 * sqrt(max(1.0 - pow((t - 0.79) / 0.125, 2.0), 0.0));
  let beak = 0.0042 * sat((1.0 - t) / 0.10) * step(0.86, t);
  let r = max(max(body * step(t, 0.80), head), beak);
  return vec3f(mix(-0.045, 0.062, t), r, mix(0.024, 0.042, smoothstep(0.35, 0.85, t)) - 0.003 * smoothstep(0.88, 1.0, t));
}
@vertex fn bodyVS(@builtin(vertex_index) vi: u32) -> O {
  var c = CR; let k = c[vi % 6u]; let cell = vi / 6u;
  let t = f32(cell / 22u + k.y) / 40.0; let a = f32(cell % 22u + k.x) / 22.0 * TAU;
  let g = outline(t);
  return put(vec3f(g.x, cos(a) * g.y, g.z + sin(a) * g.y * 0.96), vec2f(a, t), 0u);
}
/// 翅与尾：一张张薄片。part 1/2 左右翅，3 尾，4 腿
@vertex fn sheetVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> O {
  var c = CR; let k = c[vi % 6u]; let cell = vi / 6u;
  let s = f32(cell / 8u + k.y) / 12.0; let q = f32(cell % 8u + k.x) / 8.0;
  if (ii < 2u) {
    let side = 1.0 - 2.0 * f32(ii);
    let span = 0.088;
    // 翼展 s，弦 q；外形是一条前缘弧加一条带指的后缘
    let lead = 0.012 - 0.030 * s * s; let chord = 0.042 * pow(1.0 - pow(s, 2.6), 0.6) * (1.0 - 0.07 * abs(sin(s * 25.0)) * q);
    let ang = mix(B.x.w, B.y.w, s);
    let open = vec3f(lead - chord * q, side * (0.011 + span * s * cos(ang * (0.4 + 0.6 * s))), 0.037 + span * s * sin(ang) + 0.004 * sin(PI * q));
    // 收起来：翼展向后折，贴着身侧
    let shut = vec3f(0.014 - 0.062 * s - 0.010 * q, side * (0.0155 + 0.0035 * sin(PI * s) - 0.010 * s - 0.004 * q * q), 0.036 - 0.016 * q * (1.0 - s) - 0.004 * s);
    return put(mix(open, shut, B.z.w), vec2f(s, q), 1u + ii);
  }
  if (ii == 2u) {
    let w = (q * 2.0 - 1.0);
    let l = vec3f(-0.036 - 0.052 * s * (1.0 - 0.10 * (1.0 - w * w) * s), w * mix(0.0045, 0.0125, s), 0.027 + 0.006 * s - 0.002 * w * w);
    return put(l, vec2f(s, q), 3u);
  }
  let side = f32(ii) * 2.0 - 7.0;
  let a = q * TAU;
  return put(vec3f(0.004 - 0.004 * s + cos(a) * 0.0007, side * 0.005 + sin(a) * 0.0007, 0.015 * (1.0 - s)), vec2f(s, q), 4u);
}
@fragment fn birdFS(v: O) -> @location(0) vec4f {
  var n = normalize(cross(dpdx(v.p), dpdy(v.p)));
  let e = normalize(F.eye.xyz - v.p); if (dot(n, e) < 0.0) { n = -n; }
  if (v.part == 0u) {
    let a = v.uv.x; let s = normalize(B.y.xyz * cos(a) + B.z.xyz * sin(a) + B.x.xyz * 0.15 * (v.uv.y - 0.5));
    n = normalize(mix(n, s, 0.8)); if (dot(n, e) < 0.0) { n = normalize(n + e * 0.2); }
  }
  let back = vec3f(0.15, 0.19, 0.36); let breast = vec3f(0.92, 0.46, 0.30); let belly = vec3f(0.86, 0.78, 0.76);
  var c = back; var thin = 0.0;
  if (v.part == 0u) {
    let up = sin(v.uv.x);
    let front = smoothstep(0.40, 0.72, v.uv.y);
    c = mix(mix(belly, breast, front), back, smoothstep(-0.05, 0.30, up + 0.35 * front * (v.uv.y - 0.6)));
    c *= 0.82 + 0.36 * vnoise(v.l * 900.0);
    if (v.uv.y > 0.905) { c = vec3f(0.05, 0.04, 0.05); }
    // 眼睛
    let d = length(vec3f(v.l.x - 0.0435, abs(v.l.y) - 0.0098, v.l.z - 0.0455));
    c = mix(c, vec3f(0.008), smoothstep(0.0032, 0.0025, d));
    if (d < 0.0012) { return vec4f(1.6); }
  } else if (v.part < 4u) {
    let rib = 0.75 + 0.25 * smoothstep(0.1, 0.4, abs(fract(select(v.uv.y * 5.0 + v.uv.x * 6.0 * v.uv.y, v.uv.y * 7.0, v.part == 3u)) - 0.5));
    c = mix(vec3f(0.17, 0.23, 0.44), vec3f(0.05, 0.055, 0.11), smoothstep(0.25, 0.9, v.uv.y + 0.3 * v.uv.x)) * rib;
    thin = 0.35;
  } else { c = vec3f(0.12, 0.07, 0.05); }
  let sun = E.sunCol.rgb * (dapple(v.p) * 0.5 + 0.5);
  let nl = dot(n, E.sun.xyz);
  var o = c * (ambient(n) * 1.1 + sun * (max(nl, 0.0) + thin * max(-nl, 0.0)) / PI);
  o += sun * pow(1.0 - sat(dot(n, e)), 3.0) * 0.035 * (0.3 + sat(nl + 0.5));
  return vec4f(misted(o, v.p, F.eye.xyz), 1.0);
}`;

type Pose = { at: V3; X: V3; Z: V3; root: number; tip: number; fold: number; size: number; B: V3; pull: number; open: number; shell: number; reach: number; wall: number };

/** 36 秒里任一时刻：鸟在哪、怎么摆，空间被拉成什么样 */
function poseAt(T: number): Pose {
  const k = Math.floor(T / TURN) % 3,
    t = T - Math.floor(T / TURN) * TURN;
  const P = PERCH[k];
  const s = k === 1 ? -1 : 1;
  // 从侧后方高处来，兜一个弯落下；越近越慢
  const way = [
    [s * 1.15, 0.45, 0.62],
    [s * 0.62, -0.1, 0.42],
    add(P, [s * 0.16, -0.05, 0.16]),
    P,
  ] as V3[];
  const at = (u: number): V3 => {
    const a = lerp3(way[0], way[1], u),
      b = lerp3(way[1], way[2], u),
      c = lerp3(way[2], way[3], u);
    return lerp3(lerp3(a, b, u), lerp3(b, c, u), u);
  };
  const LAND = 3;
  const u = 1 - (1 - Math.min(t / LAND, 1)) ** 1.75;
  let pos = at(u);
  const rest = norm([-s * 0.62, -0.78, 0]);
  const flying = 1 - smooth(LAND - 0.5, LAND + 0.05, t);
  const go = norm(sub(at(Math.min(1, u + 0.01)), at(Math.max(0, u - 0.01))));
  const dir = norm(add(mul([go[0], go[1], go[2] * 0.4], flying), mul(rest, 1 - flying + 1e-3)));
  const settle = smooth(LAND, LAND + 0.45, t);
  // 拍几下、滑一段；落地前张翅刹住
  const burst = smooth(-0.35, 0.1, Math.sin(t * 5.4 + 0.6));
  const beat = t * Math.PI * 2 * 10;
  const brake = smooth(LAND - 0.75, LAND - 0.45, t);
  const root = lerp(0.12 + 0.75 * Math.sin(beat) * burst, 0.85 + 0.22 * Math.sin(beat), brake) * (1 - settle);
  const tip = lerp(0.08 + 1.05 * Math.sin(beat - 0.95) * burst, 1.15 + 0.3 * Math.sin(beat - 0.8), brake) * (1 - settle);
  const nose = 0.55 * brake * (1 - settle) - 0.1 * settle + 0.12;

  const pull = smooth(3.6, 4.4, t) * (1 - smooth(9.35, 11.9, t));
  const reach = 0.05 + 1.02 * smooth(3.6, 7.3, t);
  const shut = smooth(7.5, 8.9, t);
  const gone = smooth(8.75, 9.4, t);
  const B = add(P, [0, 0, 0.062]);
  // 收口时鸟沉到中间，和口袋一起缩没
  pos = lerp3(pos, add(B, [0, 0, -0.026]), shut);
  // 左顾右盼
  const glance = settle * (1 - shut) * 0.35 * Math.sin(Math.floor(t * 1.7) * 2.4) * smooth(0, 0.18, mod(t * 1.7, 1));
  const X0 = turn(dir, [0, 0, 1], glance);
  const Y0 = norm(cross([0, 0, 1], X0));
  const X = turn(X0, Y0, -nose),
    Z = cross(X, Y0);
  const bank = -s * 0.5 * Math.sin(Math.min(t / LAND, 1) * Math.PI) * flying;
  return {
    at: pos, X, Z: turn(Z, X, bank), root, tip, fold: settle, size: (1 - 0.35 * shut) * (1 - gone) * 1.25,
    B, pull, open: lerp(Math.PI * 0.56, Math.PI, shut), shell: 0.088 * (1 - 0.96 * gone), reach, wall: lerp(1.15, 0.6, shut),
  };
}

export function pocketPage(g: Gpu, shell: Shell): Page {
  const S = new Stage(g, shell, {
    nest: false,
    rules: RULES,
    bush: {
      perches: PERCH,
      shoots: 2150,
      flowers: 0.34,
      clear: (p) => PERCH.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2] - 0.035) > 0.062),
    },
  });
  const U = g.uniform(16);
  const LU = g.layout("u", "render");
  const layout = g.pipeLayout(S.L0, LU);
  const code = S.code + BIRD;
  const body = g.render({ code, vs: "bodyVS", fs: "birdFS", layout }),
    sheet = g.render({ code, vs: "sheetVS", fs: "birdFS", layout });
  const bU = g.group(LU, [U]);
  let size = 1;
  S.drawExtra = (p) => {
    if (size < 0.01) return;
    p.setBindGroup(1, bU);
    p.setPipeline(body);
    p.draw(40 * 22 * 6);
    p.setPipeline(sheet);
    p.draw(96 * 6, 5);
  };
  const look = nestLook(),
    base = { ...S.light };
  const state = { time: 0, play: true, speed: 1, pull: 1, exposure: 1, wind: 1 };
  shell.slider(state, "time", "时刻", 0, TURN * 3, 0.01, () => (state.play = false));
  shell.slider(state, "speed", "快慢", 0, 3, 0.05);
  shell.toggle(state, "play", "播放");
  shell.slider(state, "pull", "拉力", 0, 1, 0.01);
  shell.slider(state, "wind", "风", 0, 3, 0.05);
  shell.slider(state, "exposure", "曝光", 0.3, 2, 0.01);
  return {
    loop: TURN * 3,
    state,
    resize: (w, h) => void S.resize(w, h),
    draw(enc, out, dt, n) {
      const q = poseAt(mod(state.time, TURN * 3));
      S.page(0, ...q.B, q.pull * state.pull);
      S.page(1, q.open, q.shell, q.wall / 1, q.reach);
      size = q.size;
      const Y = cross(q.Z, q.X);
      U.v(0, ...q.X, q.root).v(1, ...Y, q.tip).v(2, ...q.Z, q.fold).v(3, ...q.at, q.size).push();
      S.light.wind = state.wind;
      // 折起来的枝叶背着天光，补一点，免得死黑
      S.light.ambLow = mul(base.ambLow, 1 + 1.6 * q.pull);
      S.light.ambUp = mul(base.ambUp, 1 + 0.6 * q.pull);
      S.focusOn = mad([0, 0, 0.02], q.B, 0.6);
      S.post.look = { ...look, exposure: look.exposure * state.exposure };
      S.render(enc, out, state.time, mod(state.time, TURN * 3) / (TURN * 3), dt, n);
    },
  };
}
