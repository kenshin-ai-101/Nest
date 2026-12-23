// 空气里飘的东西，三群各自计数：光里的微尘、离枝的秋叶、雪。都是相位的函数，一圈后回到原处。
@group(1) @binding(0) var vol: texture_3d<f32>;
@group(1) @binding(1) var smp: sampler;
struct MO { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) kind: f32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> MO {
  let n0 = u32(W.counts.x); let n1 = n0 + u32(W.counts.y);
  let kind = select(select(2.0, 1.0, ii < n1), 0.0, ii < n0);      // 0 尘 1 叶 2 雪
  let r = rand4(ii * 5u + 71u); let r2 = rand4(ii * 5u + 72u);
  let w = W.sunV.w * TAU; let L = W.sun.w; let H = 16.0;
  let wide = select(18.0, 14.0, kind == 1.0);
  var p = vec3f((r.x - 0.5) * wide, r.y * L, r.z * H);
  let f = floor(vec3f(1.0) + r2.yzw * vec3f(3.0, 3.0, 2.0));
  let roam = select(select(0.38, 0.75, kind == 1.0), 0.24, kind == 0.0);
  p += vec3f(sin(w * f.x + r2.z * TAU), sin(w * f.y + r2.w * TAU), 0.5 * cos(w * f.z + r2.y * TAU)) * roam;
  let falls = select(select(floor(1.0 + r2.x * 1.99), floor(1.0 + r2.x * 1.6), kind == 1.0), 0.0, kind == 0.0);
  p.z -= falls * W.sunV.w * H; p.z = p.z - floor(p.z / H) * H - 1.0;
  let dy = p.y - F.eye.y + 1.0; p.y = F.eye.y - 1.0 + dy - floor(dy / L) * L;
  let v = p - F.eye.xyz; let dist = length(v); let away = dot(v, F.fwd.xyz);
  let base = select(select(0.0125, 0.030, kind == 1.0), 0.0034 * W.mote.w, kind == 0.0) * (0.6 + 0.9 * r.w);
  let size = max(base, F.fwd.w * away * 0.9); let dim = base * base / (size * size);
  var quad = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));
  let q = quad[vi % 6u];
  let ex = normalize(F.right.xyz); let ey = normalize(F.up.xyz);
  let a = r2.x * TAU + w * floor(2.0 + r2.y * 5.0) * sign(r2.z - 0.5);
  let flip = select(1.0, 0.2 + 0.8 * abs(sin(w * floor(4.0 + r2.w * 7.0) + r2.x * TAU)), kind == 1.0);
  let ox = ex * cos(a) + ey * sin(a); let oy = (ey * cos(a) - ex * sin(a)) * flip;
  let sun = textureSampleLevel(vol, smp, toSun(p), 0.0);
  let c = dot(v / dist, W.sun.xyz); let phase = phaseHG(c, 0.6) * 4.0 * PI;
  var col = W.mote.rgb * (sun.r * (0.25 + phase) + 0.04) * W.more.z * (0.4 + 1.6 * pow(0.5 + 0.5 * sin(w * floor(4.0 + r2.y * 14.0) + r2.z * TAU), 3.0));
  if (kind == 1.0) { col = mix(W.gold.rgb, W.copper.rgb, r.w) * (W.ambUp.rgb * sun.g + W.sunCol.rgb * sun.r * (0.35 + 0.45 * phase)); }
  if (kind == 2.0) { col = vec3f(0.85, 0.92, 1.0) * (W.ambUp.rgb * (0.7 + sun.g) + W.sunCol.rgb * sun.r * (0.25 + 0.35 * phase)); }
  let near = smoothstep(0.8, 2.2, away) * smoothstep(18.0, 12.0, away);
  var o: MO;
  o.pos = F.viewProj * vec4f(p + (ox * q.x + oy * q.y) * size, 1.0); if (near <= 0.0) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.uv = q; o.kind = kind; o.c = vec4f(col, dim * near);
  return o;
}
@fragment fn fs(v: MO) -> @location(0) vec4f {
  let l = length(v.uv);
  if (v.kind == 1.0) {
    // 一片卵形叶，叶尖收尖，中脉亮一线
    let y = v.uv.y * 0.5 + 0.5; let w = 0.60 * pow(sin(PI * pow(y, 0.78)), 0.8) + 0.02;
    let a = smoothstep(0.06, -0.04, abs(v.uv.x) - w) * v.c.a; if (a < 0.01) { discard; }
    return vec4f(v.c.rgb * a * (0.85 + 0.4 * smoothstep(0.08, 0.0, abs(v.uv.x))), a);
  }
  let a = exp(-l * l * 3.5) * smoothstep(1.0, 0.7, l) * v.c.a; if (a < 0.003) { discard; }
  return vec4f(v.c.rgb * a, a * select(0.0, 0.7, v.kind == 2.0));
}
