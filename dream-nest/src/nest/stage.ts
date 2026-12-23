// 鸟巢各页共用的舞台：灌木、鸟巢、天、阴影、镜头。页面通过几段 WGSL 与每帧回调改写其中的规则。
import { FRAME_WGSL, Frame } from "../core/frame";
import { ADD, DEPTH, Gpu, HDR, type Uniform } from "../core/gpu";
import { type V3, cross, len, norm, sub } from "../core/math";
import { Orbit } from "../core/orbit";
import { Post, plainLook } from "../core/post";
import type { Shell } from "../core/ui";
import { type Bush, type BushOptions, growBush } from "./bush";
import bushW from "./bush.wgsl?raw";
import envW from "./env.wgsl?raw";
import { TABLE_WGSL, distanceTable } from "./profile";
import shadowW from "./shadow.wgsl?raw";
import strandsW from "./strands.wgsl?raw";
import { type NestGeo, weave } from "./weave";

/** 页面可以替换的规则；不写就用默认 */
export type Rules = {
  /** fn warp(p: vec3f) -> vec3f        灌木经过的空间变形 */
  warp?: string;
  /** fn roomFor(p: vec3f) -> f32        一片叶能长多大（被巢占着就是 0） */
  room?: string;
  /** fn extraLight(rest, p, n, albedo, through, px) 与 fn strandLight(p, n, albedo, id, tag, px) */
  light?: string;
  /** const FLUTTER：1 为每片叶子各自颤动，0 为只随风整体摆 */
  sway?: string;
  /** fn stageSky(d: vec3f) -> vec3f */
  sky?: string;
  /** fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f   枝条每点的去处；w 为半径，0 为剪掉 */
  deform?: string;
};
const DEFAULT: Required<Rules> = {
  warp: "fn warp(p: vec3f) -> vec3f { return p; }",
  room: "fn roomFor(p: vec3f) -> f32 { return 1.0; }",
  sway: "const FLUTTER = 1.0;",
  light: `fn extraLight(rest: vec3f, p: vec3f, n: vec3f, albedo: vec3f, through: vec3f, px: vec2f) -> vec3f { return vec3f(0.0); }
fn strandLight(p: vec3f, n: vec3f, albedo: vec3f, id: u32, tag: vec4f, px: vec2f) -> vec3f { return vec3f(0.0); }`,
  sky: "fn stageSky(d: vec3f) -> vec3f { return farWood(d); }",
  deform: "fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f { return p; }",
};

export type StageOptions = {
  rules?: Rules;
  nest?: boolean;
  eye?: V3;
  at?: V3;
  bush?: Partial<BushOptions>;
  nestReach?: number;
  nestCentre?: V3;
  /** 变形着色器里额外的只读缓冲，绑在 (0)6 */
  aux?: GPUBuffer;
  /** 画面着色器里额外的一组纹理：布局字符串，见 Gpu.layout */
  extra?: string;
  /** 另备一套只写表面信息的管线，见 surfaces() */
  surfaces?: boolean;
  /** 固定镜头：不允许拖动 */
  still?: boolean;
};

export class Stage {
  readonly frame: Frame;
  readonly post: Post;
  readonly E: Uniform;
  readonly orbit: Orbit;
  readonly geo: NestGeo | null;
  readonly bush: Bush;
  readonly table: GPUBuffer;
  readonly out!: GPUBuffer; // 变形后的点
  readonly src!: GPUBuffer;
  readonly tags!: GPUBuffer;
  readonly strands!: GPUBuffer;
  readonly leaves: GPUBuffer;
  readonly stems: GPUBuffer;
  readonly L0: GPUBindGroupLayout;
  readonly code: string; // FRAME + 环境 + 规则，页面写自己的着色器时接在它后面
  readonly group0: GPUBindGroup;
  extraGroup: GPUBindGroup | null = null;
  readonly extraLayout: GPUBindGroupLayout | null;

