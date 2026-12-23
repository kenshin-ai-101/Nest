// 水青冈的树皮与叶。画面、太阳图（最先一层、累计层数）共用顶点代码。
struct Inst { pos: vec3f, yaw: f32, scale: f32, phase: f32, kind: f32, dist: f32 };
struct BarkV { pos: vec3f, r: f32, nor: u32, around: f32, along: f32, level: f32 };
struct Card { pos: vec3f, size: f32, axis: u32, nor: u32, rnd: u32, high: f32 };
@group(1) @binding(0) var<storage, read> insts: array<Inst>;
@group(1) @binding(1) var<storage, read> barkV: array<BarkV>;
@group(1) @binding(2) var<storage, read> cardV: array<Card>;
@group(1) @binding(3) var atlas: texture_2d_array<f32>;
@group(1) @binding(4) var smp: sampler;
@group(1) @binding(5) var shy: texture_2d<f32>;
@group(1) @binding(6) var smpRepeat: sampler;
@group(1) @binding(7) var vol: texture_3d<f32>;
override SUNVIEW: bool = false;

fn yawed(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
fn project(p: vec3f) -> vec4f {
  if (SUNVIEW) {
    let q = p.xy - W.sun.xy / W.sun.z * p.z;       // 不折 y：各个副本各画各的
    return vec4f(q.x / W.mapA.x, 1.0 - 2.0 * q.y / W.sun.w, 1.0 - p.z / W.mapA.w, 1.0);
  }
  return F.viewProj * vec4f(p, 1.0);
}

// ---------------- 树皮：灰、光滑；横生的皮孔，零星的地衣，枝痕像一只只眼睛，背阴的脚下有苔
struct BarkO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec3f, @location(3) @interpolate(flat) id: f32 };
@vertex fn barkVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> BarkO {
  let I = insts[ii]; let v = barkV[vi];
  let n = yawed(unpackDir(v.nor), I.yaw);
  var full = 1.0;
  if (v.level > 2.5) { full = smoothstep(20.0, 14.0, I.dist); } else if (v.level > 1.5) { full = smoothstep(40.0, 30.0, I.dist); }
  if (SUNVIEW) { full = 1.0; }
  let c = (yawed(v.pos, I.yaw) - n * v.r * (1.0 - full)) * I.scale;
  let p = c + I.pos + swayAt(I.pos.y, c.z, I.phase);
  var o: BarkO;
  o.pos = project(p); o.p = p; o.n = n; o.uv = vec3f(v.around, v.along, v.r); o.id = I.phase * 7.0 + I.yaw;
  return o;
}
@fragment fn barkFS(v: BarkO) -> @location(0) vec4f {
  var n = normalize(v.n); let e = normalize(F.eye.xyz - v.p);
  // 绕着枝干取噪声，接缝处自然相接
  let round0 = max(v.uv.z, 0.03);
  let q = vec3f(cos(v.uv.x * TAU) * round0, sin(v.uv.x * TAU) * round0, v.uv.y) + v.id;
  let broad = fbm(q * vec3f(5.0, 5.0, 1.1), 3);
  let fine = fbm(q * vec3f(26.0, 26.0, 9.0), 3);
  let pore = smoothstep(0.66, 0.80, vnoise(q * vec3f(17.0, 17.0, 95.0)));
  let lichen = smoothstep(0.60, 0.68, fbm(q * vec3f(8.0, 8.0, 4.0) + 31.0, 4));
  // 枝痕：每隔一段在某个方位上，两道下垂的弯眉夹一个疤
  let row = floor(v.uv.y / 1.7); let r = rand4(u32(i32(row) + 400) * 131u + u32(v.id * 97.0));
  let d = vec2f((fract(v.uv.x - r.x + 0.5) - 0.5) * TAU * round0, v.uv.y - (row + 0.3 + 0.4 * r.y) * 1.7) / (round0 * 0.55);
  let knot = smoothstep(0.34, 0.24, length(d * vec2f(1.0, 1.35)));
  let brow = smoothstep(0.13, 0.03, abs(d.y - 0.62 + 0.62 * d.x * d.x)) * smoothstep(1.35, 0.7, abs(d.x));
  let eye = max(knot, brow * 0.7) * step(0.10, v.uv.z) * step(0.35, r.z);
  var a = W.bark.rgb * (0.62 + 0.52 * broad + 0.34 * (fine - 0.5)) * (1.0 - 0.42 * pore) * (1.0 - 0.6 * eye);
  a = mix(a, vec3f(0.34, 0.38, 0.30) * (0.55 + 0.7 * fine), lichen * 0.5);
  let moss = smoothstep(0.50, 0.72, fbm(q * 6.0 + 9.0, 3) + 0.35 * exp(-v.p.z * 0.7) + 0.10 * n.x - 0.05);
  a = mix(a, vec3f(0.045, 0.085, 0.018) * (0.6 + fine), moss * smoothstep(7.0, 0.5, v.p.z) * (1.0 - W.season.y * 0.5));
  // 积雪：朝上的一面
  let snow = smoothstep(0.35, 0.62, n.z + 0.35 * (fine - 0.5) + 0.12 * n.x) * W.more.y;
  a = mix(a, vec3f(0.80, 0.86, 0.95), snow);
  n = normalize(n + (vec3f(vnoise(q * 40.0), vnoise(q * 40.0 + 7.0), vnoise(q * 40.0 + 13.0)) - 0.5) * 0.22);
  let S = W.sun.xyz;
  let open = textureSampleLevel(vol, smpRepeat, toSun(v.p + n * 0.25), 0.0).g;
  let nl = dot(n, S);
  var s = 0.0; if (nl > 0.0) { s = sunlight(v.p + n * 0.05, dither(v.pos.xy, 0.0)); }
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, n.z * 0.5 + 0.5) * (0.22 + 0.95 * open);
  let rim = pow(1.0 - sat(dot(n, e)), 4.0);
  let h = normalize(e + S);
  let c = a * (amb + W.sunCol.rgb * s * max(nl, 0.0)) + W.sunCol.rgb * s * pow(sat(dot(n, h)), 24.0) * 0.03 + amb * rim * 0.16;
  return vec4f(c, 1.0);
}
@fragment fn barkLayers(v: BarkO) -> @location(0) vec4f { return countLayers(v.pos, 7.0); }

