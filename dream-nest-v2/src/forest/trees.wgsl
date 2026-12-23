// 树皮与花叶卡片。同一份顶点代码画三遍：画面、太阳图的“最先一层”、太阳图的“累计层数”。
struct Inst { pos: vec3f, yaw: f32, scale: f32, phase: f32, kind: f32, dist: f32 };
struct BarkV { pos: vec3f, r: f32, nor: u32, around: f32, along: f32, level: f32 };
struct Card { pos: vec3f, size: f32, axis: u32, nor: u32, rnd: u32, kind: f32 };
@group(1) @binding(0) var<storage, read> insts: array<Inst>;
@group(1) @binding(1) var<storage, read> barkV: array<BarkV>;
@group(1) @binding(2) var<storage, read> cardV: array<Card>;
@group(1) @binding(3) var atlas: texture_2d_array<f32>;
@group(1) @binding(4) var smp: sampler;
@group(1) @binding(5) var shy: texture_2d<f32>;
@group(1) @binding(6) var smpRepeat: sampler;
override SUNVIEW: bool = false;

fn yawed(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
fn project(p: vec3f) -> vec4f {
  if (SUNVIEW) {
    // 这里不折 y：各个副本各画各的
    return vec4f(p.x / W.mapA.x, (dot(p, W.sunV.xyz) - W.mapA.y) / W.mapA.z, (dot(p, -W.sun.xyz) - W.mapA.w) / W.mapB.x, 1.0);
  }
  return F.viewProj * vec4f(p, 1.0);
}

// ---------------- 树皮
struct BarkO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec3f };
@vertex fn barkVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> BarkO {
  let I = insts[ii]; let v = barkV[vi];
  let n = yawed(unpackDir(v.nor), I.yaw);
  // 细枝到远处慢慢收成一条线，下一级细节里就不再画它
  var thin = 1.0;
  if (v.level > 2.5) { thin = smoothstep(17.0, 12.0, I.dist); } else if (v.level > 1.5) { thin = smoothstep(36.0, 27.0, I.dist); }
  let c = yawed(v.pos, I.yaw) * I.scale - n * v.r * I.scale * (1.0 - select(thin, 1.0, SUNVIEW));
  let p = c + I.pos + swayAt(I.pos.y, c.z, I.phase);
  var o: BarkO;
  o.pos = project(p); o.p = p; o.n = n; o.uv = vec3f(v.around, v.along, v.r);
  return o;
}
@fragment fn barkFS(v: BarkO) -> @location(0) vec4f {
  var n = normalize(v.n);
  // 丝绸般竖向起伏的皮，带一点珠光
  let sides = max(round(v.uv.z * 40.0), 3.0);
  let q = vec3f(cos(v.uv.x * TAU) * sides * 0.5, sin(v.uv.x * TAU) * sides * 0.5, v.uv.y * 1.3);
  let f = fbm(q * vec3f(2.0, 2.0, 0.7), 3);
  let ring = smoothstep(0.62, 0.75, vnoise(vec3f(q.xy * 0.7, v.uv.y * 7.0)));
  let albedo = W.bark.rgb * (0.45 + 0.95 * f) * (1.0 - 0.35 * ring);
  n = normalize(n + (vec3f(vnoise(q * 3.0), vnoise(q * 3.0 + 7.0), vnoise(q * 3.0 + 13.0)) - 0.5) * 0.5);
  let e = normalize(F.eye.xyz - v.p);
  let s = sunlight(v.p + n * 0.05, dither(v.pos.xy, 0.0));
  let up = n.z * 0.5 + 0.5;
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, up) * mix(0.55, 1.0, sat(v.p.z / 16.0));
  let rim = pow(1.0 - sat(dot(n, e)), 4.0);
  let toSunCos = sat(dot(-e, W.sun.xyz));
  let c = albedo * (amb + W.sunCol.rgb * s * max(dot(n, W.sun.xyz), 0.0)) + W.sunCol.rgb * s * rim * 0.05 * (0.3 + toSunCos * 3.0) + amb * rim * 0.12;
  return vec4f(c, 1.0);
}
@fragment fn barkLayers(v: BarkO) -> @location(0) vec4f { return countLayers(v.pos, 7.0); }

