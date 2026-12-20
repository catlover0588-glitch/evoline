import Link from "next/link";
import type { CSSProperties } from "react";
import type { PokemonType, Species } from "@/lib/types";
import TypeBadge from "./TypeBadge";
import Sprite from "./Sprite";

const TYPE_COLORS: Record<string, string> = {
  Normal: "#A8A77A", Fire: "#EE8130", Water: "#6390F0", Electric: "#F7D02C",
  Grass: "#7AC74C", Ice: "#96D9D6", Fighting: "#C22E28", Poison: "#A33EA1",
  Ground: "#E2BF65", Flying: "#A98FF3", Psychic: "#F95587", Bug: "#A6B91A",
  Rock: "#B6A136", Ghost: "#735797", Dragon: "#6F35FC", Dark: "#705746",
  Steel: "#B7B7CE", Fairy: "#D685AD",
};

export default function PokemonCard({ species, ownedCount = 0 }: { species: Species; ownedCount?: number }) {
  const primaryType = species.types[0] ?? "Normal";
  const accentColor = TYPE_COLORS[primaryType] ?? "#38bdf8";

  return (
    <Link
      href={`/pokemon/${species.dexId}`}
      className={`card${ownedCount > 0 ? " card-owned" : ""}`}
      data-type={primaryType.toLowerCase()}
      style={{ "--type-color": accentColor } as CSSProperties}
    >
      <div className="card-top">
        <Sprite dexId={species.dexId} size={76} variant="home" />
        <div className="card-status">
          <div className="card-id">#{String(species.dexId).padStart(3, "0")}</div>
          {ownedCount > 0 && (
            <span className="owned-pill"><span aria-hidden="true">✓</span> {ownedCount} in box</span>
          )}
        </div>
      </div>
      <div className="card-title">{species.name}</div>
      <div className="card-stats muted">
        ATK {species.stats.attack} · DEF {species.stats.defense} · STA {species.stats.stamina}
      </div>
      <div className="card-types">
        {species.types.map((t) => (
          <TypeBadge key={t} type={t} />
        ))}
      </div>
    </Link>
  );
}
