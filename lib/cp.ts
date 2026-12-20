import type { IVs, Stats } from "./types";

/**
 * Pokémon GO CP formula.
 * CP = floor( (Atk+IVa) * sqrt(Def+IVd) * sqrt(Sta+IVs) * CPM^2 / 10 ), min 10.
 */
export function computeCP(stats: Stats, ivs: IVs, cpm: number): number {
  const atk = stats.attack + ivs.attack;
  const def = stats.defense + ivs.defense;
  const sta = stats.stamina + ivs.stamina;
  const raw = (atk * Math.sqrt(def) * Math.sqrt(sta) * cpm * cpm) / 10;
  return Math.max(10, Math.floor(raw));
}

export function ivPercent(ivs: IVs): number {
  return ((ivs.attack + ivs.defense + ivs.stamina) / 45) * 100;
}

export function maxIVs(): IVs {
  return { attack: 15, defense: 15, stamina: 15 };
}

/**
 * Pokémon GO HP formula: floor((Stamina + IV) * CPM), never below 10.
 * The HP shown in-game is exactly this number, which is what makes IV solving work.
 */
export function computeHP(stats: Stats, ivs: IVs, cpm: number): number {
  return Math.max(10, Math.floor((stats.stamina + ivs.stamina) * cpm));
}
