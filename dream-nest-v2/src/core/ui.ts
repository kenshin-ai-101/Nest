// 页面外壳：导航、加载提示、参数面板、全屏。样式在 style.css。
import "./style.css";

export const PAGES = [
  ["index", "梦林", "穿过光束的飞鸟"],
  ["beech", "水青冈", "四季流转的林子"],
  ["nest", "鸟巢", "由内向外翻转"],
  ["flight", "飞迹", "枝条化作鸟群"],
  ["pocket", "口袋", "把森林折起来"],
  ["moon", "月眠", "月亮落进巢里"],
  ["fireflies", "流萤", "千盏真实的灯"],
] as const;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export const query = new URLSearchParams(location.search);

/** 单文件版本里各页用 #名字 切换；多页版本里各是一个 html */
export const single = () => document.documentElement.dataset.single === "1";
export function currentPage(): string {
  if (single()) return location.hash.slice(1) || "index";
  return document.documentElement.dataset.page || "index";
}

export class Shell {
  readonly canvas: HTMLCanvasElement;
  readonly hud = el("div", "hud");
  readonly top = el("div", "top");
  private veil = el("div", "veil");
  private panel = el("details", "panel");
  private meter = el("p", "meter");
  private into: HTMLElement = this.panel;
  private syncs: (() => void)[] = [];

  constructor(title: string, hint: string) {
    document.title = `${title} · 梦巢`;
    this.canvas = el("canvas");
    this.canvas.setAttribute("role", "img");
    this.canvas.setAttribute("aria-label", `${title}：${hint}`);
    const nav = el("nav", "pages");
    const here = currentPage();
    for (const [id, name, about] of PAGES) {
      const a = el("a", id === here ? "on" : "", name);
      a.href = single() ? `#${id}` : `./${id}.html`;
      a.title = about;
      if (id === here) a.setAttribute("aria-current", "page");
      nav.append(a);
    }
    const full = el("button", "full", "全屏");
    full.onclick = () => this.fullscreen();
    this.panel.append(el("summary", "", "调节"));
    this.hud.append(this.top, this.panel, nav, full);
    const ring = el("div", "ring");
    ring.append(el("i"), el("i"), el("i"));
    this.veil.append(ring, el("p", "", "正在编织梦境"));
    document.body.append(this.canvas, this.hud, this.veil);
    if (query.has("clean")) this.hud.hidden = true;
    addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key === "f" || e.key === "F") this.fullscreen();
      if (e.key === "h" || e.key === "H") this.hud.hidden = !this.hud.hidden;
    });
  }
  /** 面板末尾的一行小字 */
  status(text: string) {
    if (!this.meter.isConnected) this.panel.append(this.meter);
    this.meter.textContent = text;
  }
  private fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  }
  ready() {
    this.veil.classList.add("gone");
    setTimeout(() => this.veil.remove(), 1200);
  }
  fail(message: string) {
    this.veil.classList.remove("gone");
    this.veil.replaceChildren(el("p", "bad", message));
    if (!this.veil.isConnected) document.body.append(this.veil);
  }

  // ---- 面板
  /** 之后加的控件都收进这一组，直到下一次 group */
  group(name: string, open = false) {
    const box = el("details", "group");
    box.open = open;
    box.append(el("summary", "", name));
    this.panel.append(box);
    this.into = box;
  }
  /** 颜色：对象里存 0..1 的三元组（sRGB） */
  color<T extends object>(o: T, key: keyof T & string, name: string) {
    const row = el("label", "row tick");
    const input = el("input");
    input.type = "color";
    const rgb = o as Record<string, [number, number, number]>;
    const show = () => (input.value = `#${rgb[key].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("")}`);
    input.oninput = () => (rgb[key] = [1, 3, 5].map((i) => parseInt(input.value.slice(i, i + 2), 16) / 255) as [number, number, number]);
    row.append(el("span", "", name), input);
    this.into.append(row);
    this.syncs.push(show);
    show();
  }
  button(name: string, act: () => void) {
    const b = el("button", "act", name);
    b.onclick = act;
    this.into.append(b);
  }
  slider<T extends object>(o: T, key: keyof T & string, name: string, min: number, max: number, step: number, change?: () => void) {
    const row = el("label", "row");
    const input = el("input");
    Object.assign(input, { type: "range", min: `${min}`, max: `${max}`, step: `${step}` });
    const out = el("output");
    const show = () => {
      const v = (o as Record<string, number>)[key];
      if (document.activeElement !== input || +input.value !== v) input.value = `${v}`;
      out.textContent = v.toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
    };
    input.oninput = () => {
      (o as Record<string, number>)[key] = +input.value;
      show();
      change?.();
    };
    row.append(el("span", "", name), input, out);
    this.into.append(row);
    this.syncs.push(show);
    show();
    return row;
  }
  toggle<T extends object>(o: T, key: keyof T & string, name: string, change?: () => void) {
    const row = el("label", "row tick");
    const input = el("input");
    input.type = "checkbox";
    const show = () => (input.checked = (o as Record<string, boolean>)[key]);
    input.onchange = () => {
      (o as Record<string, boolean>)[key] = input.checked;
      change?.();
    };
    row.append(el("span", "", name), input);
    this.into.append(row);
    this.syncs.push(show);
    show();
  }
  /** 顶部的一组单选按钮；返回选中的函数 */
  choices(items: { name: string; hint: string }[], pick: (i: number) => void) {
    const box = el("div", "choices");
    const buttons = items.map((it, i) => {
      const b = el("button", "", it.name);
      b.title = it.hint;
      b.onclick = () => (mark(i), pick(i));
      box.append(b);
      return b;
    });
    const mark = (i: number) => buttons.forEach((b, k) => b.setAttribute("aria-pressed", `${k === i}`));
    this.top.append(box);
    return mark;
  }
  sync() {
    if (this.panel.open) this.syncs.forEach((f) => f());
  }
}
