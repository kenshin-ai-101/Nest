/// 林隙里的天：近日处奶油色，往外沉下去；贴近地平的方向是一层层远林
@fragment fn skyFS(v: Screen) -> @location(0) vec4f {
  let d = normalize(viewRay(v.uv));
  let a = acos(clamp(dot(d, W.sun.xyz), -1.0, 1.0));
  let t = W.sunV.w * TAU;
  let q = d.xy / max(d.z + 0.2, 0.05);
  let thin = fbm(vec3f(q * 1.3 + vec2f(cos(t), sin(t)) * 0.05, 7.0), 4);
  var c = W.skyTop.rgb * (0.82 + 0.4 * smoothstep(0.3, 0.8, thin));
  c += W.skyGlow.rgb * W.skyLow.w * (0.9 * exp(-a * 3.6) + 2.2 * exp(-a * a * 80.0));
  c += W.skyGlow.rgb * smoothstep(0.030, 0.024, a) * 24.0 * W.skyTop.w;
  let az = atan2(d.x, d.y);
  var wood = 0.0;
  for (var i = 0; i < 3; i++) {
    let k = f32(i);
    let edge = 0.62 - 0.13 * k + 0.16 * fbm(vec3f(az * (5.0 + 4.0 * k) + k * 9.0, d.z * 5.0, k), 4);
    wood = max(wood, smoothstep(edge + 0.10, edge - 0.10, d.z) * (0.55 + 0.22 * k));
  }
  return vec4f(mix(c, W.skyLow.rgb, sat(wood * W.skyGlow.w)), 1.0);
}
