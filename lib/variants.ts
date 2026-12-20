import { getAllSpecies } from "./data";
import { formsForSpecies } from "./forms";
import { flagsForEntry } from "./flags";
import type { CollectionEntry, FlagId, Species } from "./types";

export interface MatrixDimension {
  id: string;
  label: string;
  description: string;
  total: number;
  done: number;
  pct: number;
  missing: number[];
}

interface DimDef {
  id: string;
  label: string;
  description: string;
  possible: (dexId: number) => boolean;
  match: (entry: CollectionEntry) => boolean;
}

const all = () => true;
const hasForm = (dexId: number, kind: string) => formsForSpecies(dexId).some((f) => f.kind === kind);
const flag = (entry: CollectionEntry, f: FlagId) => flagsForEntry(entry).includes(f);

export const DIMENSIONS: DimDef[] = [
  { id: "caught", label: "Caught", description: "Registered in your dex",
    possible: all, match: () => true },
  { id: "shiny", label: "Shiny", description: "Alternate-colour variant",
    possible: all, match: (e) => flag(e, "shiny") },
  { id: "hundo", label: "Hundo", description: "Perfect 15/15/15 IVs",
    possible: all, match: (e) => flag(e, "hundo") },
  { id: "shundo", label: "Shundo", description: "Shiny and perfect",
    possible: all, match: (e) => flag(e, "shundo") },
  { id: "lucky", label: "Lucky", description: "Lucky trade result",
    possible: all, match: (e) => flag(e, "lucky") },
  { id: "xxl", label: "XXL", description: "Extra-large",
    possible: all, match: (e) => flag(e, "xxl") },
  { id: "xxs", label: "XXS", description: "Extra-small",
    possible: all, match: (e) => flag(e, "xxs") },
  { id: "shadow", label: "Shadow", description: "Shadow variant",
    possible: (d) => !!speciesByDex(d)?.shadow, match: (e) => flag(e, "shadow") },
  { id: "purified", label: "Purified", description: "Purified from Shadow",
    possible: (d) => !!speciesByDex(d)?.shadow, match: (e) => flag(e, "purified") },
  { id: "mega", label: "Mega", description: "Has a Mega Evolution",
    possible: (d) => hasForm(d, "mega"), match: (e) => flag(e, "mega") },
  { id: "gigantamax", label: "Gigantamax", description: "G-Max capable",
    possible: (d) => hasForm(d, "gigantamax"), match: (e) => flag(e, "gigantamax") },
];

let cachedById: Map<number, Species> | null = null;
function speciesByDex(dexId: number): Species | undefined {
  if (!cachedById) cachedById = new Map(getAllSpecies().map((s) => [s.dexId, s]));
  return cachedById.get(dexId);
}

export function completionMatrix(entries: CollectionEntry[]): MatrixDimension[] {
  const allSpecies = getAllSpecies();
  return DIMENSIONS.map((dim) => {
    const possible = allSpecies.filter((s) => dim.possible(s.dexId));
    const doneSet = new Set<number>();
    for (const e of entries) {
      if (dim.possible(e.dexId) && dim.match(e)) doneSet.add(e.dexId);
    }
    const done = doneSet.size;
    const total = possible.length;
    return {
      id: dim.id,
      label: dim.label,
      description: dim.description,
      total,
      done,
      pct: total ? (done / total) * 100 : 0,
      missing: possible.map((s) => s.dexId).filter((d) => !doneSet.has(d)),
    };
  });
}
