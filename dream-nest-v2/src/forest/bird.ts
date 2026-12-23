// 飞鸟：一根连续弯曲的翼轴，上面插着约两百片羽毛，每帧在 CPU 上重新摆放。
// 翼不分段：沿翼展积分“抬角”和“后掠角”两条曲线得到翼轴，拍动是一道从肩传向翼尖的波。
import type { Gpu, Uniform } from "../core/gpu";
import { SAMPLES } from "../core/gpu";
import { type V3, TAU, add, clamp, cross, dot, lerp, mad, mul, norm, smooth, sub, turn } from "../core/math";
import { FRAME_WGSL } from "../core/frame";
import world from "./world.wgsl?raw";

const codeIn = (world: string) => /* wgsl */ `
${FRAME_WGSL}
${world}
struct Quill { root: vec4f, dir: vec4f, nor: vec4f, bend: vec4f };  // 长 | 宽 | 种类 | 后弯, 上翘, 随机, 飘带波
@group(1) @binding(0) var<storage, read> quills: array<Quill>;
struct Body { x: vec4f, y: vec4f, z: vec4f, at: vec4f };
@group(1) @binding(1) var<uniform> B: Body;
@group(1) @binding(2) var vol: texture_3d<f32>;
@group(1) @binding(3) var smp: sampler;
struct O { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) @interpolate(flat) k: vec4f };
const STEPS = 12u;
@vertex fn quillVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> O {
  let q = quills[ii];
  let cell = vi / 6u;
  var c = array<vec2u, 6>(vec2u(0u, 0u), vec2u(1u, 0u), vec2u(0u, 1u), vec2u(0u, 1u), vec2u(1u, 0u), vec2u(1u, 1u));
  let k = c[vi % 6u];
  let t = 1.0 - pow(1.0 - f32(cell + k.y) / f32(STEPS), 1.9);   // 尖端多分几段，圆得起来
  let s = f32(k.x) * 2.0 - 1.0;
  let L = q.root.w; let kind = q.nor.w;
  let side = normalize(cross(q.nor.xyz, q.dir.xyz));
  var p = q.root.xyz + q.dir.xyz * L * t + side * q.bend.x * L * t * t + q.nor.xyz * q.bend.y * L * t * t;
  var w = q.dir.w * mix(0.45, 1.0, smoothstep(0.0, 0.35, t)) * sqrt(max(1.0 - pow(max(t - 0.80, 0.0) / 0.20, 2.0), 0.0));
  if (kind > 2.5) {
    // 尾后的长飘带：越往后摆得越开，末端展成一枚羽眼
    let ph = W.sunV.w * TAU;
    let far = t * t;
    p += (side * sin(ph * 5.0 - t * 5.5 + q.bend.z * 6.0) * 0.16 + q.nor.xyz * cos(ph * 4.0 - t * 4.5 + q.bend.z * 9.0) * 0.12) * L * far;
    w = q.dir.w * (0.30 + 1.0 * smoothstep(0.70, 0.90, t) * sqrt(max(1.0 - pow(max(t - 0.88, 0.0) / 0.12, 2.0), 0.0))) * 1.0;
  }
  p += side * s * w * 0.5;
  var o: O;
  o.pos = F.viewProj * vec4f(p, 1.0);
  o.p = p; o.n = q.nor.xyz; o.uv = vec2f(s, t); o.k = vec4f(kind, q.bend.z, L, w);
  return o;
}
fn shade(p: vec3f, n0: vec3f, albedo: vec3f, thin: f32) -> vec3f {
  let e = normalize(F.eye.xyz - p);
  var n = normalize(n0); if (dot(n, e) < 0.0) { n = -n; }
  let sun = textureSampleLevel(vol, smp, toSun(p), 0.0).r * 0.7 + 0.3;
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, n.z * 0.5 + 0.5);
  let nl = dot(n, W.sun.xyz);
  let ahead = pow(sat(dot(-e, W.sun.xyz)), 4.0);
  return albedo * (amb * 0.7 + W.sunCol.rgb * sun * max(nl, 0.0)) + W.sunCol.rgb * sun * thin * (0.10 + 0.32 * ahead) * W.bird.w;
}
@fragment fn quillFS(v: O) -> @location(0) vec4f {
  let kind = v.k.x; let x = v.uv.x; let t = v.uv.y;
  let shaft = smoothstep(0.10, 0.03, abs(x));
  let barb = 0.88 + 0.12 * sin((t * 60.0 - abs(x) * 7.0) * v.k.z * 3.0);
  let bars = smoothstep(0.25, 0.75, sin(t * v.k.z * 52.0 + v.k.y * 0.4) * 0.5 + 0.5);
  var albedo = mix(vec3f(0.10, 0.09, 0.12), vec3f(0.26, 0.23, 0.27), bars) * barb;
  // 飞羽在覆羽以外的部分透光，横斑在里面投下影子
  var thin = vec3f(1.0, 0.70, 0.38) * smoothstep(0.30, 0.62, t) * mix(0.62, 1.0, bars) * (1.0 - 0.8 * shaft) * barb;
  thin *= mix(0.5, 1.0, smoothstep(0.0, 0.7, abs(x))) * smoothstep(1.0, 0.86, abs(x));
  albedo *= smoothstep(1.05, 0.7, abs(x)) * 0.6 + 0.4;
  if (kind > 0.5 && kind < 1.5) { thin *= 0.05; albedo *= 0.8; }
  if (kind > 2.5) {
    let eye = length(vec2f(x * 0.7, (t - 0.90) / 0.055));
    let glow = smoothstep(1.0, 0.5, eye);
    albedo = mix(vec3f(0.35, 0.33, 0.45), vec3f(0.25, 0.65, 0.75), glow);
    thin = mix(vec3f(0.9, 0.62, 0.75) * 0.5, vec3f(0.35, 0.85, 1.0) * 1.2, glow) * smoothstep(0.0, 0.3, t);
    thin = mix(thin, vec3f(0.12, 0.05, 0.35), smoothstep(0.42, 0.30, eye));
  }
  return vec4f(shade(v.p, v.n, albedo, 0.0) + shade(v.p, v.n, vec3f(0.0), 1.0) * thin, 1.0);
}
// 身体：沿体轴一串截面，半径与中心高各是一条曲线
fn girth(t: f32) -> vec2f {
  var x = array<f32, 9>(0.000, 0.040, 0.082, 0.100, 0.092, 0.066, 0.068, 0.052, 0.002);
  var z = array<f32, 9>(0.010, 0.005, -0.006, -0.012, -0.004, 0.014, 0.026, 0.028, 0.020);
  let f = sat(t) * 8.0; let i = min(i32(f), 7); let u = f - f32(i); let w = u * u * (3.0 - 2.0 * u);
  return vec2f(mix(x[i], x[i + 1], w), mix(z[i], z[i + 1], w));
}
const RINGS = 24u; const SPOKES = 18u;
@vertex fn bodyVS(@builtin(vertex_index) vi: u32) -> O {
  var c = array<vec2u, 6>(vec2u(0u, 0u), vec2u(1u, 0u), vec2u(0u, 1u), vec2u(0u, 1u), vec2u(1u, 0u), vec2u(1u, 1u));
  let cell = vi / 6u; let k = c[vi % 6u];
  let t = f32(cell / SPOKES + k.y) / f32(RINGS);
  let a = f32(cell % SPOKES + k.x) / f32(SPOKES) * TAU;
  let g = girth(t);
  let l = vec3f(mix(-0.34, 0.36, t), cos(a) * g.x, g.y + sin(a) * g.x * 0.9);
  let p = B.at.xyz + B.x.xyz * l.x + B.y.xyz * l.y + B.z.xyz * l.z;
  var o: O;
  o.pos = F.viewProj * vec4f(p, 1.0);
  o.p = p; o.n = B.y.xyz * cos(a) + B.z.xyz * sin(a); o.uv = vec2f(a, t); o.k = vec4f(0.0);
  return o;
}
@fragment fn bodyFS(v: O) -> @location(0) vec4f {
  let f = vnoise(vec3f(cos(v.uv.x) * 6.0, sin(v.uv.x) * 6.0, v.uv.y * 34.0));
  return vec4f(shade(v.p, v.n, vec3f(0.17, 0.155, 0.19) * (0.6 + 0.6 * f), 0.0), 1.0);
}`;

