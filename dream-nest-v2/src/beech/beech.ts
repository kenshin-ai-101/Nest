// 水青冈（beech）：沿一条林道往前走，抬头看太阳，鸟在前面的光里飞。18 米一段、18 秒一圈，四季可以停在任一刻，也可以自己流转。
import type { Page } from "../core/app";
import { FRAME_WGSL, Frame } from "../core/frame";
import { ADD, DEPTH, Gpu, HDR } from "../core/gpu";
import { type V3, Rng, clamp, lerp, mod, smooth, TAU } from "../core/math";
import { Post, plainLook } from "../core/post";
import { type Shell, query } from "../core/ui";
import { Bird } from "../forest/bird";
import sunmap from "../forest/sunmap.wgsl?raw";
import type { Tree } from "../forest/tree";
import air from "./air.wgsl?raw";
import { drawLeaves } from "./leaves";
import motes from "./motes.wgsl?raw";
import { YEAR, airAt, fallingAt, leavesAt } from "./seasons";
import shafts from "./shafts.wgsl?raw";
import sky from "./sky.wgsl?raw";
import { BEECH, growBeech } from "./tree";
import trees from "./trees.wgsl?raw";
import world from "./world.wgsl?raw";

const L = 18,
  TOP = 28, // 树顶以上
  HALF_X = 32;
const MAP_W = 4096,
  MAP_H = 2048;
const VOL = [256, 96, 64] as const;
const TURN = 3.2; // 换一季的秒数

type Kind = { tree: Tree; tier: number; cards: GPUBuffer; bark: GPUBuffer; index: GPUBuffer };
type Stand = { sp: number; x: number; y: number; yaw: number; scale: number; phase: number };

/** 种一段林子：林道两侧立几根近处的大干，其余按层次、保持间距撒开（间距跨过接缝算） */
function plant(seed: number): Stand[] {
  const rng = new Rng(seed);
  const out: Stand[] = [];
  const put = (sp: number, x: number, y: number, s = 1) => out.push({ sp, x, y, yaw: rng.u() * 6.283, scale: s * rng.range(0.92, 1.08), phase: rng.u() * 6.283 });
  put(0, -4.1, 5.6, 1.08);
  put(1, 4.7, 8.6, 1.04);
  put(2, -5.6, 13.6, 1.0);
  put(0, 7.6, 1.6, 1.06);
  put(1, 6.4, 15.0, 0.94);
  const scatter = (n: number, sp: number[], x0: number, x1: number, apart: number, big: boolean) => {
    for (let k = 0, tries = 0; k < n && tries < 6000; tries++) {
      const x = rng.sign() * lerp(x0, x1, rng.u() ** 0.9),
        y = rng.u() * L;
      const clash = out.some((s) => {
        if (big && s.sp > 2) return false;
        const dy = Math.abs(y - s.y);
        return Math.hypot(x - s.x, Math.min(dy, L - dy)) < apart;
      });
      if (!clash) put(sp[k++ % sp.length], x, y);
    }
  };
  scatter(12, [1, 2, 0], 9, 30, 5.0, true);
  scatter(13, [3, 4], 6.4, 25, 3.6, false);
  scatter(26, [5, 6], 4.6, 17, 2.4, false);
  return out;
}
/** 林冠的天窗：位置与半径。光从这些洞里成束落下来 */
const WINDOWS = [[1.2, 9.5, 3.4], [-7.5, 3.5, 2.6], [8.5, 13.5, 2.8], [-9, 11.5, 2.2], [6.5, 5, 1.7], [-3.6, 16.5, 1.9], [15, 6, 2.6], [-16, 7, 2.8]];
/** 避让图：r = 离两棵大树分界线多远（/4 米），g = 离林道中线多远（/8 米），b = 离最近的天窗边多远（/4 米，0.5 为边） */
function shyness(g: Gpu, stands: Stand[]) {
  const W = 256,
    H = 72,
    px = new Uint8Array(W * H * 4);
  const tall = stands.filter((s) => s.sp < 3);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = ((i + 0.5) / W - 0.5) * 64,
        y = ((j + 0.5) / H) * L;
      const d = tall.flatMap((s) => [-L, 0, L].map((k) => Math.hypot(x - s.x, y - s.y - k))).sort((a, b) => a - b);
      px[(j * W + i) * 4] = clamp((d[1] - d[0]) / 8) * 255;
      px[(j * W + i) * 4 + 2] = clamp(0.5 + Math.min(...WINDOWS.flatMap(([a, b, r]) => [-L, 0, L].map((k) => Math.hypot(x - a, y - b - k) - r))) / 8) * 255;
      px[(j * W + i) * 4 + 1] = clamp(Math.abs(x - 0.8 * Math.sin((y / L) * TAU) - 0.45 * Math.sin((y / L) * TAU * 2 + 1.7)) / 8) * 255;
    }
  const t = g.device.createTexture({ size: [W, H], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  g.device.queue.writeTexture({ texture: t }, px, { bytesPerRow: W * 4 }, [W, H]);
  return t;
}
const linear = (c: number[]) => c.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)) as V3;
const times = (a: readonly number[], b: readonly number[], k = 1) => a.map((x, i) => x * b[i] * k) as V3;

