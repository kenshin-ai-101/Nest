// 每帧共用的相机 uniform，以及对应的 WGSL 声明
import { Gpu, Uniform } from "./gpu";
import { type M4, type V3, mulM, perspective, view } from "./math";

export const FRAME_WGSL = /* wgsl */ `
struct Frame {
  viewProj: mat4x4f,
  eye: vec4f,      // xyz，w = 时间（秒）
  right: vec4f,    // xyz 已乘半视场 tan，w = 宽
  up: vec4f,       // 同上，w = 高
  fwd: vec4f,      // xyz，w = 一米外一个像素有多宽
  range: vec4f,    // near, far, 帧号, 0
};
@group(0) @binding(0) var<uniform> F: Frame;
fn viewDepth(d: f32) -> f32 { return F.range.x * F.range.y / (F.range.y - d * (F.range.y - F.range.x)); }
/// 屏幕 uv 处的视线（未归一，前向分量为 1）
fn viewRay(uv: vec2f) -> vec3f { return F.fwd.xyz + F.right.xyz * (uv.x * 2.0 - 1.0) + F.up.xyz * (1.0 - uv.y * 2.0); }
`;

export class Frame {
  readonly u: Uniform;
  viewProj!: M4;
  r: V3 = [1, 0, 0];
  up: V3 = [0, 0, 1];
  f: V3 = [0, 1, 0];
  tanX = 1;
  tanY = 1;
  eye: V3 = [0, 0, 0];
  constructor(g: Gpu) {
    this.u = g.uniform(36);
  }
  set(eye: V3, at: V3, tanY: number, w: number, h: number, near: number, far: number, time: number, frame: number, roll: V3 = [0, 0, 1]) {
    const v = view(eye, at, roll);
    const aspect = w / h;
    this.viewProj = mulM(perspective(tanY, aspect, near, far), v.m);
    const tx = tanY * aspect;
    Object.assign(this, { r: v.r, up: v.u, f: v.f, tanX: tx, tanY, eye });
    this.u.set(0, this.viewProj);
    this.u.v(4, ...eye, time).v(5, v.r[0] * tx, v.r[1] * tx, v.r[2] * tx, w);
    this.u.v(6, v.u[0] * tanY, v.u[1] * tanY, v.u[2] * tanY, h).v(7, ...v.f, (2 * tanY) / h).v(8, near, far, frame);
    this.u.push();
  }
  /** 球是否可能在视野内 */
  sees(c: V3, r: number): boolean {
    const d: V3 = [c[0] - this.eye[0], c[1] - this.eye[1], c[2] - this.eye[2]];
    const z = d[0] * this.f[0] + d[1] * this.f[1] + d[2] * this.f[2];
    if (z < -r) return false;
    const x = Math.abs(d[0] * this.r[0] + d[1] * this.r[1] + d[2] * this.r[2]);
    const y = Math.abs(d[0] * this.up[0] + d[1] * this.up[1] + d[2] * this.up[2]);
    return x - z * this.tanX < r * Math.hypot(1, this.tanX) && y - z * this.tanY < r * Math.hypot(1, this.tanY);
  }
}
