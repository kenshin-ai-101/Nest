// 环绕镜头：拖动转，滚轮或双指缩放，松手有余势。base 是页面给的机位，用户的转动叠加在上面。
import { type V3, add, clamp, len, mul, sub } from "./math";

export class Orbit {
  eye: V3;
  private base: { eye: V3; at: V3 };
  private yaw = 0;
  private pitch = 0;
  private zoom = 1;
  private vy = 0;
  private vp = 0;
  private touches = new Map<number, [number, number]>();
  private pinch = 0;

  constructor(el: HTMLElement, eye: V3, public at: V3, on = true) {
    this.eye = eye;
    this.base = { eye, at };
    if (!on) return;
    el.style.cursor = "grab";
    el.addEventListener("pointerdown", (e) => {
      el.setPointerCapture(e.pointerId);
      this.touches.set(e.pointerId, [e.clientX, e.clientY]);
      this.pinch = 0;
      el.style.cursor = "grabbing";
    });
    el.addEventListener("pointermove", (e) => {
      const was = this.touches.get(e.pointerId);
      if (!was) return;
      const now: [number, number] = [e.clientX, e.clientY];
      this.touches.set(e.pointerId, now);
      if (this.touches.size === 1) {
        this.vy = (was[0] - now[0]) * 0.005;
        this.vp = (now[1] - was[1]) * 0.005;
        this.yaw += this.vy;
        this.pitch += this.vp;
      } else {
        const [a, b] = [...this.touches.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (this.pinch) this.zoom = clamp(this.zoom * (this.pinch / d), 0.35, 3);
        this.pinch = d;
      }
    });
    const up = (e: PointerEvent) => {
      this.touches.delete(e.pointerId);
      this.pinch = 0;
      el.style.cursor = "grab";
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.zoom = clamp(this.zoom * Math.exp(e.deltaY * 0.0012), 0.35, 3);
    }, { passive: false });
    el.addEventListener("dblclick", () => {
      this.yaw = this.pitch = this.vy = this.vp = 0;
      this.zoom = 1;
    });
  }
  set(eye: V3, at: V3) {
    this.base = { eye, at };
  }
  step(dt: number) {
    if (!this.touches.size) {
      const k = Math.exp(-dt * 5);
      this.vy *= k;
      this.vp *= k;
      this.yaw += this.vy;
      this.pitch += this.vp;
    }
    const d = sub(this.base.eye, this.base.at);
    const r = len(d),
      a0 = Math.atan2(d[1], d[0]),
      e0 = Math.asin(d[2] / r);
    const e = clamp(e0 + this.pitch, -0.15, 1.5);
    this.pitch = e - e0;
    const a = a0 + this.yaw;
    this.at = this.base.at;
    this.eye = add(this.at, mul([Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)], r * this.zoom));
  }
}
