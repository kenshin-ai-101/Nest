/// 梦境的天：近太阳处是奶油与蜜桃色，往外沉到季节自己的颜色；夜里有星和一道极光
fn dreamSky(d: vec3f) -> vec3f {
  let c = dot(d, W.sun.xyz);
  let h = sat(d.z);
  var col = mix(W.skyLow.rgb, W.skyTop.rgb, pow(h, 0.7));
  let a = acos(clamp(c, -1.0, 1.0));
  // 高空的薄云，被太阳照透
  let q = d / max(d.z + 0.15, 0.05);
  let t = W.sunV.w * TAU;
  let cl = fbm(vec3f(q.xy * 1.7 + vec2f(cos(t), sin(t)) * 0.06, 2.0), 4);
  col *= 0.80 + 0.45 * smoothstep(0.35, 0.8, cl);
  col += W.skyGlow.rgb * (exp(-a * 4.2) * 1.25 + exp(-a * a * 90.0) * 3.0);
  col += W.skyGlow.rgb * smoothstep(0.035, 0.028, a) * 22.0 * W.skyGlow.w;
  if (W.skyTop.w > 0.01) {
    let g = q.xy * 34.0;
    let i = floor(g);
    let r = rand4(u32(i32(i.x) + 5000) * 7919u + u32(i32(i.y) + 5000) * 104729u);
    let s = length(fract(g) - 0.5 - (r.xy - 0.5) * 0.7);
    let tw = 0.7 + 0.3 * sin(t * floor(2.0 + r.w * 9.0) + r.z * TAU);
    col += vec3f(0.8, 0.9, 1.1) * smoothstep(0.085, 0.0, s) * step(0.78, r.z) * r.w * 3.5 * tw * W.skyTop.w;
    let band = q.y * 0.9 + 0.5 * fbm(vec3f(q.x * 1.2, sin(t) * 0.15, 4.0), 3) - 1.0;
    let ray = 0.55 + 0.45 * vnoise(vec3f(q.x * 9.0 + sin(t) * 0.4, 1.0, 3.0));
    col += mix(vec3f(0.10, 0.55, 0.42), vec3f(0.42, 0.20, 0.75), sat(band * 1.3 + 0.4)) * exp(-band * band * 5.0) * ray * 0.55 * W.skyLow.w;
  }
  return col;
}
@fragment fn skyFS(v: Screen) -> @location(0) vec4f { return vec4f(dreamSky(normalize(viewRay(v.uv))), 1.0); }
