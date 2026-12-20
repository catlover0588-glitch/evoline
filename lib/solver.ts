import { computeCP, computeHP } from "./cp";
import { getCpmForLevel } from "./data";
import type { IVs, Stats } from "./types";

/** The four appraisal ranges GO shows per stat. */
export interface AppraisalRange { id: number; label: string; min: number; max: number; }

export const APPRAISAL_RANGES: AppraisalRange[] = [
  { id: 0, label: "0–7", min: 0, max: 7 },
  { id: 1, label: "8–12", min: 8, max: 12 },
  { id: 2, label: "13–14", min: 13, max: 14 },
  { id: 3, label: "15", min: 15, max: 15 },
];

/** Approximate stardust cost to power a Pokémon up from a given level. */
const DUST_BRACKETS: [number, number][] = [
  [1, 200], [3, 400], [5, 600], [7, 800], [9, 1000], [11, 1300], [13, 1600],
  [15, 1900], [17, 2200], [19, 2500], [21, 3000], [23, 3500], [25, 4000],
  [27, 4500], [29, 5000], [31, 6000], [33, 7000], [35, 8000], [37, 9000],
  [39, 10000], [40.5, 11000], [42.5, 12000], [43.5, 13000], [44.5, 14000],
  [45.5, 15000], [46.5, 16000], [47.5, 17000], [48.5, 18000], [49.5, 19000],
];

export function dustForLevel(level: number): number {
  let cost = DUST_BRACKETS[0][1];
  for (const [start, c] of DUST_BRACKETS) {
    if (level >= start) cost = c;
    else break;
  }
  return cost;
}

export interface SolveInputs {
  stats: Stats;
  cp: number;
  hp?: number;
  dust?: number;
  /** Appraisal range id (0–3) per stat, or -1 / undefined to ignore. */
  appraisal?: (number | undefined)[];
}

export interface IvsCandidate { ivs: IVs; level: number; cp: number; hp: number; }

export interface SolveResult {
  candidates: IvsCandidate[];
  dustIgnored: boolean;   // true when the dust filter had to be relaxed
  truncated: boolean;
}

const MAX_CANDIDATES = 60;

/**
 * Enumerate every (IVs, level) combination that reproduces the entered CP (and
 * HP / appraisal if given). CP is monotonic in level, so each IV set yields at
 * most one level — usually leaving a single answer once the appraisal is added.
 */
export function solveIvs({ stats, cp, hp, dust, appraisal }: SolveInputs): SolveResult {
  if (!Number.isFinite(cp) || cp <= 0) return { candidates: [], dustIgnored: false, truncated: false };

  const ranges = (appraisal ?? []).map((id) =>
    id != null && id >= 0 && id < APPRAISAL_RANGES.length ? APPRAISAL_RANGES[id] : null
  );

  const ivList: IVs[] = [];
  for (let a = 0; a <= 15; a++) {
    if (ranges[0] && (a < ranges[0].min || a > ranges[0].max)) continue;
    for (let d = 0; d <= 15; d++) {
      if (ranges[1] && (d < ranges[1].min || d > ranges[1].max)) continue;
      for (let s = 0; s <= 15; s++) {
        if (ranges[2] && (s < ranges[2].min || s > ranges[2].max)) continue;
        ivList.push({ attack: a, defense: d, stamina: s });
      }
    }
  }

  const search = (useDust: boolean): IvsCandidate[] => {
    const found: IvsCandidate[] = [];
    for (const ivs of ivList) {
      for (let lvl = 1; lvl <= 50; lvl += 0.5) {
        const cpm = getCpmForLevel(lvl);
        if (computeCP(stats, ivs, cpm) !== cp) continue;
        const realHp = computeHP(stats, ivs, cpm);
        if (hp != null && hp > 0 && realHp !== hp) continue;
        if (useDust && dust != null && dust > 0 && dustForLevel(lvl) !== dust) continue;
        found.push({ ivs, level: lvl, cp, hp: realHp });
        if (found.length > 2000) return found; // safeguard
      }
    }
    return found;
  };

  let candidates = search(true);
  let dustIgnored = false;
  if (candidates.length === 0 && dust != null && dust > 0) {
    candidates = search(false);
    dustIgnored = candidates.length > 0;
  }

  candidates.sort((a, b) => {
    const pa = a.ivs.attack + a.ivs.defense + a.ivs.stamina;
    const pb = b.ivs.attack + b.ivs.defense + b.ivs.stamina;
    return pb - pa || a.level - b.level;
  });

  const truncated = candidates.length > MAX_CANDIDATES;
  return { candidates: candidates.slice(0, MAX_CANDIDATES), dustIgnored, truncated };
}
