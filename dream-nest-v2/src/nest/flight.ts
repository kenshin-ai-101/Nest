// 飞迹（flight）：每根枝条是一只鸟冻住的飞行轨迹。巢从顶上散开，汇成一个涡环，再按原样织回去。
//
// 每根枝条配一条从“尖”飞回“根”的航线，两者首尾相接成闭环；画出来的始终是闭环上与枝条等长的一段窗口。
// 窗口滑一整圈，枝条就抽身、飞走、再一丝不差地落回原处。没有模拟：位置只是时间的函数。
// 航线：绕巢轴转 θ，同时绕涡环的环芯转 φ = wθ + φ₀。同群的 φ₀ 相近，所以每群在空间里是一条固定的环面纽结，鸟沿着它流。
import type { Page } from "../core/app";
import type { Gpu } from "../core/gpu";
import { type V3, Rng, TAU, clamp, lerp, lerp3, mod, smooth } from "../core/math";
import type { Shell } from "../core/ui";
import { Stage, nestLook } from "./stage";
import { weave } from "./weave";

const REST = 3,
  STAGGER = 4,
  AWAY = 10;
const CYCLE = REST + 2 * STAGGER + AWAY;
const RAMP = 0.15;

const FLY_WGSL = /* wgsl */ `
// aux：每枝两个 vec4：(枝长, 航线长, 圈数, 离巢次序) 与四个随机数
struct Ring { R: f32, H: f32, core: f32, wind: f32, flutter: f32, band: f32, flocks: f32, climb: f32 };
fn ring() -> Ring { let a = E.page[0]; let b = E.page[1]; return Ring(a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w); }
/// 匀加速—匀速—匀减速的位移（速度按 sin² 起落），x 与返回值都是 0..1
fn glide(x: f32) -> f32 {
  let r = ${RAMP};
  let y = min(x, 1.0 - x);
  let ramp = 0.5 * y - r / TAU * sin(PI * y / r);
  let d = select(y - 0.5 * r, ramp, y < r);
  let s = d / (1.0 - r);
  return select(1.0 - s, s, x < 0.5);
}
fn course(q: f32, T: vec3f, S: vec3f, turns: f32, rnd: vec4f) -> vec3f {
  let R = ring();
  let a0 = atan2(T.y, T.x);
  let sweep = (fract((atan2(S.y, S.x) - a0) / TAU) + turns) * TAU;
  let th = a0 + sweep * q;
  // 离巢入环、离环归巢各占多少
  let part = clamp(R.climb / (R.R * sweep + 2.0 * R.climb), 0.02, 0.45);
  let up = smoothstep(0.0, part, q) * smoothstep(0.0, part, 1.0 - q);
  let flock = floor(rnd.x * R.flocks);
  let lone = step(fract(rnd.y * 9.17), 0.035);
  let spread = pow(rnd.zw * 2.0 - 1.0, vec2f(3.0));
  let fold = fract(flock * 0.381966);
  let rad = R.core * mix(0.42 + 0.58 * fract(flock * 0.7548), 0.2 + 1.3 * rnd.z, lone) + spread.x * R.band;
  let phi = mix(fold * TAU + spread.y * R.band / max(R.core, 0.01), rnd.w * TAU, lone) + R.wind * th;
  let big = R.R * (1.0 + 0.24 * (mix(fract(flock * 0.5698), rnd.y, lone) - 0.5));
  let rho = mix(mix(length(T.xy), length(S.xy), q), big + rad * cos(phi), up);
  let z = mix(mix(T.z, S.z, q), R.H + rad * sin(phi), up);
  let p = vec3f(rho * cos(th), rho * sin(th), z);
  let k = rnd.xyz * 6.0;
  return p + sin(p.yzx * vec3f(23.0, 19.0, 21.0) + p.zxy * vec3f(17.0, 27.0, 13.0) + k) * R.flutter * up;
}
/// 第 id 根枝条的闭环上，距根 s 米处
fn onLoop(id: u32, s0: f32) -> vec3f {
  let st = strandInfo[id]; let a = aux[id * 2u]; let rnd = aux[id * 2u + 1u];
  let total = a.x + a.y;
  let s = s0 - floor(s0 / total) * total;
  let n = f32(st.y - 1u);
  if (s <= a.x) {
    let f = min(s / a.x * n, n - 0.0001); let i = u32(floor(f));
    return mix(src[st.x + i].xyz, src[st.x + i + 1u].xyz, fract(f));
  }
  let T = src[st.x + st.y - 1u].xyz; let S = src[st.x].xyz;
  let tT = normalize(T - src[st.x + st.y - 2u].xyz); let tS = normalize(src[st.x + 1u].xyz - S);
  let d = s - a.x; let left = a.y - d;
  var p = course(d / a.y, T, S, a.z, rnd);
  // 出发与归来都先沿着枝条自己的方向走一小段
  p = mix(T + tT * d, p, smoothstep(0.0, 0.055, d));
  return mix(S - tS * left, p, smoothstep(0.0, 0.055, left));
}
fn slide(id: u32) -> f32 {
  let a = aux[id * 2u];
  let begin = ${(REST / 2).toFixed(3)} + ${STAGGER}.0 * a.w;
  let span = ${AWAY}.0 + ${2 * STAGGER}.0 * (1.0 - a.w);
  let x = (E.page[2].x - begin) / span;
  if (x <= 0.0 || x >= 1.0) { return 0.0; }
  return glide(x) * (a.x + a.y);
}
fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f {
  if (p.w == 0.0) {
    // 芯子：挨着的那根枝条在不在家
    let own = coreOwner(i);
    let s = slide(own.x); let a = aux[own.x * 2u];
    let k = f32(own.y) / f32(strandInfo[own.x].y - 1u) * a.x;
    let gone = s > k && s < a.y + k;
    return vec4f(p.xyz, select(0.0, -1.0, gone));
  }
  let id = tag.x & 0xfffffu;
  let s = slide(id);
  if (s == 0.0) { return p; }
  let st = strandInfo[id];
  let at = f32(i - st.x) / f32(st.y - 1u) * aux[id * 2u].x;
  return vec4f(onLoop(id, s + at), p.w);
}`;

