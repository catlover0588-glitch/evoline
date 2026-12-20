import type { CollectionEntry, FlagId, IVs, Species } from "./types";
import { getCpmTable } from "./data";
import { allForms } from "./forms";
import { deriveFlags } from "./flags";

export function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const KNOWN_FLAGS: FlagId[] = [
  "shadow", "purified", "shiny", "lucky", "xxl", "xl", "xs", "xxs",
  "dynamax", "gigantamax", "mega", "hundo", "shundo"
];

const FLAG_ALIASES: Record<string, FlagId> = {
  shadow: "shadow", purified: "purified", shiny: "shiny", lucky: "lucky",
  xxl: "xxl", xl: "xl", xs: "xs", xxs: "xxs", dynamax: "dynamax", dmax: "dynamax",
  gigantamax: "gigantamax", gmax: "gigantamax", "g-max": "gigantamax", mega: "mega",
  hundo: "hundo", "100%": "hundo", shundo: "shundo",
};

/* ------------------------------------------------------------------ *
 * CSV
 * ------------------------------------------------------------------ */

export const CSV_HEADER = "dexId,name,ivA,ivD,ivS,level,flags,formId,nickname,heightM,weightKg,caughtDate,caughtLocation";

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCSV(entries: CollectionEntry[], nameOf: (dexId: number) => string): string {
  const rows = entries.map((e) =>
    [
      String(e.dexId),
      csvCell(nameOf(e.dexId)),
      String(e.ivs.attack),
      String(e.ivs.defense),
      String(e.ivs.stamina),
      String(e.level),
      (e.flags ?? []).join(";"),
      e.formId ?? "",
      csvCell(e.nickname ?? ""),
      e.heightM != null ? String(e.heightM) : "",
      e.weightKg != null ? String(e.weightKg) : "",
      csvCell(e.caughtDate ?? ""),
      csvCell(e.caughtLocation ?? ""),
    ].join(",")
  );
  return [CSV_HEADER, ...rows].join("\n");
}

function splitCSVLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else quoted = false;
      } else cur += ch;
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      out.push(cur); cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

function clampIv(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(15, Math.round(n)));
}

function parseFlags(token: string): FlagId[] {
  return token
    .split(/[;|]/)
    .map((t) => t.trim().toLowerCase())
    .map((t) => FLAG_ALIASES[t])
    .filter((f): f is FlagId => Boolean(f));
}

export interface ImportResult {
  entries: CollectionEntry[];
  errors: string[];
  notices?: string[];
  mergeBySourceId?: boolean;
}

export function parseCSV(text: string, resolve: (token: string) => Species | undefined): ImportResult {
  const errors: string[] = [];
  const entries: CollectionEntry[] = [];
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);

  lines.forEach((line, i) => {
    const cells = splitCSVLine(line).map((c) => c.trim());
    const head = cells[0]?.toLowerCase();
    if (i === 0 && head === "dexid") return; // header row

    const species = resolve(cells[0] ?? "") ?? resolve(cells[1] ?? "");
    if (!species) {
      errors.push(`Line ${i + 1}: unknown species "${cells[0] || cells[1] || "?"}"`);
      return;
    }
    const ivA = clampIv(Number(cells[2]));
    const ivD = clampIv(Number(cells[3]));
    const ivS = clampIv(Number(cells[4]));
    const level = Number(cells[5]);

    entries.push({
      id: newId(),
      dexId: species.dexId,
      ivs: { attack: ivA, defense: ivD, stamina: ivS },
      level: Number.isFinite(level) && level >= 1 ? Math.min(50, level) : 20,
      addedAt: Date.now(),
      flags: cells[6] ? parseFlags(cells[6]) : undefined,
      formId: cells[7] ? cells[7] : undefined,
      nickname: cells[8] ? cells[8] : undefined,
      heightM: cells[9] ? Number(cells[9]) : undefined,
      weightKg: cells[10] ? Number(cells[10]) : undefined,
      caughtDate: cells[11] ? cells[11] : undefined,
      caughtLocation: cells[12] ? cells[12] : undefined,
    });
  });

  return { entries, errors };
}

/* ------------------------------------------------------------------ *
 * JSON
 * ------------------------------------------------------------------ */

export function toJSON(entries: CollectionEntry[], nameOf: (dexId: number) => string): string {
  return JSON.stringify(
    {
      app: "Evoline",
      kind: "collection",
      exportedAt: new Date().toISOString(),
      count: entries.length,
      entries: entries.map((e) => ({ ...e, name: nameOf(e.dexId) })),
    },
    null,
    2
  );
}

