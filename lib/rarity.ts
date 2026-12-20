import rarityRaw from "@/data/rarity.json";
import { getSpeciesByDexId } from "./data";
import { isHundo } from "./flags";
import type { FlagId, IVs, Species } from "./types";

interface RaritySeed {
  legendary: number[];
  mythical: number[];
  pseudo_legendary: number[];
  rare: number[];
}

const SEED = rarityRaw as unknown as RaritySeed;

export interface RarityItem { label: string; points: number; }
export interface RarityResult { score: number; tier: string; breakdown: RarityItem[]; }

function basePoints(sp: Species): RarityItem {
  if (SEED.mythical.includes(sp.dexId)) return { label: "Mythical species", points: 70 };
  if (SEED.legendary.includes(sp.dexId)) return { label: "Legendary species", points: 60 };
  if (SEED.pseudo_legendary.includes(sp.dexId)) return { label: "Pseudo-legendary line", points: 45 };
  if (sp.mythical) return { label: "Mythical species", points: 70 };
  if (sp.legendary) return { label: "Legendary species", points: 60 };
  if (sp.regional?.length) return { label: "Regional form", points: 40 };
  if (sp.rarity === "rare" || SEED.rare.includes(sp.dexId)) return { label: "Notable species", points: 32 };
  if (sp.stats.attack + sp.stats.defense + sp.stats.stamina >= 620)
    return { label: "High base stats", points: 28 };
  return { label: "Common species", points: 16 };
}

export function tierForScore(score: number): string {
  if (score >= 90) return "Mythic";
  if (score >= 78) return "Legendary";
  if (score >= 62) return "Epic";
  if (score >= 45) return "Rare";
  if (score >= 28) return "Uncommon";
  return "Common";
}

export function rarityScore(
  sp: Species,
  ivs?: IVs,
  flags: FlagId[] = []
): RarityResult {
  const breakdown: RarityItem[] = [basePoints(sp)];

  if (ivs) {
    const pct = ((ivs.attack + ivs.defense + ivs.stamina) / 45) * 100;
    breakdown.push({ label: `IV quality (${pct.toFixed(1)}%)`, points: Math.round(pct * 0.3) });
    if (isHundo(ivs)) breakdown.push({ label: "Perfect (Hundo) IVs", points: 18 });
  }

  const add = (cond: boolean, label: string, points: number) => {
    if (cond) breakdown.push({ label, points });
  };
  add(flags.includes("shiny"), "Shiny", 15);
  add(flags.includes("shadow"), "Shadow", 14);
  add(flags.includes("purified"), "Purified", 4);
  add(flags.includes("lucky"), "Lucky", 10);
  add(flags.includes("xxl") || flags.includes("xxs"), "XXL / XXS size", 6);
  add(flags.includes("dynamax"), "Dynamax", 12);
  add(flags.includes("gigantamax"), "Gigantamax", 16);
  add(flags.includes("mega"), "Mega capable", 14);
  add(flags.includes("shundo"), "Shundo", 20);

  const score = Math.min(100, breakdown.reduce((s, b) => s + b.points, 0));
  return { score, tier: tierForScore(score), breakdown };
}

/** Rarity for a raw dexId (used by the scanner + collection). */
export function rarityForDexId(dexId: number, ivs?: IVs, flags: FlagId[] = []): RarityResult | undefined {
  const sp = getSpeciesByDexId(dexId);
  if (!sp) return undefined;
  return rarityScore(sp, ivs, flags);
}
