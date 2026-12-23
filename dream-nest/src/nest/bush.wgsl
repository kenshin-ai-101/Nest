// 花叶丛：叶、花、小枝。叶子是真的网格（中脉对折、叶尖下垂），不用透明贴图。
struct Leaf { pos: vec3f, size: f32, axis: u32, nor: u32, rnd: u32, mat: u32 };   // mat: 开阔度, 弯曲, 种类, -
struct Stem { a: vec4f, b: vec4f };
@group(1) @binding(0) var<storage, read> leaves: array<Leaf>;
@group(1) @binding(1) var<storage, read> stems: array<Stem>;
override SUNVIEW: bool = false;

struct LO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) @interpolate(flat) mat: vec4f, @location(4) @interpolate(flat) rnd: vec4f, @location(5) rest: vec3f };

fn clip(p: vec3f) -> vec4f {
  if (SUNVIEW) { return vec4f(mapAt(p, E.leafMap, E.mapU.w), 1.0); }
  return F.viewProj * vec4f(p, 1.0);
}
/// 太阳图画的始终是没变形的灌木
fn seat(p: vec3f) -> vec3f { if (SUNVIEW) { return p; } return warp(p); }
fn breeze(p: vec3f, r: vec4f) -> vec3f {
  let t = E.sun.w * TAU;
  let k = smoothstep(0.17, 0.6, length(p.xy)) * E.ambLow.w;
  let g = p.y * 2.0 + p.x * 0.9;
  return vec3f(sin(t * 4.0 - g) + 0.4 * sin(t * 9.0 + r.x * 6.0 * FLUTTER), 0.5 * sin(t * 5.0 - g + 1.0), 0.35 * sin(t * 7.0 + r.y * 6.0 * FLUTTER)) * 0.0065 * k;
}
/// 叶面上一点。uv.x -1..1 横向，uv.y 0..1 沿叶
fn onLeaf(L: Leaf, r: vec4f, m: vec4f, uv: vec2f, size: f32) -> vec3f {
  let n = unpackDir(L.nor); var ax = unpackDir(L.axis);
  let t = E.sun.w * TAU;
  let flut = sin(t * floor(3.0 + r.z * 8.0) + r.w * TAU) * 0.10 * FLUTTER * E.ambLow.w * smoothstep(0.16, 0.5, length(L.pos.xy));
  ax = normalize(ax + n * flut);
  let sd = normalize(cross(ax, n)); let up = cross(sd, ax);
  if (m.z > 0.5) {
    // 花：uv.x 里藏着第几瓣（见顶点着色器），这里已经换算成 花瓣内坐标
    let petal = floor(uv.x * 0.25 + 0.5); let x = uv.x - petal * 4.0;
    let a = petal * TAU / 5.0 + r.x * TAU;
    let w = (0.10 + 0.46 * smoothstep(0.0, 0.62, uv.y)) * sqrt(max(1.0 - pow(uv.y, 5.0), 0.0));
    let out = sd * cos(a) + up * sin(a); let across = up * cos(a) - sd * sin(a);
    let cup = mix(0.25, 0.75, r.y);
    return L.pos + breeze(L.pos, r) + (out * uv.y * (1.0 - 0.25 * cup * uv.y) + across * x * w + ax * (cup * uv.y * uv.y + 0.10 * x * x * w)) * size;
  }
  let s = uv.y;
  let w = mix(0.27, 0.36, r.x) * pow(sin(PI * pow(s, 0.70)), 0.80) * (1.0 - 0.18 * s);
  let fold = mix(0.10, 0.55, r.y);
  let curl = mix(-0.05, 0.45, m.y);
  let wave = 0.045 * sin(s * 17.0 + r.z * 6.0) * abs(uv.x);
  return L.pos + breeze(L.pos, r) + (ax * s * (1.0 - curl * 0.25 * s) + sd * uv.x * w + up * (abs(uv.x) * w * fold - curl * s * s * 0.55 + wave)) * size;
}
const CROSSES = array<vec2f, 6>(vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, 1.0), vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0));

