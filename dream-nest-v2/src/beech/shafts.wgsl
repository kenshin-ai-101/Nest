@group(0) @binding(2) var vol: texture_3d<f32>;
@group(0) @binding(3) var smp: sampler;
@group(0) @binding(4) var depthMS: texture_depth_multisampled_2d;
@group(0) @binding(5) var shafts: texture_2d<f32>;

/// 沿林子周期重复的三维雾团，绕一个小圆漂一圈，循环因此闭合
fn mist(p: vec3f) -> f32 {
  let t = W.sunV.w * TAU;
  let a = p.y / W.sun.w * TAU;
  let q = (vec3f(cos(a) * 2.86, sin(a) * 2.86, p.x) + vec3f(0.0, 0.0, p.z * 0.75)) / W.fog.z + vec3f(0.35 * cos(t), 0.35 * sin(t), -0.3 * cos(t));
  return vnoise(q * 1.15) * 0.65 + vnoise(q * 2.7 + 5.0) * 0.35;
}
@fragment fn march(v: Screen) -> @location(0) vec4f {
  let px = vec2i(v.pos.xy) * 2;
  let ray = viewRay(v.uv);
  let k = length(ray);
  let dir = ray / k;
  let seen = viewDepth(textureLoad(depthMS, min(px, vec2i(textureDimensions(depthMS)) - 1), 0)) * k;
  // 只走雾里的一段：眼前几米是清的，树冠以上没有雾
  let top = select(70.0, min(70.0, (30.0 - F.eye.z) / max(dir.z, 1e-3)), dir.z > 0.0);
  let t0 = W.fog.y;
  let t1 = min(seen, top);
  if (t1 <= t0) { return vec4f(0.0, 0.0, 0.0, 1.0); }
  const N = 34;
  let c = dot(dir, W.sun.xyz);
  let phase = phaseHG(c, W.air.w) * 0.82 + phaseHG(c, 0.15) * 0.18;
  let j = dither(v.pos.xy, 0.0);
  var light = vec3f(0.0); var T = 1.0;
  for (var i = 0; i < N; i++) {
    // 近处步子密一些
    let a = (f32(i) + j) / f32(N);
    let t = t0 + (t1 - t0) * a * (0.45 + 0.55 * a);
    let h = (t1 - t0) / f32(N) * (0.45 + 1.10 * a);
    let p = F.eye.xyz + dir * t;
    let s = toSun(p - swayAt(p.y, 17.0, 0.0) * W.ambUp.w);
    let L = textureSampleLevel(vol, smp, vec3f(s.xy, s.z), 0.0);
    let m = mix(1.0, mist(p) * 1.9, W.ambLow.w);
    let sigma = W.shaft.w * m * exp(-max(p.z - 2.0, 0.0) / W.fog.x) * smoothstep(t0, t0 + 4.0, t);
    light += T * sigma * h * (W.shaft.rgb * L.r * phase * 4.0 * PI + W.air.rgb * L.g);
    T *= exp(-sigma * h * 0.55);
  }
  return vec4f(light, T);
}
/// 放大回全分辨率：只采纳深度相近的格子，树干边上才不会有光晕
@fragment fn lay(v: Screen) -> @location(0) vec4f {
  let here = viewDepth(textureLoad(depthMS, vec2i(v.pos.xy), 0));
  let size = vec2i(textureDimensions(shafts));
  let full = vec2i(textureDimensions(depthMS));
  let base = vec2i(floor(v.pos.xy * 0.5 - 0.5));
  let f = fract(v.pos.xy * 0.5 - 0.5);
  var sum = vec4f(0.0); var w = 0.0;
  for (var y = -1; y <= 2; y++) {
    for (var x = -1; x <= 2; x++) {
      let q = clamp(base + vec2i(x, y), vec2i(0), size - 1);
      let z = viewDepth(textureLoad(depthMS, min(q * 2, full - 1), 0));
      let g = vec2f(f32(x), f32(y)) - f;
      let k = exp(-dot(g, g) * 0.55) * (exp(-abs(log(z / here)) * 14.0) + 1e-4);
      sum += textureLoad(shafts, q, 0) * k; w += k;
    }
  }
  return sum / w;
}
