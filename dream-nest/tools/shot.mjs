// 截图：node tools/shot.mjs <页面?参数> <宽x高> <秒,秒,...> <输出前缀> [每刻先画几帧] [帧间隔秒]
// 需要先开着 dev server（BASE 可改）；没有显卡时用 SWIFT=1 走软件渲染。
import fs from "node:fs";
import { chromium } from "playwright-core";
const [path = "index.html", size = "960x600", times = "0", out = "shot", frames = "1", dt = "0"] = process.argv.slice(2);
const args = ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"];
if (process.env.SWIFT) args.push("--use-webgpu-adapter=swiftshader", "--enable-features=Vulkan", "--disable-gpu-watchdog", "--disable-dev-shm-usage");
const browser = await chromium.launch({ channel: "chrome", args });
const [width, height] = size.split("x").map(Number);
const page = await browser.newPage({ viewport: { width, height } });
let told = 0;
page.on("console", (m) => ["error", "log"].includes(m.type()) && told++ < 6 && console.log(`[${m.type()}]`, m.text().slice(0, 1200)));
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
const base = process.env.BASE ?? "http://localhost:5173/";
await page.goto(base + path + (path.includes("?") ? "&" : "?") + "hold&clean");
await page.waitForFunction(() => window.__dream || document.querySelector(".bad"), null, { timeout: 180000 });
for (const t of times.split(",")) {
  const t0 = Date.now();
  const url = await page.evaluate(([t, f, d]) => window.__dream.shot(t, f, d), [+t, +frames, +dt]);
  fs.writeFileSync(`${out}_${t}.jpg`, Buffer.from(url.split(",")[1], "base64"));
  console.log(`${out}_${t}.jpg ${Date.now() - t0} ms`);
}
await browser.close();
