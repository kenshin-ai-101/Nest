// 鸟巢（nest）：把巢所在的空间由内向外翻过来
import type { Page } from "../core/app";
import type { Gpu } from "../core/gpu";
import { type V3, add, len, lerp, mul, norm, sub } from "../core/math";
import { type Shell, query } from "../core/ui";
import { CONFORMAL_WGSL, TURNS, type Turn, conformCPU, inverse, matrixOf, packM5 } from "./conformal";
import { Stage, nestLook } from "./stage";

const LOOP = 28,
  REST = 3;

export function nestPage(g: Gpu, shell: Shell): Page {
  const S = new Stage(g, shell, {
    nestReach: 0.33,
    rules: {
      deform: `${CONFORMAL_WGSL}
fn deform(i: u32, p: vec4f, tag: vec2u) -> vec4f {
  let q = conform(p.xyz, 0);
  // 放大得太厉害的地方（趋向无穷远）剪掉，先变细再消失
  let most = select(4.2, 8.0, (tag.y >> 24u) > 80u && (tag.y >> 24u) < 140u);
  return vec4f(q.xyz, select(p.w * q.w * smoothstep(most, most * 0.75, q.w), select(-E.page[14].x, -1.0, q.w > 2.6), p.w == 0.0));
}`,
      // 叶子让位：把叶心拉回巢原来的空间，看是不是落在巢壁里
      room: `${CONFORMAL_WGSL}
fn roomFor(p: vec3f) -> f32 {
  let q = conform(p, 7);
  // 距离要换回眼前的尺度；枝条因放大过头而剪掉的地方，叶子留着
  return max(smoothstep(0.001, 0.012, nestDistance(q.xyz) / max(q.w, 1e-3)), smoothstep(0.42, 0.28, q.w));
}`,
    },
  });
  const look = nestLook();
  const state = { time: 0, play: true, speed: 1, phase: -1, sun: 24, sunSide: 12, light: 1, ambient: 1, fstop: 2.8, exposure: 1, fog: 1 };
  let kind: Turn = (query.get("turn") as Turn) ?? "evert";
  if (!TURNS.some((t) => t.id === kind)) kind = "evert";
  const mark = shell.choices([...TURNS], (i) => {
    kind = TURNS[i].id;
    state.time = 0;
    if (state.phase >= 0) state.phase = 0;
  });
  mark(TURNS.findIndex((t) => t.id === kind));
  const manual = { phase: 0 };
  shell.slider(manual, "phase", "相位", 0, 360, 1, () => {
    state.play = false;
    state.time = REST / 2 + (manual.phase / 360) * (LOOP - REST);
  });
  shell.slider(state, "speed", "快慢", 0, 3, 0.05);
  shell.toggle(state, "play", "播放");
  shell.slider(state, "sun", "太阳高度", 6, 75, 0.5, () => (S.lightMoved = true));
  shell.slider(state, "sunSide", "太阳方位", -90, 90, 0.5, () => (S.lightMoved = true));
  shell.slider(state, "light", "阳光", 0, 2, 0.01);
  shell.slider(state, "ambient", "天光", 0, 2, 0.01);
  shell.slider(state, "fog", "雾", 0, 3, 0.01);
  shell.slider(state, "fstop", "光圈", 1, 16, 0.1);
  shell.slider(state, "exposure", "曝光", 0.3, 2, 0.01);

  // 取样点：镜头按变形后的巢的大小与位置退让
  const G = S.geo!;
  const sample: V3[] = [];
  for (let i = 0; i < G.strandPoints; i += 97) sample.push([G.points[i * 4], G.points[i * 4 + 1], G.points[i * 4 + 2]]);
  const eye0: V3 = [0, -0.42, 0.36],
    at0: V3 = [0, 0.03, -0.01];
  let last = "";
  const base = { ...S.light };

  return {
    loop: LOOP,
    state,
    resize: (w, h) => void S.resize(w, h),
    draw(enc, out, dt, n) {
      const t = Math.min(1, Math.max(0, (state.time - REST / 2) / (LOOP - REST)));
      // 起落平缓，中间匀速
      const e = t - Math.sin(t * Math.PI * 2) / (Math.PI * 2) * 0.75;
      const ph = state.play ? e * 2 * Math.PI : t * 2 * Math.PI;
      if (state.play) manual.phase = (ph * 180) / Math.PI;
      const m = matrixOf(kind, ph);
      const wring = kind === "wring" ? 11 * Math.sin(ph) * 0.085 / 0.085 : 0;
      const f = packM5(m, wring),
        b = packM5(inverse(m), 0);
      for (let i = 0; i < 7; i++) {
        S.page(i, f[i * 4], f[i * 4 + 1], f[i * 4 + 2], f[i * 4 + 3]);
        S.page(7 + i, b[i * 4], b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3]);
      }
      const key = kind + ph.toFixed(5);
      if (key !== last) {
        S.nestMoved = true;
        S.lightMoved = true; // 叶子让位的地方也变了
        last = key;
      }
      // 跟着变形后的巢取景
      let c: V3 = [0, 0, 0],
        k = 0;
      const seen: V3[] = [];
      for (const p of sample) {
        const q = conformCPU(p, m, wring);
        if (q[3] > 3) continue;
        seen.push([q[0], q[1], q[2]]);
        c = add(c, [q[0], q[1], q[2]]);
        k++;
      }
      c = mul(c, 1 / Math.max(k, 1));
      const r = Math.sqrt(seen.reduce((s, p) => s + len(sub(p, c)) ** 2, 0) / Math.max(k, 1));
      const w = Math.sin(ph / 2) ** 2;
      const back = lerp(1, Math.min(1.5, Math.max(1, r / 0.105)), w);
      const at = add(at0, mul(c, 0.55 * w));
      S.page(14, Math.min(1, w * 2.2));
      S.page(15, w * 0.85);
      S.orbit.set(add(at, mul(sub(eye0, at0), back)), at);
      S.focusOn = add([0, 0, 0.01], mul(c, w));

      const el = (state.sun * Math.PI) / 180,
        az = (state.sunSide * Math.PI) / 180;
      S.light.sun = norm([Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)]);
      S.light.sunCol = mul(base.sunCol, state.light);
      S.light.ambUp = mul(base.ambUp, state.ambient);
      S.light.ambLow = mul(base.ambLow, state.ambient);
      S.light.ambSun = mul(base.ambSun, state.ambient);
      S.light.fog = base.fog * state.fog;
      S.fstop = state.fstop;
      S.post.look = { ...look, exposure: look.exposure * state.exposure };
      S.render(enc, out, state.time, state.time / LOOP, dt, n);
    },
  };
}
