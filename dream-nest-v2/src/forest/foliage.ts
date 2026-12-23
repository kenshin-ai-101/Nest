// 花叶图集：四层 512² 的贴图，全部用距离场在片元着色器里现画，不加载任何图片。
//   0 羽叶小枝   1 垂花（紫藤花穗）   2 樱花团簇   3 结霜的空枝
// 通道：r 明暗  g 花叶为 1、枝条为 0  b 色相偏移  a 覆盖
import type { Gpu } from "../core/gpu";

const SIZE = 512;
const MIPS = 8;

const DRAW = /* wgsl */ `
@group(0) @binding(0) var<uniform> A: vec4f;  // 层号

struct Ink { rgb: vec3f, a: f32 };
fn over(dst: ptr<function, Ink>, rgb: vec3f, a: f32) {
  let k = sat(a);
  (*dst).rgb = mix((*dst).rgb, rgb, k);
  (*dst).a = max((*dst).a, k);
}
fn cover(d: f32) -> f32 { return sat(0.5 - d * f32(${SIZE}) * 0.8); }
fn seg(p: vec2f, a: vec2f, b: vec2f, ra: f32, rb: f32) -> f32 {
  let h = sat(dot(p - a, b - a) / dot(b - a, b - a));
  return length(p - a - (b - a) * h) - mix(ra, rb, h);
}
fn rot(p: vec2f, a: f32) -> vec2f { return vec2f(cos(a) * p.x + sin(a) * p.y, -sin(a) * p.x + cos(a) * p.y); }

/// 一片叶：基部在 o，朝 ang，长 L，宽 W；返回 (距离, 沿叶 0..1, 横向 -1..1)
fn blade(p: vec2f, o: vec2f, ang: f32, L: f32, W: f32) -> vec3f {
  let q = rot(p - o, ang);
  let t = q.x / L;
  let s = sat(t);
  let w = W * pow(sin(PI * pow(s, 0.72)), 0.85) * (1.0 - 0.25 * s) + 0.0006;
  let d = max(abs(q.y) - w, max(-q.x, q.x - L));
  return vec3f(d * 0.8, t, q.y / w);
}
fn leaf(ink: ptr<function, Ink>, p: vec2f, o: vec2f, ang: f32, L: f32, W: f32, id: u32) {
  let b = blade(p, o, ang, L, W);
  if (b.x > 0.004) { return; }
  let r = rand4(id + 91u);
  let vein = abs(fract((b.y * 7.0 - abs(b.z) * 1.6)) - 0.5) * 2.0;
  let mid = smoothstep(0.10, 0.0, abs(b.z));
  var v = 0.62 + 0.3 * r.x + 0.10 * (vein - 0.5) + 0.12 * sign(b.z) * (r.y - 0.4);
  v = mix(v, 0.98, mid * 0.5) * (0.86 + 0.14 * smoothstep(1.0, 0.7, abs(b.z)));
  over(ink, vec3f(v, 1.0, sat(r.z * 0.7 + 0.4 * b.y)), cover(b.x));
}
/// 五瓣小花
fn flower(ink: ptr<function, Ink>, p: vec2f, o: vec2f, R: f32, id: u32) {
  let r = rand4(id * 7u + 13u);
  var q = p - o;
  let sq = rot(q, r.x * TAU);
  q = vec2f(sq.x, sq.y / mix(0.55, 1.0, r.y));   // 有的侧着开
  let l = length(q);
  if (l > R * 1.15) { return; }
  let a = atan2(q.y, q.x) + r.z * TAU;
  let k = abs(fract(a / TAU * 5.0) - 0.5) * 2.0;           // 瓣中为 0
  let edge = R * (0.62 + 0.38 * sqrt(max(1.0 - k * k, 0.0))) * (1.0 - 0.10 * smoothstep(0.14, 0.0, k));
  let t = l / edge;
  let v = 0.70 + 0.28 * smoothstep(0.1, 0.9, t) - 0.18 * smoothstep(0.75, 1.0, k) * t + (r.w - 0.5) * 0.16;
  let eye = smoothstep(0.24, 0.12, t);
  over(ink, vec3f(mix(v, 0.95, eye), 1.0, mix(sat(0.55 - 0.5 * t + 0.3 * r.y), 1.0, eye)), cover(l - edge));
}

@fragment fn fs(s: Screen) -> @location(0) vec4f {
  let p = vec2f(s.uv.x, s.uv.y);   // y = 0 处是挂在枝上的一端
  let layer = i32(A.x);
  var ink = Ink(vec3f(0.72, 1.0, 0.4), 0.0);
  let wood = vec3f(0.35, 0.0, 0.2);
  if (layer == 0) {
    var last = vec2f(0.5, 0.0);
    for (var i = 1u; i <= 6u; i++) {
      let t = f32(i) / 6.0;
      let at = vec2f(0.5 + 0.045 * sin(t * 4.2), t * 0.78);
      over(&ink, wood, cover(seg(p, last, at, 0.0075 * (1.15 - t), 0.0075 * (1.0 - t))));
      last = at;
    }
    for (var i = 0u; i < 11u; i++) {
      let r = rand4(i + 400u);
      let t = 0.10 + 0.88 * f32(i) / 10.0;
      let at = vec2f(0.5 + 0.045 * sin(t * 4.2), t * 0.78);
      let side = select(-1.0, 1.0, (i & 1u) == 0u);
      var ang = PI * 0.5 - side * mix(1.25, 0.55, t) + (r.x - 0.5) * 0.35;
      if (i == 10u) { ang = PI * 0.5 + 0.1; }
      let L = (0.33 - 0.10 * abs(t - 0.45)) * (0.85 + 0.3 * r.y);
      leaf(&ink, p, at, ang, L, L * (0.21 + 0.05 * r.z), i);
    }
  } else if (layer == 1) {
    over(&ink, wood, cover(seg(p, vec2f(0.5, 0.0), vec2f(0.5, 0.92), 0.007, 0.002)));
    for (var i = 0u; i < 118u; i++) {
      let r = rand4(i + 900u);
      let t = f32(i) / 117.0;
      let w = 0.40 * pow(1.0 - t, 0.62) * smoothstep(-0.05, 0.16, t) + 0.02;
      let o = vec2f(0.5 + (r.x * 2.0 - 1.0) * w, 0.035 + t * 0.92 + (r.y - 0.5) * 0.03);
      let R = mix(0.052, 0.018, t) * (0.8 + 0.4 * r.z);
      // 一朵蝶形花：上面一片旗瓣，下面两片小瓣
      let q = p - o;
      let d0 = length(q * vec2f(1.0, 1.25)) - R;
      let d1 = min(length(q - vec2f(R * 0.4, R * 0.75)), length(q - vec2f(-R * 0.4, R * 0.75))) - R * 0.55;
      let d = min(d0, d1);
      if (d < 0.003) {
        let lit = 0.60 + 0.34 * r.w - 0.22 * smoothstep(-0.2, 1.0, q.y / R) + 0.12 * smoothstep(0.0, -1.0, q.y / R);
        let shade = 1.0 - 0.30 * smoothstep(-R * 0.35, 0.0, d);
        over(&ink, vec3f(lit * shade, 1.0, sat(0.15 + t * 0.75 + (r.z - 0.5) * 0.3)), cover(d));
      }
    }
  } else if (layer == 2) {
    for (var i = 0u; i < 5u; i++) {
      let r = rand4(i + 70u);
      let a = PI * 0.5 + (f32(i) - 2.0) * 0.42;
      over(&ink, wood, cover(seg(p, vec2f(0.5, 0.0), vec2f(0.5, 0.06) + vec2f(cos(a), sin(a)) * (0.45 + 0.25 * r.x), 0.008, 0.003)));
    }
    for (var i = 0u; i < 34u; i++) {
      let r = rand4(i + 1700u);
      let a = PI * 0.5 + (r.x - 0.5) * 2.5;
      let l = 0.10 + 0.72 * sqrt(r.y);
      let o = vec2f(0.5, 0.08) + vec2f(cos(a) * 0.62, sin(a)) * l;
      flower(&ink, p, clamp(o, vec2f(0.10), vec2f(0.90)), 0.062 + 0.030 * r.z, i);
    }
  } else {
    // 空枝：一根主枝，两侧之字形分叉，枝头挂冰珠
    for (var i = 0u; i < 9u; i++) {
      let r = rand4(i + 2300u);
      let t0 = f32(i) / 9.0; let t1 = f32(i + 1u) / 9.0;
      let a = vec2f(0.5 + 0.03 * sin(t0 * 9.0), t0 * 0.92);
      let b = vec2f(0.5 + 0.03 * sin(t1 * 9.0), t1 * 0.92);
      over(&ink, vec3f(0.75, 0.6, 0.5), cover(seg(p, a, b, 0.0105 * (1.1 - t0), 0.0105 * (1.1 - t1))));
      let side = select(-1.0, 1.0, (i & 1u) == 0u);
      let L = (0.34 - 0.20 * t0) * (0.8 + 0.4 * r.x);
      let e = b + vec2f(side * L * 0.80, L * 0.62);
      over(&ink, vec3f(0.80, 0.7, 0.5), cover(seg(p, b, e, 0.0070, 0.0040)));
      for (var k = 1u; k < 4u; k++) {
        let m = mix(b, e, f32(k) / 3.6);
        let s2 = select(-1.0, 1.0, (k & 1u) == 0u);
        let f = m + vec2f(side * 0.35 + s2 * 0.35, 0.75 - s2 * side * 0.4) * L * 0.32;
        over(&ink, vec3f(0.85, 0.8, 0.5), cover(seg(p, m, f, 0.0050, 0.0032)));
        over(&ink, vec3f(1.0, 1.0, r.y), cover(length(p - f) - 0.0130));
      }
      over(&ink, vec3f(1.0, 1.0, r.z), cover(length(p - e) - 0.016));
    }
  }
  return vec4f(ink.rgb, ink.a);
}`;

