// 梦境森林的公共部分：世界参数、太阳空间、光照查询。接在 FRAME_WGSL 之后使用。
struct World {
  sun: vec4f,      // 指向太阳；w = 一段林子的长度
  sunV: vec4f,     // 太阳图的纵轴；w = 循环相位 0..1
  mapA: vec4f,     // 横向半宽, 纵向中心, 纵向半宽, 深度起点
  mapB: vec4f,     // 深度跨度, 季节甲, 季节乙, 过渡 0..1
  sunCol: vec4f,   // 直射光；w = 花叶透光
  shaft: vec4f,    // 雾里光束的颜色；w = 雾浓度
  air: vec4f,      // 雾的天光；w = 前向散射 g
  ambUp: vec4f, ambLow: vec4f,       // w: 光束摇曳 / 薄雾起伏
  skyTop: vec4f, skyLow: vec4f, skyGlow: vec4f,   // w: 星星, 极光, 日轮
  bark: vec4f,     // w = 风
  mote: vec4f,     // 尘粒颜色；w = 尘粒形态 0 尘 1 瓣 2 雪（可插值）
  bird: vec4f,     // 飞鸟所在；w = 羽毛透光
  pal: array<vec4f, 12>,  // 每季四色：叶甲(w=贴图层) 叶乙(w=留存) 穗甲(w=层) 穗乙(w=留存)
};
@group(0) @binding(1) var<uniform> W: World;

/// 任意一处换算到太阳图：xy 为 0..1，z 为沿光线的深度 0..1。林子以一段为周期，先把 y 折回第一段。
fn toSun(p0: vec3f) -> vec3f {
  let L = W.sun.w;
  let p = vec3f(p0.x, p0.y - floor(p0.y / L) * L, p0.z);
  return vec3f(p.x / W.mapA.x * 0.5 + 0.5, 0.5 - (dot(p, W.sunV.xyz) - W.mapA.y) / W.mapA.z * 0.5, (dot(p, -W.sun.xyz) - W.mapA.w) / W.mapB.x);
}
/// 树冠随风：越高晃得越多；沿林子是整数个波，所以接缝处对得上
fn swayAt(y: f32, z: f32, phase: f32) -> vec3f {
  let t = W.sunV.w * TAU;
  let k = pow(max(z, 0.0) / 22.0, 1.5) * W.bark.w;
  let q = y / W.sun.w * TAU;
  return vec3f(sin(t * 2.0 - q + phase) * 0.20 + sin(t * 5.0 + phase * 3.0) * 0.05, sin(t * 3.0 - q + phase * 1.7) * 0.10, 0.0) * k;
}
