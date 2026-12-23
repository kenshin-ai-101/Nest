// 鸟巢各页共用的环境：太阳、天光、雾、两张太阳图。页面自己的参数放在 E.page 里。
struct Env {
  sun: vec4f,       // 指向太阳；w = 循环相位 0..1
  sunCol: vec4f,    // w = 叶片透光
  ambUp: vec4f, ambLow: vec4f, ambSun: vec4f,   // w: 光斑强度 / 风 / 白昼 0..1
  leafMap: vec4f,   // 中心, 半径
  mapU: vec4f, mapV: vec4f,   // 光空间横纵轴；w = 深度半宽（叶图 / 巢图）
  nestMap: vec4f,   // 中心, 半径
  haze: vec4f,      // 雾色, 浓度
  leafA: vec4f, leafB: vec4f, bloomA: vec4f, bloomB: vec4f,  // w: 夜星 / 花的大小 / 巢天光 / 巢光泽
  page: array<vec4f, 16>,
};
@group(0) @binding(1) var<uniform> E: Env;

fn mapAt(p: vec3f, c: vec4f, half: f32) -> vec3f {
  let q = p - c.xyz;
  return vec3f(dot(q, E.mapU.xyz) / c.w, dot(q, E.mapV.xyz) / c.w, 0.5 - dot(q, E.sun.xyz) / (2.0 * half));
}
/// 远处的天：玫瑰金的雾、虚成一团的花树、绕太阳的放射光
fn farWood(d: vec3f) -> vec3f {
  let c = dot(d, E.sun.xyz);
  let a = acos(clamp(c, -1.0, 1.0));
  let day = E.ambSun.w;
  let flat0 = normalize(vec3f(d.xy, 0.0001));
  let az = atan2(d.x, d.y);
  let rise = d.z;
  var haze = mix(E.haze.rgb * 0.8, E.haze.rgb, smoothstep(-0.35, 0.1, rise));
  haze = mix(haze, E.ambUp.rgb * 1.6, smoothstep(0.35, 1.1, rise) * 0.8);
  haze += E.sunCol.rgb * (0.115 * exp(-a * 2.3) + 0.35 * exp(-a * a * 22.0));
  // 放射状的光与影：绕太阳的方位角上的噪声
  let s1 = normalize(cross(E.sun.xyz, vec3f(0.0, 0.0, 1.0))); let s2 = cross(s1, E.sun.xyz);
  let around = atan2(dot(d, s2), dot(d, s1));
  let ray = vnoise(vec3f(cos(around) * 5.0, sin(around) * 5.0, 3.0)) * 0.6 + vnoise(vec3f(cos(around) * 13.0, sin(around) * 13.0, 9.0)) * 0.4;
  haze *= mix(1.0, 0.55 + 0.9 * ray, exp(-a * 0.9) * 0.8);
  // 虚化的树影：两层，近的深一些
  for (var i = 0; i < 2; i++) {
    let k = f32(i);
    let q = vec3f(az * (3.2 + 2.6 * k) + k * 17.0, rise * (3.4 + 2.4 * k), 1.5 + k * 4.0);
    let crown = fbm(q, 4) + 0.16 - 0.42 * abs(rise - 0.10 + 0.12 * k) - 0.10 * smoothstep(0.55, 0.0, a);
    let m = smoothstep(0.44, 0.66, crown);
    let bl = vnoise(q * vec3f(3.1, 3.1, 1.0) + 21.0);
    let leaf = mix(E.leafA.rgb, mix(E.leafB.rgb, E.bloomA.rgb, 0.6), smoothstep(0.35, 0.8, bl));
    let glow = E.sunCol.rgb * leaf * (0.05 + 0.22 * exp(-a * 1.8)) + E.haze.rgb * 0.24;
    haze = mix(haze, glow, m * (0.50 + 0.2 * k));
  }
  // 地平线以下：灌木深处
  haze = mix(haze, E.haze.rgb * 0.10 + E.leafA.rgb * E.ambUp.rgb * 0.4, smoothstep(-0.34, -0.75, rise));
  return haze * mix(0.12, 1.0, day);
}
/// 雾里的光斑：远处树冠在这里漏下来的一片片太阳
fn dapple(p: vec3f) -> f32 {
  let q = vec2f(dot(p, E.mapU.xyz), dot(p, E.mapV.xyz));
  let n = fbm(vec3f(q * 3.1 + 4.0, 0.5), 3);
  return mix(1.0, smoothstep(0.36, 0.58, n) * 1.15, E.ambUp.w);
}
fn ambient(n: vec3f) -> vec3f {
  let s = normalize(vec3f(E.sun.xy, 0.25));
  let k = dot(n, s) * 0.5 + 0.5;
  return mix(E.ambLow.rgb, E.ambUp.rgb, n.z * 0.5 + 0.5) + E.ambSun.rgb * k * k;
}
/// 距离雾：巢这里是清的，往后渐渐化进去
fn misted(c: vec3f, p: vec3f, eye: vec3f) -> vec3f {
  let v = p - eye; let l = length(v);
  let g = max(l - 0.8, 0.0);
  let t = exp(-(g + g * g * 0.8) * E.haze.w);
  let d = v / l;
  let near = E.sunCol.rgb * 0.13 * exp(-acos(clamp(dot(d, E.sun.xyz), -1.0, 1.0)) * 1.7) + E.haze.rgb * 0.95;
  return mix(near * mix(0.12, 1.0, E.ambSun.w), c, t);
}