export async function beech(g: Gpu, shell: Shell): Promise<Page> {
  const frame = new Frame(g);
  const post = new Post(g, frame, false);
  const W = g.uniform(26 * 4);

  // ---- 长树
  const kinds: Kind[] = [];
  for (const [form, tier, seed] of [["tall", 0, 1], ["tall", 0, 2], ["tall", 0, 6], ["middle", 1, 3], ["middle", 1, 4], ["sapling", 2, 5], ["sapling", 2, 7]] as const) {
    const tree = growBeech(BEECH[form], seed);
    kinds.push({ tree, tier, cards: g.storage(new Uint8Array(tree.cards)), bark: g.storage(new Uint8Array(tree.barkVerts)), index: g.index(tree.barkIndex) });
    await new Promise((r) => setTimeout(r));
  }
  const stands = plant(+(query.get("seed") ?? 5));
  const atlas = drawLeaves(g).createView({ dimension: "2d-array" }),
    shy = shyness(g, stands).createView();

  // ---- 管线
  const front = g.target(MAP_W, MAP_H, DEPTH).createView();
  const layers = g.target(MAP_W, MAP_H, HDR).createView();
  const vol = g.volume(...VOL, "rgba8unorm").createView();
  const base = FRAME_WGSL + world;
  const code = base + sunmap + trees;
  const sun1 = { samples: 1, constants: { SUNVIEW: 1 } };
  const P = {
    bark: g.render({ code, vs: "barkVS", fs: "barkFS" }),
    soil: g.render({ code, vs: "soilVS", fs: "soilFS" }),
    card: g.render({ code, vs: "cardVS", fs: "cardFS", a2c: true }),
    barkZ: g.render({ code, vs: "barkVS", fs: null, ...sun1 }),
    cardZ: g.render({ code, vs: "cardVS", fs: "cardFront", targets: [], ...sun1 }),
    barkN: g.render({ code, vs: "barkVS", fs: "barkLayers", depth: null, blend: ADD, ...sun1 }),
    cardN: g.render({ code, vs: "cardVS", fs: "cardLayers", depth: null, blend: ADD, ...sun1 }),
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
  const F = frame.u;
  const MOST = 1400,
    COPIES = 9;
  const instData = new Float32Array(MOST * 8),
    insts = g.storage(instData.byteLength);
  const sunData = new Float32Array(stands.length * COPIES * 8),
    sunInsts = g.storage(sunData.byteLength);
  const lit = { 0: F, 1: W, 2: front, 3: layers };
  const G0 = {
    bark: g.bind(P.bark, 0, lit),
    soil: g.bind(P.soil, 0, lit),
    card: g.bind(P.card, 0, lit),
    barkZ: g.bind(P.barkZ, 0, { 0: F, 1: W }),
    cardZ: g.bind(P.cardZ, 0, { 0: F, 1: W }),
    barkN: g.bind(P.barkN, 0, { 0: F, 1: W, 2: front }),
    cardN: g.bind(P.cardN, 0, { 0: F, 1: W, 2: front }),
    sky: g.bind(P.sky, 0, { 0: F, 1: W }),
    motes: g.bind(P.motes, 0, { 0: F, 1: W }),
    bake: g.bind(P.bake, 0, { 1: W, 2: front, 3: layers }),
  };
  const G1motes = g.bind(P.motes, 1, [vol, g.linear]),
    G1bake = g.bind(P.bake, 1, [vol]);
  const G1soil = g.bind(P.soil, 1, { 6: g.linearRepeat, 7: vol });
  const own = kinds.map((k) => ({
    bark: g.bind(P.bark, 1, { 0: insts, 1: k.bark, 6: g.linearRepeat, 7: vol }),
    barkZ: g.bind(P.barkZ, 1, { 0: sunInsts, 1: k.bark }),
    barkN: g.bind(P.barkN, 1, { 0: sunInsts, 1: k.bark }),
    card: g.bind(P.card, 1, { 0: insts, 2: k.cards, 3: atlas, 4: g.aniso, 5: shy, 6: g.linearRepeat }),
    cardZ: g.bind(P.cardZ, 1, { 0: sunInsts, 2: k.cards, 3: atlas, 4: g.aniso, 5: shy, 6: g.linearRepeat }),
    cardN: g.bind(P.cardN, 1, { 0: sunInsts, 2: k.cards, 3: atlas, 4: g.aniso, 5: shy, 6: g.linearRepeat }),
  }));
  const bird = new Bird(g, F, W, vol, world);
  const birdSun: V3 = [0, Math.cos(0.925), Math.sin(0.925)]; // 鸟的航线不随太阳挪

  // ---- 设置
  const defaults = {
    speed: 1,
    turning: false, stay: 6, cling: 1, fallen: 1, snow: 1, frost: 1,
    sunUp: 53, sunSide: 0, sun: 1, ambient: 1, sky: 1, aureole: 1, through: 1, sheen: 1,
    haze: 1, hazeTop: 26, forward: 0, beams: 1, airGlow: 1, clear: 5, block: 2.1, shadowSway: 0.7, mist: 0.7, mistSize: 5,
    beamTint: [1, 1, 1] as V3, airTint: [1, 1, 1] as V3, farTint: [1, 1, 1] as V3,
    wind: 1, flutter: 0.2,
    leaves: 1, shy: 0.45,
    dust: 14000, dustSize: 1, dustGlow: 1,
    lens: 1, aim: 0, side: 0, stroll: 1, follow: 0.12,
    near: false, nearSide: 0, feather: 1,
    exposure: 1, contrast: 1, saturation: 1, bloom: 1, vignette: 0.36, crush: 1, grain: 0.016,
    dark: [1, 1, 1] as V3, light: [1, 1, 1] as V3,
  };
  const state = { time: 0, play: true, season: 1, ...structuredClone(defaults), near: query.has("bird") };
  // 从地址栏来的数字由主循环写进 state；这里先读季节，好让按钮亮对
  if (query.has("season")) state.season = mod(+query.get("season")!, 4);
  let goal = state.season,
    held = 0,
    shown = -1;
  const mark = shell.choices(YEAR, (i) => {
    state.turning = false;
    goal = state.season + mod(i - state.season, 4); // 总是顺着时间往前转
  });

  const S = shell;
  S.slider(state, "time", "时刻", 0, L, 0.01, () => (state.play = false));
  S.slider(state, "speed", "快慢", 0, 3, 0.01);
  S.toggle(state, "play", "播放");
  S.group("季节", true);
  S.slider(state, "season", "一年", 0, 4, 0.01, () => ((goal = state.season), (state.turning = false)));
  S.toggle(state, "turning", "四季流转");
  S.slider(state, "stay", "每季停留 秒", 0, 30, 0.5);
  S.slider(state, "cling", "冬留枯叶", 0, 1.17, 0.01);
  S.slider(state, "fallen", "飘落的叶", 0, 3, 0.01);
  S.slider(state, "snow", "雪", 0, 3, 0.01);
  S.slider(state, "frost", "枝上积雪", 0, 1, 0.01);
  S.group("阳光与天空");
  S.slider(state, "sunUp", "太阳高度", 30, 85, 0.5);
  S.slider(state, "sunSide", "太阳方位", -60, 60, 0.5);
  S.slider(state, "sun", "阳光", 0, 3, 0.01);
  S.slider(state, "ambient", "环境光", 0, 3, 0.01);
  S.slider(state, "sky", "天空亮度", 0, 3, 0.01);
  S.slider(state, "aureole", "日晕", 0, 3, 0.01);
  S.slider(state, "through", "叶片透光", 0, 3, 0.01);
  S.slider(state, "sheen", "叶缘闪光", 0, 3, 0.01);
  S.group("雾与光束");
  S.slider(state, "haze", "雾浓度", 0, 3, 0.01);
  S.slider(state, "hazeTop", "雾层高度 米", 3, 60, 0.5);
  S.slider(state, "beams", "光束", 0, 3, 0.01);
  S.slider(state, "airGlow", "雾里天光", 0, 4, 0.01);
  S.slider(state, "forward", "向阳增亮", -0.4, 0.3, 0.01);
  S.slider(state, "clear", "眼前清空 米", 0, 12, 0.1);
  S.slider(state, "block", "叶影浓淡", 0.3, 5, 0.01);
  S.slider(state, "shadowSway", "光束随风", 0, 3, 0.01);
  S.slider(state, "mist", "雾团起伏", 0, 1, 0.01);
  S.slider(state, "mistSize", "雾团大小 米", 1.5, 15, 0.1);
  S.color(state, "beamTint", "光束颜色");
  S.color(state, "airTint", "雾的颜色");
  S.color(state, "farTint", "远林颜色");
  S.group("树与风");
  S.slider(state, "leaves", "叶量", 0, 1, 0.01);
  S.slider(state, "shy", "树冠避让 米", 0, 3, 0.01);
  S.slider(state, "wind", "树冠摇摆", 0, 3, 0.01);
  S.slider(state, "flutter", "叶片翻动", 0, 1, 0.01);
  S.group("光里的微尘");
  S.slider(state, "dust", "数量", 0, 30000, 100);
  S.slider(state, "dustSize", "大小", 0.4, 4, 0.01);
  S.slider(state, "dustGlow", "亮度", 0, 4, 0.01);
  S.group("镜头");
  S.slider(state, "lens", "视角", 0.5, 1.4, 0.01);
  S.slider(state, "aim", "抬头 度", -35, 35, 0.5);
  S.slider(state, "side", "转头 度", -180, 180, 1);
  S.slider(state, "stroll", "行走摇晃", 0, 3, 0.01);
  S.slider(state, "follow", "目光随鸟", 0, 1, 0.01);
  S.toggle(state, "near", "近看飞鸟");
  S.slider(state, "nearSide", "绕着鸟看 度", -180, 180, 1);
  S.slider(state, "feather", "羽毛透光", 0, 3, 0.01);
  S.group("画面");
  S.slider(state, "exposure", "曝光", 0.3, 2.5, 0.01);
  S.slider(state, "contrast", "对比", 0.7, 1.5, 0.01);
  S.slider(state, "saturation", "饱和度", 0, 2, 0.01);
  S.slider(state, "bloom", "泛光", 0, 4, 0.01);
  S.slider(state, "vignette", "暗角", 0, 1, 0.01);
  S.slider(state, "crush", "压暗部", 0, 2.5, 0.01);
  S.slider(state, "grain", "颗粒", 0, 0.08, 0.001);
  S.color(state, "dark", "暗部颜色");
  S.color(state, "light", "亮部颜色");
  S.group("还原");
  S.button("全部恢复默认", () => Object.assign(state, structuredClone(defaults)));

  // 拖动转头，双击回正
  const canvas = shell.canvas;
  let turnX = 0,
    turnY = 0,
    grip: { id: number; x: number; y: number } | null = null;
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", (e) => ((grip = { id: e.pointerId, x: e.clientX, y: e.clientY }), canvas.setPointerCapture(e.pointerId)));
  canvas.addEventListener("pointermove", (e) => {
    if (grip?.id !== e.pointerId) return;
    turnX -= (e.clientX - grip.x) * 0.12;
    turnY = clamp(turnY + (e.clientY - grip.y) * 0.12, -60, 60);
    (grip.x = e.clientX), (grip.y = e.clientY);
  });
  for (const n of ["pointerup", "pointercancel"] as const) canvas.addEventListener(n, () => (grip = null));
  canvas.addEventListener("dblclick", () => (turnX = turnY = 0));

  // ---- 太阳图
  let runs: { sp: number; first: number; count: number }[] = [];
  const layCopies = (sun: V3) => {
    // 影子朝远离太阳的方向落。凡影子可能落进这一段的副本都画
    const slide = (sun[1] / sun[2]) * TOP;
    const a = Math.floor(Math.min(0, slide) / L) - 1,
      b = Math.min(a + COPIES - 1, Math.ceil(Math.max(0, slide) / L) + 1);
    let n = 0;
    runs = kinds.map((k, sp) => {
      const first = n;
      for (const s of stands) if (s.sp === sp) for (let c = a; c <= b; c++) sunData.set([s.x, s.y + c * L, 0, s.yaw, s.scale, s.phase, k.tier, 0], n++ * 8);
      return { sp, first, count: n - first };
    });
    g.write(sunInsts, sunData);
  };
  const drawSun = (enc: GPUCommandEncoder) => {
    const wood = (p: GPURenderPassEncoder, b: "barkZ" | "barkN", c: "cardZ" | "cardN") => {
      p.setPipeline(P[b]);
      p.setBindGroup(0, G0[b]);
      for (const r of runs) {
        const k = kinds[r.sp];
        p.setBindGroup(1, own[r.sp][b]);
        p.setIndexBuffer(k.index, "uint32");
        p.drawIndexed(k.tree.barkCuts[2], r.count, 0, 0, r.first);
      }
      p.setPipeline(P[c]);
      p.setBindGroup(0, G0[c]);
      for (const r of runs) {
        p.setBindGroup(1, own[r.sp][c]);
        p.draw(6 * Math.floor(kinds[r.sp].tree.cardCount * 0.7), r.count, 0, r.first);
      }
    };
    const a = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: front, depthLoadOp: "clear", depthStoreOp: "store", depthClearValue: 1 } });
    wood(a, "barkZ", "cardZ");
    a.end();
    const b = enc.beginRenderPass({ colorAttachments: [{ view: layers, loadOp: "clear", storeOp: "store" }] });
    wood(b, "barkN", "cardN");
    b.end();
    const c = enc.beginComputePass();
    c.setPipeline(P.bake);
    c.setBindGroup(0, G0.bake);
    c.setBindGroup(1, G1bake);
    c.dispatchWorkgroups(VOL[0] / 4, VOL[1] / 4, VOL[2] / 4);
    c.end();
  };

  let half: GPUTexture | undefined, gMarch!: GPUBindGroup, gLay!: GPUBindGroup;
  let mapsFor = "",
    mapsAge = 99;
  return {
    loop: L,
    state,
    resize(w, h) {
      if (!post.resize(w, h)) return;
      half?.destroy();
      half = g.target(w / 2, h / 2);
      const D = post.depthMS.createView();
      gMarch = g.bind(P.march, 0, { 0: F, 1: W, 2: vol, 3: g.linear, 4: D });
      gLay = g.bind(P.lay, 0, { 0: F, 4: D, 5: half.createView() });
    },
    draw(enc, out, dt, n) {
      // ---- 季节
      if (state.turning && goal <= state.season) {
        held += dt;
        if (held > state.stay) (goal = Math.floor(state.season + 1.001)), (held = 0);
      }
      if (goal > state.season) {
        state.season = Math.min(goal, state.season + dt / TURN);
        if (state.season >= 4 && goal >= 4) (state.season -= 4), (goal -= 4);
      }
      const near0 = Math.round(goal) % 4;
      if (near0 !== shown) mark((shown = near0));
      const y = state.season;
      const m = airAt(y),
        leaf = leavesAt(y),
        falling = fallingAt(y);

      // ---- 眼睛
      const u = mod(state.time, L) / L,
        a = u * Math.PI * 2;
      const k = state.stroll;
      const eye: V3 = [0.3 * k * Math.sin(a), u * L, 1.7 + 0.045 * k * Math.sin(a * 2)];
      const up = (state.sunUp * Math.PI) / 180,
        az = (state.sunSide * Math.PI) / 180;
      const sun: V3 = [Math.sin(az) * Math.cos(up), Math.cos(az) * Math.cos(up), Math.sin(up)];
      const aspect = post.w / post.h,
        wide = smooth(0.55, 1.7, aspect);
      const tall = lerp(45, 42, wide) * state.lens;
      bird.pose(u, eye, birdSun, [0, 1, 0], L);
      const toBird = [bird.at[0] - eye[0], bird.at[1] - eye[1], bird.at[2] - eye[2]];
      let pitch = 41 + 1.1 * k * Math.cos(a),
        yaw = 2.4 * k * Math.sin(a - 0.4);
      pitch = lerp(pitch, (Math.atan2(toBird[2], Math.hypot(toBird[0], toBird[1])) * 180) / Math.PI - 8, state.follow * 0.6) + state.aim + turnY;
      yaw = lerp(yaw, (Math.atan2(toBird[0], toBird[1]) * 180) / Math.PI, state.follow) + state.side + turnX;
      const pr = (clamp(pitch, -80, 88) * Math.PI) / 180,
        yr = (yaw * Math.PI) / 180;
      let from = eye,
        aim: V3 = [eye[0] + Math.sin(yr) * Math.cos(pr), eye[1] + Math.cos(yr) * Math.cos(pr), eye[2] + Math.sin(pr)],
        fov = tall;
      if (state.near) {
        const s = ((state.nearSide + turnX * 2) * Math.PI) / 180,
          e = ((-50 - turnY) * Math.PI) / 180,
          r = 3.4 * state.lens;
        from = [bird.at[0] - Math.sin(s) * Math.cos(e) * r, bird.at[1] - Math.cos(s) * Math.cos(e) * r, bird.at[2] + Math.sin(e) * r];
        aim = bird.at;
        fov = lerp(30, 22, wide);
      }
      frame.set(from, aim, Math.tan((fov * Math.PI) / 180), post.w, post.h, 0.2, 130, state.time, n);

      // ---- 世界参数
      const st = state;
      W.v(0, ...sun, L).v(1, 0, 0, 0, u).v(2, HALF_X, 0, L / 2, TOP).v(3, TOP / sun[2]);
      W.v(4, ...times(m.sunCol, [1, 1, 1], st.sun), m.through * st.through);
      W.v(5, ...times(m.shaft, linear(st.beamTint), st.beams * st.sun), m.haze * st.haze).v(6, ...times(m.air, linear(st.airTint), st.airGlow), clamp(m.g + st.forward, 0, 0.93));
      W.v(7, ...times(m.ambUp, [1, 1, 1], st.ambient), st.shadowSway).v(8, ...times(m.ambLow, [1, 1, 1], st.ambient), st.mist);
      W.v(9, ...times(m.skyTop, [1, 1, 1], st.sky), m.disc).v(10, ...times(m.skyLow, linear(st.farTint)), st.aureole).v(11, ...times(m.skyGlow, [1, 1, 1], st.sky), 1);
      W.v(12, ...m.bark, st.wind).v(13, ...m.mote, st.dustSize).v(14, ...bird.at, m.feather * st.feather);
      const snowing = falling.snow * st.snow;
      const whiten = clamp(Math.min((y - 2.55) / 0.4, (3.7 - y) / 0.4)) * st.frost;
      const dust = Math.floor(st.dust * (1 - 0.75 * falling.snow)),
        drift = Math.floor(260 * falling.leaves * st.fallen),
        flakes = Math.floor(15000 * snowing);
      W.v(15, ...leaf).v(16, st.leaves, st.cling, st.flutter, st.sheen).v(17, st.hazeTop, st.clear, st.mistSize, st.block);
      W.v(18, st.shy, whiten, st.dustGlow, y).v(19, dust, drift, flakes);
      W.v(20, 0.035, 0.085, 0.026).v(21, 0.105, 0.17, 0.03).v(22, 0.2, 0.32, 0.055).v(23, 0.6, 0.46, 0.05).v(24, 0.5, 0.25, 0.045).v(25, 0.2, 0.135, 0.09);
      W.push();

      // 太阳图只在会变的时候重画；叶子变动中隔帧画
      const key = [sun, leaf.slice(1, 3), st.leaves, st.shy, st.cling, st.block].join();
      if (key !== mapsFor && (++mapsAge >= 2 || goal <= y)) {
        layCopies(sun);
        drawSun(enc);
        mapsFor = key;
        mapsAge = 0;
      }

      // ---- 选树：三档细节，各档从近到远
      const bins: { s: Stand; y: number; d: number }[][] = kinds.flatMap(() => [[], [], []]);
      for (const s of stands) {
        const t = kinds[s.sp].tree,
          tier = kinds[s.sp].tier,
          far = tier === 2 ? 34 : 64;
        for (let c = -4; c <= 4; c++) {
          const yy = s.y + c * L,
            d = Math.hypot(s.x - from[0], yy - from[1]);
          if (d > far || !frame.sees([s.x, yy, t.height * 0.5 * s.scale], Math.hypot(t.radius, t.height * 0.5) * s.scale)) continue;
          bins[s.sp * 3 + (d < 20 ? 0 : d < 40 ? 1 : 2)].push({ s, y: yy, d });
        }
      }
      let q = 0;
      const list: { sp: number; lod: number; first: number; count: number; d: number }[] = [];
      bins.forEach((b, i) => {
        if (!b.length) return;
        b.sort((x, z) => x.d - z.d);
        const sp = Math.floor(i / 3),
          tier = kinds[sp].tier,
          first = q;
        for (const c of b) if (q < MOST) instData.set([c.s.x, c.y, 0, c.s.yaw, c.s.scale, c.s.phase, tier, tier === 2 ? c.d * 1.75 : c.d], q++ * 8);
        list.push({ sp, lod: i % 3, first, count: q - first, d: b[0].d });
      });
      list.sort((x, z) => x.lod - z.lod || x.d - z.d);
      g.write(insts, instData);

      // ---- 画
      const p = post.begin(enc);
      bird.draw(p);
      p.setPipeline(P.bark);
      p.setBindGroup(0, G0.bark);
      for (const r of list) {
        const t = kinds[r.sp];
        p.setBindGroup(1, own[r.sp].bark);
        p.setIndexBuffer(t.index, "uint32");
        p.drawIndexed(t.tree.barkCuts[3 - r.lod], r.count, 0, 0, r.first);
      }
      p.setPipeline(P.card);
      p.setBindGroup(0, G0.card);
      for (const r of list) {
        const share = kinds[r.sp].tier === 2 ? 1 : [1, 0.82, 0.36][r.lod];
        p.setBindGroup(1, own[r.sp].card);
        p.draw(6 * Math.floor(kinds[r.sp].tree.cardCount * share), r.count, 0, r.first);
      }
      p.setPipeline(P.soil);
      p.setBindGroup(0, G0.soil);
      p.setBindGroup(1, G1soil);
      p.draw(6);
      p.setPipeline(P.sky);
      p.setBindGroup(0, G0.sky);
      p.draw(3);
      p.setPipeline(P.motes);
      p.setBindGroup(0, G0.motes);
      p.setBindGroup(1, G1motes);
      p.draw(6, dust + drift + flakes);
      p.end();
      const march = enc.beginRenderPass({ colorAttachments: [{ view: half!.createView(), loadOp: "clear", storeOp: "store" }] });
      march.setPipeline(P.march);
      march.setBindGroup(0, gMarch);
      march.draw(3);
      march.end();
      const lay = enc.beginRenderPass({ colorAttachments: [{ view: post.hdr.createView(), loadOp: "load", storeOp: "store" }] });
      lay.setPipeline(P.lay);
      lay.setBindGroup(0, gLay);
      lay.draw(3);
      lay.end();

      const K = m.look;
      post.look = {
        ...plainLook(), threshold: 1.1, white: [1, 1, 1],
        exposure: K.exposure * st.exposure, contrast: K.contrast * st.contrast, saturation: K.saturation * st.saturation, bloom: K.bloom * st.bloom,
        vignette: st.vignette, grain: st.grain, crush: K.crush * st.crush, toe: K.toe, cool: times(K.cool, st.dark), warm: times(K.warm, st.light),
      };
      post.run(enc, n, out);
    },
  };
}
