import movesRaw from "@/data/moves.json";
import { getCpmForLevel } from "./data";
import type { IVs, Move, PokemonType, Species } from "./types";

const MOVES = movesRaw as unknown as Move[];

export function allMoves(): Move[] { return MOVES; }
export function getMove(id: string): Move | undefined { return MOVES.find((m) => m.id === id); }
export function fastMoves(): Move[] { return MOVES.filter((m) => m.category === "fast"); }
export function chargedMoves(): Move[] { return MOVES.filter((m) => m.category === "charged"); }

/* ---------- Buff constants (Pokémon GO battle maths, PvE) ---------- */
export const STAB = 1.2;            // same-type attack bonus
export const WEATHER = 1.2;         // weather boost
export const SHADOW_ATK = 1.2;      // Shadow deals +20%
export const SHADOW_TAKEN = 1.2;    // Shadow takes +20% incoming
export const PURIFIED_REDUCE = 0.8; // Purified takes -20% incoming
export const ADV_BONUS = 1.1;       // Mega / Dynamax level bump (approx)
export const DYNAMAX_HP = 2;        // Dynamax doubles HP

/** Adjustable battle buffs for the calculator. */
export interface BuffOptions {
  stab?: boolean;
  weather?: boolean;
  shadow?: boolean;
  purified?: boolean;
  mega?: boolean;
  dynamax?: boolean;
  gigantamax?: boolean;
  effectiveness?: number;   // 1 / 1.6 / 0.625 / 0.390625
}

export function powerMultiplier(opts: BuffOptions): number {
  let m = 1;
  if (opts.stab) m *= STAB;
  if (opts.weather) m *= WEATHER;
  if (opts.shadow) m *= SHADOW_ATK;
  if (opts.mega) m *= ADV_BONUS;
  if (opts.gigantamax) m *= ADV_BONUS;
  if (opts.effectiveness) m *= opts.effectiveness;
  return m;
}

/** Effective move power after all toggled buffs and type effectiveness. */
export function buffedPower(move: Move, opts: BuffOptions = {}): number {
  return move.power * powerMultiplier(opts);
}

/* ---------- Classic DPS / EPS / DPE ---------- */

/** PvE damage per second of a fast move (buffed power). */
export function fastDPS(move: Move, opts: BuffOptions = {}): number {
  return buffedPower(move, opts) / (move.durationMs / 1000);
}

/** Energy generated per second by a fast move. */
export function energyPerSecond(move: Move): number {
  return move.energy / (move.durationMs / 1000);
}

/** Damage per second of a charged move. */
export function chargedDPS(move: Move, opts: BuffOptions = {}): number {
  return buffedPower(move, opts) / (move.durationMs / 1000);
}

/** Damage per energy of a charged move. */
export function damagePerEnergy(move: Move, opts: BuffOptions = {}): number {
  return move.energy > 0 ? buffedPower(move, opts) / move.energy : 0;
}

export interface Rotation {
  fastCount: number;       // fast moves needed to charge one charged move
  cycleSeconds: number;
  cycleDamage: number;
  dps: number;             // steady-state DPS of the fast+charged cycle
}

/** Steady-state PvE rotation DPS for a fast + charged pair. */
export function rotation(fast: Move, charged: Move, opts: BuffOptions = {}): Rotation {
  const fastCount = Math.max(1, Math.ceil(charged.energy / Math.max(1, fast.energy)));
  const fastPower = buffedPower(fast, opts);
  const chargedPower = buffedPower(charged, opts);
  const cycleSeconds = (fastCount * fast.durationMs + charged.durationMs) / 1000;
  const cycleDamage = fastCount * fastPower + chargedPower;
  return { fastCount, cycleSeconds, cycleDamage, dps: cycleDamage / cycleSeconds };
}

/* ---------- Level & trainer caps ---------- */

/** Highest Pokémon level a given trainer level can power a Pokémon to. */
export function maxLevelForTrainer(trainerLevel: number): number {
  if (trainerLevel >= 40) return 50;
  return Math.min(40, Math.floor((trainerLevel + 1.5) * 2) / 2);
}

export interface CombatStats {
  attack: number;
  defense: number;
  stamina: number;
  hp: number;
  tdo: number;
}

/**
 * Effective battle stats at a given level, including Shadow / Purified / Dynamax
 * modifiers. TDO (total damage output) = rotation DPS * effective bulk.
 */
export function combatStats(
  sp: Species,
  ivs: IVs,
  level: number,
  rotationDPS: number,
  opts: BuffOptions = {}
): CombatStats {
  const cpm = getCpmForLevel(level);
  let atk = (sp.stats.attack + ivs.attack) * cpm;
  let def = (sp.stats.defense + ivs.defense) * cpm;
  let sta = (sp.stats.stamina + ivs.stamina) * cpm;
  if (opts.shadow) atk *= SHADOW_ATK;
  if (opts.mega) atk *= ADV_BONUS;
  // Incoming-damage modifiers are folded into effective defence.
  if (opts.shadow) def /= SHADOW_TAKEN;
  if (opts.purified) def /= PURIFIED_REDUCE;
  if (opts.dynamax || opts.gigantamax) sta *= DYNAMAX_HP;
  const hp = Math.max(10, Math.floor(sta));
  const tdo = rotationDPS * def * sta;
  return { attack: atk, defense: def, stamina: sta, hp, tdo };
}

/* ---------- Learnable-move helpers ---------- */

/**
 * Moves a species can use. Uses the imported learnset when present, otherwise
 * falls back to every move matching the species' own types (a starter guess).
 */
export function suggestedMovesForSpecies(sp: Species): { fast: Move[]; charged: Move[] } {
  if (sp.fastMoves?.length || sp.chargedMoves?.length) {
    return {
      fast: (sp.fastMoves ?? []).map(getMove).filter(Boolean) as Move[],
      charged: (sp.chargedMoves ?? []).map(getMove).filter(Boolean) as Move[],
    };
  }
  const types = new Set<PokemonType>([...sp.types, "Normal"]);
  return {
    fast: MOVES.filter((m) => m.category === "fast" && types.has(m.type)),
    charged: MOVES.filter((m) => m.category === "charged" && types.has(m.type)),
  };
}
