// 萤火虫：飞、分格、投影、去噪。每个入口只用到其中一部分绑定。
struct Fly { p: vec3f, glow: f32, c: vec3f, seen: f32 };
struct Need {
  a: vec4f,        // 循环相位, 只数, 编织的比例, 亮度
  b: vec4f,        // 帧号, 投影 1 + 逐灯累加 2, 宽, 高（光照缓冲）
  prev: mat4x4f, prevEye: vec4f,
  lens: vec4f,     // 对焦距离, 无穷远弥散, 最大弥散, 光雾
};
struct Pick { id: u32, w: f32 };
const SIDE = 16u; const PICKS = 8u;
const BOX0 = vec3f(-0.44, -0.44, -0.24); const CELL = 0.055;
const LEAF_TINT = vec3f(0.22, 0.38, 0.08);

/// 单位照度：平方反比，夜里的潮气再吃掉一些
fn fall(d2: f32) -> f32 { return exp(-sqrt(d2) / 0.14) / max(d2, 6.4e-5); }

//#fly
@group(0) @binding(0) var<uniform> N: Need;
@group(0) @binding(1) var<storage, read> pts: array<vec4f>;
@group(0) @binding(2) var<storage, read> strands: array<vec4u>;
@group(0) @binding(3) var<storage, read_write> flies: array<Fly>;
@group(0) @binding(4) var<uniform> F: Frame0;
struct Frame0 { viewProj: mat4x4f, eye: vec4f };

/// 沿枝条爬：绕着它转圈，t 为 0..1 的位置
fn along(id: u32, t: f32, turn: f32) -> vec3f {
  let s = strands[id];
  let x = t * f32(s.y - 2u); let k = u32(x);
  let a = pts[s.x + k]; let b = pts[s.x + k + 1u];
  let ax = normalize(b.xyz - a.xyz + vec3f(1e-7));
  let u = normalize(cross(ax, vec3f(0.23, 0.41, 0.88))); let v = cross(ax, u);
  return mix(a.xyz, b.xyz, x - f32(k)) + (u * cos(turn) + v * sin(turn)) * (a.w + 0.0030);
}
fn azimuth(p: vec3f) -> f32 { return atan2(p.y, p.x); }

@compute @workgroup_size(64) fn fly(@builtin(global_invocation_id) g: vec3u) {
  let i = g.x; if (i >= u32(N.a.y)) { return; }
  let T = N.a.x; let r = rand4(i + 17u); let q = rand4(i + 9001u);
  var p: vec3f;
  if (r.x < N.a.z) {
    // 编织：六成时间在一根枝条上爬，其余时间随群飞一圈回到枝头
    let outer = q.x < 0.80;
    let id = select(2900u + u32(q.y * 3100.0), u32(q.y * 2890.0), outer);
    let flock = floor(q.z * 5.0) / 5.0 + 0.10 * q.w;
    let ph = fract(T + select(flock, r.y, r.z < 0.35));
    let from0 = 0.08 + 0.25 * r.w; let to0 = 0.60 + 0.35 * fract(r.w * 7.0);
    let turns = TAU * floor(2.0 + 5.0 * fract(r.y * 13.0));
    const STAY = 0.62;
    if (ph < STAY) {
      let k = ph / STAY; let e = k * k * (3.0 - 2.0 * k);
      p = along(id, mix(from0, to0, e), turns * e);
    } else {
      let k = (ph - STAY) / (1.0 - STAY);
      let A = along(id, to0, turns); let B = along(id, from0, 0.0);
      var gap = azimuth(B) - azimuth(A); gap -= TAU * floor(gap / TAU + 0.5);
      let az = azimuth(A) + (TAU + gap) * k;
      let tube = 0.018 + 0.040 * r.y; let roll = az * 3.0 + r.w * TAU + TAU * 2.0 * T;
      let R = 0.200 + 0.030 * (q.z - 0.5) + tube * cos(roll);
      let ring = vec3f(R * cos(az), R * sin(az), 0.072 + 0.030 * sin(az * 2.0 + q.z * 5.0) + tube * sin(roll));
      p = mix(mix(A, ring, smoothstep(0.0, 0.34, k)), B, smoothstep(0.66, 1.0, k));
    }
  } else {
    // 游荡：花叶丛上方，几条整数倍频率的正弦叠出来的闲逛
    let a = q.x * TAU; let d = 0.17 + 0.46 * sqrt(q.y);
    p = vec3f(cos(a) * d, sin(a) * d + 0.08, mix(0.0, 0.24, q.z * q.z) - 0.02 + 0.16 * d * d);
    let f = floor(vec3f(1.0, 1.0, 2.0) + 3.0 * vec3f(r.y, r.z, r.w));
    p += vec3f(sin(TAU * (f.x * T + r.z)), cos(TAU * (f.y * T + r.w)), 0.5 * sin(TAU * (f.z * T + r.y))) * 0.040;
    p += vec3f(sin(TAU * (f.z * 3.0 * T + r.y)), sin(TAU * (f.x * 4.0 * T + r.w)), cos(TAU * (f.y * 3.0 * T + r.z))) * 0.009;
  }
  // 一明一灭
  let beat = fract(T * floor(6.0 + 7.0 * q.w) + r.y * 5.0);
  let flash = smoothstep(0.0, 0.05, beat) * smoothstep(0.32, 0.13, beat);
  let near = smoothstep(0.07, 0.16, length(p - F.eye.xyz));
  var o: Fly;
  o.p = p; o.glow = (0.07 + flash) * N.a.w * near; o.seen = 1.0;
  o.c = mix(vec3f(0.70, 1.0, 0.20), vec3f(1.0, 0.70, 0.22), smoothstep(0.15, 0.80, fract(r.w * 31.0)));
  flies[i] = o;
}