fn grownLeaf(ii: u32, uv: vec2f) -> LO {
  let L = leaves[ii]; let r = unpack4x8unorm(L.rnd); let m = unpack4x8unorm(L.mat);
  var size = L.size * roomFor(L.pos + unpackDir(L.axis) * L.size * 0.5);
  if (m.z > 0.5) { size *= E.leafB.w; }
  let e = 0.02;
  let p0 = onLeaf(L, r, m, uv, size);
  let sgn = select(1.0, -1.0, uv.x > 0.5);
  let p = seat(p0);
  let du = seat(onLeaf(L, r, m, uv + vec2f(e * sgn, 0.0), size)) - p;
  let dv = seat(onLeaf(L, r, m, uv + vec2f(0.0, select(e, -e, uv.y > 0.5)), size)) - p;
  var n = cross(du, dv) * sgn * select(1.0, -1.0, uv.y > 0.5);
  n = select(unpackDir(L.nor), normalize(n), dot(n, n) > 1e-18);
  var o: LO;
  o.pos = clip(p);
  if (size < 1e-4) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.p = p; o.n = n; o.uv = uv; o.mat = m; o.rnd = r; o.rest = p0;
  return o;
}
@vertex fn leafVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> LO {
  var c = CROSSES;                       // 2 × 6 格
  let cell = vi / 6u; let k = c[vi % 6u];
  return grownLeaf(ii, vec2f((f32(cell % 2u) + k.x) - 1.0, (f32(cell / 2u) + k.y) / 6.0));
}
@vertex fn flowerVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> LO {
  var c = CROSSES;                       // 五瓣，每瓣 2 × 6 格
  let cell = vi / 6u; let k = c[vi % 6u];
  let petal = f32(cell / 12u); let q = cell % 12u;
  return grownLeaf(ii, vec2f((f32(q % 2u) + k.x) - 1.0 + petal * 4.0, max((f32(q / 2u) + k.y) / 6.0, 0.02)));
}
struct Skin { albedo: vec3f, through: vec3f, gloss: f32 };
fn leafSkin(uv: vec2f, mat: vec4f, r: vec4f) -> Skin {
  var s: Skin;
  if (mat.z > 0.5) {
    let x = uv.x - floor(uv.x * 0.25 + 0.5) * 4.0;
    let vein = 0.92 + 0.08 * sin(x * 16.0 + uv.y * 3.0);
    let c = mix(E.bloomB.rgb, E.bloomA.rgb, sat(uv.y * 1.1 - 0.15 + 0.5 * (r.z - 0.5)));
    s.albedo = mix(vec3f(0.95, 0.75, 0.35), c, smoothstep(0.05, 0.22, uv.y)) * vein;
    s.through = s.albedo * 0.85; s.gloss = 0.15;
    return s;
  }
  // 侧脉自中脉斜出，脉间微微鼓起
  let k = abs(uv.x);
  let v = abs(fract(uv.y * 8.0 - k * 1.5) - 0.5) * 2.0;
  let vein = max(smoothstep(0.86, 1.0, v) * smoothstep(1.0, 0.5, k) * 0.6, smoothstep(0.07, 0.0, k));
  let hue = sat(r.w * 0.9 + 0.35 * uv.y * r.x - 0.12);
  let c = mix(E.leafA.rgb, E.leafB.rgb, hue * hue);
  s.albedo = c * (0.80 + 0.35 * r.z) * (1.0 + 0.35 * vein);
  s.through = mix(c * 1.15, E.leafB.rgb, 0.25) * (1.0 - 0.35 * vein) * (0.85 + 0.25 * v);
  s.gloss = 0.5;
  return s;
}
@fragment fn leafFS(v: LO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p);
  var n = normalize(v.n); if (dot(n, e) < 0.0) { n = -n; }
  let s = leafSkin(v.uv, v.mat, v.rnd);
  let S = E.sun.xyz;
  let sun = sunAt(v.rest, 0.004, 0.002) * E.sunCol.rgb;
  let open = v.mat.x * v.mat.x * 0.85 + 0.15;
  let nl = dot(n, S);
  let h = normalize(e + S);
  let gloss = pow(max(dot(n, h), 0.0), 34.0) * s.gloss * step(0.0, nl) * (0.25 + 2.0 * pow(1.0 - sat(dot(e, h)), 3.0));
  var c = s.albedo * (ambient(n) * open + sun * max(nl, 0.0) / PI) + sun * gloss;
  c += s.through * (sun * max(-nl, 0.0) * E.sunCol.w / PI + ambient(-n) * open * 0.35);
  c += pow(1.0 - sat(dot(n, e)), 4.0) * ambient(reflect(-e, n)) * 0.08 * open;
  c += extraLight(v.rest, v.p, n, s.albedo, s.through * 0.9, v.pos.xy);
  return vec4f(misted(c, v.p, F.eye.xyz), 1.0);
}

