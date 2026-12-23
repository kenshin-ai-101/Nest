@group(0) @binding(2) var leafFront: texture_depth_2d;
@group(0) @binding(3) var leafLayers: texture_2d<f32>;
@group(0) @binding(4) var nestDepth: texture_depth_2d;
@group(0) @binding(5) var cmp: sampler_comparison;
const STEPS4 = vec4f(0.025, 0.09, 0.24, 0.6);

fn throughLeaves(p: vec3f, own: f32) -> vec3f {
  let m = mapAt(p, E.leafMap, E.mapU.w);
  if (any(abs(m.xy) > vec2f(0.995))) { return vec3f(1.0); }
  let size = vec2f(textureDimensions(leafFront));
  let at = vec2i(vec2f(m.x * 0.5 + 0.5, 0.5 - m.y * 0.5) * size);
  var n = 0.0;
  for (var i = 0; i < 4; i++) {
    let q = clamp(at + vec2i(i & 1, i >> 1), vec2i(0), vec2i(size) - 1);
    let d = (m.z - textureLoad(leafFront, q, 0)) * 2.0 * E.mapU.w - own;
    if (d <= 0.0) { continue; }
    let c = textureLoad(leafLayers, q, 0);
    if (d < STEPS4.x) { n += mix(0.0, c.x, d / STEPS4.x); }
    else if (d < STEPS4.y) { n += mix(c.x, c.y, (d - STEPS4.x) / (STEPS4.y - STEPS4.x)); }
    else if (d < STEPS4.z) { n += mix(c.y, c.z, (d - STEPS4.y) / (STEPS4.z - STEPS4.y)); }
    else { n += mix(c.z, c.w, sat((d - STEPS4.z) / (STEPS4.w - STEPS4.z))); }
  }
  n *= 0.25;
  return exp(-n * mix(vec3f(1.5), vec3f(2.4) * (1.05 - E.leafB.rgb), 0.45));   // 光穿过叶子会染上叶色
}
fn pastNest(p: vec3f, bias: f32) -> f32 {
  let m = mapAt(p, E.nestMap, E.mapV.w);
  if (any(abs(m.xy) > vec2f(0.99))) { return 1.0; }
  let uv = vec2f(m.x * 0.5 + 0.5, 0.5 - m.y * 0.5);
  let px = 1.0 / vec2f(textureDimensions(nestDepth));
  let z = m.z - bias / (2.0 * E.mapV.w);
  var s = 0.0;
  for (var i = 0; i < 5; i++) {
    let a = f32(i) * 2.4; let r = sqrt(f32(i)) * 1.3;
    s += textureSampleCompareLevel(nestDepth, cmp, uv + vec2f(cos(a), sin(a)) * r * px, z);
  }
  return s * 0.2;
}
fn sunAt(p: vec3f, own: f32, bias: f32) -> vec3f { return throughLeaves(p, own) * pastNest(p, bias) * dapple(p); }
