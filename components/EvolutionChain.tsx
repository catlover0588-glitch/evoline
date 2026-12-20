import Link from "next/link";
import type { Species } from "@/lib/types";
import { trainerTags } from "@/lib/evolution";

function Node({ sp, current }: { sp: Species; current: number }) {
  return (
    <Link
      href={`/pokemon/${sp.dexId}`}
      className={`evo-node${sp.dexId === current ? " current" : ""}`}
    >
      #{String(sp.dexId).padStart(3, "0")} {sp.name}
    </Link>
  );
}

function Branch({
  sp,
  byId,
  current,
}: {
  sp: Species;
  byId: Map<number, Species>;
  current: number;
}) {
  const children = sp.evolvesTo ?? [];
  return (
    <div className="evo">
      <Node sp={sp} current={current} />
      {children.map((link) => {
        const child = byId.get(link.dexId);
        if (!child) return null;
        const tags = trainerTags(link.requirement);
        const extra = tags.filter((t) => t.id !== "candy").map((t) => t.label);
        return (
          <div key={link.dexId} className="evo">
            <span className="evo-arrow">
              →{" "}
              <span className="evo-candy">
                {link.requirement.candy} candy
                {extra.length > 0 ? ` + ${extra.join(", ")}` : ""}
              </span>
            </span>
            <Branch sp={child} byId={byId} current={current} />
          </div>
        );
      })}
    </div>
  );
}

export default function EvolutionChain({
  family,
  current,
}: {
  family: Species[];
  current: number;
}) {
  if (family.length <= 1) {
    return <p className="muted">This Pokémon does not evolve.</p>;
  }
  const byId = new Map(family.map((s) => [s.dexId, s]));
  const roots = family.filter((s) => s.evolvesFrom == null || !byId.has(s.evolvesFrom));
  return (
    <div className="chiprow">
      {roots.map((r) => (
        <Branch key={r.dexId} sp={r} byId={byId} current={current} />
      ))}
    </div>
  );
}
