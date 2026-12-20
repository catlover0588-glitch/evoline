import raw from "@/data/typeChart.json";
import type { PokemonType } from "./types";

interface TypeRow {
  superEffective: PokemonType[];
  notVeryEffective: PokemonType[];
  immune: PokemonType[];
}

const chart = raw as Record<string, TypeRow>;

export const ALL_TYPES: PokemonType[] = [
  "Normal", "Fire", "Water", "Electric", "Grass", "Ice",
  "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug",
  "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy",
];

// GO multipliers
export const SE = 1.6;
export const NVE = 0.625;
export const IMMUNE = 0.390625; // 0.625^2

/** Effectiveness of one attacking type against a list of defending types. */
export function effectivenessMultiplier(attack: PokemonType, defenders: PokemonType[]): number {
  const row = chart[attack];
  if (!row) return 1;
  let mult = 1;
  for (const d of defenders) {
    if (row.superEffective.includes(d)) mult *= SE;
    else if (row.immune.includes(d)) mult *= IMMUNE;
    else if (row.notVeryEffective.includes(d)) mult *= NVE;
  }
  return mult;
}

export function describeMultiplier(mult: number): string {
  if (mult > 2.2) return "Double weakness";
  if (mult > 1.05) return "Super effective";
  if (mult < 0.55) return "Double resist";
  if (mult < 0.95) return "Not very effective";
  return "Neutral";
}

/** Bucket every attacking type into weaknesses / resistances for a defender. */
export function defensiveProfile(defenders: PokemonType[]) {
  const weaknesses: { type: PokemonType; mult: number }[] = [];
  const resistances: { type: PokemonType; mult: number }[] = [];
  for (const atk of ALL_TYPES) {
    const mult = effectivenessMultiplier(atk, defenders);
    if (mult > 1.001) weaknesses.push({ type: atk, mult });
    else if (mult < 0.999) resistances.push({ type: atk, mult });
  }
  weaknesses.sort((a, b) => b.mult - a.mult);
  resistances.sort((a, b) => a.mult - b.mult);
  return { weaknesses, resistances };
}