type Ring = { R: number; H: number; core: number; wind: number; flutter: number; band: number; flocks: number; climb: number };

/** 与 WGSL 的 course 同一条曲线，只用来量长度 */
function courseLength(ring: Ring, T: V3, S: V3, turns: number, rnd: number[]): number {
  const fr = (x: number) => x - Math.floor(x);
  const a0 = Math.atan2(T[1], T[0]);
  const sweep = (fr((Math.atan2(S[1], S[0]) - a0) / TAU) + turns) * TAU;
  const part = clamp(ring.climb / (ring.R * sweep + 2 * ring.climb), 0.02, 0.45);
  const flock = Math.floor(rnd[0] * ring.flocks);
  const lone = fr(rnd[1] * 9.17) <= 0.035;
  const sx = (rnd[2] * 2 - 1) ** 3,
    sy = (rnd[3] * 2 - 1) ** 3;
  const rad = ring.core * (lone ? 0.2 + 1.3 * rnd[2] : 0.42 + 0.58 * fr(flock * 0.7548)) + sx * ring.band;
  const phi0 = lone ? rnd[3] * TAU : fr(flock * 0.381966) * TAU + (sy * ring.band) / Math.max(ring.core, 0.01);
  const big = ring.R * (1 + 0.24 * ((lone ? rnd[1] : fr(flock * 0.5698)) - 0.5));
  const r0 = Math.hypot(T[0], T[1]),
    r1 = Math.hypot(S[0], S[1]);
  let l = 0,
    last: V3 = T;
  const M = 40;
  for (let i = 1; i <= M; i++) {
    const q = i / M,
      th = a0 + sweep * q,
      up = smooth(0, part, q) * smooth(0, part, 1 - q),
      phi = phi0 + ring.wind * th;
    const rho = lerp(lerp(r0, r1, q), big + rad * Math.cos(phi), up),
      z = lerp(lerp(T[2], S[2], q), ring.H + rad * Math.sin(phi), up);
    const p: V3 = [rho * Math.cos(th), rho * Math.sin(th), z];
    l += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]);
    last = p;
  }
  return l;
}

