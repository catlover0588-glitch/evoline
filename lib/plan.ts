import { getFamily, getSpeciesByDexId } from "./data";
import { describeRequirement } from "./evolution";
import { dayNight, formatDuration } from "./sun";
import type { CollectionEntry } from "./types";

export interface PlanProgress { current: number; target: number; label: string; }

export type PlanCategory =
  | "evolution" | "buddy" | "item" | "trade" | "window" | "egg" | "candy";

export interface PlanAction {
  id: string;
  category: PlanCategory;
  title: string;
  detail: string;
  priority: number;
  progress?: PlanProgress;
  href?: string;
}

export interface Incubating {
  id: string;
  km: number;
  walked: number;
  label?: string;
}

export interface PlanInputs {
  entries: CollectionEntry[];
  candy?: Record<string, number>;   // family-root dexId -> candy count
  incubator?: Incubating[];
  now?: Date;
  lat?: number;
  lon?: number;
}

const familyRootCache = new Map<number, number>();
export function familyRoot(dexId: number): number {
  const hit = familyRootCache.get(dexId);
  if (hit != null) return hit;
  const fam = getFamily(dexId);
  const root = fam.length ? Math.min(...fam.map((s) => s.dexId)) : dexId;
  familyRootCache.set(dexId, root);
  return root;
}

/** Build the prioritised "what should I do today" list. */
export function buildPlan(inputs: PlanInputs): PlanAction[] {
  const { entries, candy = {}, incubator = [] } = inputs;
  const now = inputs.now ?? new Date();
  const dn = dayNight(now, inputs.lat, inputs.lon);
  const actions: PlanAction[] = [];
  const itemDemand = new Map<string, number>();

  for (const e of entries) {
    const sp = getSpeciesByDexId(e.dexId);
    if (!sp) continue;
    const root = familyRoot(e.dexId);
    const have = candy[root] ?? 0;

    for (const link of sp.evolvesTo ?? []) {
      const req = link.requirement;
      const need = req.candy;
      const deficit = Math.max(0, need - have);
      const ready = deficit === 0 && !req.walkKm && !req.hearts && !req.item && !req.lure && !req.time;
      const remaining = describeRequirement(req).filter((l) => !l.startsWith(`${need} Candy`));

      actions.push({
        id: `evo-${e.id}-${link.dexId}`,
        category: "evolution",
        title: ready
          ? `${sp.name} is ready to evolve into ${link.name}`
          : `${sp.name} → ${link.name}`,
        detail: ready
          ? "All requirements met — evolve it now."
          : deficit > 0
            ? `${deficit} more ${sp.name} Candy needed.${remaining.length ? " Also: " + remaining.join("; ") : ""}`
            : remaining.length ? remaining.join("; ") : "More progress needed.",
        priority: ready ? 95 : 60 + (deficit === 0 ? 15 : 0),
        progress: need > 0 ? { current: Math.min(have, need), target: need, label: "Candy" } : undefined,
        href: `/pokemon/${e.dexId}`,
      });

      if (req.walkKm) {
        actions.push({
          id: `buddy-${e.id}-${link.dexId}`,
          category: "buddy",
          title: `Set ${sp.name} as your Buddy`,
          detail: `Walk ${req.walkKm} km together to reach ${link.name}.`,
          priority: 72,
          href: `/pokemon/${e.dexId}`,
        });
      }
      if (req.hearts) {
        actions.push({
          id: `hearts-${e.id}-${link.dexId}`,
          category: "buddy",
          title: `Earn ${req.hearts} Buddy Hearts with ${sp.name}`,
          detail: `Needed to reach ${link.name}. Hearts build from walking, feeding and battling.`,
          priority: 68,
          href: `/pokemon/${e.dexId}`,
        });
      }
      if (req.item) itemDemand.set(req.item, (itemDemand.get(req.item) ?? 0) + 1);
      if (req.trade) {
        actions.push({
          id: `trade-${e.id}-${link.dexId}`,
          category: "trade",
          title: `Trade ${sp.name} to evolve for 0 Candy`,
          detail: `Trading ${sp.name} evolves it into ${link.name} without spending Candy.`,
          priority: 50,
          href: `/pokemon/${e.dexId}`,
        });
      }
      if (req.time) {
        const open = (req.time === "day") === dn.isDay;
        actions.push({
          id: `window-${e.id}-${link.dexId}`,
          category: "window",
          title: `${link.name}: ${req.time}time evolution`,
          detail: open
            ? `The ${req.time}time window is open now — closes in ${formatDuration(dn.msToFlip)}.`
            : `Wait for ${req.time}time — in about ${formatDuration(dn.msToFlip)}.`,
          priority: open ? 90 : 40,
          href: `/pokemon/${e.dexId}`,
        });
      }
      if (req.lure) {
        actions.push({
          id: `lure-${e.id}-${link.dexId}`,
          category: "item",
          title: `Evolve ${sp.name} near a ${req.lure}`,
          detail: `Place the Lure Module and evolve next to it to reach ${link.name}.`,
          priority: 46,
          href: `/pokemon/${e.dexId}`,
        });
      }
    }
  }

  for (const [item, count] of itemDemand) {
    actions.push({
      id: `item-${item}`,
      category: "item",
      title: `Stock up: ${count} ${item}${count > 1 ? "s" : ""}`,
      detail: `Your pending evolutions need this item. Gather it from Research, Rocket battles or the Shop.`,
      priority: 48,
    });
  }

  for (const inc of incubator) {
    const left = Math.max(0, inc.km - inc.walked);
    actions.push({
      id: `egg-${inc.id}`,
      category: "egg",
      title: left <= 0 ? "Egg ready to hatch" : `Egg: ${left.toFixed(1)} km to hatch`,
      detail: `${inc.label ?? `${inc.km} km egg`} — walked ${inc.walked.toFixed(1)} of ${inc.km} km.`,
      priority: left <= 0 ? 92 : left <= 1 ? 84 : 30,
      progress: { current: Math.min(inc.walked, inc.km), target: inc.km, label: "km" },
      href: "/tools",
    });
  }

  return actions.sort((a, b) => b.priority - a.priority);
}
