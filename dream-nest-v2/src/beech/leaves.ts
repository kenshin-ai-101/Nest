// 水青冈的叶图，两层，都在着色器里现画：0 一枝叶（卵形、边缘微波、侧脉平直），1 冬天的空枝（之字形，细长的芽）。
// 通道：r 明暗  g 叶 1 / 枝 0  b 色相偏移（叶尖更先变色）  a 覆盖
import type { Gpu } from "../core/gpu";

const SIZE = 1024,
  MIPS = 9;
const DRAW = /* wgsl */ `
@group(0) @binding(0) var<uniform> A: vec4f;
fn aa(d: f32) -> f32 { return sat(0.5 - d * ${SIZE}.0 * 0.7); }
fn stick(p: vec2f, a: vec2f, b: vec2f, ra: f32, rb: f32) -> f32 {
  let h = sat(dot(p - a, b - a) / dot(b - a, b - a)); return length(p - a - (b - a) * h) - mix(ra, rb, h);
}
/// 中轴：一根左右微折的细枝，t 为 0..1
fn spine(t: f32) -> vec2f {
  let k = t * 8.0; let i = floor(k); let zig = select(-1.0, 1.0, (i32(i) & 1) == 0);
  return vec2f(0.5 + 0.010 * zig * (1.0 - 2.0 * abs(k - i - 0.5)) + 0.02 * sin(t * 3.0), t * 0.74);
}
@fragment fn fs(s: Screen) -> @location(0) vec4f {
  let p = s.uv; var c = vec3f(0.7, 1.0, 0.4); var cov = 0.0;
  if (A.x < 0.5) {
    for (var i = 0; i < 16; i++) {
      let a = spine(f32(i) / 16.0); let b = spine(f32(i + 1) / 16.0); let k = 1.0 - f32(i) / 20.0;
      let m = aa(stick(p, a, b, 0.0052 * k, 0.0048 * k)); c = mix(c, vec3f(0.8, 0.0, 0.3), m); cov = max(cov, m);
    }
    for (var i = 0u; i < 8u; i++) {
      let r = rand4(i + 5100u); let last = i == 7u; let t = 0.14 + 0.86 * f32(i) / 7.0;
      let side = select(-1.0, 1.0, (i & 1u) == 0u);
      // 与枝的夹角：下面张得开，越往上越并拢
      let lean = select(side * (mix(1.12, 0.62, t) + 0.55 * (r.x - 0.5)), 0.06, last);
      let dir = vec2f(sin(lean), cos(lean)); let o = spine(t) + dir * 0.012;
      let L = (0.33 - 0.10 * pow(abs(t - 0.5) * 1.7, 2.0)) * (0.80 + 0.34 * r.y);
      let q = p - o; let y = dot(q, dir) / L; let x = dot(q, vec2f(dir.y, -dir.x)) / L;
      if (y < -0.05 || y > 1.05) { continue; }
      let bow = x + 0.05 * side * sin(PI * sat(y));
      // 叶宽：卵形，最宽处略低于中部，叶尖短而尖
      let u = sat(y); let w = 0.335 * pow(u, 0.42) * pow(1.0 - u, 0.62) * 1.30 * (1.0 + 0.022 * sin(u * 46.0));
      let m = aa((abs(bow) - w) * L * 0.8); if (m <= 0.0) { continue; }
      // 七八对平直的侧脉斜向叶缘，脉间鼓起：两侧一亮一暗
      let rib = fract(u * 8.5 - abs(bow) * 2.7); let pleat = abs(rib - 0.5) * 2.0;
      let vein = smoothstep(0.86, 1.0, pleat) * 0.7; let mid = smoothstep(0.014, 0.004, abs(bow));
      let across = bow / max(w, 0.02);
      var v = 0.66 + 0.14 * (r.z - 0.5) + 0.13 * (rib - 0.5) * sign(bow) + 0.06 * sign(bow) - 0.10 * across * across;
      v = mix(v, 0.98, max(vein * 0.45, mid * 0.7)) * (0.93 + 0.14 * vnoise(vec3f(q * 60.0, f32(i))));
      c = mix(c, vec3f(sat(v), 1.0, sat(0.10 + 0.42 * r.w + 0.40 * u + 0.25 * across * across)), m); cov = max(cov, m);
    }
  } else {
    for (var i = 0; i < 9; i++) {
      let r = rand4(u32(i) + 6200u); let t0 = f32(i) / 9.0; let t1 = f32(i + 1) / 9.0;
      let side = select(-1.0, 1.0, (i & 1) == 0);
      let a = vec2f(0.5 + 0.018 * -side + 0.05 * sin(t0 * 3.0), t0 * 0.90); let b = vec2f(0.5 + 0.018 * side + 0.05 * sin(t1 * 3.0), t1 * 0.90);
      var d = stick(p, a, b, 0.0115 * (1.15 - t0), 0.0115 * (1.15 - t1));
      let L = (0.30 - 0.18 * t0) * (0.7 + 0.6 * r.x); let e = b + vec2f(side * 0.78, 0.62) * L;
      d = min(d, stick(p, b, e, 0.0080, 0.0056));
      for (var k = 1; k < 4; k++) {
        let m = mix(b, e, f32(k) / 3.3); let up = select(vec2f(side * 0.15, 0.98), vec2f(side * 0.98, 0.12), (k & 1) == 0);
        let f = m + up * L * 0.30; d = min(d, stick(p, m, f, 0.0058, 0.0046));
        d = min(d, stick(p, f, f + up * 0.030, 0.0085, 0.0015));      // 细长的芽
      }
      let m2 = aa(d); c = mix(c, vec3f(0.55 + 0.4 * r.y, 0.0, 0.3), m2); cov = max(cov, m2);
    }
  }
  return vec4f(c, cov);
}`;
const HALVE = /* wgsl */ `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var<uniform> A: vec4f;   // 覆盖的补偿
@fragment fn fs(s: Screen) -> @location(0) vec4f {
  let b = vec2i(s.pos.xy) * 2; var c = vec4f(0.0);
  for (var i = 0; i < 4; i++) { let t = textureLoad(src, b + vec2i(i & 1, i >> 1), 0); c += vec4f(t.rgb * (t.a + 0.002), t.a + 0.002); }
  return vec4f(c.rgb / c.a, sat((c.a * 0.25 - 0.002) * A.x));
}`;

export function drawLeaves(g: Gpu): GPUTexture {
  const tex = g.device.createTexture({ size: [SIZE, SIZE, 2], format: "rgba8unorm", mipLevelCount: MIPS, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT });
  const draw = g.screen(DRAW, ["rgba8unorm"]),
    halve = g.screen(HALVE, ["rgba8unorm"]);
  const enc = g.device.createCommandEncoder();
  const level = (layer: number, mip: number) => tex.createView({ dimension: "2d", baseArrayLayer: layer, arrayLayerCount: 1, baseMipLevel: mip, mipLevelCount: 1 });
  for (let l = 0; l < 2; l++)
    for (let m = 0; m < MIPS; m++) {
      const u = g.uniform(4).v(0, m ? [0.97, 1.22][l] : l);
      u.push();
      const p = enc.beginRenderPass({ colorAttachments: [{ view: level(l, m), loadOp: "clear", storeOp: "store" }] });
      const pipe = m ? halve : draw;
      p.setPipeline(pipe);
      p.setBindGroup(0, g.bind(pipe, 0, m ? [level(l, m - 1), u] : [u]));
      p.draw(3);
      p.end();
    }
  g.device.queue.submit([enc.finish()]);
  return tex;
}
