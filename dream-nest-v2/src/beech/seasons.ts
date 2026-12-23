// 一年：0 春，1 夏，2 秋，3 冬，4 又是春。每季一组光与色，中间连续过渡。
import { clamp, lerp, mod } from "../core/math";
import type { Look } from "../core/post";

type C = [number, number, number];
export type Air = {
  sunCol: C; through: number; shaft: C; haze: number; air: C; g: number;
  ambUp: C; ambLow: C; skyTop: C; skyLow: C; skyGlow: C; disc: number;
  bark: C; mote: C; feather: number;
  look: Pick<Look, "exposure" | "saturation" | "contrast" | "cool" | "warm" | "toe" | "crush" | "bloom">;
};
export const YEAR: { name: string; hint: string }[] = [
  { name: "春", hint: "新叶初展，嫩得透光" },
  { name: "夏", hint: "浓荫，青绿的雾里一道道光" },
  { name: "秋", hint: "逐棵变黄，叶尖先成铜色" },
  { name: "冬", hint: "叶落尽，小树留着枯叶，下雪" },
];
const AIR: Air[] = [
  {
    sunCol: [5.6, 4.9, 3.6], through: 0.72, shaft: [0.5, 0.74, 0.6], haze: 0.045, air: [0.03, 0.064, 0.058], g: 0.62,
    ambUp: [0.36, 0.48, 0.46], ambLow: [0.08, 0.12, 0.085], skyTop: [0.62, 0.66, 0.58], skyLow: [0.05, 0.12, 0.095], skyGlow: [1.0, 0.86, 0.6], disc: 1,
    bark: [0.2, 0.2, 0.18], mote: [1.4, 1.3, 0.9], feather: 0.34,
    look: { exposure: 0.88, saturation: 1.08, contrast: 1.08, cool: [0.92, 1.03, 1.02], warm: [1.03, 1.0, 0.93], toe: [0.004, 0.012, 0.012], crush: 0.045, bloom: 0.16 },
  },
  {
    sunCol: [6.0, 5.0, 3.5], through: 0.78, shaft: [0.42, 0.72, 0.68], haze: 0.05, air: [0.016, 0.05, 0.056], g: 0.6,
    ambUp: [0.32, 0.54, 0.58], ambLow: [0.07, 0.15, 0.15], skyTop: [0.6, 0.54, 0.4], skyLow: [0.016, 0.066, 0.076], skyGlow: [1.0, 0.8, 0.54], disc: 1,
    bark: [0.17, 0.18, 0.18], mote: [1.3, 1.25, 1.0], feather: 0.26,
    look: { exposure: 0.86, saturation: 1.06, contrast: 1.1, cool: [0.86, 1.04, 1.08], warm: [1.05, 1.0, 0.9], toe: [0.004, 0.018, 0.023], crush: 0.035, bloom: 0.17 },
  },
  {
    sunCol: [6.2, 4.9, 3.3], through: 0.66, shaft: [0.46, 0.7, 0.64], haze: 0.048, air: [0.02, 0.05, 0.054], g: 0.62,
    ambUp: [0.3, 0.5, 0.5], ambLow: [0.08, 0.125, 0.12], skyTop: [0.68, 0.57, 0.4], skyLow: [0.045, 0.07, 0.066], skyGlow: [1.1, 0.76, 0.42], disc: 1,
    bark: [0.18, 0.17, 0.155], mote: [1.5, 1.2, 0.75], feather: 0.32,
    look: { exposure: 0.88, saturation: 1.1, contrast: 1.1, cool: [0.9, 1.0, 1.04], warm: [1.06, 0.99, 0.88], toe: [0.006, 0.01, 0.012], crush: 0.05, bloom: 0.17 },
  },
  {
    sunCol: [2.7, 2.8, 2.85], through: 0.7, shaft: [0.24, 0.29, 0.35], haze: 0.042, air: [0.024, 0.031, 0.041], g: 0.5,
    ambUp: [0.24, 0.27, 0.33], ambLow: [0.055, 0.065, 0.085], skyTop: [0.24, 0.27, 0.31], skyLow: [0.05, 0.062, 0.08], skyGlow: [0.7, 0.72, 0.74], disc: 0.6,
    bark: [0.15, 0.155, 0.165], mote: [0.8, 0.9, 1.0], feather: 0.24,
    look: { exposure: 0.86, saturation: 0.8, contrast: 1.12, cool: [0.93, 1.0, 1.03], warm: [1.0, 1.0, 1.0], toe: [0.006, 0.009, 0.014], crush: 0.05, bloom: 0.15 },
  },
];
const mix = <T>(a: T, b: T, t: number): T => {
  if (typeof a === "number") return lerp(a, b as number, t) as T;
  if (Array.isArray(a)) return a.map((x, i) => mix(x, (b as unknown[])[i], t)) as T;
  return Object.fromEntries(Object.entries(a as object).map(([k, x]) => [k, mix(x, (b as Record<string, unknown>)[k], t)])) as T;
};
export function airAt(year: number): Air {
  const y = mod(year, 4),
    i = Math.floor(y);
  return mix(AIR[i], AIR[(i + 1) % 4], y - i);
}
/** 叶子的四个进度：变黄、落叶、返青、新叶的嫩 */
export function leavesAt(year: number): [number, number, number, number] {
  const y = mod(year, 4);
  return [y < 1 ? 0 : clamp((y - 1.05) / 0.95), y < 2 ? 0 : clamp((y - 2.1) / 0.85), y < 3 ? 0 : clamp((y - 3.08) / 0.92), y < 1 ? 1 - y : y > 3 ? 1 : 0];
}
/** 空中：落叶与雪各有多少 */
export function fallingAt(year: number): { leaves: number; snow: number } {
  const y = mod(year, 4);
  const bump = (at: number, w: number) => clamp(1.35 - Math.abs(y - at) / w);
  return { leaves: Math.max(bump(2.4, 0.42), 0.3 * bump(1.95, 0.3)), snow: clamp(Math.min((y - 2.6) / 0.35, (3.75 - y) / 0.4)) };
}