// ---------------- 叶
struct CardO {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) mat: vec4f,  // 图集层, 深, 随机, 树
  @location(4) @interpolate(flat) turn: vec4f, // 黄, 铜, 枯, 嫩
};
@vertex fn cardVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> CardO {
  let I = insts[ii]; let id = vi / 6u; let c = cardV[id];
  var quad = array<vec2f, 6>(vec2f(-0.5, 0.0), vec2f(0.5, 0.0), vec2f(-0.5, 1.0), vec2f(-0.5, 1.0), vec2f(0.5, 0.0), vec2f(0.5, 1.0));
  let q = quad[vi % 6u];
  let r = unpack4x8unorm(c.rnd);
  let hub = yawed(c.pos, I.yaw) * I.scale; let w0 = hub + I.pos;
  let tree = fract(I.phase * 0.61803);          // 这棵树早还是晚
  let bough = vnoise(c.pos * 0.55 + I.phase);   // 同一枝上的叶子一起变
  var size = c.size * I.scale;
  var layer = 0.0;

  // 秋：早的树先黄，树顶和外围先黄；到了深秋仍有几棵半绿
  let when = 0.52 * tree + 0.34 * bough + 0.14 * (1.0 - c.high) + 0.10 * r.w * 0.8 + 0.06 * r.z;
  let yellow = smoothstep(when, when + 0.34, W.season.x * 0.74);
  let copper = smoothstep(0.86, 1.45, yellow * (1.12 - 0.85 * tree) + 0.24 * (r.z - 0.5) + 0.35 * (bough - 0.5));
  // 冬：一片片落。小树和中层低处的枯叶留在枝上，直到新叶顶掉它们（水青冈的习性）
  let clings = r.y < W.leaf.y * select(select(0.012, 0.30 * smoothstep(0.6, 0.15, c.high), I.kind > 0.5), 0.45 * smoothstep(0.35, 0.6, tree), I.kind > 1.5);
  let drop = 0.05 + 0.34 * r.x + 0.28 * tree + 0.22 * bough + 0.10 * (1.0 - c.high);
  var here = 1.0 - smoothstep(drop, drop + 0.05, W.season.y * 1.06);
  var dry = smoothstep(drop - 0.1, drop + 0.05, W.season.y * 1.06);
  if (clings) { here = 1.0; } else { dry *= 0.5; }
  // 春：从低处往上返青
  let bud = 0.05 + 0.30 * tree + 0.30 * c.high + 0.22 * r.x;
  let green = smoothstep(bud, bud + 0.13, W.season.z);
  let fresh = max(W.season.w, 0.0);
  var turn = vec4f(yellow, copper, dry, fresh);
  if (W.season.z > 0.0 && green > 0.0) { turn = vec4f(0.0, 0.0, 0.0, fresh); here = green; }
  size *= mix(1.0, 0.80, fresh);
  if (here < 0.5 && r.y > 0.79 && W.season.y > 0.0) { layer = 1.0; size *= 1.15 * smoothstep(0.5, 0.25, here); } else { size *= here; }
  size *= step(r.x * 0.5 + r.z * 0.5, W.leaf.x);

  // 树冠避让
  let gap = textureSampleLevel(shy, smpRepeat, vec2f(w0.x / 64.0 + 0.5, w0.y / W.sun.w), 0.0);
  let ragged = 0.6 + 0.8 * r.z;
  if (I.kind < 0.5) { size *= smoothstep(-0.12, 0.12, gap.r * 4.0 - W.more.x * ragged); }
  size *= smoothstep(0.4, 0.9, gap.g * 8.0 / (ragged * (0.35 + 1.7 * bough)) * select(1.0, 0.3, I.kind > 0.5));
  if (I.kind < 1.5) { size *= mix(1.0, smoothstep(-0.25, 0.25, (gap.b - 0.5) * 8.0 + 0.9 * (bough - 0.5) + 0.5 * (r.z - 0.5)), sat(W.more.x / 0.45) * smoothstep(6.0, 9.0, w0.z)); }
  // 飞鸟的航道
  size *= smoothstep(2.6, 3.4, length((vec2f(w0.x, w0.z) - vec2f(0.0, W.bird.z)) * vec2f(0.8, 1.0)) + r.z * 0.5);

  if (SUNVIEW) { size *= 1.25; } else {
    let keep = mix(1.0, 0.30, smoothstep(14.0, 38.0, I.dist));
    let place = f32(id) / f32(arrayLength(&cardV));
    size *= smoothstep(keep + 0.005, keep - 0.07, place) / sqrt(mix(keep, 1.0, 0.25));
    size *= smoothstep(1.0, 0.82, I.dist / 64.0 + 0.16 * r.x);
  }
  // 风：绕挂点翻动
  let t = W.sunV.w * TAU;
  let n0 = yawed(unpackDir(c.nor), I.yaw); var axis = yawed(unpackDir(c.axis), I.yaw);
  let gust = 0.55 + 0.45 * sin(t * 2.0 - w0.y / W.sun.w * TAU - w0.x * 0.15);
  let rock = sin(t * floor(9.0 + r.z * 14.0) + r.x * TAU) * W.leaf.z * gust;
  let side0 = normalize(cross(axis, n0));
  let nor1 = normalize(n0 + side0 * rock); axis = normalize(axis + n0 * rock * 0.45 * sin(t * 5.0 + r.y * TAU));
  let side = normalize(cross(axis, nor1)); let nor = cross(side, axis);
  // 叶枝两侧微垂，枝头下弯
  let bend = nor * (-0.10 * q.y * q.y - 0.16 * q.x * q.x) * f32(layer < 0.5);
  let p = w0 + swayAt(I.pos.y, w0.z, I.phase) + (side * q.x + axis * q.y + bend) * size;
  var o: CardO;
  o.pos = project(p); if (size < 0.004) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.p = p; o.n = nor; o.uv = vec2f(select(q.x, -q.x, r.w > 0.4) + 0.5, q.y);
  o.mat = vec4f(layer, r.w, r.z, tree); o.turn = turn;
  return o;
}
@fragment fn cardFS(v: CardO, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  let t = textureSample(atlas, smp, v.uv, i32(v.mat.x));
  let a = sat((t.a - 0.45) / max(fwidth(t.a), 0.02) + 0.5);
  if (a < 0.02) { discard; }
  // 颜色：绿叶 → 黄 → 铜 → 枯；同一枝上叶尖先变
  let hue = sat(t.b * 0.55 + v.mat.z * 0.35 + v.mat.w * 0.25 - 0.08);
  var c = mix(W.greenA.rgb, W.greenB.rgb, hue);
  c = mix(c, W.lime.rgb, v.turn.w * 0.85);
  c = mix(c, W.gold.rgb * (0.75 + 0.5 * t.b), smoothstep(0.15, 0.75, v.turn.x * 0.8 + 0.35 * (t.b - 0.4)) * step(0.001, v.turn.x));
  c = mix(c, W.copper.rgb, sat(v.turn.y * 0.9 + 0.3 * (t.b - 0.5)) * step(0.001, v.turn.y));
  c = mix(c, W.dry.rgb, v.turn.z * 0.9);
  let isLeaf = t.g * f32(v.mat.x < 0.5);
  let albedo = mix(vec3f(0.055, 0.036, 0.026) * 1.5, c, isLeaf) * t.r * 1.3;
  let e = normalize(F.eye.xyz - v.p); let S = W.sun.xyz;
  var n = normalize(v.n); if (dot(n, e) < 0.0) { n = -n; }
  let s = sunlight(v.p, dither(v.pos.xy, 0.0));
  let nl = dot(n, S);
  let open = mix(1.0, 0.36, sat(v.mat.y * 1.2)) * mix(0.55, 1.0, sat(v.p.z / 16.0));
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, n.z * 0.35 + 0.5) * open;
  // 透过来的光比反射的更黄更艳；迎着太阳最亮，侧着对光的叶缘会闪
  let glow = mix(c * vec3f(2.6, 2.3, 0.7), c * vec3f(1.5, 1.25, 0.8), max(v.turn.x, v.turn.z)) * t.r * isLeaf;
  let ahead = pow(sat(dot(-e, S)), 5.0);
  let edge = pow(1.0 - abs(nl), 6.0) * ahead * W.leaf.w;
  let h = normalize(e + S);
  var light = albedo * max(nl, 0.0) + glow * W.sunCol.w * (max(-nl, 0.0) * 0.85 + 0.15 + 0.75 * ahead + 1.6 * edge);
  light += vec3f(0.05) * pow(sat(dot(n, h)), 20.0) * isLeaf * (1.0 - v.turn.z);
  return vec4f(albedo * amb + W.sunCol.rgb * s * light, a);
}

