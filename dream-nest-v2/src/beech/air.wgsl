// 空气里的光。先把太阳图烘成一块太阳空间的小体积（每格取一片范围内的平均），再在半分辨率画面上沿视线步进。
@group(1) @binding(0) var volOut: texture_storage_3d<rgba8unorm, write>;

@compute @workgroup_size(4, 4, 4) fn bake(@builtin(global_invocation_id) id: vec3u) {
  let size = textureDimensions(volOut);
  if (any(id >= size)) { return; }
  let c = (vec3f(id) + 0.5) / vec3f(size);
  var lit = 0.0; var open = 0.0;
  for (var i = 0u; i < 16u; i++) {
    let r = rand4(id.x * 131u + id.y * 7919u + id.z * 50021u + i * 97u).xyz - 0.5;
    let q = c + r * 1.6 / vec3f(size);
    let n = layersBehind(q.xy, q.z);
    lit += exp(-W.fog.w * n); open += exp(-0.085 * n);
  }
  textureStore(volOut, id, vec4f(lit / 16.0, open / 16.0, 0.0, 1.0));
}