  // 光与色；页面可以每帧改
  light = {
    sun: norm([0.19, 0.89, 0.41]) as V3,
    sunCol: [14.5, 10.2, 6.8] as V3,
    through: 1.5,
    ambUp: [0.44, 0.4, 0.6] as V3,
    ambLow: [0.08, 0.07, 0.09] as V3,
    ambSun: [0.85, 0.56, 0.46] as V3,
    haze: [0.98, 0.68, 0.76] as V3,
    fog: 0.95,
    dapple: 0.72,
    wind: 1,
    day: 1,
    stars: 0,
    flower: 1,
    nestAmb: 1.35,
    nestGloss: 1.5,
  };
  tint = {
    leafA: [0.05, 0.15, 0.1] as V3,
    leafB: [0.42, 0.46, 0.2] as V3,
    bloomA: [0.85, 0.5, 0.78] as V3,
    bloomB: [0.98, 0.86, 0.8] as V3,
  };
  fstop = 2.8;
  focusOn: V3 = [0, 0, 0.01];
  warming = false;
  nestMoved = true;
  lightMoved = true;

  private P;
  private PS: { leaf: GPURenderPipeline; flower: GPURenderPipeline; stem: GPURenderPipeline; strand: GPURenderPipeline; core: GPURenderPipeline } | null = null;
  private leafFront: GPUTexture;
  private leafLayers: GPUTexture;
  private nestDepth: GPUTexture;
  private gStr!: GPUBindGroup;
  private gBush: GPUBindGroup;
  private gDeform!: GPUBindGroup;
  private groupZ: GPUBindGroup;
  private groupN: GPUBindGroup;
  private coreIndex!: GPUBuffer;
  private wide = { c: [0, 0.35, -0.05] as V3, r: 1.7, half: 2.2 };
  private fine: { c: V3; r: number; half: number };
  drawExtra: ((p: GPURenderPassEncoder) => void) | null = null;
  before: ((enc: GPUCommandEncoder) => void) | null = null;
  after: ((enc: GPUCommandEncoder) => void) | null = null;

