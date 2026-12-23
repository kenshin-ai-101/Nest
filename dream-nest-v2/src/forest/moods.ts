// 三个梦：紫藤的清晨、樱花的暮色、星霜的夜。所有颜色都是线性光。
import { lerp } from "../core/math";
import type { Look } from "../core/post";

type C = [number, number, number];
export type Mood = {
  name: string;
  hint: string;
  sunCol: C;
  through: number;
  shaft: C;
  haze: number;
  air: C;
  g: number;
  ambUp: C;
  ambLow: C;
  skyTop: C;
  skyLow: C;
  skyGlow: C;
  stars: number;
  aurora: number;
  disc: number;
  bark: C;
  mote: C;
  /** 叶甲, 叶乙, 穗甲, 穗乙；layer 是花叶图集的层，keep 是留在枝上的比例 */
  leaves: { a: C; b: C; layer: number; keep: number };
  trails: { a: C; b: C; layer: number; keep: number };
  feather: number;
  look: Partial<Look>;
};

export const MOODS: Mood[] = [
  {
    name: "紫藤",
    hint: "清晨，花穗垂进光里",
    sunCol: [5.2, 4.3, 3.4],
    through: 1.0,
    shaft: [0.2, 0.36, 0.62],
    haze: 0.026,
    air: [0.014, 0.034, 0.066],
    g: 0.6,
    ambUp: [0.16, 0.2, 0.32],
    ambLow: [0.03, 0.04, 0.075],
    skyTop: [0.26, 0.27, 0.42],
    skyLow: [0.07, 0.13, 0.24],
    skyGlow: [0.95, 0.66, 0.5],
    stars: 0,
    aurora: 0,
    disc: 1,
    bark: [0.16, 0.14, 0.18],
    mote: [1.5, 1.25, 0.95],
    leaves: { a: [0.07, 0.2, 0.15], b: [0.2, 0.3, 0.2], layer: 0, keep: 0.8 },
    trails: { a: [0.36, 0.16, 0.72], b: [0.8, 0.5, 0.95], layer: 1, keep: 1 },
    feather: 0.5,
    look: { exposure: 0.84, saturation: 1.12, cool: [0.92, 0.98, 1.14], warm: [1.05, 0.99, 0.94], toe: [0.006, 0.008, 0.02], crush: 0.09 },
  },
  {
    name: "樱暮",
    hint: "黄昏，落瓣如雨",
    sunCol: [5.4, 3.5, 2.5],
    through: 0.95,
    shaft: [0.62, 0.34, 0.2],
    haze: 0.024,
    air: [0.022, 0.018, 0.05],
    g: 0.6,
    ambUp: [0.14, 0.13, 0.27],
    ambLow: [0.035, 0.025, 0.065],
    skyTop: [0.3, 0.24, 0.42],
    skyLow: [0.13, 0.09, 0.24],
    skyGlow: [1.15, 0.6, 0.27],
    stars: 0,
    aurora: 0,
    disc: 1,
    bark: [0.17, 0.11, 0.12],
    mote: [1.25, 0.72, 0.78],
    leaves: { a: [0.78, 0.26, 0.42], b: [0.95, 0.74, 0.78], layer: 2, keep: 0.86 },
    trails: { a: [0.85, 0.3, 0.42], b: [1.0, 0.7, 0.62], layer: 1, keep: 0.75 },
    feather: 0.55,
    look: { exposure: 0.86, saturation: 1.08, cool: [1.0, 0.94, 1.08], warm: [1.06, 0.99, 0.93], toe: [0.018, 0.006, 0.016], crush: 0.07 },
  },
  {
    name: "星霜",
    hint: "寒夜，枝上只剩光",
    sunCol: [1.7, 2.2, 3.2],
    through: 0.95,
    shaft: [0.1, 0.24, 0.5],
    haze: 0.019,
    air: [0.004, 0.013, 0.03],
    g: 0.6,
    ambUp: [0.12, 0.19, 0.33],
    ambLow: [0.03, 0.045, 0.09],
    skyTop: [0.008, 0.016, 0.055],
    skyLow: [0.01, 0.03, 0.075],
    skyGlow: [0.12, 0.2, 0.34],
    stars: 1,
    aurora: 1,
    disc: 0.7,
    bark: [0.17, 0.2, 0.27],
    mote: [1.0, 1.2, 1.5],
    leaves: { a: [0.55, 0.72, 0.95], b: [0.85, 0.9, 1.0], layer: 3, keep: 0.85 },
    trails: { a: [0.3, 0.42, 1.0], b: [0.75, 0.7, 1.0], layer: 1, keep: 0.34 },
    feather: 0.42,
    look: { exposure: 0.92, saturation: 1.12, cool: [0.9, 0.98, 1.14], warm: [0.97, 1.0, 1.05], toe: [0.004, 0.01, 0.024], crush: 0.03 },
  },
];

/** 两个梦之间的混合（花叶不在这里混，它们逐张翻转） */
export function blend(a: Mood, b: Mood, t: number): Mood {
  const mix = (x: unknown, y: unknown): unknown => {
    if (typeof x === "number") return lerp(x, y as number, t);
    if (Array.isArray(x)) return x.map((v, i) => mix(v, (y as number[])[i]));
    if (x && typeof x === "object") return Object.fromEntries(Object.keys(x).map((k) => [k, mix((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k])]));
    return x;
  };
  return mix(a, b) as Mood;
}