//#grid
@group(0) @binding(0) var<uniform> N: Need;
@group(0) @binding(1) var<storage, read> flies: array<Fly>;
@group(0) @binding(2) var<storage, read_write> cells: array<Pick>;
/// 每格留 8 盏灯：按对这一格的贡献分层抽样。w 是抽中概率的倒数，拿它一乘，期望就等于全部灯加起来。
@compute @workgroup_size(4, 4, 4) fn grid(@builtin(global_invocation_id) g: vec3u) {
  let c = BOX0 + (vec3f(g) + 0.5) * CELL; let me = g.x + SIDE * (g.y + SIDE * g.z);
  let n = u32(N.a.y); var all = 0.0;
  for (var i = 0u; i < n; i++) { let f = flies[i]; let d = f.p - c; all += f.glow * fall(dot(d, d) + CELL * CELL * 0.35); }
  let u = rand1(me + u32(N.b.x) * 4099u);
  var k = 0u; var run = 0.0; let gap = all / f32(PICKS);
  for (var i = 0u; i < n && k < PICKS; i++) {
    let f = flies[i]; let d = f.p - c; let w = f.glow * fall(dot(d, d) + CELL * CELL * 0.35);
    run += w;
    while (k < PICKS && (f32(k) + u) * gap < run) { cells[me * PICKS + k] = Pick(i, gap / max(w, 1e-20)); k++; }
  }
  while (k < PICKS) { cells[me * PICKS + k] = Pick(0u, 0.0); k++; }
}

//#trace
struct Frame0 { viewProj: mat4x4f, eye: vec4f, right: vec4f, up: vec4f, fwd: vec4f, range: vec4f };
struct Prim { a: vec4f, b: vec4f, c: vec4f };
@group(0) @binding(0) var<uniform> N: Need;
@group(0) @binding(1) var<uniform> F: Frame0;
@group(0) @binding(2) var<storage, read> nodes: array<vec4f>;
@group(0) @binding(3) var<storage, read> prims: array<Prim>;
@group(0) @binding(4) var<storage, read> flies: array<Fly>;
@group(0) @binding(5) var<storage, read> cells: array<Pick>;
@group(0) @binding(6) var<storage, read> kept0: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> kept1: array<vec4f>;
@group(0) @binding(8) var surf: texture_2d<f32>;
@group(0) @binding(9) var surf0: texture_2d<f32>;
@group(0) @binding(10) var front0: texture_2d<f32>;
@group(0) @binding(11) var back0: texture_2d<f32>;
@group(0) @binding(12) var front1: texture_storage_2d<rgba16float, write>;
@group(0) @binding(13) var back1: texture_storage_2d<rgba16float, write>;

