// 太阳图的读取。第一张只存“沿这条光线最先遇到的叶子有多深”，第二张存从它往后四段距离以内累计遮了多少层。
@group(0) @binding(2) var sunFront: texture_depth_2d;
@group(0) @binding(3) var sunLayers: texture_2d<f32>;
const REACH = vec4f(0.35, 1.2, 3.2, 9.0);   // 米

fn layersBehind(uv: vec2f, z: f32) -> f32 {
  let size = vec2f(textureDimensions(sunFront));
  let at = clamp(vec2i(uv * size), vec2i(0), vec2i(size) - 1);
  let d = (z - textureLoad(sunFront, at, 0)) * W.mapB.x;
  if (d <= 0.02) { return 0.0; }
  let c = textureLoad(sunLayers, at, 0);
  if (d < REACH.x) { return c.x * d / REACH.x; }
  if (d < REACH.y) { return mix(c.x, c.y, (d - REACH.x) / (REACH.y - REACH.x)); }
  if (d < REACH.z) { return mix(c.y, c.z, (d - REACH.y) / (REACH.z - REACH.y)); }
  return mix(c.z, c.w, sat((d - REACH.z) / (REACH.w - REACH.z)));
}
/// 一处能分到多少阳光（四点柔化）
fn sunlight(p: vec3f, turn0: f32) -> f32 {
  let s = toSun(p - swayAt(p.y, 17.0, 0.0) * 0.7);
  if (s.z <= 0.0) { return 1.0; }
  var sum = 0.0;
  for (var i = 0; i < 4; i++) {
    let a = turn0 * TAU + f32(i) * 1.5708;
    let r = select(0.030, 0.012, (i & 1) == 0);
    sum += exp(-0.85 * layersBehind(s.xy + vec2f(cos(a) / (2.0 * W.mapA.x), sin(a) / (2.0 * W.mapA.z)) * r, s.z));
  }
  return sum * 0.25;
}
