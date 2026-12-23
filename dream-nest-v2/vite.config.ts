import { resolve } from "node:path";
import { defineConfig } from "vite";

const pages = ["index", "beech", "nest", "flight", "pocket", "moon", "fireflies"];
export default defineConfig({
  base: "./",
  build: { target: "es2022", rollupOptions: { input: Object.fromEntries(pages.map((p) => [p, resolve(import.meta.dirname, `${p}.html`)])) } },
});
