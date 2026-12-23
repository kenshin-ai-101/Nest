// 主循环：尺寸、时间、暂停；页面只管“在时刻 t 画一帧”
import { Gpu } from "./gpu";
import { Shell, currentPage, query } from "./ui";

export interface Page {
  loop: number; // 一圈多少秒
  state: { time: number; play: boolean; speed: number };
  /** 只推进跨帧累积的部分，不出画面（截图前预热用） */
  warm?(on: boolean): void;
  resize(w: number, h: number): void;
  draw(enc: GPUCommandEncoder, out: GPUTextureView, dt: number, frame: number): void;
}
export type Make = (g: Gpu, shell: Shell) => Page | Promise<Page>;

export async function run(title: string, hint: string, make: Make) {
  const shell = new Shell(title, hint);
  const g = new Gpu(shell.canvas);
  try {
    await g.init();
    void g.device.lost.then((i) => i.reason !== "destroyed" && shell.fail("显卡连接中断了，刷新页面就能继续。"));
    const page = await make(g, shell);
    let cap = +(query.get("cap") ?? 3.6) * 1e6;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      let w = Math.max(16, Math.round(innerWidth * dpr)),
        h = Math.max(16, Math.round(innerHeight * dpr));
      const k = Math.min(1, Math.sqrt(cap / (w * h)));
      w = Math.round(w * k);
      h = Math.round(h * k);
      if (g.canvas.width !== w || g.canvas.height !== h) {
        g.canvas.width = w;
        g.canvas.height = h;
      }
      page.resize(w, h);
    };
    let frame = 0;
    const draw = (dt: number, to?: GPUTexture) => {
      if (!to) size();
      const enc = g.device.createCommandEncoder();
      page.draw(enc, (to ?? g.ctx.getCurrentTexture()).createView(), dt, frame++);
      g.device.queue.submit([enc.finish()]);
    };
    if (query.has("t")) page.state.time = +query.get("t")!;
    // 面板上的数字都能从地址栏给，如 ?count=4000
    for (const [k, v] of query) if (k in page.state && typeof (page.state as Record<string, unknown>)[k] === "number" && v !== "" && isFinite(+v)) (page.state as Record<string, unknown>)[k] = +v;
    if (query.has("pause")) page.state.play = false;
    // 给截图脚本用：停在某一刻，画若干帧，取回图片
    const hold = query.has("hold");
    Object.assign(window, {
      __dream: {
        page: currentPage(),
        state: page.state,
        errors: g.errors,
        // 画进自己的纹理再读回来，不经过画布：没有显卡的机器上也能截
        async shot(time: number, frames = 1, dt = 0) {
          page.state.play = false;
          page.state.time = time;
          size();
          const { width: w, height: h } = g.canvas;
          const t = g.target(w, h, g.format);
          for (let i = 0; i < frames; i++) {
            page.warm?.(i < frames - 1);
            draw(dt, t);
            await g.device.queue.onSubmittedWorkDone();
          }
          const row = Math.ceil((w * 4) / 256) * 256;
          const b = g.device.createBuffer({ size: row * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
          const enc = g.device.createCommandEncoder();
          enc.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: row }, [w, h]);
          g.device.queue.submit([enc.finish()]);
          await b.mapAsync(GPUMapMode.READ);
          const src = new Uint8Array(b.getMappedRange());
          const img = new ImageData(w, h);
          const swap = g.format === "bgra8unorm";
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const i = y * row + x * 4,
                o = (y * w + x) * 4;
              img.data[o] = src[i + (swap ? 2 : 0)];
              img.data[o + 1] = src[i + 1];
              img.data[o + 2] = src[i + (swap ? 0 : 2)];
              img.data[o + 3] = 255;
            }
          b.destroy();
          t.destroy();
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          c.getContext("2d")!.putImageData(img, 0, 0);
          return c.toDataURL("image/jpeg", 0.93);
        },
      },
    });
    // 帧率；跑不动就自己降分辨率（地址栏给了 cap 就不动）
    let last = performance.now(),
      since = last,
      count = 0;
    const gauge = (now: number) => {
      count++;
      if (now - since < 1500) return;
      const ms = (now - since) / count;
      shell.status(`${Math.round(1000 / ms)} 帧/秒 · ${g.canvas.width}×${g.canvas.height}`);
      if (ms > 24 && ms < 500 && !query.has("cap") && cap > 0.7e6) cap = Math.max(0.7e6, Math.min(cap, g.canvas.width * g.canvas.height) * 0.72);
      since = now;
      count = 0;
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      gauge(now);
      if (page.state.play) page.state.time = (page.state.time + dt * page.state.speed) % page.loop;
      draw(dt);
      shell.sync();
      requestAnimationFrame(tick);
    };
    if (!hold) {
      draw(0);
      await g.device.queue.onSubmittedWorkDone();
      requestAnimationFrame(tick);
    }
    shell.ready();
  } catch (e) {
    console.error(e);
    shell.fail(e instanceof Error ? e.message : String(e));
  }
}