// ---------------- 花叶
struct CardO {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) mat: vec4f,  // 层, 深, 随机, 季
  @location(4) @interpolate(flat) hue: vec2f,
};
@vertex fn cardVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> CardO {
  let I = insts[ii]; let id = vi / 6u; let c = cardV[id];
  var quad = array<vec2f, 6>(vec2f(-0.5, 0.0), vec2f(0.5, 0.0), vec2f(-0.5, 1.0), vec2f(-0.5, 1.0), vec2f(0.5, 0.0), vec2f(0.5, 1.0));
  let q = quad[vi % 6u];
  let r = unpack4x8unorm(c.rnd);
  let trail = c.kind > 0.5;
  let hub = yawed(c.pos, I.yaw) * I.scale;
  let w0 = hub + I.pos;
  let tree = fract(I.phase * 0.61803);

  // 季节：每张卡有自己的转折时刻，先缩到没有，再以新的样子长出来
  let order = 0.5 * r.x + 0.35 * tree + 0.15 * (1.0 - sat(w0.z / 24.0));
  let k = sat((W.mapB.w * 1.35 - order) / 0.35);
  let mood = i32(select(W.mapB.y, W.mapB.z, k > 0.5));
  let slot = mood * 4 + select(0, 2, trail);
  var size = c.size * I.scale * smoothstep(0.0, 1.0, abs(k * 2.0 - 1.0));
  size *= step(r.y, W.pal[slot + 1].w);

  // 树冠羞避：大树在彼此的边界和林道上空让出一条参差的光路
  let gap = textureSampleLevel(shy, smpRepeat, vec2f(w0.x / 64.0 + 0.5, w0.y / W.sun.w), 0.0);
  let ragged = 0.55 + 0.9 * r.z;
  if (I.kind < 0.5) { size *= smoothstep(0.35, 0.8, gap.r * 4.0 / ragged); }
  size *= smoothstep(0.6, 1.2, gap.g * 8.0 / ragged);
  // 飞鸟的航道
  size *= smoothstep(2.7, 3.6, length((vec2f(w0.x, w0.z) - vec2f(0.0, W.bird.z)) * vec2f(0.8, 1.0)) + r.z * 0.5);

  // 远处变稀，留下的变大
  if (SUNVIEW) { size *= 1.3; } else {
    let keep = mix(1.0, 0.30, smoothstep(13.0, 36.0, I.dist));
    let rank = f32(id) / f32(arrayLength(&cardV));
    size *= smoothstep(keep + 0.005, keep - 0.07, rank) / sqrt(mix(keep, 1.0, 0.25));
    size *= smoothstep(1.0, 0.82, I.dist / 64.0 + 0.16 * r.x);
  }
  // 风：绕挂点轻轻摆，一圈循环里摆整数次
  let t = W.sunV.w * TAU;
  let n0 = yawed(unpackDir(c.nor), I.yaw);
  var axis = yawed(unpackDir(c.axis), I.yaw);
  let beats = floor(3.0 + r.w * 0.0 + r.z * 7.0);
  let rock = sin(t * beats + r.x * TAU) * mix(0.16, 0.10, f32(trail)) * W.bark.w;
  axis = normalize(axis + cross(n0, axis) * rock + n0 * rock * 0.8 * sin(t * 2.0 + r.y * TAU));
  let side = normalize(cross(axis, n0));
  let nor = cross(side, axis);
  let aspect = select(1.0, 0.62, trail);
  // 小枝向叶尖微微下弯
  let droop = nor * -0.12 * q.y * q.y * f32(!trail);
  let p = w0 + swayAt(I.pos.y, w0.z, I.phase) + (side * q.x * aspect + axis * q.y + droop) * size;
  var o: CardO;
  o.pos = project(p);
  if (size < 0.004) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.p = p; o.n = nor; o.uv = vec2f(q.x + 0.5, q.y);
  o.mat = vec4f(W.pal[slot].w, r.w, r.y, f32(slot));
  o.hue = vec2f(r.z, tree);
  return o;
}
struct CardF { @location(0) c: vec4f };
@fragment fn cardFS(v: CardO, @builtin(front_facing) front: bool) -> CardF {
  let t = textureSample(atlas, smp, v.uv, i32(v.mat.x));
  let a = sat((t.a - 0.45) / max(fwidth(t.a), 0.02) + 0.5);
  if (a < 0.02) { discard; }
  let slot = i32(v.mat.w);
  let hue = sat(t.b * 0.6 + v.hue.x * 0.35 + v.hue.y * 0.25 - 0.1);
  let petal = mix(W.pal[slot].rgb, W.pal[slot + 1].rgb, hue);
  let albedo = mix(W.bark.rgb * 0.8, petal, t.g) * t.r * 1.25;
  let e = normalize(F.eye.xyz - v.p);
  var n = normalize(v.n);
  if (dot(n, e) < 0.0) { n = -n; }
  let S = W.sun.xyz;
  let s = sunlight(v.p, dither(v.pos.xy, 0.0));
  let nl = dot(n, S);
  let open = mix(1.0, 0.28, v.mat.y * 1.1) * mix(0.55, 1.0, sat(v.p.z / 15.0));
  let amb = mix(W.ambLow.rgb, W.ambUp.rgb, n.z * 0.35 + 0.5) * open;
  // 透光：光从背面穿过花瓣，颜色加深一层；迎着太阳看最亮
  let through = petal * (petal * 0.65 + 0.35) * t.r * 1.35 * t.g;
  let ahead = pow(sat(dot(-e, S)), 5.0);
  let lit = albedo * max(nl, 0.0) + through * W.sunCol.w * (max(-nl, 0.0) * 0.8 + 0.22 + 0.9 * ahead);
  return CardF(vec4f(albedo * amb + W.sunCol.rgb * s * lit, a));
}

// ---------------- 太阳图
@fragment fn cardFront(v: CardO) {
  if (textureSample(atlas, smp, v.uv, i32(v.mat.x)).a < 0.5) { discard; }
}
fn countLayers(pos: vec4f, weight: f32) -> vec4f {
  let d = (pos.z - textureLoad(sunFront, vec2i(pos.xy), 0)) * W.mapB.x;
  return weight * step(vec4f(d), vec4f(0.35, 1.2, 3.2, 9.0) - vec4f(0.0)) + vec4f(0.0, 0.0, 0.0, weight * step(9.0, d));
}
@fragment fn cardLayers(v: CardO) -> @location(0) vec4f {
  if (textureSample(atlas, smp, v.uv, i32(v.mat.x)).a < 0.5) { discard; }
  return countLayers(v.pos, 1.0);
}
