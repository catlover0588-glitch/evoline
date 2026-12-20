import type { ReactNode } from "react";
import type { Species } from "@/lib/types";

type Props = {
  families: Species[][];
  matchingDexIds: ReadonlySet<number>;
  renderMember: (species: Species, matchesFilters: boolean) => ReactNode;
};

function getStages(family: Species[]): Species[][] {
  const byId = new Map(family.map((species) => [species.dexId, species]));
  const children = new Map<number, Set<number>>();
  const parents = new Map<number, number>();

  for (const species of family) {
    for (const link of species.evolvesTo ?? []) {
      if (!byId.has(link.dexId)) continue;
      const stage = children.get(species.dexId) ?? new Set<number>();
      stage.add(link.dexId);
      children.set(species.dexId, stage);
      parents.set(link.dexId, species.dexId);
    }
    if (species.evolvesFrom != null && byId.has(species.evolvesFrom)) {
      const stage = children.get(species.evolvesFrom) ?? new Set<number>();
      stage.add(species.dexId);
      children.set(species.evolvesFrom, stage);
      parents.set(species.dexId, species.evolvesFrom);
    }
  }

  const depths = new Map<number, number>();
  const queue: Array<[number, number]> = family
    .filter((species) => !parents.has(species.dexId))
    .map((species) => [species.dexId, 0]);
  while (queue.length) {
    const [dexId, depth] = queue.shift()!;
    if (depths.has(dexId)) continue;
    depths.set(dexId, depth);
    for (const childId of children.get(dexId) ?? []) queue.push([childId, depth + 1]);
  }
  for (const species of family) {
    if (!depths.has(species.dexId)) depths.set(species.dexId, 0);
  }

  const stages: Species[][] = [];
  for (const species of family) {
    const depth = depths.get(species.dexId)!;
    (stages[depth] ??= []).push(species);
  }
  return stages.map((stage) => stage.sort((a, b) => a.dexId - b.dexId));
}

export default function EvolutionFamilyGrid({ families, matchingDexIds, renderMember }: Props) {
  const visibleFamilies = families.filter((family) =>
    family.some((species) => matchingDexIds.has(species.dexId))
  );

  return (
    <div className="evolution-families-grid">
      {visibleFamilies.map((family) => {
        const stages = getStages(family);
        const root = stages[0]?.[0];
        const matchCount = family.filter((species) => matchingDexIds.has(species.dexId)).length;

        return (
          <article className="evolution-family-card" key={root?.dexId ?? family[0]?.dexId}>
            <header className="evolution-family-heading">
              <strong>{root?.name ?? family[0]?.name}</strong>
              <span>
                {family.length === 1 ? "Standalone" : `${family.length} species`}
                {" · "}{matchCount} match{matchCount === 1 ? "" : "es"}
              </span>
            </header>
            <div className="evolution-family-scroll">
              <div
                className="evolution-family-stages"
                style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(148px, 1fr))` }}
              >
                {stages.map((stage, index) => (
                  <section className="evolution-family-stage" key={index}>
                    <div className="evolution-family-stage-title">
                      Stage {index + 1}{index < stages.length - 1 ? " →" : ""}
                    </div>
                    <div className="evolution-family-members">
                      {stage.map((species) => {
                        const parent = family.find((item) =>
                          item.dexId === species.evolvesFrom ||
                          item.evolvesTo?.some((link) => link.dexId === species.dexId)
                        );
                        const matchesFilters = matchingDexIds.has(species.dexId);
                        return (
                          <div
                            className={`evolution-family-member${matchesFilters ? "" : " is-context"}`}
                            key={species.dexId}
                          >
                            {renderMember(species, matchesFilters)}
                            {parent && <span className="evolution-family-parent">From {parent.name}</span>}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
