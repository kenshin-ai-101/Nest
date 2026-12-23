// 把 dist 合成一个能单独打开的 html：六页装在一起，用 #页名 切换。先跑 npm run build。
import fs from "node:fs";
const dir = new URL("../dist/", import.meta.url);
const files = fs.readdirSync(new URL("assets/", dir));
const read = (ext) => fs.readFileSync(new URL(`assets/${files.find((f) => f.startsWith("main-") && f.endsWith(ext))}`, dir), "utf8");
const icon = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").match(/<link rel="icon".*/)[0];
const about = "七个用 WebGPU 实时渲染的梦境场景：花树林间穿过光束的飞鸟、四季流转的水青冈林、由内向外翻转的鸟巢、化作鸟群飞行轨迹的枝条、把森林折成口袋的小鸟、落进巢里变成太阳的月亮，以及千余只真正发光的萤火虫。拖动可以转视角，底部切换场景，左上角调参数。";
fs.writeFileSync(
  new URL("dream-nest.html", dir),
  `<!DOCTYPE html>
<html lang="zh-CN" data-single="1">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>梦巢</title>
<meta name="claude:search" content="${about}">
${icon}
<style>${read(".css")}</style>
</head>
<body>
<script type="module">${read(".js").replaceAll("</script", "<\\/script")}</script>
</body>
</html>
`,
);
console.log("dist/dream-nest.html");
