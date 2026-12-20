import eggsRaw from "@/data/eggs.json";
import { computeCP } from "./cp";
import { getCpmForLevel, getSpeciesByDexId } from "./data";
import type { EggPool, IVs, Stats } from "./types";

const POOLS = eggsRaw as unknown as EggPool[];
const FLOOR_IVS: IVs = { attack: 10, defense: 10, stamina: 10 };
const PERFECT_IVS: IVs = { attack: 15, defense: 15, stamina: 15 };

export function eggPools(): EggPool[] { return POOLS; }

export interface HatchEntry {
  dexId: number;
  name: string;
  cpMin: number;   // IV floor 10/10/10
  cpMax: number;   // 15/15/15
}

export function hatchRange(stats: Stats, level: number): { cpMin: number; cpMax: number } {
  const cpm = getCpmForLevel(level);
  return {
    cpMin: computeCP(stats, FLOOR_IVS, cpm),
    cpMax: computeCP(stats, PERFECT_IVS, cpm),
  };
}

export function poolHatches(pool: EggPool): HatchEntry[] {
  return pool.species
    .map((dexId) => {
      const sp = getSpeciesByDexId(dexId);
      if (!sp) return null;
      const { cpMin, cpMax } = hatchRange(sp.stats, pool.hatchLevel);
      return { dexId, name: sp.name, cpMin, cpMax };
    })
    .filter(Boolean) as HatchEntry[];
}