/// 影子射线：返回穿过几片叶子，被枝条挡住则为 -1
fn leavesBetween(o: vec3f, to: vec3f) -> f32 {
  let full = to - o; let L = length(full); let d = full / L; let far = L - 0.0022;
  if (far < 0.0016) { return 0.0; }
  let inv = 1.0 / select(d, vec3f(1e-9), abs(d) < vec3f(1e-9));
  var at = 0u; let end = u32(nodes[0].w); var crossed = 0.0;
  while (at < end) {
    let lo = nodes[at * 2u]; let hi = nodes[at * 2u + 1u];
    let t0 = (lo.xyz - o) * inv; let t1 = (hi.xyz - o) * inv;
    let n = max(max(min(t0.x, t1.x), min(t0.y, t1.y)), min(t0.z, t1.z));
    let f = min(min(max(t0.x, t1.x), max(t0.y, t1.y)), max(t0.z, t1.z));
    if (f < max(n, 0.0) || n > far) { at = u32(lo.w); continue; }
    if (hi.w >= 0.0) {
      let code = u32(hi.w); let first = code / 4u;
      for (var i = first; i < first + (code & 3u); i++) {
        let P = prims[i];
        if (P.b.w < 0.5) {
          // 胶囊：两条线段最近的距离
          let e = P.b.xyz; let w = o - P.a.xyz;
          let ee = dot(e, e); let de = dot(d, e); let dw = dot(d, w); let ew = dot(e, w);
          var s = clamp((ew - dw * de) / max(ee - de * de, 1e-12), 0.0, 1.0);
          let t = clamp(s * de - dw, 0.0, far);
          s = clamp((ew + t * de) / max(ee, 1e-12), 0.0, 1.0);
          let v = w + d * t - e * s;
          if (t > 0.0009 && dot(v, v) < P.a.w * P.a.w) { return -1.0; }
        } else {
          let h = cross(d, P.c.xyz); let det = dot(P.b.xyz, h);
          let k = 1.0 / select(det, 1e-12, abs(det) < 1e-12);
          let s = o - P.a.xyz; let u = dot(s, h) * k; let q = cross(s, P.b.xyz); let v = dot(d, q) * k;
          let t = dot(P.c.xyz, q) * k;
          if (u >= 0.0 && v >= 0.0 && u + v <= 1.0 && t > select(0.010, 0.0009, P.b.w > 1.5) && t < far) {
            if (P.b.w > 1.5) { return -1.0; }
            crossed += 1.0; if (crossed > 2.5) { return -1.0; }
          }
        }
      }
      at = u32(lo.w); continue;
    }
    at++;
  }
  return crossed;
}
struct Spot { p: vec3f, n: vec3f, leaf: f32 };
/// 不管遮挡时，这盏灯给这个点多少光（亮度）
fn worth(i: u32, s: Spot) -> f32 {
  let f = flies[i]; let v = f.p - s.p; let d2 = dot(v, v);
  let c = dot(s.n, v) / sqrt(max(d2, 1e-10));
  return f.glow * luma(f.c) * fall(d2) * (max(c, 0.0) + s.leaf * max(-c, 0.0));
}
fn shadow(i: u32, s: Spot) -> f32 {
  if ((u32(N.b.y) & 1u) == 0u) { return 0.0; }
  let to = flies[i].p; let side = select(-1.0, 1.0, dot(to - s.p, s.n) >= 0.0);
  return leavesBetween(s.p + s.n * side * 0.0009, to);
}
@compute @workgroup_size(8, 8) fn trace(@builtin(global_invocation_id) g: vec3u) {
  let size = vec2u(N.b.zw); if (any(g.xy >= size)) { return; }
  let px = vec2i(g.xy); let me = g.x + g.y * size.x; let S = textureLoad(surf, px, 0);
  if (S.x <= 0.0) { kept1[me] = vec4f(0.0); textureStore(front1, px, vec4f(0.0)); textureStore(back1, px, vec4f(0.0)); return; }
  let uv = (vec2f(px) + 0.5) / N.b.zw;
  let ray = normalize(F.fwd.xyz + F.right.xyz * (uv.x * 2.0 - 1.0) + F.up.xyz * (1.0 - uv.y * 2.0));
  let s = Spot(F.eye.xyz + ray * S.x, openNormal(S.y), S.z);
  let fr = u32(N.b.x); let r = rand4(me * 7u + fr * 3266489u);

  if (N.b.y > 1.5) {
    // 对照用的标准答案：所有灯挨个算，每盏一条射线
    var a = vec4f(0.0); var b = vec3f(0.0);
    for (var i = 0u; i < u32(N.a.y); i++) {
      if (worth(i, s) <= 0.0) { continue; }
      let k = shadow(i, s); if (k < 0.0) { continue; }
      let f = flies[i]; let v = f.p - s.p; let l = normalize(v); let c = dot(l, s.n);
      let e = f.glow * fall(dot(v, v)) * f.c * pow(LEAF_TINT, vec3f(k));
      a += vec4f(e * max(c, 0.0), luma(e) * pow(max(dot(normalize(l - ray), s.n), 0.0), 40.0) * step(0.0, c)); b += e * max(-c, 0.0);
    }
    kept1[me] = vec4f(0.0); textureStore(front1, px, a); textureStore(back1, px, vec4f(b, 9.0)); return;
  }

  // 上一帧这一点在哪儿：找得到就接着用它挑好的灯
  var old = vec4f(0.0); var seen0 = vec4f(0.0); var seen1 = vec4f(0.0); var known = false;
  let c0 = N.prev * vec4f(s.p, 1.0); let uv0 = vec2f(c0.x, -c0.y) / c0.w * 0.5 + 0.5;
  if (c0.w > 0.0 && all(uv0 > vec2f(0.0)) && all(uv0 < vec2f(1.0))) {
    let q = vec2i(uv0 * N.b.zw); let P = textureLoad(surf0, q, 0);
    let far0 = length(s.p - N.prevEye.xyz);
    if (P.x > 0.0 && abs(P.x - far0) < 0.004 + 0.006 * far0 && dot(openNormal(P.y), s.n) > 0.75) {
      known = true;
      old = kept0[u32(q.x) + u32(q.y) * size.x];
      seen0 = textureLoad(front0, q, 0); seen1 = textureLoad(back0, q, 0);
      old.z = min(old.z, 14.0);
      if (u32(old.x) >= u32(N.a.y)) { old = vec4f(0.0); }
    }
  }
  // 每帧只有一条射线：三回里两回验新来的，一回复查手里这盏
  let review = known && old.y > 0.0 && rand1(me * 5u + fr * 104729u) < 0.33;
  var pick = old;
  if (review) {
    let k = shadow(u32(old.x), s);
    if (k < 0.0) { pick.y = 0.0; pick.w = 0.0; } else { pick.w = k; }
  } else {
    let at = vec3u(clamp((s.p - BOX0) / CELL + r.xyz - 0.5, vec3f(0.0), vec3f(f32(SIDE) - 1.0)));
    let cell = at.x + SIDE * (at.y + SIDE * at.z);
    var sum = 0.0; var chosen = 0u; var its = 0.0; var u = r.w;
    for (var k = 0u; k < PICKS; k++) {
      let c = cells[cell * PICKS + k]; let v = worth(c.id, s); let w = v * c.w;
      if (w <= 0.0) { continue; }
      sum += w; let p = w / sum;
      if (u < p) { chosen = c.id; its = v; u = u / p; } else { u = (u - p) / max(1.0 - p, 1e-6); }
    }
    var fresh = vec4f(f32(chosen), 0.0, 1.0, 0.0);
    if (its > 0.0) {
      let k = shadow(chosen, s);
      if (k >= 0.0) { fresh.y = sum / its; fresh.w = k; }
    }
    // 新旧两盏按各自的份量竞争
    let a = worth(chosen, s) * pow(luma(LEAF_TINT), fresh.w); let b = worth(u32(old.x), s) * pow(luma(LEAF_TINT), old.w);
    let wa = a * fresh.y * fresh.z; let wb = b * old.y * old.z; let M = fresh.z + old.z;
    let takeNew = rand1(me * 13u + fr * 7919u + 5u) * (wa + wb) < wa;
    pick = select(old, fresh, takeNew);
    let v = select(b, a, takeNew);
    pick.y = select(0.0, (wa + wb) / max(v * M, 1e-20), v > 0.0); pick.z = M;
  }
  kept1[me] = pick;

  var f1 = vec4f(0.0); var b1 = vec4f(0.0);
  if (pick.y > 0.0) {
    let f = flies[u32(pick.x)]; let v = f.p - s.p; let d2 = dot(v, v); let l = normalize(v); let c = dot(l, s.n);
    let e = min(f.glow * fall(d2) * pick.y, 60.0) * f.c * pow(LEAF_TINT, vec3f(pick.w));
    let h = normalize(l - ray);
    f1 = vec4f(e * max(c, 0.0), luma(e) * pow(max(dot(h, s.n), 0.0), 40.0) * step(0.0, c));
    b1 = vec4f(e * max(-c, 0.0), 0.0);
  }
  let age = select(1.0, min(seen1.a + 1.0, 9.0), known);
  let k = 1.0 / age;
  textureStore(front1, px, mix(seen0, f1, k));
  textureStore(back1, px, vec4f(mix(seen1.rgb, b1.rgb, k), age));
}

