// 光里的微粒：春天是金尘，暮色里是落瓣，寒夜是雪。位置是相位的函数，一圈循环后回到原处。
@group(1) @binding(0) var vol: texture_3d<f32>;
@group(1) @binding(1) var smp: sampler;
struct MO { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) petal: f32 };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> MO {
  let r = rand4(ii * 3u + 11u); let r2 = rand4(ii * 3u + 12u);
  let t = W.sunV.w; let L = W.sun.w;
  let kind = W.mote.w;
  let petal = smoothstep(0.0, 1.0, 1.0 - abs(kind - 1.0));
  let snow = sat(kind - 1.0);
  let H = 15.0;
  // 尘飘着，瓣与雪落着：下落的圈数取整，循环才接得上
  let falls = floor(1.0 + r2.x * 1.99);
  let fall = select(0.0, 1.0, kind > 0.02);
  var p = vec3f((r.x - 0.5) * 17.0, r.y * L, r.z * H);
  let w = TAU * t;
  p += vec3f(sin(w * floor(1.0 + r2.y * 3.0) + r2.z * TAU), sin(w * floor(1.0 + r2.z * 3.0) + r2.w * TAU), cos(w * floor(1.0 + r2.w * 2.0) + r2.y * TAU) * 0.6) * mix(0.22, 0.55, max(petal, snow));
  p.z -= falls * t * H * fall;
  p.z = p.z - floor(p.z / H) * H - 1.0 + F.eye.z * 0.0;
  let dy = p.y - F.eye.y + 1.0;
  p.y = F.eye.y - 1.0 + dy - floor(dy / L) * L;
  let v = p - F.eye.xyz;
  let dist = length(v);
  let away = dot(v, F.fwd.xyz);
  let dir = v / dist;
  let base = mix(mix(0.0032, 0.024, petal), 0.0075, snow) * (0.6 + 0.9 * r.w);
  let size = max(base, F.fwd.w * away * 0.9);
  let dim = base * base / (size * size);
  var quad = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));
  let q = quad[vi % 6u];
  let ex = normalize(F.right.xyz); let ey = normalize(F.up.xyz);
  let a = r2.x * TAU + w * floor(2.0 + r2.y * 6.0) * sign(r2.z - 0.5);
  let tilt = mix(1.0, 0.25 + 0.75 * abs(sin(w * floor(3.0 + r2.w * 6.0) + r2.x * TAU)), petal);
  let ox = ex * cos(a) + ey * sin(a); let oy = (ey * cos(a) - ex * sin(a)) * tilt;
  let s = toSun(p);
  let sun = textureSampleLevel(vol, smp, s, 0.0);
  let c = dot(dir, W.sun.xyz);
  let glint = pow(0.5 + 0.5 * sin(w * floor(4.0 + r2.y * 14.0) + r2.z * TAU), 3.0);
  let phase = phaseHG(c, 0.6) * 4.0 * PI;
  var col = W.mote.rgb * (sun.r * (0.25 + phase) + 0.05);
  col *= mix(0.4 + 1.6 * glint, 0.8, max(petal, snow));
  let near = smoothstep(0.8, 2.2, away) * smoothstep(17.0, 12.0, away);
  var o: MO;
  o.pos = F.viewProj * vec4f(p + (ox * q.x + oy * q.y) * size, 1.0);
  if (near <= 0.0) { o.pos = vec4f(2.0, 2.0, 2.0, 1.0); }
  o.uv = q; o.petal = petal;
  o.c = vec4f(col, dim * near);
  return o;
}
@fragment fn fs(v: MO) -> @location(0) vec4f {
  let l = length(v.uv);
  let dot0 = exp(-l * l * 3.5) * smoothstep(1.0, 0.7, l);
  // 花瓣：一头尖、一头带个小缺口的椭圆
  let q = v.uv; let w = 0.62 * sqrt(max(1.0 - q.y * q.y, 0.0)) * (0.75 + 0.25 * q.y);
  let notch = smoothstep(0.12, 0.0, abs(q.x)) * smoothstep(0.62, 0.95, q.y);
  let pet = smoothstep(0.08, -0.02, abs(q.x) - w) * (1.0 - notch);
  let a = mix(dot0, pet * 0.92, v.petal) * v.c.a;
  if (a < 0.003) { discard; }
  return vec4f(v.c.rgb * a * mix(1.0, 0.75 + 0.25 * q.y, v.petal), a * v.petal);
}
