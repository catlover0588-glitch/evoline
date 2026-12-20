import { computeCP, ivPercent } from "./cp";
import { getCpmForLevel, getSpeciesByDexId } from "./data";
import { flagsForEntry } from "./flags";
import type { CollectionEntry } from "./types";

export interface AuditRules {
  minIvPercent: number;   // keep anything at or above this IV%
  keepShiny: boolean;
  keepHundo: boolean;
  keepLucky: boolean;
  keepShadow: boolean;
  maxPerSpecies: number;  // keep at most this many of a species (best first)
}

export const DEFAULT_AUDIT_RULES: AuditRules = {
  minIvPercent: 82,
  keepShiny: true,
  keepHundo: true,
  keepLucky: true,
  keepShadow: true,
  maxPerSpecies: 2,
};

export interface AuditRow {
  entry: CollectionEntry;
  dexId: number;
  name: string;
  cp: number;
  ivPct: number;
  keep: boolean;
  reasons: string[];
}

export interface AuditResult {
  rows: AuditRow[];
  keep: AuditRow[];
  transfer: AuditRow[];
}

function score(e: CollectionEntry): number {
  return ivPercent(e.ivs) * 1000 + e.level;
}

export function auditCollection(entries: CollectionEntry[], rules: AuditRules): AuditResult {
  const groups = new Map<number, CollectionEntry[]>();
  for (const e of entries) {
    const list = groups.get(e.dexId) ?? [];
    list.push(e);
    groups.set(e.dexId, list);
  }
  for (const list of groups.values()) list.sort((a, b) => score(b) - score(a));

  const rows: AuditRow[] = entries.map((e) => {
    const sp = getSpeciesByDexId(e.dexId);
    const ivPct = ivPercent(e.ivs);
    const cp = sp ? computeCP(sp.stats, e.ivs, getCpmForLevel(e.level)) : 0;
    const flags = flagsForEntry(e);
    const reasons: string[] = [];
    let keep = false;

    const rank = (groups.get(e.dexId) ?? []).indexOf(e);
    if (rank < rules.maxPerSpecies) { keep = true; reasons.push(`Top ${rank + 1} of its species`); }
    if (ivPct >= rules.minIvPercent) { keep = true; reasons.push(`IV ${ivPct.toFixed(0)}% (>= ${rules.minIvPercent}%)`); }
    if (rules.keepHundo && flags.includes("hundo")) { keep = true; reasons.push("Hundo"); }
    if (rules.keepShiny && flags.includes("shiny")) { keep = true; reasons.push("Shiny"); }
    if (rules.keepLucky && flags.includes("lucky")) { keep = true; reasons.push("Lucky"); }
    if (rules.keepShadow && flags.includes("shadow")) { keep = true; reasons.push("Shadow"); }

    if (!keep) reasons.push(`IV ${ivPct.toFixed(0)}% with rank ${rank + 1}`);

    return { entry: e, dexId: e.dexId, name: sp?.name ?? `#${e.dexId}`, cp, ivPct, keep, reasons };
  });

  const keep = rows.filter((r) => r.keep).sort((a, b) => a.dexId - b.dexId);
  const transfer = rows.filter((r) => !r.keep).sort((a, b) => a.ivPct - b.ivPct);
  return { rows, keep, transfer };
}
