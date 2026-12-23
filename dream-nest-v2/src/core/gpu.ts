// WebGPU 的薄封装：设备、缓冲、纹理、管线。不依赖任何三维库。
import common from "./common.wgsl?raw";

export const HDR: GPUTextureFormat = "rgba16float";
export const DEPTH: GPUTextureFormat = "depth32float";
export const SAMPLES = 4;

export type Bind = GPUBuffer | GPUTextureView | GPUSampler;

export class Gpu {
  device!: GPUDevice;
  ctx!: GPUCanvasContext;
  format!: GPUTextureFormat;
  linear!: GPUSampler;
  linearRepeat!: GPUSampler;
  aniso!: GPUSampler;
  compare!: GPUSampler;
  errors: string[] = [];
  private modules = new Map<string, GPUShaderModule>();

  constructor(readonly canvas: HTMLCanvasElement) {}

  async init() {
    if (!navigator.gpu) throw new Error("这个浏览器还不支持 WebGPU，请用新版 Chrome、Edge 或 Safari 26 以上打开。");
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) throw new Error("没有找到可用的显卡（WebGPU adapter）。");
    const L = adapter.limits;
    this.device = await adapter.requestDevice({
      requiredLimits: {
        maxStorageBufferBindingSize: Math.min(L.maxStorageBufferBindingSize, 1 << 29),
        maxBufferSize: Math.min(L.maxBufferSize, 1 << 29),
        maxColorAttachmentBytesPerSample: Math.min(L.maxColorAttachmentBytesPerSample, 64),
      },
    });
    this.device.addEventListener("uncapturederror", (e) => this.fail((e as GPUUncapturedErrorEvent).error.message));
    this.ctx = this.canvas.getContext("webgpu") as GPUCanvasContext;
    this.format = navigator.gpu.getPreferredCanvasFormat();
    this.ctx.configure({ device: this.device, format: this.format, alphaMode: "opaque" });
    const S = (d: GPUSamplerDescriptor) => this.device.createSampler(d);
    this.linear = S({ magFilter: "linear", minFilter: "linear", mipmapFilter: "linear" });
    this.linearRepeat = S({ magFilter: "linear", minFilter: "linear", mipmapFilter: "linear", addressModeU: "repeat", addressModeV: "repeat", addressModeW: "repeat" });
    this.aniso = S({ magFilter: "linear", minFilter: "linear", mipmapFilter: "linear", addressModeU: "repeat", addressModeV: "repeat", maxAnisotropy: 4 });
    this.compare = S({ magFilter: "linear", minFilter: "linear", compare: "less-equal" });
  }
  private fail(m: string) {
    this.errors.push(m);
    if (this.errors.length < 8) console.error(m);
  }

  // ---- 缓冲
  buffer(data: ArrayBufferView | number, usage: GPUBufferUsageFlags): GPUBuffer {
    const size = typeof data === "number" ? data : data.byteLength;
    const b = this.device.createBuffer({ size: Math.max(16, (size + 3) & ~3), usage: usage | GPUBufferUsage.COPY_DST });
    if (typeof data !== "number") this.write(b, data);
    return b;
  }
  storage(data: ArrayBufferView | number, extra: GPUBufferUsageFlags = 0) {
    return this.buffer(data, GPUBufferUsage.STORAGE | extra);
  }
  index(data: Uint32Array) {
    return this.buffer(data, GPUBufferUsage.INDEX);
  }
  uniform(floats: number) {
    return new Uniform(this, floats);
  }
  write(b: GPUBuffer, data: ArrayBufferView, at = 0) {
    this.device.queue.writeBuffer(b, at, data.buffer as ArrayBuffer, data.byteOffset, data.byteLength);
  }

  // ---- 纹理
  target(w: number, h: number, format: GPUTextureFormat = HDR, o: { samples?: number; storage?: boolean; mips?: number; usage?: number } = {}) {
    let usage = GPUTextureUsage.RENDER_ATTACHMENT | (o.usage ?? 0);
    if (!o.samples || o.samples === 1) usage |= GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC;
    if (o.storage) usage |= GPUTextureUsage.STORAGE_BINDING;
    return this.device.createTexture({ size: [Math.max(1, w | 0), Math.max(1, h | 0)], format, usage, sampleCount: o.samples ?? 1, mipLevelCount: o.mips ?? 1 });
  }
  volume(w: number, h: number, d: number, format: GPUTextureFormat) {
    return this.device.createTexture({ size: [w, h, d], dimension: "3d", format, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.COPY_DST });
  }

  // ---- 着色器与管线
  module(code: string) {
    let m = this.modules.get(code);
    if (!m) {
      const src = common + "\n" + code;
      m = this.device.createShaderModule({ code: src });
      void m.getCompilationInfo().then((i) => {
        for (const x of i.messages)
          if (x.type === "error") this.fail(`WGSL ${x.lineNum}: ${x.message}\n${src.split("\n").slice(Math.max(0, x.lineNum - 3), x.lineNum + 1).join("\n")}`);
      });
      this.modules.set(code, m);
    }
    return m;
  }
  compute(code: string, entry = "main", layout?: GPUPipelineLayout) {
    const p = this.device.createComputePipeline({ layout: layout ?? "auto", compute: { module: this.module(code), entryPoint: entry } });
    return p;
  }
  /** 全屏三角形：片元着色器自带 `@fragment fn fs(...)`，顶点用 common.wgsl 的 fullscreen */
  screen(code: string, formats: GPUTextureFormat[], entry = "fs", blend?: GPUBlendState) {
    const module = this.module(code);
    return this.device.createRenderPipeline({
      layout: "auto",
      vertex: { module, entryPoint: "fullscreen" },
      fragment: { module, entryPoint: entry, targets: formats.map((format) => ({ format, blend })) },
      primitive: { topology: "triangle-list" },
    });
  }
  render(o: {
    code: string;
    vs?: string;
    fs?: string | null;
    targets?: GPUTextureFormat[];
    samples?: number;
    topology?: GPUPrimitiveTopology;
    cull?: GPUCullMode;
    depth?: { write: boolean; compare: GPUCompareFunction; bias?: number; slope?: number } | null;
    blend?: GPUBlendState;
    a2c?: boolean;
    constants?: Record<string, number>;
    layout?: GPUPipelineLayout;
  }) {
    const module = this.module(o.code);
    const targets = o.targets ?? [HDR];
    return this.device.createRenderPipeline({
      layout: o.layout ?? "auto",
      vertex: { module, entryPoint: o.vs ?? "vs", constants: o.constants },
      fragment: o.fs === null ? undefined : { module, entryPoint: o.fs ?? "fs", targets: targets.map((format) => ({ format, blend: o.blend })) },
      primitive: { topology: o.topology ?? "triangle-list", cullMode: o.cull ?? "none" },
      multisample: { count: o.samples ?? SAMPLES, alphaToCoverageEnabled: o.a2c ?? false },
      depthStencil:
        o.depth === null
          ? undefined
          : { format: DEPTH, depthWriteEnabled: o.depth?.write ?? true, depthCompare: o.depth?.compare ?? "less", depthBias: o.depth?.bias ?? 0, depthBiasSlopeScale: o.depth?.slope ?? 0 },
    });
  }
  /** 显式的绑定布局：u 统一块 s 只读存储 w 可写存储 t 纹理 d 深度 m 多重采样深度 c 比较采样器 l 采样器 3 三维纹理 n 不过滤纹理 o 可写纹理 */
  layout(kinds: string, stages: "render" | "compute") {
    const visibility = stages === "render" ? GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT : GPUShaderStage.COMPUTE;
    const one = (k: string): Omit<GPUBindGroupLayoutEntry, "binding" | "visibility"> => {
      switch (k) {
        case "u": return { buffer: { type: "uniform" } };
        case "s": return { buffer: { type: "read-only-storage" } };
        case "w": return { buffer: { type: "storage" } };
        case "t": return { texture: { sampleType: "float" } };
        case "n": return { texture: { sampleType: "unfilterable-float" } };
        case "d": return { texture: { sampleType: "depth" } };
        case "m": return { texture: { sampleType: "depth", multisampled: true } };
        case "c": return { sampler: { type: "comparison" } };
        case "o": return { storageTexture: { access: "write-only", format: HDR } };
        case "l": return { sampler: { type: "filtering" } };
        default: return { texture: { sampleType: "float", viewDimension: "3d" } };
      }
    };
    return this.device.createBindGroupLayout({ entries: [...kinds].map((k, binding) => ({ binding, visibility, ...one(k) })) });
  }
  pipeLayout(...groups: GPUBindGroupLayout[]) {
    return this.device.createPipelineLayout({ bindGroupLayouts: groups });
  }
  group(layout: GPUBindGroupLayout, items: (Bind | Uniform)[]) {
    return this.device.createBindGroup({
      layout,
      entries: items.map((x, binding) => ({ binding, resource: (x instanceof Uniform ? { buffer: x.gpu } : x instanceof GPUBuffer ? { buffer: x } : x) as GPUBindingResource })),
    });
  }
  bind(p: GPURenderPipeline | GPUComputePipeline, group: number, items: (Bind | Uniform)[] | Record<number, Bind | Uniform>) {
    const list: [number, Bind | Uniform][] = Array.isArray(items) ? items.map((x, i) => [i, x]) : Object.entries(items).map(([k, v]) => [+k, v]);
    return this.device.createBindGroup({
      layout: p.getBindGroupLayout(group),
      entries: list.map(([binding, x]) => {
        const r = x instanceof Uniform ? { buffer: x.gpu } : x instanceof GPUBuffer ? { buffer: x } : x;
        return { binding, resource: r as GPUBindingResource };
      }),
    });
  }
}

export const ADD: GPUBlendState = { color: { srcFactor: "one", dstFactor: "one", operation: "add" }, alpha: { srcFactor: "one", dstFactor: "one", operation: "add" } };

/** 一块 uniform：按 vec4 为单位在 CPU 侧写好，一次送上去 */
export class Uniform {
  readonly f: Float32Array<ArrayBuffer>;
  readonly gpu: GPUBuffer;
  constructor(
    private g: Gpu,
    floats: number,
  ) {
    this.f = new Float32Array(Math.ceil(floats / 4) * 4);
    this.gpu = g.buffer(this.f.byteLength, GPUBufferUsage.UNIFORM);
  }
  set(at: number, v: ArrayLike<number>) {
    this.f.set(v, at);
    return this;
  }
  /** 第 i 个 vec4 */
  v(i: number, x: number, y = 0, z = 0, w = 0) {
    this.f[i * 4] = x;
    this.f[i * 4 + 1] = y;
    this.f[i * 4 + 2] = z;
    this.f[i * 4 + 3] = w;
    return this;
  }
  push() {
    this.g.write(this.gpu, this.f);
  }
}
