// 枝条。变形在计算着色器里一次做完，画面与阴影都只读变形后的点。
// 每一段是一张面向眼睛（或太阳）的窄条，片元里按圆柱还原法线。
@group(1) @binding(0) var<storage, read> pts: array<vec4f>;
@group(1) @binding(1) var<storage, read> tags: array<vec2u>;
@group(1) @binding(2) var<storage, read> strandInfo: array<vec4u>;
override SUNVIEW: bool = false;
struct SO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) x: vec3f, @location(2) u: f32, @location(3) @interpolate(flat) id: u32, @location(4) a: vec4f, @location(5) t: vec3f };

@vertex fn strandVS(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> SO {
  var o: SO;
  o.pos = vec4f(2.0, 2.0, 2.0, 1.0);
  let tag = tags[i].x;
  if ((tag >> 31u) == 1u) { return o; }
  let A = pts[i]; let B = pts[i + 1u];
  if (A.w <= 0.0 || B.w <= 0.0) { return o; }
  var c = array<vec2f, 6>(vec2f(-1.0, 0.0), vec2f(1.0, 0.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0));
  let k = c[vi];
  // 端点处的切线取前后两段的平均，相邻两段才接得严
  var t = B.xyz - A.xyz;
  if (dot(t, t) > 0.0012) { return o; }
  let id = tag & 0xfffffu;
  if (k.y < 0.5) { if (i > 0u && (tags[i - 1u].x & 0x800fffffu) == id) { let z = pts[i - 1u]; if (z.w > 0.0) { t = normalize(t) + normalize(A.xyz - z.xyz + 1e-7); } } }
  else if ((tags[i + 1u].x >> 31u) == 0u) { let z = pts[i + 2u]; if (z.w > 0.0) { t = normalize(t) + normalize(z.xyz - B.xyz + 1e-7); } }
  t = normalize(t);
  let q = mix(A, B, k.y);
  var toward = E.sun.xyz; var r = q.w;
  if (SUNVIEW) { r = max(r, E.nestMap.w / 2048.0 * 1.2); }
  else {
    toward = F.eye.xyz - q.xyz;
    r = max(r, F.fwd.w * dot(-toward, F.fwd.xyz) * 0.72);
    toward = normalize(toward);
  }
  let side = normalize(cross(t, toward));
  let p = q.xyz + side * k.x * r;
  if (SUNVIEW) { o.pos = vec4f(mapAt(p, E.nestMap, E.mapV.w), 1.0); } else { o.pos = F.viewProj * vec4f(p, 1.0); }
  o.p = p; o.x = side; o.u = k.x; o.id = id; o.t = t;
  o.a = mix(unpack4x8unorm(tags[i].y), unpack4x8unorm(tags[i + 1u].y), k.y);
  return o;
}
fn roundNormal(v: SO, e: vec3f) -> vec3f {
  let x = normalize(v.x); let u = clamp(v.u, -1.0, 1.0); let y = cross(x, v.t);
  return normalize(x * u + normalize(y * sign(dot(y, e))) * sqrt(max(1.0 - u * u, 0.0)));
}
fn hdrTone(id: u32) -> vec4f { let c = unpack4x8unorm(strandInfo[id].z); return vec4f(c.rgb * c.rgb, c.a); }
@fragment fn strandFS(v: SO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p);
  let n = roundNormal(v, e); let u = v.u;
  let tone = hdrTone(v.id);
  let far = sat(F.fwd.w * length(F.eye.xyz - v.p) * 900.0);
  let grain = mix(0.72 + 0.56 * vnoise(vec3f(dot(v.p, v.t) * 700.0, u * 2.0, tone.a * 90.0)), 1.0, far);
  let albedo = tone.rgb * grain;
  let S = E.sun.xyz;
  let open = mix(v.a.x, 0.8, E.page[15].x);
  let sun = sunAt(v.p + n * 0.0006, 0.004, 0.0009) * E.sunCol.rgb;
  let nl = dot(n, S);
  // 圆柱的高光是一整条带，逆光时最亮
  let ts = dot(normalize(v.t), S); let te = dot(normalize(v.t), e);
  let band = pow(sat(sqrt(max(1.0 - ts * ts, 0.0)) * sqrt(max(1.0 - te * te, 0.0)) - ts * te), 48.0);
  let graze = pow(sat(dot(-e, S) * 0.5 + 0.5), 2.0);
  var c = albedo * (ambient(n) * open * E.bloomA.w + sun * (max(nl, 0.0) * 0.85 + 0.12) / PI);
  c += sun * band * (0.018 + 0.10 * graze) * v.a.z * E.bloomB.w * (0.35 + 0.65 * sat(nl + 0.4));
  c += ambient(reflect(-e, n)) * pow(1.0 - sat(dot(n, e)), 3.0) * 0.10 * open;
  c += strandLight(v.p, n, albedo, v.id, v.a, v.pos.xy);
  return vec4f(c, 1.0);
}

// ---------------- 芯子
struct CO { @builtin(position) pos: vec4f, @location(0) p: vec3f, @location(1) w: f32 };
@vertex fn coreVS(@builtin(vertex_index) vi: u32) -> CO {
  let q = pts[vi];
  var o: CO; o.p = q.xyz; o.w = q.w;
  if (SUNVIEW) { o.pos = vec4f(mapAt(q.xyz, E.nestMap, E.mapV.w), 1.0); } else { o.pos = F.viewProj * vec4f(q.xyz, 1.0); }
  return o;
}
@fragment fn coreFS(v: CO) -> @location(0) vec4f {
  let g = fract(sin(dot(floor(v.p * 900.0), vec3f(12.99, 78.23, 37.72))) * 43758.5);
  if (v.w < -0.5 + g * 0.45) { discard; }
  var n = normalize(cross(dpdx(v.p), dpdy(v.p)));
  let e = normalize(F.eye.xyz - v.p); if (dot(n, e) < 0.0) { n = -n; }
  let albedo = vec3f(0.050, 0.030, 0.019) * (0.5 + vnoise(v.p * 1300.0));
  let c = albedo * ambient(n) * 0.35 + strandLight(v.p, n, albedo, 0u, vec4f(0.3), v.pos.xy) * 0.6;
  return vec4f(c, 1.0);
}
@fragment fn coreZ(v: CO) { let g = fract(sin(dot(floor(v.p * 900.0), vec3f(12.99, 78.23, 37.72))) * 43758.5); if (v.w < -0.5 + g * 0.45) { discard; } }

@fragment fn strandSurface(v: SO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p);
  return vec4f(length(F.eye.xyz - v.p), foldNormal(roundNormal(v, e)), 0.0, 1.0);
}
@fragment fn coreSurface(v: CO) -> @location(0) vec4f {
  let e = normalize(F.eye.xyz - v.p); var n = normalize(cross(dpdx(v.p), dpdy(v.p))); if (dot(n, e) < 0.0) { n = -n; }
  return vec4f(length(F.eye.xyz - v.p), foldNormal(n), 0.0, 1.0);
}
