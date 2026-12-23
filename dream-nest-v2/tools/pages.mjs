// 生成六个 html（内容只有一行差别）
import fs from "node:fs";
const pages = { index: "梦林", beech: "水青冈", nest: "鸟巢", flight: "飞迹", pocket: "口袋", moon: "月眠", fireflies: "流萤" };
for (const [id, name] of Object.entries(pages))
  fs.writeFileSync(new URL(`../${id}.html`, import.meta.url), `<!doctype html>
<html lang="zh-CN" data-page="${id}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cg fill='none' stroke-width='3' stroke-linecap='round'%3E%3Cpath d='M4 15c4 13 20 13 24 0' stroke='%23c9a7e8'/%3E%3Cpath d='M8 17c4 7 12 7 16 0' stroke='%23f4c9d6'/%3E%3C/g%3E%3Ccircle cx='16' cy='11' r='4' fill='%23ffe2b8'/%3E%3C/svg%3E" />
    <title>${name} · 梦巢</title>
  </head>
  <body>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`);
