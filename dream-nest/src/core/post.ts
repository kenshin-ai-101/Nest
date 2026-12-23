// 画面后期：MSAA 目标 → 薄透镜景深 → 泛光 → 胶片曲线与调色 → 画布
import { DEPTH, Gpu, HDR, SAMPLES, Uniform } from "./gpu";
import { FRAME_WGSL, Frame } from "./frame";

const LENS = /* wgsl */ `
${FRAME_WGSL}
struct Lens { a: vec4f };  // 对焦距离, 无穷远处的弥散半径(像素), 最大半径(像素), 0
@group(0) @binding(1) var<uniform> L: Lens;
@group(0) @binding(2) var hdr: texture_2d<f32>;
@group(0) @binding(3) var depthMS: texture_depth_multisampled_2d;
@group(0) @binding(4) var smp: sampler;

/// 有符号弥散半径：近处为负，远处为正
fn blurOf(px: vec2i) -> f32 {
  let z = viewDepth(textureLoad(depthMS, px, 0));
  return clamp(L.a.y * (z - L.a.x) / max(z, 1e-3), -L.a.z, L.a.z);
}
/// 半分辨率：颜色 + 弥散半径
@fragment fn shrink(v: Screen) -> @location(0) vec4f {
  let base = vec2i(v.pos.xy) * 2;
  let top = vec2i(textureDimensions(hdr)) - 1;
  var c = vec3f(0.0); var w = 0.0; var r = 1e3;
  for (var i = 0; i < 4; i++) {
    let p = min(base + vec2i(i & 1, i >> 1), top);
    let t = textureLoad(hdr, p, 0).rgb;
    let k = 1.0 / (1.0 + luma(t));     // 压一压极亮的点，避免闪烁
    c += t * k; w += k;
    r = min(r, blurOf(p));
  }
  return vec4f(c / w, r);
}
/// 黄金角螺旋采样。样本只有在自己的弥散圆够得到这里时才算数；背景不会漏到清晰的前景上。
@fragment fn gather(v: Screen) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(hdr));
  let here = textureSampleLevel(hdr, smp, v.uv, 0.0);
  let turn0 = dither(v.pos.xy, 0.0) * TAU;
  var sum = here.rgb; var n = 1.0; var near = 0.0;
  let R = L.a.z * 0.5;
  const N = 44;
  for (var i = 1; i <= N; i++) {
    let r = sqrt(f32(i) / f32(N)) * R;
    let a = f32(i) * 2.3999632 + turn0;
    let s = textureSampleLevel(hdr, smp, v.uv + vec2f(cos(a), sin(a)) * r / size, 0.0);
    var reach = abs(s.a) * 0.5;
    if (s.a > here.a) { reach = min(reach, abs(here.a) * 0.5); }
    let k = smoothstep(r - 1.0, r + 1.0, reach);
    sum += s.rgb * k; n += k;
    near += k * step(s.a, -1.0);
  }
  return vec4f(sum / n, sat(near / f32(N) * 3.0));
}
@group(0) @binding(5) var soft: texture_2d<f32>;
@fragment fn compose(v: Screen) -> @location(0) vec4f {
  let sharp = textureLoad(hdr, vec2i(v.pos.xy), 0).rgb;
  let b = textureSampleLevel(soft, smp, v.uv, 0.0);
  let k = max(smoothstep(0.6, 2.2, abs(blurOf(vec2i(v.pos.xy)))), b.a);
  return vec4f(mix(sharp, b.rgb, k), 1.0);
}`;

const BLOOM = /* wgsl */ `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var smp: sampler;
@group(0) @binding(2) var<uniform> B: vec4f;  // 阈值, 是否首级
@fragment fn down(v: Screen) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(src));
  var c = textureSampleLevel(src, smp, v.uv, 0.0).rgb * 0.25;
  var q = array<vec2f, 4>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, 1.0));
  for (var i = 0; i < 4; i++) {
    c += textureSampleLevel(src, smp, v.uv + q[i] * t, 0.0).rgb * 0.125;
    c += textureSampleLevel(src, smp, v.uv + vec2f(q[i].x * f32(i & 1) , q[i].y * f32(1 - (i & 1))) * 2.0 * t, 0.0).rgb * 0.0625;
  }
  if (B.y > 0.5) {
    let l = max(c.r, max(c.g, c.b));
    c *= max(l - B.x, 0.0) / max(l, 1e-4);
    c = min(c, vec3f(30.0));
  }
  return vec4f(c, 1.0);
}
@fragment fn up(v: Screen) -> @location(0) vec4f {
  let t = 1.0 / vec2f(textureDimensions(src));
  var c = textureSampleLevel(src, smp, v.uv, 0.0).rgb * 4.0;
  for (var i = 0; i < 4; i++) {
    let s = vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1) * 2.0 - 1.0);
    c += textureSampleLevel(src, smp, v.uv + s * t, 0.0).rgb;
    c += textureSampleLevel(src, smp, v.uv + select(vec2f(s.x, 0.0), vec2f(0.0, s.x), i > 1) * t, 0.0).rgb * 2.0;
  }
  return vec4f(c / 16.0 * 0.85, 1.0);
}`;