export function parseJSON(text: string, resolve: (token: string) => Species | undefined): ImportResult {
  const errors: string[] = [];
  const entries: CollectionEntry[] = [];
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { entries, errors: ["That file is not valid JSON."] };
  }

  if (
    data != null &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    Array.isArray((data as { pokemons?: unknown }).pokemons)
  ) {
    return parsePokemonGoStats(data, resolve);
  }

  const rawList: unknown[] = Array.isArray(data)
    ? (data as unknown[])
    : ((data as { entries?: unknown[] })?.entries ?? []);

  if (!Array.isArray(rawList) || rawList.length === 0) {
    return { entries, errors: ["No collection entries found in that JSON."] };
  }

  rawList.forEach((raw, i) => {
    const r = raw as Partial<CollectionEntry> & { name?: string; dexId?: number };
    const species = r.dexId != null ? resolve(String(r.dexId)) : r.name ? resolve(r.name) : undefined;
    if (!species) {
      errors.push(`Entry ${i + 1}: unknown species.`);
      return;
    }
    const ivs = (r.ivs ?? { attack: 0, defense: 0, stamina: 0 }) as IVs;
    entries.push({
      id: newId(),
      sourceId: typeof r.sourceId === "string" ? r.sourceId : undefined,
      dexId: species.dexId,
      ivs: { attack: clampIv(ivs.attack), defense: clampIv(ivs.defense), stamina: clampIv(ivs.stamina) },
      level: Number.isFinite(r.level) ? Math.min(50, Math.max(1, Number(r.level))) : 20,
      addedAt: r.addedAt ?? Date.now(),
      flags: Array.isArray(r.flags) ? r.flags.filter((f): f is FlagId => KNOWN_FLAGS.includes(f as FlagId)) : undefined,
      formId: r.formId,
      nickname: r.nickname,
      heightM: r.heightM,
      weightKg: r.weightKg,
      caughtDate: r.caughtDate,
      caughtLocation: r.caughtLocation,
    });
  });

  return { entries, errors };
}

type PokemonGoStatsPokemon = {
  id?: string | number;
  pokemonId?: number;
  cpMultiplier?: number;
  individualAttack?: number;
  individualDefense?: number;
  individualStamina?: number;
  creationTimeMs?: number;
  heightM?: number;
  weightKg?: number;
  nickname?: string;
  isEgg?: boolean;
  isLucky?: boolean;
  pokemonTagIds?: Array<string | number>;
  pokemonDisplay?: {
    formName?: string;
    shiny?: boolean;
    alignment?: number;
  };
};

const POGO_TAG_FLAGS: Record<string, FlagId> = {
  shiny: "shiny",
  lucky: "lucky",
  shadow: "shadow",
  purified: "purified",
  "perfect 100%": "hundo",
  "100%": "hundo",
  dynamax: "dynamax",
  gigantamax: "gigantamax",
  "mega evolve": "mega",
};

function parsePokemonGoStats(
  data: unknown,
  resolve: (token: string) => Species | undefined
): ImportResult {
  const errors: string[] = [];
  const notices: string[] = [];
  const entries: CollectionEntry[] = [];
  const root = data as {
    pokemons: unknown[];
    tags?: Array<{ id?: string | number; name?: string }>;
  };
  const tags = new Map<string, FlagId>();
  for (const tag of root.tags ?? []) {
    const flag = tag.name ? POGO_TAG_FLAGS[tag.name.trim().toLowerCase()] : undefined;
    if (flag && tag.id != null) tags.set(String(tag.id), flag);
  }

  const cpmTable = getCpmTable();
  const forms = allForms();
  let eggsSkipped = 0;
  let levelFallbacks = 0;

  root.pokemons.forEach((raw, index) => {
    if (!raw || typeof raw !== "object") {
      errors.push(`Pokémon ${index + 1}: invalid record.`);
      return;
    }
    const pokemon = raw as PokemonGoStatsPokemon;
    if (pokemon.isEgg) {
      eggsSkipped++;
      return;
    }

    const dexId = Number(pokemon.pokemonId);
    const species = Number.isFinite(dexId) ? resolve(String(dexId)) : undefined;
    if (!species) {
      errors.push(`Pokémon ${index + 1}: unknown Pokédex number.`);
      return;
    }

    const ivs = {
      attack: clampIv(Number(pokemon.individualAttack)),
      defense: clampIv(Number(pokemon.individualDefense)),
      stamina: clampIv(Number(pokemon.individualStamina)),
    };
    const flags = new Set<FlagId>();
    for (const tagId of pokemon.pokemonTagIds ?? []) {
      const flag = tags.get(String(tagId));
      if (flag) flags.add(flag);
    }
    if (pokemon.pokemonDisplay?.shiny) flags.add("shiny");
    if (pokemon.isLucky) flags.add("lucky");
    if (pokemon.pokemonDisplay?.alignment === 1) flags.add("shadow");
    if (pokemon.pokemonDisplay?.alignment === 2) flags.add("purified");

    const cpm = Number(pokemon.cpMultiplier);
    const closestCpm = Number.isFinite(cpm)
      ? cpmTable.reduce((best, entry) =>
          Math.abs(entry.cpm - cpm) < Math.abs(best.cpm - cpm) ? entry : best
        )
      : undefined;
    const level = closestCpm?.level ?? 20;
    if (!closestCpm) levelFallbacks++;

    const formName = normalize(pokemon.pokemonDisplay?.formName ?? "");
    const formId = formName && formName !== "unset"
      ? forms.find((form) =>
          form.baseDexId === dexId &&
          normalize(form.note ?? "") === formName
        )?.id
      : undefined;
    const caughtDate = Number(pokemon.creationTimeMs) > 0
      ? new Date(Number(pokemon.creationTimeMs)).toISOString().slice(0, 10)
      : undefined;

    entries.push({
      id: newId(),
      sourceId: pokemon.id != null ? String(pokemon.id) : undefined,
      dexId,
      nickname: pokemon.nickname?.trim() || undefined,
      ivs,
      level,
      addedAt: Number(pokemon.creationTimeMs) || Date.now(),
      flags: deriveFlags(ivs, [...flags]),
      formId,
      heightM: Number.isFinite(Number(pokemon.heightM)) ? Number(pokemon.heightM) : undefined,
      weightKg: Number.isFinite(Number(pokemon.weightKg)) ? Number(pokemon.weightKg) : undefined,
      caughtDate,
    });
  });

  if (eggsSkipped) notices.push(`Skipped ${eggsSkipped} unhatched eggs; they are not Pokémon yet.`);
  if (levelFallbacks) notices.push(`${levelFallbacks} Pokémon used the default level because their level data was missing.`);
  return { entries, errors, notices, mergeBySourceId: true };
}