const HALVE = /* wgsl */ `
@group(0) @binding(0) var src: texture_2d<f32>;
@fragment fn fs(s: Screen) -> @location(0) vec4f {
  let b = vec2i(s.pos.xy) * 2;
  var c = vec3f(0.0); var w = 0.0; var a = 0.0;
  for (var i = 0; i < 4; i++) {
    let t = textureLoad(src, b + vec2i(i & 1, i >> 1), 0);
    c += t.rgb * (t.a + 0.001); w += t.a + 0.001; a += t.a;
  }
  // 缩小后略微抬高覆盖，远处的树冠才不会越来越稀
  return vec4f(c / w, sat(a * 0.25 * 1.08));
}`;

export function drawFoliage(g: Gpu): GPUTexture {
  const tex = g.device.createTexture({
    size: [SIZE, SIZE, 4],
    format: "rgba8unorm",
    mipLevelCount: MIPS,
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
  });
  const draw = g.screen(DRAW, ["rgba8unorm"]);
  const halve = g.screen(HALVE, ["rgba8unorm"]);
  const enc = g.device.createCommandEncoder();
  const face = (layer: number, mip: number) => tex.createView({ dimension: "2d", baseArrayLayer: layer, arrayLayerCount: 1, baseMipLevel: mip, mipLevelCount: 1 });
  for (let l = 0; l < 4; l++) {
    const u = g.uniform(4).v(0, l);
    u.push();
    for (let m = 0; m < MIPS; m++) {
      const p = enc.beginRenderPass({ colorAttachments: [{ view: face(l, m), loadOp: "clear", storeOp: "store" }] });
      const pipe = m === 0 ? draw : halve;
      p.setPipeline(pipe);
      p.setBindGroup(0, m === 0 ? g.bind(pipe, 0, [u]) : g.bind(pipe, 0, [face(l, m - 1)]));
      p.draw(3);
      p.end();
    }
  }
  g.device.queue.submit([enc.finish()]);
  return tex;
}