// ---------------- 太阳图
@fragment fn cardFront(v: CardO) { if (textureSample(atlas, smp, v.uv, i32(v.mat.x)).a < 0.5) { discard; } }
fn countLayers(pos: vec4f, weight: f32) -> vec4f {
  let d = (pos.z - textureLoad(sunFront, vec2i(pos.xy), 0)) * W.mapB.x;
  return weight * vec4f(step(d, REACH.x), step(d, REACH.y), step(d, REACH.z), 1.0);
}
@fragment fn cardLayers(v: CardO) -> @location(0) vec4f {
  if (textureSample(atlas, smp, v.uv, i32(v.mat.x)).a < 0.5) { discard; }
  return countLayers(v.pos, select(1.0, 0.45, v.mat.x > 0.5));
}

// ---------------- 林地：平视或俯看时脚下的地。落叶、青苔、积雪随季节换；花纹沿林子每一周期首尾相接
struct SoilO { @builtin(position) pos: vec4f, @location(0) p: vec3f };
@vertex fn soilVS(@builtin(vertex_index) vi: u32) -> SoilO {
  let q = vec2f(f32((vi % 3u) & 1u), f32((vi % 3u) >> 1u));
  let c = select(q, 1.0 - q, vi > 2u) * 2.0 - 1.0;
  var o: SoilO;
  o.p = vec3f(F.eye.xy + c * 100.0, 0.0); o.pos = F.viewProj * vec4f(o.p, 1.0);
  return o;
}
@fragment fn soilFS(v: SoilO) -> @location(0) vec4f {
  let away = length(v.p - F.eye.xyz);
  let a = v.p.y / W.sun.w * TAU; let R = W.sun.w / TAU;
  let q = vec3f(cos(a) * R, sin(a) * R, v.p.x);
  let near = exp(-away * 0.09);
  let broad = fbm(q * 0.8, 4);
  let leafy = mix(0.5, vnoise(q * 14.0) * 0.6 + vnoise(q * 31.0 + 5.0) * 0.4, near);
  let fresh = smoothstep(0.46, 0.62, broad) * (1.0 - W.season.y) * (1.0 - 0.7 * W.season.x);
  var c = mix(W.dry.rgb * 0.42, W.copper.rgb * 0.75, W.season.x * (1.0 - 0.6 * W.season.y) * smoothstep(0.3, 0.6, leafy));
  c = mix(c, W.gold.rgb * 0.8, W.season.x * (1.0 - W.season.y) * smoothstep(0.55, 0.75, leafy));
  c = mix(c, mix(W.greenA.rgb, W.greenB.rgb, W.season.w), fresh * 0.85) * (0.35 + 1.3 * leafy);
  c = mix(c, vec3f(0.78, 0.84, 0.94) * (0.86 + 0.2 * broad), sat(W.more.y * 1.6 - 0.6 * leafy));
  let s = sunlight(v.p + vec3f(0.0, 0.0, 0.05), dither(v.pos.xy, 0.0));
  let open = textureSampleLevel(vol, smpRepeat, toSun(vec3f(v.p.xy, 0.3)), 0.0).g;
  // 林子之外没有树可投影，地面渐渐没进远林的颜色里
  let out = max(smoothstep(0.75, 1.0, abs(v.p.x) / W.mapA.x), smoothstep(22.0, 60.0, away));
  let lit = c * (W.ambUp.rgb * (0.3 + 0.8 * open) + W.sunCol.rgb * s * W.sun.z * (1.0 - out));
  return vec4f(mix(lit, W.skyLow.rgb, out), 1.0);
}