//#smooth
struct Step { a: vec4f };
@group(0) @binding(0) var<uniform> K: Step;   // 步长
@group(0) @binding(1) var surf: texture_2d<f32>;
@group(0) @binding(2) var frontIn: texture_2d<f32>;
@group(0) @binding(3) var backIn: texture_2d<f32>;
@group(0) @binding(4) var frontOut: texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var backOut: texture_storage_2d<rgba16float, write>;
/// 带孔的双边平滑：只和同一片表面上、亮度相近的邻居平均
@compute @workgroup_size(8, 8) fn smoothen(@builtin(global_invocation_id) g: vec3u) {
  let size = vec2i(textureDimensions(surf)); let px = vec2i(g.xy);
  if (any(px >= size)) { return; }
  let S = textureLoad(surf, px, 0); let f0 = textureLoad(frontIn, px, 0); let b0 = textureLoad(backIn, px, 0);
  if (S.x <= 0.0) { textureStore(frontOut, px, f0); textureStore(backOut, px, b0); return; }
  let n = openNormal(S.y); let l0 = log2(luma(f0.rgb + b0.rgb) + 0.02);
  // 头一遍不看亮度，先把零星的黑点抹掉；历史越短也越放宽
  let edge = select(1.0 / (2.4 + 7.0 / b0.a), 0.0, K.a.x < 1.5);
  var f = f0; var b = b0.rgb; var w = 1.0; let step = i32(K.a.x);
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    if (x == 0 && y == 0) { continue; }
    let q = px + vec2i(x, y) * step; if (any(q < vec2i(0)) || any(q >= size)) { continue; }
    let P = textureLoad(surf, q, 0); if (P.x <= 0.0) { continue; }
    let fq = textureLoad(frontIn, q, 0); let bq = textureLoad(backIn, q, 0);
    let gap = abs(P.x - S.x) / (0.0025 * f32(step) + 0.002);
    let k = exp(-gap * gap - edge * abs(log2(luma(fq.rgb + bq.rgb) + 0.02) - l0)) * pow(max(dot(openNormal(P.y), n), 0.0), 6.0) * select(0.75, 0.5, x != 0 && y != 0);
    f += fq * k; b += bq.rgb * k; w += k;
  } }
  textureStore(frontOut, px, f / w); textureStore(backOut, px, vec4f(b / w, b0.a));
}