const FINISH = /* wgsl */ `
struct Grade {
  a: vec4f,      // 曝光, 对比, 饱和度, 泛光
  white: vec4f,  // 白平衡，w = 暗角
  cool: vec4f,   // 暗部染色，w = 颗粒
  warm: vec4f,   // 亮部染色，w = 帧号
  toe: vec4f,    // 黑位抬升的颜色，w = 压暗部
};
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var glow: texture_2d<f32>;
@group(0) @binding(2) var smp: sampler;
@group(0) @binding(3) var<uniform> G: Grade;
@fragment fn fs(v: Screen) -> @location(0) vec4f {
  var c = textureSampleLevel(hdr, smp, v.uv, 0.0).rgb;
  c = (c + textureSampleLevel(glow, smp, v.uv, 0.0).rgb * G.a.w) * G.white.xyz * G.a.x;
  // 极亮的颜色往白里走：先让三个通道互相渗一点，再各自过对数 S 曲线
  let l = luma(c);
  c = mix(c, vec3f(l), 0.10 + 0.14 * smoothstep(0.6, 8.0, l));
  let stops = log2(max(c, vec3f(1e-6)) / 0.18);
  let k = 0.66 * G.a.y;
  var y = 1.0 / (1.0 + exp(-k * stops + 0.16));     // 中灰落在 0.46（sRGB 编码域）
  y = max(y - 0.012 - G.toe.w * (1.0 - y) * (1.0 - y), vec3f(0.0)) * 1.012;
  let g = luma(y);
  y = mix(vec3f(g), y, G.a.z);
  y *= mix(G.cool.xyz, G.warm.xyz, smoothstep(0.05, 0.75, g));
  y += G.toe.xyz * (1.0 - g) * (1.0 - g);
  let q = (v.uv - 0.5) * 2.0;
  y *= 1.0 - G.white.w * pow(sat(length(q) - 0.4), 1.7);
  let n = rand1(u32(v.pos.x) + u32(v.pos.y) * 8192u + u32(G.warm.w) * 77773u) + rand1(u32(v.pos.y) + u32(v.pos.x) * 8209u + u32(G.warm.w) * 3331u) - 1.0;
  y += n * G.cool.w * (0.4 + 0.6 * (1.0 - g));
  return vec4f(clamp(y, vec3f(0.0), vec3f(1.0)), 1.0);
}`;

export type Look = {
  exposure: number;
  contrast: number;
  saturation: number;
  bloom: number;
  threshold: number;
  white: [number, number, number];
  vignette: number;
  cool: [number, number, number];
  warm: [number, number, number];
  grain: number;
  toe: [number, number, number];
  crush: number;
};
export const plainLook = (): Look => ({
  exposure: 1,
  contrast: 1,
  saturation: 1,
  bloom: 0.2,
  threshold: 0.9,
  white: [1, 1, 1],
  vignette: 0.3,
  cool: [1, 1, 1],
  warm: [1, 1, 1],
  grain: 0.012,
  toe: [0, 0, 0],
  crush: 0,
});

type Pass = { p: GPURenderPipeline; b: GPUBindGroup; to: GPUTextureView; add?: boolean };

export class Post {
  w = 0;
  h = 0;
  colorMS!: GPUTexture;
  depthMS!: GPUTexture;
  hdr!: GPUTexture; // 解析后的线性颜色
  look = plainLook();
  /** 景深之后、泛光之前再叠东西 */
  over: ((enc: GPUCommandEncoder, to: GPUTextureView) => void) | null = null;
  private lensed!: GPUTexture;
  private lensU: Uniform;
  private gradeU: Uniform;
  private bloomU: Uniform[];
  private lensPasses: Pass[] = [];
  private bloomPasses: Pass[] = [];
  private finish!: GPUBindGroup;
  private pipes;
  private owned: GPUTexture[] = [];

  constructor(
    private g: Gpu,
    private frame: Frame,
    readonly lens: boolean,
  ) {
    this.lensU = g.uniform(4);
    this.gradeU = g.uniform(20);
    this.bloomU = [g.uniform(4), g.uniform(4)];
    const upBlend: GPUBlendState = { color: { srcFactor: "one", dstFactor: "one", operation: "add" }, alpha: { srcFactor: "one", dstFactor: "one", operation: "add" } };
    this.pipes = {
      shrink: g.screen(LENS, [HDR], "shrink"),
      gather: g.screen(LENS, [HDR], "gather"),
      compose: g.screen(LENS, [HDR], "compose"),
      down: g.screen(BLOOM, [HDR], "down"),
      up: g.screen(BLOOM, [HDR], "up", upBlend),
      finish: g.screen(FINISH, [g.format]),
    };
  }

