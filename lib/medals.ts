import medalsRaw from "@/data/medals.json";
import type { MedalDef, MedalTier } from "./types";

export const MEDALS = medalsRaw as unknown as MedalDef[];

export function medalsByCategory(): { category: string; items: MedalDef[] }[] {
  const cats = [...new Set(MEDALS.map((m) => m.category))];
  return cats.map((category) => ({ category, items: MEDALS.filter((m) => m.category === category) }));
}

export interface MedalProgress {
  current: number;
  tier: string | null;        // highest tier reached
  next: MedalTier | null;     // next tier to reach
  remaining: number | null;   // amount still needed for the next tier
  pct: number;                // progress toward the next tier (0-100)
}

export function medalProgress(medal: MedalDef, value: number): MedalProgress {
  const reached = medal.tiers.filter((t) => value >= t.requirement);
  const next = medal.tiers.find((t) => value < t.requirement) ?? null;
  const tier = reached.length ? reached[reached.length - 1].tier : null;
  const base = reached.length ? reached[reached.length - 1].requirement : 0;
  let pct = 100;
  let remaining: number | null = 0;
  if (next) {
    pct = next.requirement > base ? ((value - base) / (next.requirement - base)) * 100 : 0;
    remaining = next.requirement - value;
  }
  return { current: value, tier, next, remaining, pct: Math.max(0, Math.min(100, pct)) };
}
