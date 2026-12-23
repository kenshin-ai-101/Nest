// 所有着色器共用的小函数
const PI = 3.14159265;
const TAU = 6.2831853;

struct Screen { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn fullscreen(@builtin(vertex_index) i: u32) -> Screen {
  let c = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  var o: Screen;
  o.pos = vec4f(c * 2.0 - 1.0, 1.0, 1.0);
  o.uv = vec2f(c.x, 1.0 - c.y);
  return o;
}

fn sat(x: f32) -> f32 { return clamp(x, 0.0, 1.0); }
fn luma(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }

fn hashU(a: u32) -> u32 {
  var x = a * 0x9e3779b1u;
  x = (x ^ (x >> 15u)) * 0x85ebca77u;
  x = (x ^ (x >> 13u)) * 0xc2b2ae3du;
  return x ^ (x >> 16u);
}
fn rand1(a: u32) -> f32 { return f32(hashU(a) >> 8u) / 16777216.0; }
fn rand4(a: u32) -> vec4f { return vec4f(rand1(a * 4u), rand1(a * 4u + 1u), rand1(a * 4u + 2u), rand1(a * 4u + 3u)); }
fn hash3(p: vec3i) -> f32 { return rand1((u32(p.x) * 73856093u) ^ (u32(p.y) * 19349663u) ^ (u32(p.z) * 83492791u)); }

/// 值噪声 0..1
fn vnoise(p: vec3f) -> f32 {
  let i = vec3i(floor(p));
  let f = fract(p);
  let w = f * f * (3.0 - 2.0 * f);
  let a = mix(mix(hash3(i), hash3(i + vec3i(1, 0, 0)), w.x), mix(hash3(i + vec3i(0, 1, 0)), hash3(i + vec3i(1, 1, 0)), w.x), w.y);
  let b = mix(mix(hash3(i + vec3i(0, 0, 1)), hash3(i + vec3i(1, 0, 1)), w.x), mix(hash3(i + vec3i(0, 1, 1)), hash3(i + vec3i(1, 1, 1)), w.x), w.y);
  return mix(a, b, w.z);
}
fn fbm(p0: vec3f, oct: i32) -> f32 {
  var p = p0; var a = 0.5; var s = 0.0; var n = 0.0;
  for (var i = 0; i < oct; i++) { s += a * vnoise(p); n += a; a *= 0.5; p = p * 2.03 + vec3f(17.1, 3.7, 9.2); }
  return s / n;
}
/// 屏幕抖动（交错梯度噪声），frame 让它逐帧换位
fn dither(p: vec2f, frame: f32) -> f32 {
  let q = p + 5.588238 * frame;
  return fract(52.9829189 * fract(dot(q, vec2f(0.06711056, 0.00583715))));
}

fn unpackDir(p: u32) -> vec3f {
  let e = vec2f(f32(p & 0xffffu), f32(p >> 16u)) / 65535.0 * 2.0 - 1.0;
  var v = vec3f(e, 1.0 - abs(e.x) - abs(e.y));
  if (v.z < 0.0) {
    let s = select(vec2f(-1.0), vec2f(1.0), v.xy >= vec2f(0.0));
    v = vec3f((1.0 - abs(v.yx)) * s, v.z);
  }
  return normalize(v);
}
fn packUnit(v0: vec3f) -> u32 {
  let v = v0 / (abs(v0.x) + abs(v0.y) + abs(v0.z));
  var e = v.xy;
  if (v.z < 0.0) { e = (1.0 - abs(v.yx)) * select(vec2f(-1.0), vec2f(1.0), v.xy >= vec2f(0.0)); }
  let q = vec2u(round(clamp(e * 0.5 + 0.5, vec2f(0.0), vec2f(1.0)) * 65535.0));
  return q.x | (q.y << 16u);
}

/// 前向散射相函数（Henyey–Greenstein，已除以 4π）
fn phaseHG(c: f32, g: f32) -> f32 {
  let d = 1.0 + g * g - 2.0 * g * c;
  return (1.0 - g * g) / (4.0 * PI * d * sqrt(d));
}
fn spin(v: vec3f, k: vec3f, a: f32) -> vec3f {
  let c = cos(a); let s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}

/// 单位向量折进一个浮点数能精确存下的 24 位整数里
fn foldNormal(v0: vec3f) -> f32 {
  let p = packUnit(v0);
  return f32((p & 0xffffu) >> 4u) + f32(p >> 20u) * 4096.0;
}
fn openNormal(f: f32) -> vec3f { let i = u32(f); return unpackDir(((i & 0xfffu) * 16u + 8u) | (((i >> 12u) * 16u + 8u) << 16u)); }
