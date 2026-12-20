import speciesRaw from "@/data/species.json";
import cpmRaw from "@/data/cpm.json";
import type { CpmEntry, EvolutionRequirement, Species } from "./types";

const species = speciesRaw as unknown as Species[];
const cpmTable = cpmRaw as unknown as CpmEntry[];

const LEGENDARY_DEX_IDS = new Set([
  144, 145, 146, 150, 151,
  243, 244, 245, 249, 250, 251,
  377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
  480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493,
  494, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
  716, 717, 718, 719, 720, 721,
  772, 773, 785, 786, 787, 788, 789, 790, 791, 792, 793, 794, 795, 796, 797, 798, 799, 800, 801, 802, 803, 804, 805, 806, 807, 808, 809,
  888, 889, 890, 891, 892, 893, 894, 895, 896, 897, 898, 905,
  1001, 1002, 1003, 1004, 1007, 1008, 1014, 1015, 1016, 1017, 1024, 1025
]);

export function isLegendary(s: Species): boolean {
  return Boolean(s.legendary || s.mythical || LEGENDARY_DEX_IDS.has(s.dexId));
}

export function getAllSpecies(): Species[] {
  return species;
}

export function getSpeciesByDexId(dexId: number): Species | undefined {
  return species.find((s) => s.dexId === dexId);
}

export function searchSpecies(query: string): Species[] {
  const q = query.trim().toLowerCase();
  if (!q) return species;
  return species.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      String(s.dexId) === q ||
      s.types.some((t) => t.toLowerCase() === q)
  );
}

export function getCpmTable(): CpmEntry[] {
  return cpmTable;
}

export function getCpmForLevel(level: number): number {
  const exact = cpmTable.find((e) => e.level === level);
  if (exact) return exact.cpm;
  const below = [...cpmTable].reverse().find((e) => e.level < level);
  const above = cpmTable.find((e) => e.level > level);
  if (below && above) {
    const t = (level - below.level) / (above.level - below.level);
    return below.cpm + t * (above.cpm - below.cpm);
  }
  return cpmTable[cpmTable.length - 1].cpm;
}

/** Evolution that leads INTO this species (parent + its requirement). */
export function getIncomingEvolution(
  dexId: number
): { from: Species; requirement: EvolutionRequirement } | undefined {
  for (const s of species) {
    const link = (s.evolvesTo ?? []).find((l) => l.dexId === dexId);
    if (link) return { from: s, requirement: link.requirement };
  }
  return undefined;
}

/** Every species connected to the given one by evolution (both directions). */
export function getFamily(dexId: number): Species[] {
  const byId = new Map(species.map((s) => [s.dexId, s]));
  const seen = new Set<number>();
  const queue: number[] = [dexId];
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const s = byId.get(id);
    if (!s) continue;
    if (s.evolvesFrom != null) queue.push(s.evolvesFrom);
    for (const link of s.evolvesTo ?? []) queue.push(link.dexId);
  }
  return [...seen].map((id) => byId.get(id)!).filter(Boolean).sort((a, b) => a.dexId - b.dexId);
}

export function getEvolutionFamilies(allSpecies: Species[] = species): Species[][] {
  const byId = new Map(allSpecies.map((s) => [s.dexId, s]));
  const children = new Map<number, Set<number>>();
  const parents = new Map<number, number>();

  for (const parent of allSpecies) {
    for (const link of parent.evolvesTo ?? []) {
      if (!byId.has(link.dexId)) continue;
      const familyChildren = children.get(parent.dexId) ?? new Set<number>();
      familyChildren.add(link.dexId);
      children.set(parent.dexId, familyChildren);
      parents.set(link.dexId, parent.dexId);
    }
  }
  for (const child of allSpecies) {
    if (child.evolvesFrom == null || !byId.has(child.evolvesFrom)) continue;
    const familyChildren = children.get(child.evolvesFrom) ?? new Set<number>();
    familyChildren.add(child.dexId);
    children.set(child.evolvesFrom, familyChildren);
    parents.set(child.dexId, child.evolvesFrom);
  }

  const assigned = new Set<number>();
  const families: Species[][] = [];
  const roots = allSpecies
    .filter((s) => !parents.has(s.dexId))
    .sort((a, b) => a.dexId - b.dexId);

  for (const root of roots) {
    const family: Species[] = [];
    const queue = [root.dexId];
    while (queue.length) {
      const id = queue.shift()!;
      if (assigned.has(id)) continue;
      const member = byId.get(id);
      if (!member) continue;
      assigned.add(id);
      family.push(member);
      queue.push(...(children.get(id) ?? []));
    }
    families.push(family.sort((a, b) => a.dexId - b.dexId));
  }

  for (const member of allSpecies) {
    if (!assigned.has(member.dexId)) families.push([member]);
  }

  return families;
}
