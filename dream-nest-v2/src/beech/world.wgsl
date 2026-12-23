// 水青冈林的世界参数。太阳图不立在光线的横截面上，而是沿光线把一切投到地面：
// 横轴是落点的 x，纵轴是落点的 y（林子每 18 米一周期，正好首尾相接），深度就是离树顶多低。太阳转到哪儿都成立。
struct World {
  sun: vec4f,      // 指向太阳；w = 一段林子的长度
  sunV: vec4f,     // w = 循环相位 0..1
  mapA: vec4f,     // 横向半宽, 0, 纵向半长, 树顶高
  mapB: vec4f,     // 从树顶到地面沿光线有多远
  sunCol: vec4f,   // w = 叶片透光
  shaft: vec4f,    // 光束颜色；w = 雾浓度
  air: vec4f,      // 雾里的天光；w = 前向散射 g
  ambUp: vec4f, ambLow: vec4f,       // w: 光束随树冠摇 / 雾团起伏
  skyTop: vec4f, skyLow: vec4f, skyGlow: vec4f,   // w: 日轮, 日晕, 远林浓淡
  bark: vec4f,     // w = 树冠摇摆
  mote: vec4f,     // w = 微尘大小
  bird: vec4f,     // 飞鸟所在；w = 羽毛透光
  season: vec4f,   // 变黄, 落叶, 返青, 新叶的嫩
  leaf: vec4f,     // 叶量, 冬天留住的枯叶, 翻动, 侧缘闪光
  fog: vec4f,      // 雾层高度, 眼前清空, 雾团大小, 叶子对光束的遮挡
  more: vec4f,     // 避让(米), 积雪, 尘亮度, 一年里转到哪(0..4)
  counts: vec4f,   // 尘, 落叶, 雪 的只数
  greenA: vec4f, greenB: vec4f, lime: vec4f, gold: vec4f, copper: vec4f, dry: vec4f,
};
@group(0) @binding(1) var<uniform> W: World;

/// 任意一处 → 太阳图：xy 为 0..1（纵向循环），z 为 0..1 的深度
fn toSun(p: vec3f) -> vec3f {
  let q = p.xy - W.sun.xy / W.sun.z * p.z;
  return vec3f(q.x / W.mapA.x * 0.5 + 0.5, fract(q.y / W.sun.w), 1.0 - p.z / W.mapA.w);
}
/// 树冠随风：越高晃得越多；沿林子、沿时间都是整数个波
fn swayAt(y: f32, z: f32, phase: f32) -> vec3f {
  let t = W.sunV.w * TAU; let q = y / W.sun.w * TAU;
  let k = pow(max(z, 0.0) / 22.0, 1.6) * W.bark.w;
  let gust = 0.6 + 0.4 * sin(t * 2.0 - q);
  return vec3f((sin(t * 3.0 - q + phase) * 0.17 + sin(t * 7.0 + phase * 2.0) * 0.035) * gust, sin(t * 2.0 - q + phase * 1.3) * 0.11, 0.0) * k;
}
