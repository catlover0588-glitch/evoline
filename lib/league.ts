import { computeCP } from "./cp";
import { getCpmForLevel } from "./data";
import type { IVs, Stats } from "./types";

export type LeagueId = "great" | "ultra" | "master";
export interface League { id: LeagueId; name: string; cap: number | null; short: string; }

export const LEAGUES: League[] = [
  { id: "great", name: "Great League", cap: 1500, short: "GL" },
  { id: "ultra", name: "Ultra League", cap: 2500, short: "UL" },
  { id: "master", name: "Master League", cap: null, short: "ML" },
];

/** Highest level (0.5 steps) whose CP still fits under the league cap. */
export function bestLevelForLeague(stats: Stats, ivs: IVs, cap: number | null): number {
  if (cap == null) return 50;
  let best = 1;
  for (let lvl = 1; lvl <= 50; lvl += 0.5) {
    if (computeCP(stats, ivs, getCpmForLevel(lvl)) <= cap) best = lvl;
  }
  return best;
}

/**
 * Simplified "league fit" score: the product of the final Attack, Defense and
 * Stamina at the best legal level. Higher = more overall battle value under the
 * cap.
 */
export function leaguePower(stats: Stats, ivs: IVs, level: number): number {
  const cpm = getCpmForLevel(level);
  const a = (stats.attack + ivs.attack) * cpm;
  const d = (stats.defense + ivs.defense) * cpm;
  const s = (stats.stamina + ivs.stamina) * cpm;
  return a * d * s;
}

const optimalStatProductCache = new Map<string, number>();

/** Calculates max theoretical stat product for a species under Great League (1500 CP cap). */
export function getOptimalGLStatProduct(stats: Stats): number {
  const key = `${stats.attack}-${stats.defense}-${stats.stamina}`;
  if (optimalStatProductCache.has(key)) return optimalStatProductCache.get(key)!;

  let maxProduct = 0;
  for (let a = 0; a <= 15; a++) {
    for (let d = 0; d <= 15; d++) {
      for (let s = 0; s <= 15; s++) {
        const ivs = { attack: a, defense: d, stamina: s };
        const lvl = bestLevelForLeague(stats, ivs, 1500);
        const cpm = getCpmForLevel(lvl);
        if (computeCP(stats, ivs, cpm) > 1500) continue;
        const prod = (stats.attack + a) * (stats.defense + d) * (stats.stamina + s) * Math.pow(cpm, 3);
        if (prod > maxProduct) maxProduct = prod;
      }
    }
  }

  optimalStatProductCache.set(key, maxProduct);
  return maxProduct;
}

/**
 * Great League IV Evaluation applying the rule of thumb (Low Attack, High Defense/Stamina).
 */
export function getGreatLeagueEvaluation(stats: Stats, ivs: IVs, level: number): {
  efficiency: number;
  label: string;
  isRuleOfThumbIdeal: boolean;
} {
  const cpm = getCpmForLevel(level);
  const currentProd = (stats.attack + ivs.attack) * (stats.defense + ivs.defense) * (stats.stamina + ivs.stamina) * Math.pow(cpm, 3);
  const optimal = getOptimalGLStatProduct(stats);

  const efficiency = optimal > 0 ? (currentProd / optimal) * 100 : 100;
  const isLowAtk = ivs.attack <= 5;
  const isHighBulk = ivs.defense + ivs.stamina >= 24;
  const isRuleOfThumbIdeal = isLowAtk && isHighBulk;

  let label = `${efficiency.toFixed(1)}% Stat Product`;
  if (isRuleOfThumbIdeal) {
    label += " · ★ Ideal Rule of Thumb (Low Atk / High Bulk)";
  } else if (ivs.attack <= 3) {
    label += " · Low Attack (Good GL candidate)";
  } else if (ivs.attack >= 12) {
    label += " · High Attack (Reaches CP cap early)";
  }

  return { efficiency, label, isRuleOfThumbIdeal };
}
