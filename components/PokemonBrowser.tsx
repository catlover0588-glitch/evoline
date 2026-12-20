"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import type { Species } from "@/lib/types";
import { getEvolutionFamilies, isLegendary } from "@/lib/data";
import { loadCollection } from "@/lib/collection";
import Sprite from "./Sprite";
import EvolutionFamilyGrid from "./EvolutionFamilyGrid";
import PokemonCard from "./PokemonCard";

type FilterType = "all" | "owned" | "missing" | "legendary";

export default function PokemonBrowser({ all }: { all: Species[] }) {
  const [q, setQ] = useState("");
  const [ownedCounts, setOwnedCounts] = useState<Record<number, number>>({});
  const [filter, setFilter] = useState<FilterType>("all");
  const [letter, setLetter] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list" | "families">("grid");
  const [gridRef] = useAutoAnimate();
  const families = useMemo(() => getEvolutionFamilies(all), [all]);

  useEffect(() => {
    const counts: Record<number, number> = {};
    for (const entry of loadCollection()) {
      counts[entry.dexId] = (counts[entry.dexId] ?? 0) + 1;
    }
    setOwnedCounts(counts);
  }, []);

  const query = q.trim().toLowerCase();
  const matched = all.filter((s) => {
    if (query && !(
      s.name.toLowerCase().includes(query) ||
      String(s.dexId) === query ||
      s.types.some((t) => t.toLowerCase() === query)
    )) return false;
    if (letter && !s.name.toUpperCase().startsWith(letter)) return false;
    if (filter === "owned") return (ownedCounts[s.dexId] ?? 0) > 0;
    if (filter === "missing") return (ownedCounts[s.dexId] ?? 0) === 0;
    if (filter === "legendary") return isLegendary(s);
    return true;
  });

  const ownedSpecies = Object.keys(ownedCounts).length;
  const matchingDexIds = useMemo(() => new Set(matched.map((species) => species.dexId)), [matched]);

  function renderFamilyMember(species: Species) {
    const ownedCount = ownedCounts[species.dexId] ?? 0;
    return (
      <Link href={`/pokemon/${species.dexId}`} className="evolution-species-link">
        <Sprite dexId={species.dexId} size={48} variant="home" alt={species.name} />
        <span className="evolution-species-copy">
          <span className="evolution-species-number">#{String(species.dexId).padStart(3, "0")}</span>
          <strong>{species.name}</strong>
          <small>{species.types.join(" · ")}</small>
        </span>
        {ownedCount > 0 && <span className="evolution-species-owned">{ownedCount} owned</span>}
      </Link>
    );
  }

  return (
    <>
      <div className="pokedex-toolbar">
        <input
          className="search"
          aria-label="Search Pokédex"
          placeholder="Search by name, #dex number or type…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="pokedex-controls">
          <div className="pokedex-filter" aria-label="Filter Pokédex">
            <button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All</button>
            <button type="button" className={filter === "owned" ? "active" : ""} onClick={() => setFilter("owned")}>Owned</button>
            <button type="button" className={filter === "missing" ? "active" : ""} onClick={() => setFilter("missing")}>Missing</button>
            <button type="button" className={filter === "legendary" ? "active" : ""} onClick={() => setFilter("legendary")}>Legendary</button>
          </div>
          <label className="letter-filter">
            <span>Starts with</span>
            <select aria-label="Filter Pokémon by first letter" value={letter} onChange={(e) => setLetter(e.target.value)}>
              <option value="">A–Z</option>
              {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((character) => (
                <option key={character} value={character}>{character}</option>
              ))}
            </select>
          </label>
          <div className="view-toggle" role="group" aria-label="Pokédex layout">
            <button type="button" aria-pressed={viewMode === "grid"} className={viewMode === "grid" ? "active" : ""} onClick={() => setViewMode("grid")}>Grid</button>
            <button type="button" aria-pressed={viewMode === "list"} className={viewMode === "list" ? "active" : ""} onClick={() => setViewMode("list")}>List</button>
            <button type="button" aria-pressed={viewMode === "families"} className={viewMode === "families" ? "active" : ""} onClick={() => setViewMode("families")}>Families</button>
          </div>
        </div>
      </div>
      <div className="pokedex-summary" style={{ marginBottom: 12 }}>
        <span>{matched.length} Pokémon</span>
        <span className="owned-summary">{ownedSpecies} species owned</span>
      </div>
      {matched.length === 0 ? (
        <p className="collection-empty-state">No Pokémon match those filters. Try another search, letter, or category.</p>
      ) : (
        viewMode === "families" ? (
          <>
            <p className="evolution-family-hint">Evolution stages are grouped together; muted members do not match the current filters.</p>
            <EvolutionFamilyGrid
              families={families}
              matchingDexIds={matchingDexIds}
              renderMember={renderFamilyMember}
            />
          </>
        ) : (
          <div className={`grid pokedex-grid${viewMode === "list" ? " pokedex-list-view" : ""}`} ref={gridRef}>
            {matched.map((s) => (
              <PokemonCard key={s.dexId} species={s} ownedCount={ownedCounts[s.dexId] ?? 0} />
            ))}
          </div>
        )
      )}
    </>
  );
}