  resize(w: number, h: number) {
    if (w === this.w && h === this.h) return false;
    this.w = w;
    this.h = h;
    this.owned.forEach((t) => t.destroy());
    this.owned = [];
    const g = this.g;
    const T = (W: number, H: number) => {
      const t = g.target(W, H);
      this.owned.push(t);
      return t;
    };
    this.colorMS = g.target(w, h, HDR, { samples: SAMPLES });
    this.depthMS = g.target(w, h, DEPTH, { samples: SAMPLES, usage: GPUTextureUsage.TEXTURE_BINDING });
    this.owned.push(this.colorMS, this.depthMS);
    this.hdr = T(w, h);
    let last = this.hdr;
    this.lensPasses = [];
    const P = this.pipes;
    if (this.lens) {
      const a = T(w / 2, h / 2),
        b = T(w / 2, h / 2),
        c = T(w, h);
      const D = this.depthMS.createView();
      this.lensPasses = [
        { p: P.shrink, b: g.bind(P.shrink, 0, { 0: this.frame.u, 1: this.lensU, 2: this.hdr.createView(), 3: D }), to: a.createView() },
        { p: P.gather, b: g.bind(P.gather, 0, { 1: this.lensU, 2: a.createView(), 4: g.linear }), to: b.createView() },
        { p: P.compose, b: g.bind(P.compose, 0, { 0: this.frame.u, 1: this.lensU, 2: this.hdr.createView(), 3: D, 4: g.linear, 5: b.createView() }), to: c.createView() },
      ];
      last = c;
    }
    this.lensed = last;
    this.bloomPasses = [];
    const chain: GPUTexture[] = [];
    let W = w,
      H = h,
      src = last;
    for (let i = 0; i < 6 && Math.min(W, H) > 12; i++) {
      W = Math.max(1, W >> 1);
      H = Math.max(1, H >> 1);
      const t = T(W, H);
      this.bloomPasses.push({ p: P.down, b: g.bind(P.down, 0, [src.createView(), g.linear, this.bloomU[i === 0 ? 0 : 1]]), to: t.createView() });
      chain.push(t);
      src = t;
    }
    for (let i = chain.length - 1; i > 0; i--) this.bloomPasses.push({ p: P.up, b: g.bind(P.up, 0, [chain[i].createView(), g.linear]), to: chain[i - 1].createView(), add: true });
    this.finish = g.bind(P.finish, 0, [last.createView(), chain[0].createView(), g.linear, this.gradeU]);
    return true;
  }

  /** 主画面通道；内容画进 MSAA 目标并解析到 hdr */
  begin(enc: GPUCommandEncoder, clear: GPUColor = [0, 0, 0, 1]) {
    return enc.beginRenderPass({
      colorAttachments: [{ view: this.colorMS.createView(), resolveTarget: this.hdr.createView(), loadOp: "clear", storeOp: "discard", clearValue: clear }],
      depthStencilAttachment: { view: this.depthMS.createView(), depthLoadOp: "clear", depthStoreOp: "store", depthClearValue: 1 },
    });
  }
  focus(distance: number, infinityRadius: number, most: number) {
    this.lensU.v(0, distance, infinityRadius, most).push();
  }
  run(enc: GPUCommandEncoder, frame: number, out: GPUTextureView) {
    const L = this.look;
    this.bloomU[0].v(0, L.threshold, 1).push();
    this.bloomU[1].v(0, 0, 0).push();
    this.gradeU.v(0, L.exposure, L.contrast, L.saturation, L.bloom).v(1, ...L.white, L.vignette).v(2, ...L.cool, L.grain).v(3, ...L.warm, frame % 512).v(4, ...L.toe, L.crush).push();
    for (const s of this.lensPasses) this.pass(enc, s);
    this.over?.(enc, this.lensed.createView());
    for (const s of this.bloomPasses) this.pass(enc, s);
    this.pass(enc, { p: this.pipes.finish, b: this.finish, to: out });
  }
  private pass(enc: GPUCommandEncoder, s: Pass) {
    const p = enc.beginRenderPass({ colorAttachments: [{ view: s.to, loadOp: s.add ? "load" : "clear", storeOp: "store" }] });
    p.setPipeline(s.p);
    p.setBindGroup(0, s.b);
    p.draw(3);
    p.end();
  }
}