//#draw
@group(1) @binding(0) var<uniform> N: Need;
@group(1) @binding(1) var<storage, read> flies: array<Fly>;
@group(1) @binding(2) var depthMS: texture_depth_multisampled_2d;
struct Dot { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f, @location(2) @interpolate(flat) s: vec4f };
/// 虫子本身：在景深之后画，自己算弥散圆，能量摊薄在圆里
@vertex fn dotVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> Dot {
  let f = flies[i]; var o: Dot; o.pos = vec4f(2.0, 2.0, 2.0, 1.0);
  let c = F.viewProj * vec4f(f.p, 1.0); let z = c.w;
  if (z < 0.04) { return o; }
  let unit = F.fwd.w * z;                                   // 一个像素多大
  let body = 0.0012 / unit;
  let coc = min(abs(N.lens.y * (z - N.lens.x) / z), N.lens.z);
  let R = sqrt(body * body + coc * coc + 0.8);
  let halo = 0.016 / unit + coc;
  let k = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0))[vi];
  o.q = k * halo; o.pos = vec4f(c.xy / z + k * halo * 2.0 / vec2f(F.right.w, F.up.w), 0.5, 1.0);
  o.c = f.c * f.glow; o.s = vec4f(R, body * body / (R * R), halo, z);
  return o;
}
@fragment fn dotFS(v: Dot) -> @location(0) vec4f {
  // 挡住没有：在弥散圆里看几个深度
  let top = vec2i(vec2f(F.right.w, F.up.w)) - 1; let mid = v.pos.xy - v.q;
  var open = 0.0;
  for (var i = 0; i < 6; i++) {
    let a = f32(i) * 2.4; let p = vec2i(mid + vec2f(cos(a), sin(a)) * sqrt(f32(i) / 6.0) * v.s.x);
    open += step(v.s.w - 0.0015, viewDepth(textureLoad(depthMS, clamp(p, vec2i(0), top), 0)));
  }
  open /= 6.0;
  let r = length(v.q);
  let disc = smoothstep(v.s.x + 0.7, v.s.x - 0.7, r) * v.s.y * (0.8 + 0.4 * smoothstep(0.4, 1.0, r / v.s.x));
  let x = r / v.s.z; let mist = pow(max(1.0 - x, 0.0), 2.0) / (0.06 + x) * N.lens.w;
  return vec4f(v.c * (disc * 900.0 * open + mist * mix(0.35, 1.0, open)), 0.0);
}