  constructor(
    readonly g: Gpu,
    shell: Shell,
    o: StageOptions = {},
  ) {
    const rules = { ...DEFAULT, ...o.rules };
    const eye = o.eye ?? [0, -0.42, 0.36],
      at = o.at ?? [0, 0.03, -0.01];
    this.frame = new Frame(g);
    this.post = new Post(g, this.frame, true);
    this.E = g.uniform(30 * 4);
    this.orbit = new Orbit(shell.canvas, eye, at, !o.still);
    this.table = g.storage(distanceTable());
    this.geo = o.nest === false ? null : weave();
    this.bush = growBush({ seed: 5, shoots: 1750, eye, clear: () => true, flowers: 0.3, nest: o.nest !== false, perches: [], ...o.bush });
    this.leaves = g.storage(new Uint8Array(this.bush.leaves));
    this.stems = g.storage(this.bush.stems);
    this.fine = { c: o.nestCentre ?? [0, 0, 0.01], r: o.nestReach ?? 0.29, half: Math.max(1.0, (o.nestReach ?? 0.29) * 2) };

    this.leafFront = g.target(2048, 2048, DEPTH);
    this.leafLayers = g.target(2048, 2048, HDR);
    this.nestDepth = g.target(2048, 2048, DEPTH);
    const blankZ = g.target(4, 4, DEPTH),
      blank = g.target(4, 4, HDR);

    // ---- 布局与管线
    const L0 = (this.L0 = g.layout("uudtdcs", "render"));
    const LB = g.layout("ss", "render"),
      LS = g.layout("sss", "render");
    this.extraLayout = o.extra ? g.layout(o.extra, "render") : null;
    const extra = this.extraLayout ? [this.extraLayout] : [];
    const lb = g.pipeLayout(L0, LB, ...extra),
      ls = g.pipeLayout(L0, LS, ...extra);
    const table = `@group(0) @binding(6) var<storage, read> nestTable: array<f32>;\n${TABLE_WGSL}`;
    this.code = [FRAME_WGSL, envW, table, shadowW, rules.sway, rules.warp, rules.room, rules.light, rules.sky].join("\n");
    const bush = this.code + bushW,
      str = this.code + strandsW;
    const sky = this.code + "\n@fragment fn skyFS(v: Screen) -> @location(0) vec4f { return vec4f(stageSky(normalize(viewRay(v.uv))), 1.0); }";
    const sv = { SUNVIEW: 1 };
    const map = { samples: 1, constants: sv };
    this.P = {
      leaf: g.render({ code: bush, vs: "leafVS", fs: "leafFS", layout: lb }),
      flower: g.render({ code: bush, vs: "flowerVS", fs: "leafFS", layout: lb }),
      stem: g.render({ code: bush, vs: "stemVS", fs: "stemFS", layout: lb }),
      leafZ: g.render({ code: bush, vs: "leafVS", fs: null, layout: lb, ...map }),
      flowerZ: g.render({ code: bush, vs: "flowerVS", fs: null, layout: lb, ...map }),
      stemZ: g.render({ code: bush, vs: "stemVS", fs: null, layout: lb, ...map }),
      leafN: g.render({ code: bush, vs: "leafVS", fs: "leafTally", layout: lb, depth: null, blend: ADD, ...map }),
      flowerN: g.render({ code: bush, vs: "flowerVS", fs: "leafTally", layout: lb, depth: null, blend: ADD, ...map }),
      stemN: g.render({ code: bush, vs: "stemVS", fs: "stemTally", layout: lb, depth: null, blend: ADD, ...map }),
      sky: g.render({ code: sky, vs: "fullscreen", fs: "skyFS", layout: g.pipeLayout(L0), depth: { write: false, compare: "less-equal" } }),
      strand: g.render({ code: str, vs: "strandVS", fs: "strandFS", layout: ls }),
      strandZ: g.render({ code: str, vs: "strandVS", fs: null, layout: ls, ...map }),
      core: g.render({ code: str, vs: "coreVS", fs: "coreFS", layout: ls }),
      coreZ: g.render({ code: str, vs: "coreVS", fs: "coreZ", targets: [], layout: ls, ...map }),
    };
    if (o.surfaces) {
      const to = { samples: 1, targets: ["rgba32float" as const] };
      const lb0 = g.pipeLayout(L0, LB),
        ls0 = g.pipeLayout(L0, LS);
      // 表面缓冲在光照算出来之前画，所以换成不读光照的规则
      const plain = [FRAME_WGSL, envW, table, shadowW, rules.sway, rules.warp, rules.room, DEFAULT.light, DEFAULT.sky].join("\n");
      this.PS = {
        leaf: g.render({ code: plain + bushW, vs: "leafVS", fs: "leafSurface", layout: lb0, ...to }),
        flower: g.render({ code: plain + bushW, vs: "flowerVS", fs: "leafSurface", layout: lb0, ...to }),
        stem: g.render({ code: plain + bushW, vs: "stemVS", fs: "stemSurface", layout: lb0, ...to }),
        strand: g.render({ code: plain + strandsW, vs: "strandVS", fs: "strandSurface", layout: ls0, ...to }),
        core: g.render({ code: plain + strandsW, vs: "coreVS", fs: "coreSurface", layout: ls0, ...to }),
      };
    }
    const zero = (z: GPUTexture, l: GPUTexture, n: GPUTexture) => g.group(L0, [this.frame.u, this.E, z.createView(), l.createView(), n.createView(), g.compare, this.table]);
    this.group0 = zero(this.leafFront, this.leafLayers, this.nestDepth);
    this.groupZ = zero(blankZ, blank, blankZ);
    this.groupN = zero(this.leafFront, blank, blankZ);
    this.gBush = g.group(LB, [this.leaves, this.stems]);

    if (this.geo) {
      const G = this.geo;
      this.src = g.storage(G.points);
      this.tags = g.storage(G.info);
      this.strands = g.storage(G.strands);
      this.out = g.storage(G.points.byteLength + 64);
      this.coreIndex = g.index(G.coreIndex.map((i) => i + G.strandPoints));
      this.gStr = g.group(LS, [this.out, this.tags, this.strands]);
      const LD = g.layout("ssswuss", "compute");
      const code = `${envW.replace("@group(0) @binding(1)", "@group(0) @binding(4)")}
@group(0) @binding(0) var<storage, read> src: array<vec4f>;
@group(0) @binding(1) var<storage, read> tags: array<vec2u>;
@group(0) @binding(2) var<storage, read> strandInfo: array<vec4u>;
@group(0) @binding(3) var<storage, read_write> dst: array<vec4f>;
@group(0) @binding(5) var<storage, read> nestTable: array<f32>;
@group(0) @binding(6) var<storage, read> aux: array<vec4f>;
${TABLE_WGSL}
${rules.deform}
@compute @workgroup_size(256) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x + id.y * 65536u;
  if (i >= arrayLength(&src)) { return; }
  dst[i] = deform(i, src[i], tags[i]);
}`;
      const pipe = g.compute(code, "main", g.pipeLayout(LD));
      this.gDeform = g.group(LD, [this.src, this.tags, this.strands, this.out, this.E, this.table, o.aux ?? g.storage(64)]);
      this.runDeform = (enc) => {
        const n = Math.ceil(G.points.length / 4 / 256);
        const c = enc.beginComputePass();
        c.setPipeline(pipe);
        c.setBindGroup(0, this.gDeform);
        c.dispatchWorkgroups(Math.min(n, 256), Math.ceil(n / 256));
        c.end();
      };
    }
  }
  private runDeform: (enc: GPUCommandEncoder) => void = () => {};

