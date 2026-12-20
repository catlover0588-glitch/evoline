/**
 * Odds & probability engine.
 * All maths is local and dependency-free, so the feature stays free forever.
 */

/** Probability of at least one success in n independent tries. */
export function atLeastOnce(p: number, n: number): number {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return 1 - Math.pow(1 - p, n);
}

/** Expected number of tries for one success. */
export function expectedTries(p: number): number | null {
  if (p <= 0) return null;
  return 1 / p;
}

/** Smallest n with at least `target` chance of one success. */
export function trialsFor(target: number, p: number): number | null {
  if (p <= 0) return null;
  if (p >= 1) return 1;
  return Math.ceil(Math.log(1 - target) / Math.log(1 - p));
}

export interface ConfidentTry {
  target: number;
  tries: number | null;
}

export function confidenceTable(p: number, targets = [0.5, 0.9, 0.99]): ConfidentTry[] {
  return targets.map((t) => ({ target: t, tries: trialsFor(t, p) }));
}

/* -------------------------------------------------- perfect (Hundo) odds */

/**
 * Chance of a perfect 15/15/15 given the IV floor of the encounter.
 * floor 0 (wild) = 1/4096, floor 4 (weather boost) = 1/1728,
 * floor 5 (Best Friend trade) = 1/1331, floor 10 (raid/egg/research) = 1/216,
 * floor 12 (Lucky trade) = 1/64.
 */
export function hundoProbability(ivFloor: number): number {
  const span = 16 - ivFloor;
  if (span <= 0) return 1;
  return 1 / (span * span * span);
}

export const IV_FLOORS: { id: string; label: string; floor: number }[] = [
  { id: "wild", label: "Wild / spawn (0/0/0)", floor: 0 },
  { id: "weather", label: "Weather boosted (4/4/4)", floor: 4 },
  { id: "great", label: "Great Friend trade (2/2/2)", floor: 2 },
  { id: "ultra", label: "Ultra Friend trade (3/3/3)", floor: 3 },
  { id: "best", label: "Best Friend trade (5/5/5)", floor: 5 },
  { id: "raid", label: "Raid / Egg / Research (10/10/10)", floor: 10 },
  { id: "lucky", label: "Lucky trade (12/12/12)", floor: 12 },
];

/* --------------------------------------------------------- Shiny presets */

export const SHINY_PRESETS: { id: string; label: string; p: number }[] = [
  { id: "raid", label: "Raid boss (~1 in 20)", p: 1 / 20 },
  { id: "wild", label: "Wild spawn (~1 in 500)", p: 1 / 500 },
  { id: "wildEvent", label: "Event spawn (~1 in 64)", p: 1 / 64 },
  { id: "community", label: "Community Day (~1 in 25)", p: 1 / 25 },
  { id: "incense", label: "Incense (~1 in 25)", p: 1 / 25 },
  { id: "research", label: "Field research (~1 in 10)", p: 1 / 10 },
  { id: "egg", label: "Egg hatch (~1 in 50)", p: 1 / 50 },
];

/** Pretty-print a probability as a percentage. */
export function pct(p: number, digits = 2): string {
  return `${(p * 100).toFixed(digits)}%`;
}

/** Pretty-print odds as "1 in N". */
export function oneIn(p: number): string {
  if (p <= 0) return "—";
  const n = 1 / p;
  return `1 in ${n >= 100 ? Math.round(n) : n.toFixed(1)}`;
}
