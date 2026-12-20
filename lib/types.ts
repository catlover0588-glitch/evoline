export type PokemonType =
  | "Normal" | "Fire" | "Water" | "Electric" | "Grass" | "Ice"
  | "Fighting" | "Poison" | "Ground" | "Flying" | "Psychic" | "Bug"
  | "Rock" | "Ghost" | "Dragon" | "Dark" | "Steel" | "Fairy";

export interface Stats { attack: number; defense: number; stamina: number; }
export interface IVs { attack: number; defense: number; stamina: number; }

/** How a player makes the evolution happen — drives the trainer-involvement tags. */
export type EvolutionMethodTag =
  | "candy" | "item" | "buddy" | "walking" | "trading"
  | "battling" | "collecting" | "lure" | "time" | "gender";

export interface EvolutionRequirement {
  candy: number;
  item?: string;                 // "Metal Coat", "Sinnoh Stone", …
  buddy?: boolean;               // must be your Buddy Pokémon
  walkKm?: number;               // walk distance as Buddy
  hearts?: number;               // Buddy hearts needed
  trade?: boolean;               // can evolve free (0 Candy) after a trade
  lure?: string;                 // evolve next to a Lure Module
  time?: "day" | "night";        // time-of-day lock
  gender?: "male" | "female";    // gender lock
  task?: string;                 // free-text task description
  taskType?: "throws" | "raids" | "catch" | "defeat" | "battle" | "other";
  catchType?: string;            // for taskType "catch"
  catchCount?: number;
  raidCount?: number;
  note?: string;
}

export interface EvolutionLink {
  dexId: number;
  name: string;
  requirement: EvolutionRequirement;
}

export interface Species {
  dexId: number;
  name: string;
  generation: number;
  form?: string;                 // "Alolan", "Galarian", … for alternate forms
  types: PokemonType[];
  stats: Stats;
  evolvesFrom?: number;
  evolvesTo?: EvolutionLink[];
  // Optional metadata (filled in by the game-master import)
  fastMoves?: string[];          // move ids this species can learn
  chargedMoves?: string[];
  shadow?: boolean;              // has a Shadow variant
  mega?: boolean;                // has a Mega Evolution
  gigantamax?: boolean;          // has a Gigantamax form
  dynamax?: boolean;
  legendary?: boolean;
  mythical?: boolean;
  regional?: string[];           // region availability tags ("Alola", "Galar", …)
  rarity?: string;               // rarity tier id
}

export interface CpmEntry { level: number; cpm: number; }

/* ---------- Moves ---------- */

export type MoveCategory = "fast" | "charged";

export interface Move {
  id: string;                    // "VINE_WHIP"
  name: string;                  // "Vine Whip"
  type: PokemonType;
  category: MoveCategory;
  power: number;                 // PvE power
  energy: number;                // fast: energy generated; charged: energy cost (positive)
  durationMs: number;            // PvE duration
  // PvP values (filled by the import script where available)
  pvpPower?: number;
  pvpEnergy?: number;
  pvpTurns?: number;
  legacy?: boolean;              // legacy / Community Day move
}

/* ---------- Forms / variants ---------- */

export type FormKind = "regional" | "costume" | "form" | "mega" | "gigantamax" | "dynamax";

export interface FormVariant {
  id: string;
  baseDexId: number;
  name: string;
  kind: FormKind;
  region?: string;
  types?: PokemonType[];         // type override vs the base form
  stats?: Stats;                 // stat override vs the base form
  note?: string;
}

/* ---------- Special states / attributes ---------- */

export type FlagId =
  | "shadow" | "purified"
  | "shiny" | "lucky"
  | "xxl" | "xl" | "xs" | "xxs"
  | "dynamax" | "gigantamax" | "mega"
  | "hundo" | "shundo";

export interface FlagDef {
  id: FlagId;
  label: string;
  short: string;
  group: "State" | "Cosmetic" | "Size" | "Transform" | "Perfect";
  color: string;
  desc: string;
  combat?: boolean;              // affects damage / HP in the calculator
}

/* ---------- Collection ---------- */

export interface CollectionEntry {
  id: string;
  sourceId?: string;
  dexId: number;
  nickname?: string;
  ivs: IVs;
  level: number;
  addedAt: number;
  flags?: FlagId[];
  formId?: string;
  heightM?: number;
  weightKg?: number;
  caughtDate?: string;
  caughtLocation?: string;
}

/* ---------- Eggs ---------- */

export interface EggPool {
  km: number;
  label: string;
  hatchLevel: number;
  species: number[];
}

/* ---------- Medals ---------- */

export interface MedalTier { tier: string; requirement: number; }
export interface MedalDef {
  id: string;
  name: string;
  category: string;
  unit: string;
  tiers: MedalTier[];
}
