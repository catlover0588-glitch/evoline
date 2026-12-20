import type { CollectionEntry, FlagDef, FlagId } from "./types";

export const FLAGS: FlagDef[] = [
  { id: "shadow", label: "Shadow", short: "SHD", group: "State", color: "#a855f7",
    desc: "Deals 20% more damage but takes 20% more.", combat: true },
  { id: "purified", label: "Purified", short: "PUR", group: "State", color: "#22d3ee",
    desc: "Purified — takes less incoming damage.", combat: true },
  { id: "shiny", label: "Shiny", short: "★", group: "Cosmetic", color: "#fbbf24",
    desc: "Alternate-colour variant." },
  { id: "lucky", label: "Lucky", short: "LKY", group: "Cosmetic", color: "#4ade80",
    desc: "Lucky Pokémon — cheaper to power up." },
  { id: "xxl", label: "XXL", short: "XXL", group: "Size", color: "#fb7185",
    desc: "Extra-extra-large variant." },
  { id: "xl", label: "XL", short: "XL", group: "Size", color: "#f43f5e",
    desc: "Extra-large variant." },
  { id: "xs", label: "XS", short: "XS", group: "Size", color: "#60a5fa",
    desc: "Extra-small variant." },
  { id: "xxs", label: "XXS", short: "XXS", group: "Size", color: "#93c5fd",
    desc: "Extra-extra-small variant." },
  { id: "dynamax", label: "Dynamax", short: "DYN", group: "Transform", color: "#f87171",
    desc: "Doubles HP in battle.", combat: true },
  { id: "gigantamax", label: "Gigantamax", short: "G-MAX", group: "Transform", color: "#fb923c",
    desc: "G-Max form with a signature Max Move.", combat: true },
  { id: "mega", label: "Mega", short: "MEGA", group: "Transform", color: "#e879f9",
    desc: "Mega Evolved — temporarily stronger.", combat: true },
  { id: "hundo", label: "Hundo", short: "100%", group: "Perfect", color: "#34d399",
    desc: "Perfect 15/15/15 IVs." },
  { id: "shundo", label: "Shundo", short: "SH✦", group: "Perfect", color: "#f472b6",
    desc: "Shiny and perfect IVs." },
];

export const FLAG_GROUPS: FlagDef["group"][] = ["State", "Cosmetic", "Size", "Transform", "Perfect"];

export function flagDef(id: FlagId): FlagDef | undefined {
  return FLAGS.find((f) => f.id === id);
}

export function isHundo(ivs: { attack: number; defense: number; stamina: number }): boolean {
  return ivs.attack === 15 && ivs.defense === 15 && ivs.stamina === 15;
}

/**
 * Derived flags for a species + owner attributes. Hundo/Shundo are computed from
 * the IVs so a user never has to tick them by hand.
 */
export function deriveFlags(
  ivs: { attack: number; defense: number; stamina: number },
  chosen: FlagId[] = []
): FlagId[] {
  const out = new Set<FlagId>(chosen);
  const hundo = isHundo(ivs);
  if (hundo) out.add("hundo");
  if (hundo && out.has("shiny")) out.add("shundo");
  return [...out];
}

export function flagsForEntry(entry: CollectionEntry): FlagId[] {
  return deriveFlags(entry.ivs, entry.flags ?? []);
}