export function flightPage(g: Gpu, shell: Shell): Page {
  const G = weave();
  const ring: Ring = { R: 0.24, H: 0.31, core: 0.085, wind: 3, flutter: 0.014, band: 0.026, flocks: 5, climb: 0.22 };
  const pt = (i: number): V3 => [G.points[i * 4], G.points[i * 4 + 1], G.points[i * 4 + 2]];
  const N = G.strandCount;

  // ---- 离巢的次序：越高越先，稍稍打乱，散开时像散线而不是削皮
  const rng = new Rng(77);
  const height = Array.from({ length: N }, (_, i) => pt(G.strands[i * 4] + G.strands[i * 4 + 1] - 1)[2] + 0.03 * rng.u());
  const order = height.map((_, i) => i).sort((a, b) => height[b] - height[a]);
  const rank = new Float32Array(N);
  order.forEach((i, k) => (rank[i] = k / (N - 1)));
  const aux = new Float32Array(N * 8);
  for (let i = 0; i < N; i++) aux.set([G.lengths[i], 1, 1, rank[i], rng.u(), rng.u(), rng.u(), rng.u()], i * 8);
  const auxBuf = g.storage(aux);

  const state = { time: 0, play: true, speed: 1, pace: 0.32, exposure: 1, follow: true };
  /** 量每条航线，挑圈数，让大家飞得差不多快 */
  const measure = () => {
    for (let i = 0; i < N; i++) {
      const a = G.strands[i * 4],
        n = G.strands[i * 4 + 1];
      const T = pt(a + n - 1),
        S = pt(a);
      const rnd = [...aux.subarray(i * 8 + 4, i * 8 + 8)];
      const want = state.pace * (1 - RAMP) * (AWAY + 2 * STAGGER * (1 - rank[i])) - G.lengths[i];
      const l0 = courseLength(ring, T, S, 1, rnd),
        l1 = courseLength(ring, T, S, 2, rnd);
      const turns = Math.max(1, 1 + Math.round((want - l0) / Math.max(l1 - l0, 0.05)));
      aux[i * 8 + 1] = courseLength(ring, T, S, turns, rnd);
      aux[i * 8 + 2] = turns;
    }
    g.write(auxBuf, aux);
  };
  measure();

  // ---- 芯子的每个顶点归最近的枝条管：借 tag 里空着的位存下来
  const cell = 0.007;
  const grid = new Map<number, number[]>();
  const key = (x: number, y: number, z: number) => (Math.floor(x / cell) + 64) * 16384 + (Math.floor(y / cell) + 64) * 128 + Math.floor(z / cell) + 64;
  for (let i = 0; i < G.strandPoints; i += 2) {
    const k = key(G.points[i * 4], G.points[i * 4 + 1], G.points[i * 4 + 2]);
    const l = grid.get(k);
    if (l) l.push(i);
    else grid.set(k, [i]);
  }
  const owner = new Uint32Array(G.coreCount);
  for (let v = 0; v < G.coreCount; v++) {
    const [x, y, z] = pt(G.strandPoints + v);
    let best = 0,
      bd = 1e9;
    for (let r = 1; r < 5 && bd > 1; r++)
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++)
          for (let c = -r; c <= r; c++)
            for (const i of grid.get(key(x + a * cell, y + b * cell, z + c * cell)) ?? []) {
              const d = (G.points[i * 4] - x) ** 2 + (G.points[i * 4 + 1] - y) ** 2 + (G.points[i * 4 + 2] - z) ** 2;
              if (d < bd) (bd = d), (best = i);
            }
    owner[v] = best;
  }

  const S = new Stage(g, shell, {
    nestReach: 0.46,
    nestCentre: [0, 0, 0.14],
    aux: auxBuf,
    rules: {
      deform: FLY_WGSL.replace(/ {4}let id = u32\(aux.*\n/, "").replace("", "") + `
fn coreOwner(i: u32) -> vec2u { let p = tags[i].y; let id = tags[p].x & 0xfffffu; return vec2u(id, p - strandInfo[id].x); }`,
    },
  });
  {
    const t = new Uint32Array(G.coreCount * 2);
    for (let v = 0; v < G.coreCount; v++) (t[v * 2] = 0x40000000), (t[v * 2 + 1] = owner[v]);
    g.write(S.tags, t, G.strandPoints * 8);
  }
  const look = nestLook();
  const change = () => (measure(), (S.nestMoved = true));
  shell.slider(state, "time", "时刻", 0, CYCLE, 0.01, () => (state.play = false));
  shell.slider(state, "speed", "快慢", 0, 3, 0.05);
  shell.toggle(state, "play", "播放");
  shell.slider(state, "pace", "飞行速度", 0.12, 0.8, 0.01, change);
  shell.slider(ring, "R", "环半径", 0.1, 0.42, 0.005, change);
  shell.slider(ring, "H", "环高", 0.1, 0.55, 0.005, change);
  shell.slider(ring, "core", "环芯粗细", 0.01, 0.18, 0.002, change);
  shell.slider(ring, "wind", "缠绕", -4, 4, 1, change);
  shell.slider(ring, "flocks", "群数", 1, 24, 1, change);
  shell.slider(ring, "band", "群的宽窄", 0, 0.08, 0.001, change);
  shell.slider(ring, "flutter", "抖动", 0, 0.05, 0.001, change);
  shell.toggle(state, "follow", "镜头后退");
  shell.slider(state, "exposure", "曝光", 0.3, 2, 0.01);

  /** 此刻有多大一部分在外面 */
  const abroad = (t: number) => {
    let k = 0;
    for (let j = 0; j < 64; j++) {
      const r = j / 63,
        b = REST / 2 + STAGGER * r;
      if (t > b && t < b + AWAY + 2 * STAGGER * (1 - r)) k++;
    }
    return k / 64;
  };
  let last = -1;
  return {
    loop: CYCLE,
    state,
    resize: (w, h) => void S.resize(w, h),
    draw(enc, out, dt, n) {
      const t = mod(state.time, CYCLE);
      S.page(0, ring.R, ring.H, ring.core, ring.wind);
      S.page(1, ring.flutter, ring.band, ring.flocks, ring.climb);
      S.page(2, t);
      if (t !== last) {
        S.nestMoved = true;
        last = t;
      }
      // 镜头是时间的函数，所以循环处也连得上：散开时退后抬高，归巢时回来
      let k = 0;
      for (let j = -4; j <= 4; j++) k += abroad(mod(t + j * 0.35, CYCLE)) / 9;
      const e = state.follow ? smooth(0, 0.9, k) : 0;
      S.page(15, e * 0.8);
      S.orbit.set(lerp3([0, -0.42, 0.36], [0, -0.75, 0.56], e), lerp3([0, 0.03, -0.01], [0, 0.05, 0.17], e));
      S.focusOn = lerp3([0, 0, 0.01], [0, -ring.R * 0.6, ring.H], e);
      S.post.look = { ...look, exposure: look.exposure * state.exposure };
      S.render(enc, out, state.time, t / CYCLE, dt, n);
    },
  };
}