  resize(w: number, h: number) {
    return this.post.resize(w, h);
  }
  /** 页面参数 E.page[i] */
  page(i: number, x: number, y = 0, z = 0, w = 0) {
    this.E.v(14 + i, x, y, z, w);
  }

  render(enc: GPUCommandEncoder, out: GPUTextureView, time: number, phase: number, dt: number, n: number) {
    const { post, E, light: L, tint: T } = this;
    this.orbit.step(dt);
    const { eye, at } = this.orbit;
    // 35 毫米镜头，画幅短边 36 毫米
    const short = 18 / 35;
    const tanY = post.w >= post.h ? short : (short * post.h) / post.w;
    this.frame.set(eye, at, tanY, post.w, post.h, 0.03, 60, time, n);

    const U = norm(cross(L.sun, Math.abs(L.sun[2]) > 0.98 ? [0, 1, 0] : [0, 0, 1])),
      V = cross(U, L.sun);
    E.v(0, ...L.sun, phase).v(1, ...L.sunCol, L.through).v(2, ...L.ambUp, L.dapple).v(3, ...L.ambLow, L.wind).v(4, ...L.ambSun, L.day);
    E.v(5, ...this.wide.c, this.wide.r).v(6, ...U, this.wide.half).v(7, ...V, this.fine.half).v(8, ...this.fine.c, this.fine.r);
    E.v(9, ...L.haze, L.fog).v(10, ...T.leafA, L.stars).v(11, ...T.leafB, L.flower).v(12, ...T.bloomA, L.nestAmb);
    E.v(13, ...T.bloomB, L.nestGloss);
    E.push();
    if (this.geo && this.nestMoved) this.runDeform(enc);
    this.before?.(enc);
    if (this.warming) return;

    const withExtra = (p: GPURenderPassEncoder) => this.extraGroup && p.setBindGroup(2, this.extraGroup);
    if (this.lightMoved) {
      const z = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: this.leafFront.createView(), depthLoadOp: "clear", depthStoreOp: "store", depthClearValue: 1 } });
      z.setBindGroup(0, this.groupZ);
      withExtra(z);
      this.drawBush(z, this.P.leafZ, this.P.flowerZ, this.P.stemZ);
      z.end();
      const c = enc.beginRenderPass({ colorAttachments: [{ view: this.leafLayers.createView(), loadOp: "clear", storeOp: "store" }] });
      c.setBindGroup(0, this.groupN);
      withExtra(c);
      this.drawBush(c, this.P.leafN, this.P.flowerN, this.P.stemN);
      c.end();
    }
    if (this.nestMoved || this.lightMoved) {
      const z = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: this.nestDepth.createView(), depthLoadOp: "clear", depthStoreOp: "store", depthClearValue: 1 } });
      if (this.geo) {
        z.setBindGroup(0, this.groupZ);
        withExtra(z);
        this.drawNest(z, this.P.strandZ, this.P.coreZ);
      }
      z.end();
    }
    this.nestMoved = this.lightMoved = false;

    const p = post.begin(enc);
    p.setBindGroup(0, this.group0);
    withExtra(p);
    if (this.geo) this.drawNest(p, this.P.strand, this.P.core);
    this.drawBush(p, this.P.leaf, this.P.flower, this.P.stem);
    this.drawExtra?.(p);
    p.setBindGroup(0, this.group0);
    p.setPipeline(this.P.sky);
    p.draw(3);
    p.end();
    this.after?.(enc);

    // 薄透镜：35 毫米、光圈 fstop，对在巢上
    const s = Math.max(len(sub(this.focusOn, eye)), 0.1);
    const A = 0.035 / this.fstop;
    const inf = ((A * 0.035) / (s - 0.035) / 0.036) * Math.min(post.w, post.h) * 0.5;
    post.focus(s, inf, Math.min(inf * 2.4, 46));
    post.run(enc, n, out);
  }
  private drawBush(p: GPURenderPassEncoder, leaf: GPURenderPipeline, flower: GPURenderPipeline, stem: GPURenderPipeline) {
    const B = this.bush;
    p.setBindGroup(1, this.gBush);
    p.setPipeline(leaf);
    p.draw(72, B.leafCount);
    p.setPipeline(flower);
    p.draw(360, B.flowerCount, 0, B.leafCount);
    p.setPipeline(stem);
    p.draw(30, B.stemCount);
  }
  /** 把眼睛看到的表面画进一张 rgba32float */
  surfaces(enc: GPUCommandEncoder, to: GPUTextureView, depth: GPUTextureView) {
    const P = this.PS!;
    const p = enc.beginRenderPass({
      colorAttachments: [{ view: to, loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 0] }],
      depthStencilAttachment: { view: depth, depthLoadOp: "clear", depthStoreOp: "discard", depthClearValue: 1 },
    });
    p.setBindGroup(0, this.group0);
    if (this.geo) this.drawNest(p, P.strand, P.core);
    this.drawBush(p, P.leaf, P.flower, P.stem);
    p.end();
  }
  private drawNest(p: GPURenderPassEncoder, strand: GPURenderPipeline, core: GPURenderPipeline) {
    const G = this.geo!;
    p.setBindGroup(1, this.gStr);
    p.setPipeline(strand);
    p.draw(6, G.strandPoints);
    p.setPipeline(core);
    p.setIndexBuffer(this.coreIndex, "uint32");
    p.drawIndexed(G.coreIndex.length);
  }
}
export const nestLook = () => ({ ...plainLook(), exposure: 1.0, contrast: 1.12, bloom: 0.2, threshold: 1.0, vignette: 0.32, white: [1.03, 0.98, 0.95] as V3, cool: [0.96, 0.96, 1.1] as V3, warm: [1.04, 0.99, 0.95] as V3, grain: 0.014, crush: 0.07, saturation: 1.14 });
