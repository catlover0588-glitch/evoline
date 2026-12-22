import type { PokemonType } from "@/lib/types";

const COLORS: Record<PokemonType, { bg: string; text: string }> = {
  Normal: { bg: "#A8A77A", text: "#FFFFFF" },
  Fire: { bg: "#EE8130", text: "#FFFFFF" },
  Water: { bg: "#6390F0", text: "#FFFFFF" },
  Electric: { bg: "#F7D02C", text: "#18181B" },
  Grass: { bg: "#7AC74C", text: "#18181B" },
  Ice: { bg: "#96D9D6", text: "#18181B" },
  Fighting: { bg: "#C22E28", text: "#FFFFFF" },
  Poison: { bg: "#A33EA1", text: "#FFFFFF" },
  Ground: { bg: "#E2BF65", text: "#18181B" },
  Flying: { bg: "#A98FF3", text: "#18181B" },
  Psychic: { bg: "#F95587", text: "#FFFFFF" },
  Bug: { bg: "#A6B91A", text: "#18181B" },
  Rock: { bg: "#B6A136", text: "#FFFFFF" },
  Ghost: { bg: "#735797", text: "#FFFFFF" },
  Dragon: { bg: "#6F35FC", text: "#FFFFFF" },
  Dark: { bg: "#705746", text: "#FFFFFF" },
  Steel: { bg: "#B7B7CE", text: "#18181B" },
  Fairy: { bg: "#D685AD", text: "#18181B" },
};

export default function TypeBadge({ type, className }: { type: PokemonType; className?: string }) {
  const c = COLORS[type] ?? { bg: "#71717a", text: "#fff" };
  return (
    <span
      className={`badge ${className ?? ""}`}
      style={{ backgroundColor: c.bg, color: c.text }}
      data-testid={`type-badge-${type.toLowerCase()}`}
    >
      {type}
    </span>
  );
}