/* ------------------------------------------------------------------ *
 * Quick paste
 * ------------------------------------------------------------------ */

export function parsePaste(text: string, resolve: (token: string) => Species | undefined): ImportResult {
  const errors: string[] = [];
  const entries: CollectionEntry[] = [];

  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("//") && !l.startsWith("#!"))
    .forEach((line, i) => {
      const tokens = line.replace(/,/g, " ").split(/\s+/).filter(Boolean);
      if (tokens.length === 0) return;

      let species: Species | undefined;
      let consumed = 0;
      for (let k = tokens.length; k >= 1; k--) {
        const candidate = tokens.slice(0, k).join(" ");
        const found = resolve(candidate);
        if (found) { species = found; consumed = k; break; }
      }
      if (!species) {
        errors.push(`Line ${i + 1}: could not find a species in "${line}".`);
        return;
      }

      const rest = tokens.slice(consumed).map((t) => t.toLowerCase());
      let ivs: IVs | undefined;
      let level = 20;
      const flags: FlagId[] = [];

      for (const t of rest) {
        const ivMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{1,2})$/.exec(t);
        if (ivMatch) {
          ivs = { attack: clampIv(Number(ivMatch[1])), defense: clampIv(Number(ivMatch[2])), stamina: clampIv(Number(ivMatch[3])) };
          continue;
        }
        const lvlMatch = /^@?(\d{1,2}(?:\.5)?)$/.exec(t);
        if (lvlMatch) {
          level = Math.min(50, Math.max(1, Number(lvlMatch[1])));
          continue;
        }
        const flag = FLAG_ALIASES[t.replace(/^@/, "")];
        if (flag) { flags.push(flag); continue; }
      }

      if (!ivs) {
        errors.push(`Line ${i + 1}: add IVs like 15/15/14 for "${species.name}".`);
        return;
      }

      entries.push({
        id: newId(),
        dexId: species.dexId,
        ivs,
        level,
        addedAt: Date.now(),
        flags: flags.length ? flags : undefined,
      });
    });

  return { entries, errors };
}

export function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function makeResolver(all: Species[]): (token: string) => Species | undefined {
  const byName = new Map<string, Species>();
  const byDex = new Map<number, Species>();
  for (const s of all) {
    byName.set(normalize(s.name), s);
    if (!byDex.has(s.dexId)) byDex.set(s.dexId, s);
  }
  return (token: string) => {
    const t = token.trim();
    if (!t) return undefined;
    const digits = t.replace(/^#/, "");
    if (/^\d+$/.test(digits)) {
      const hit = byDex.get(Number(digits));
      if (hit) return hit;
    }
    const key = normalize(t);
    if (byName.has(key)) return byName.get(key);
    for (const [k, v] of byName) if (k.startsWith(key)) return v;
    return undefined;
  };
}