// ---------------- 小枝
struct SO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) rest: vec3f, @location(3) open: f32 };
@vertex fn stemVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> SO {
  var c = CROSSES;
  let cell = vi / 6u; let k = c[vi % 6u]; let s = stems[ii];
  let d = normalize(s.b.xyz - s.a.xyz);
  let x = normalize(cross(d, vec3f(0.31, 0.17, 0.93))); let y = cross(d, x);
  let a = (f32(cell) + k.x) / 5.0 * TAU;
  let n = x * cos(a) + y * sin(a);
  let q = mix(s.a, s.b, k.y);
  let rest = q.xyz + n * q.w * step(0.5, roomFor(q.xyz));
  let p = seat(rest + breeze(q.xyz, vec4f(0.3)));
  var o: SO; o.pos = clip(p); o.p = p; o.n = n; o.rest = rest; o.open = 0.45;
  return o;
}
@fragment fn stemFS(v: SO) -> @location(0) vec4f {
  let n = normalize(v.n);
  let albedo = vec3f(0.12, 0.075, 0.06) * (0.6 + 0.8 * vnoise(v.rest * 420.0));
  let sun = sunAt(v.rest, 0.006, 0.002) * E.sunCol.rgb;
  let c = albedo * (ambient(n) * v.open + sun * max(dot(n, E.sun.xyz), 0.0) / PI) + extraLight(v.rest, v.p, n, albedo, vec3f(0.0), v.pos.xy);
  return vec4f(misted(c, v.p, F.eye.xyz), 1.0);
}

// ---------------- 太阳图：先记最先一层，再数往后几层
fn tally(pos: vec4f, w: f32) -> vec4f {
  let d = (pos.z - textureLoad(leafFront, vec2i(pos.xy), 0)) * 2.0 * E.mapU.w;
  return vec4f(vec3f(w) * step(vec3f(d), vec3f(0.025, 0.09, 0.24)), w);
}
@fragment fn leafTally(v: LO) -> @location(0) vec4f { return tally(v.pos, select(1.0, 0.7, v.mat.z > 0.5)); }
@fragment fn stemTally(v: SO) -> @location(0) vec4f { return tally(v.pos, 3.0); }

// ---------------- 表面缓冲（萤火虫页用）：离眼睛多远、朝向、透不透光
@fragment fn leafSurface(v: LO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p); var n = normalize(v.n); if (dot(n, e) < 0.0) { n = -n; }
  return vec4f(length(F.eye.xyz - v.p), foldNormal(n), 0.55, 1.0);
}
@fragment fn stemSurface(v: SO) -> @location(0) vec4f { return vec4f(length(F.eye.xyz - v.p), foldNormal(normalize(v.n)), 0.0, 1.0); }