const PER_WING = 23 + 20 + 22 + 24 + 16;
const TAIL = 12,
  PLUMES = 5;
export const QUILLS = PER_WING * 2 + TAIL + PLUMES;

/** 一段循环里拍 14 下，分两阵，中间滑翔。返回 (相位, 用力程度) */
export function stroke(u: number) {
  const k = 0.96;
  return { phase: TAU * 14 * (u - (k * Math.sin(2 * TAU * u + 0.9)) / (2 * TAU)), effort: 0.5 - 0.5 * k * Math.cos(2 * TAU * u + 0.9) };
}

/** 鸟相对于眼睛的航线：在朝太阳的视线上 7 米外，绕一个松松的环 */
export function birdPath(u: number, sun: V3): V3 {
  const a = TAU * u;
  const right: V3 = [1, 0, 0];
  const up = norm(cross(right, sun));
  const c = mul(sun, 7.4 + 0.5 * Math.sin(a + 1));
  return add(c, add(mul(right, 1.55 * Math.sin(a) + 0.25 * Math.sin(2 * a + 0.6)), mul(up, 0.35 + 0.95 * Math.cos(a + 0.35))));
}

export class Bird {
  private data = new Float32Array(QUILLS * 16);
  private buf: GPUBuffer;
  private bodyU: Uniform;
  private pq: GPURenderPipeline;
  private pb: GPURenderPipeline;
  private bq: GPUBindGroup;
  private bb: GPUBindGroup;
  private fq: GPUBindGroup;
  private fb: GPUBindGroup;
  at: V3 = [0, 0, 0];

  constructor(
    private g: Gpu,
    frame: Uniform,
    worldU: Uniform,
    vol: GPUTextureView,
    /** 所在林子的世界参数（WGSL）；默认是梦林 */
    place = world,
  ) {
    const CODE = codeIn(place);
    this.buf = g.storage(this.data.byteLength);
    this.bodyU = g.uniform(16);
    this.pq = g.render({ code: CODE, vs: "quillVS", fs: "quillFS", samples: SAMPLES });
    this.pb = g.render({ code: CODE, vs: "bodyVS", fs: "bodyFS", samples: SAMPLES });
    this.fq = g.bind(this.pq, 0, [frame, worldU]);
    this.fb = g.bind(this.pb, 0, [frame, worldU]);
    this.bq = g.bind(this.pq, 1, { 0: this.buf, 2: vol, 3: g.linear });
    this.bb = g.bind(this.pb, 1, { 1: this.bodyU, 2: vol, 3: g.linear });
  }

  /** u: 循环相位；eye: 眼睛；vel: 眼睛的速度；seconds: 循环时长 */
  pose(u: number, eye: V3, sun: V3, vel: V3, seconds: number) {
    const h = 1e-3;
    const p0 = birdPath(u - h, sun),
      p1 = birdPath(u, sun),
      p2 = birdPath(u + h, sun);
    const v = add(vel, mul(sub(p2, p0), 1 / (2 * h * seconds)));
    const acc = mul(add(sub(p2, p1), sub(p0, p1)), 1 / (h * seconds) ** 2);
    this.at = add(eye, p1);
    const { phase, effort } = stroke(u);
    this.at[2] -= Math.sin(phase - 0.5) * 0.05 * effort;
    // 机头朝着飞的方向，略仰；按侧向加速度压坡度
    const fwd = norm(add(v, [0, 0, 0.12]));
    const side0 = norm(cross([0, 0, 1], fwd));
    const bank = 0.85 * Math.tanh(dot(acc, side0) * 1.6);
    const Y = turn(side0, fwd, -bank); // 左翼方向
    const Z = norm(cross(fwd, Y));
    const X = fwd;
    this.bodyU.v(0, ...X).v(1, ...Y).v(2, ...Z).v(3, ...this.at).push();

    let n = 0;
    const d = this.data;
    const put = (root: V3, dir: V3, nor: V3, L: number, w: number, kind: number, back: number, lift: number, r: number) => {
      d.set([...root, L, ...dir, w, ...nor, kind, back, lift, r, 0], n++ * 16);
    };
    const local = (a: number, b: number, c: number): V3 => add(mul(X, a), add(mul(Y, b), mul(Z, c)));

    for (const s of [1, -1]) {
      // 翼轴：肩→尖，24 段积分
      const M = 24,
        span = 0.86;
      const pts: V3[] = [add(this.at, local(0.1, 0.055 * s, 0.035))];
      const dirs: V3[] = [],
        nors: V3[] = [];
      const up = 0.5 - 0.5 * Math.cos(phase); // 回程时手部收拢
      for (let i = 0; i <= M; i++) {
        const t = i / M;
        const beat = Math.sin(phase - 1.25 * t) * (0.42 + 0.5 * t) * effort;
        const elev = 0.2 - 0.3 * t + beat + (1 - effort) * (0.12 - 0.05 * Math.sin(TAU * 3 * u + t));
        const fold = effort * smooth(0.2, 1, Math.cos(phase)) * 0.4;
        // 上臂略后、前臂向前、手向后：腕部是翼前缘最靠前的点
        const sweep = lerp(-0.1, 0.42, smooth(0, 0.45, t)) - (0.62 + fold) * smooth(0.45, 0.95, t);
        const dir = local(Math.sin(sweep), Math.cos(sweep) * Math.cos(elev) * s, Math.cos(sweep) * Math.sin(elev));
        const dn = norm(dir);
        dirs.push(dn);
        const chord = norm(sub(mul(X, -1), mul(dn, dot(mul(X, -1), dn))));
        nors.push(mul(norm(cross(dn, chord)), -s));
        if (i < M) pts.push(mad(pts[i], dn, (span / M) * (1 - 0.1 * up * effort * t)));
      }
      const on = (t: number) => {
        const f = clamp(t) * M,
          i = Math.min(Math.floor(f), M - 1),
          k = f - i;
        const p = mad(pts[i], sub(pts[i + 1], pts[i]), k);
        const dir = norm(add(mul(dirs[i], 1 - k), mul(dirs[i + 1], k)));
        const nor = norm(add(mul(nors[i], 1 - k), mul(nors[i + 1], k)));
        const back = norm(sub(mul(X, -1), mul(dir, dot(mul(X, -1), dir))));
        return { p, dir, nor, back };
      };
      const slots = 1 + 0.18 * effort * up;
      // 飞羽：从身边笔直向后，逐渐转到沿翼尖向外
      for (let i = 0; i < 23; i++) {
        const t = (i + 0.4) / 23;
        const f = on(0.06 + 0.94 * t);
        const fan = 1.5 * Math.pow(smooth(0.34, 1.02, t), 1.1) * slots;
        const dir = norm(add(mul(f.back, Math.cos(fan)), mul(f.dir, Math.sin(fan))));
        const L = lerp(0.36, 0.4, t) + 0.17 * smooth(0.45, 0.8, t) - 0.1 * smooth(0.9, 1, t);
        put(mad(f.p, f.nor, 0.003 * (i % 2)), dir, f.nor, L, lerp(0.086, 0.072, t), 0, -s * 0.14 * fan * 0.8, 0.03 + 0.06 * (1 - effort) * t, i * 0.37);
      }
      // 三排覆羽，压在飞羽上下；最前一排护着前缘
      const rows: [number, number, number, number, number][] = [
        [20, 0.21, 0.066, -0.006, 0.004],
        [22, 0.13, 0.054, -0.011, 0],
        [24, 0.075, 0.048, -0.015, 0.012],
        [16, 0.05, 0.06, 0.004, 0.022],
      ];
      for (const [count, L, w, off, ahead] of rows)
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) / count;
          const f = on(0.02 + 0.93 * t);
          const fan = 1.15 * Math.pow(smooth(0.45, 1.05, t), 1.3);
          const dir = norm(add(mul(f.back, Math.cos(fan)), mul(f.dir, Math.sin(fan))));
          put(add(f.p, add(mul(f.nor, off), mul(f.back, -ahead))), dir, f.nor, L * (1 + 0.25 * smooth(0.4, 0.8, t)), w, 1, -s * 0.06 * fan, 0.02, i * 0.61);
        }
    }
    // 尾扇与五条飘带
    const spread = 0.3 + 0.12 * Math.abs(bank);
    for (let i = 0; i < TAIL; i++) {
      const a = ((i / (TAIL - 1)) * 2 - 1) * spread;
      put(add(this.at, local(-0.26, 0.018 * Math.sin(a) * 3, 0.004 + 0.002 * (i % 2))), norm(local(-Math.cos(a), Math.sin(a), -0.03)), Z, 0.3 - 0.03 * Math.abs(a), 0.066, 0, 0.05 * a, 0, i * 0.7);
    }
    for (let i = 0; i < PLUMES; i++) {
      const a = ((i / (PLUMES - 1)) * 2 - 1) * 0.24;
      put(add(this.at, local(-0.27, 0.02 * a, 0.0)), norm(local(-Math.cos(a), Math.sin(a), -0.05)), Z, 1.25 - 0.55 * Math.abs(a) * 4 * 0.5, 0.05, 3, 0.12 * a, 0, i * 0.23);
    }
    this.g.write(this.buf, d);
  }
  draw(p: GPURenderPassEncoder) {
    p.setPipeline(this.pb);
    p.setBindGroup(0, this.fb);
    p.setBindGroup(1, this.bb);
    p.draw(24 * 18 * 6);
    p.setPipeline(this.pq);
    p.setBindGroup(0, this.fq);
    p.setBindGroup(1, this.bq);
    p.draw(12 * 6, QUILLS);
  }
}
