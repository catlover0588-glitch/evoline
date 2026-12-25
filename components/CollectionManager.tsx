"use client";

import { useMemo, useState } from "react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { computeCP, ivPercent } from "@/lib/cp";
import { getAllSpecies, getCpmForLevel, getEvolutionFamilies, getSpeciesByDexId, isLegendary } from "@/lib/data";
import { getForm, statsFor } from "@/lib/forms";
import { flagsForEntry } from "@/lib/flags";
import { useCollection } from "@/lib/useCollection";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { CollectionEntry, FlagId, Species } from "@/lib/types";
import Sprite from "./Sprite";
import FlagBadge from "./FlagBadge";
import QuickAdd from "./QuickAdd";
import EvolutionFamilyGrid from "./EvolutionFamilyGrid";
import PCBoxWorkstation from "./pc/PCBoxWorkstation";

export default function CollectionManager() {
  const { list, ready, update, remove, clear } = useCollection();
  const [gridRef] = useAutoAnimate();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("");
  const [viewMode, setViewMode] = useState<"boxes" | "grid" | "list" | "families">("boxes");
  const allSpecies = getAllSpecies();
  const families = useMemo(() => getEvolutionFamilies(allSpecies), [allSpecies]);
  const totalSpecies = allSpecies.length;

  const summary = useMemo(() => {
    const species = new Set<number>();
    const counts: Record<string, number> = {
      all: list.length,
      legendary: 0,
      shiny: 0,
      hundo: 0,
      lucky: 0,
      shadow: 0,
      purified: 0,
      mega: 0,
      dynamax: 0,
      xxl: 0,
      xl: 0,
      xs: 0,
      xxs: 0,
    };

    for (const entry of list) {
      species.add(entry.dexId);
      const sp = getSpeciesByDexId(entry.dexId);
      if (sp && isLegendary(sp)) counts.legendary++;

      const flags = flagsForEntry(entry);
      for (const flag of flags) {
        if (counts[flag] != null) counts[flag]++;
      }
    }

    return { total: list.length, speciesCount: species.size, counts };
  }, [list]);
  const completion = totalSpecies > 0 ? Math.round((summary.speciesCount / totalSpecies) * 100) : 0;

  const filteredList = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const matches = list.filter((entry) => {
      const species = getSpeciesByDexId(entry.dexId);
      if (!species) return false;

      const matchesCategory = activeCategory === "all"
        || (activeCategory === "legendary" && isLegendary(species))
        || (activeCategory !== "legendary" && flagsForEntry(entry).includes(activeCategory as FlagId));
      if (!matchesCategory) return false;

      const displayName = entry.nickname || species.name;
      if (letter && !displayName.toUpperCase().startsWith(letter)) return false;
      if (!normalizedQuery) return true;

      const formName = entry.formId ? getForm(entry.formId)?.name ?? "" : "";
      const searchableText = [
        species.name,
        entry.nickname ?? "",
        String(entry.dexId),
        species.types.join(" "),
        formName,
        flagsForEntry(entry).join(" "),
      ].join(" ").toLowerCase();
      return searchableText.includes(normalizedQuery);
    });

    if (letter) {
      matches.sort((a, b) => {
        const nameA = a.nickname || getSpeciesByDexId(a.dexId)?.name || "";
        const nameB = b.nickname || getSpeciesByDexId(b.dexId)?.name || "";
        return nameA.localeCompare(nameB);
      });
    }

    return matches;
  }, [list, activeCategory, query, letter]);

  const entriesByDexId = useMemo(() => {
    const grouped = new Map<number, CollectionEntry[]>();
    for (const entry of list) {
      const entries = grouped.get(entry.dexId) ?? [];
      entries.push(entry);
      grouped.set(entry.dexId, entries);
    }
    return grouped;
  }, [list]);

  const filteredEntriesByDexId = useMemo(() => {
    const grouped = new Map<number, CollectionEntry[]>();
    for (const entry of filteredList) {
      const entries = grouped.get(entry.dexId) ?? [];
      entries.push(entry);
      grouped.set(entry.dexId, entries);
    }
    return grouped;
  }, [filteredList]);

  const matchingDexIds = useMemo(
    () => new Set(filteredList.map((entry) => entry.dexId)),
    [filteredList]
  );

  function renderFamilyMember(species: Species, matchesFilters: boolean) {
    const entries = matchesFilters
      ? filteredEntriesByDexId.get(species.dexId) ?? []
      : entriesByDexId.get(species.dexId) ?? [];

    if (entries.length === 0) {
      return <div className="evolution-family-missing">Not in your collection</div>;
    }

    return (
      <div className={`evolution-collection-species${matchesFilters ? "" : " is-context"}`}>
        {entries.map((entry) => {
          const cp = computeCP(
            statsFor(entry.dexId, entry.formId),
            entry.ivs,
            getCpmForLevel(entry.level),
          );
          const displayName = entry.nickname || species.name;
          return (
            <article className="evolution-collection-entry" key={entry.id}>
              <Link href={`/pokemon/${entry.dexId}`} className="evolution-collection-identity">
                <Sprite dexId={entry.dexId} size={44} alt={displayName} />
                <span>
                  <small>#{String(entry.dexId).padStart(3, "0")}</small>
                  <strong>{displayName}</strong>
                  {entry.nickname && <small>{species.name}</small>}
                  {entry.formId && <small>{getForm(entry.formId)?.name}</small>}
                </span>
              </Link>
              <div className="evolution-collection-metrics">
                <span>CP {cp.toLocaleString()}</span>
                <span>{ivPercent(entry.ivs).toFixed(0)}% IV</span>
              </div>
              <button
                className="btn btn-ghost evolution-collection-remove"
                type="button"
                aria-label={`Remove ${displayName} from your collection`}
                onClick={() => remove(entry.id)}
              >
                Remove
              </button>
            </article>
          );
        })}
      </div>
    );
  }

  const CATEGORIES = [
    { id: "all", label: "All Pokémon", count: summary.total, color: "#dc2626" },
    { id: "legendary", label: "Legendary", count: summary.counts.legendary, color: "#c084fc" },
    { id: "shiny", label: "Shiny", count: summary.counts.shiny, color: "#fbbf24" },
    { id: "hundo", label: "Hundos (100%)", count: summary.counts.hundo, color: "#34d399" },
    { id: "lucky", label: "Lucky", count: summary.counts.lucky, color: "#4ade80" },
    { id: "shadow", label: "Shadow", count: summary.counts.shadow, color: "#a855f7" },
    { id: "purified", label: "Purified", count: summary.counts.purified, color: "#22d3ee" },
    { id: "mega", label: "Mega", count: summary.counts.mega, color: "#e879f9" },
    { id: "dynamax", label: "Dynamax", count: summary.counts.dynamax, color: "#f87171" },
    { id: "xxl", label: "XXL", count: summary.counts.xxl, color: "#fb7185" },
    { id: "xl", label: "XL", count: summary.counts.xl, color: "#f43f5e" },
    { id: "xs", label: "XS", count: summary.counts.xs, color: "#60a5fa" },
    { id: "xxs", label: "XXS", count: summary.counts.xxs, color: "#93c5fd" },
  ];

  return (
    <div className="collection-manager">
      <section className="collection-progress" aria-label="Collection progress">
        <div className="collection-progress-main">
          <div className="collection-progress-heading">
            <span>Pokédex progress</span>
            <strong>{ready ? `${completion}%` : "—"}</strong>
          </div>
          <div
            className="collection-progress-track"
            role="progressbar"
            aria-label="Unique species collected"
            aria-valuemin={0}
            aria-valuemax={totalSpecies}
            aria-valuenow={summary.speciesCount}
          >
            <span style={{ width: `${completion}%` }} />
          </div>
          <p>{ready ? `${summary.speciesCount.toLocaleString()} of ${totalSpecies.toLocaleString()} species` : "Loading collection…"}</p>
        </div>
        <div className="collection-stat">
          <span>In your box</span>
          <strong>{ready ? summary.total.toLocaleString() : "—"}</strong>
          <small>individual Pokémon</small>
        </div>
        <div className="collection-stat collection-stat-shiny">
          <span>Shiny finds</span>
          <strong>{ready ? summary.counts.shiny.toLocaleString() : "—"}</strong>
          <small>sparkle collection</small>
        </div>
        <div className="collection-stat collection-stat-perfect">
          <span>Perfect IV</span>
          <strong>{ready ? summary.counts.hundo.toLocaleString() : "—"}</strong>
          <small>100% appraisal</small>
        </div>
      </section>

      <section className="chiprow collection-category-scroll" aria-label="Category Filters" style={{ marginBottom: 16 }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`collection-overview-card collection-filter-chip chip ${activeCategory === cat.id ? "active" : ""}`}
            aria-pressed={activeCategory === cat.id}
            style={{ "--filter-color": cat.color } as CSSProperties}
            onClick={() => setActiveCategory(cat.id)}
          >
            <span className="collection-filter-label">
              {cat.label}
            </span>
            <strong>
              {ready ? cat.count.toLocaleString() : "—"}
            </strong>
          </button>
        ))}
      </section>

      <div id="quick-add">
        <QuickAdd collapsible />
      </div>

      <section className="panel collection-list-panel" aria-label="Collection entries">
        <div className="collection-list-heading">
          <div>
            <h2>
              Your collection {activeCategory !== "all" ? `· ${CATEGORIES.find(c => c.id === activeCategory)?.label}` : ""}
            </h2>
            <p className="muted">
              {ready
                ? `Showing ${filteredList.length.toLocaleString()} of ${summary.total.toLocaleString()} Pokémon`
                : "Loading your collection…"}
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div className="view-toggle" role="group" aria-label="Collection layout">
              <button type="button" aria-pressed={viewMode === "boxes"} className={viewMode === "boxes" ? "active" : ""} onClick={() => setViewMode("boxes")}>PC Boxes</button>
              <button type="button" aria-pressed={viewMode === "grid"} className={viewMode === "grid" ? "active" : ""} onClick={() => setViewMode("grid")}>Grid</button>
              <button type="button" aria-pressed={viewMode === "list"} className={viewMode === "list" ? "active" : ""} onClick={() => setViewMode("list")}>List</button>
              <button type="button" aria-pressed={viewMode === "families"} className={viewMode === "families" ? "active" : ""} onClick={() => setViewMode("families")}>Families</button>
            </div>
            {list.length > 0 && (
              <button className="btn btn-ghost" onClick={clear}>Clear all</button>
            )}
          </div>
        </div>

        {!ready ? null : viewMode === "boxes" ? (
          <PCBoxWorkstation
            entries={list}
            onUpdateEntry={update}
            onRemoveEntry={remove}
            onAddNew={() => {
              const el = document.getElementById("quick-add");
              el?.scrollIntoView({ behavior: "smooth", block: "start" });
              const btn = el?.querySelector<HTMLButtonElement>("button.quick-add-toggle");
              if (btn && btn.getAttribute("aria-expanded") !== "true") btn.click();
            }}
          />
        ) : (
          <>
            <div className="collection-controls">
              <input
                className="search collection-search"
                aria-label="Search your collection"
                placeholder="Search by name, nickname, #dex, type or attribute…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <label className="letter-filter">
                <span>Starts with</span>
                <select aria-label="Filter collection by first letter" value={letter} onChange={(e) => setLetter(e.target.value)}>
                  <option value="">A–Z</option>
                  {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((character) => (
                    <option key={character} value={character}>{character}</option>
                  ))}
                </select>
              </label>
            </div>
            {filteredList.length === 0 ? (
              <p className="collection-empty-state">
                No Pokémon match those filters. Try another search, letter, or category, or add more using Quick Add.
              </p>
            ) : viewMode === "families" ? (
              <>
                <p className="evolution-family-hint">Owned Pokémon are grouped by evolution family; missing stages are shown for context.</p>
                <EvolutionFamilyGrid
                  families={families}
                  matchingDexIds={matchingDexIds}
                  renderMember={renderFamilyMember}
                />
              </>
            ) : (
              <div className={`collection-entry-grid${viewMode === "list" ? " collection-list-view" : ""}`} ref={gridRef}>
            {filteredList.map((entry) => {
              const species = getSpeciesByDexId(entry.dexId);
              if (!species) return null;
              const cp = computeCP(
                statsFor(entry.dexId, entry.formId),
                entry.ivs,
                getCpmForLevel(entry.level),
              );
              const form = entry.formId ? getForm(entry.formId) : undefined;
              const flags = flagsForEntry(entry);

              return (
                <article
                  key={entry.id}
                  className="collection-entry-card"
                  data-type={(species.types[0] ?? "Normal").toLowerCase()}
                >
                  <div className="collection-entry-heading">
                    <div className="collection-entry-identity">
                      <Sprite
                        dexId={entry.dexId}
                        size={64}
                        alt={species.name}
                        className="collection-entry-sprite"
                      />
                      <div className="collection-entry-copy">
                        <span className="collection-entry-number">
                          #{String(entry.dexId).padStart(3, "0")}
                        </span>
                        <h3>{entry.nickname || species.name}</h3>
                        {entry.nickname && <span className="collection-entry-detail">{species.name}</span>}
                        {form && <span className="collection-entry-detail">{form.name}</span>}
                        <span className="collection-entry-type">{species.types.join(" · ")}</span>
                      </div>
                    </div>
                    <button
                      className="btn btn-ghost collection-entry-remove"
                      type="button"
                      aria-label={`Remove ${entry.nickname || species.name} from your collection`}
                      onClick={() => remove(entry.id)}
                    >
                      Remove
                    </button>
                  </div>

                  <div className="collection-entry-metrics">
                    <div><span>CP</span><strong>{cp.toLocaleString()}</strong></div>
                    <div><span>IV</span><strong>{ivPercent(entry.ivs).toFixed(1)}%</strong></div>
                    <div><span>Level</span><strong>{entry.level}</strong></div>
                  </div>

                  {(entry.heightM != null || entry.weightKg != null || entry.caughtDate || entry.caughtLocation) && (
                    <div className="collection-entry-subdetails muted" style={{ fontSize: 12, marginBlock: 6, display: "flex", flexWrap: "wrap", gap: "6px 12px" }}>
                      {entry.heightM != null && <span>Height: {entry.heightM}m</span>}
                      {entry.weightKg != null && <span>Weight: {entry.weightKg}kg</span>}
                      {entry.caughtDate && <span>Caught: {entry.caughtDate}</span>}
                      {entry.caughtLocation && <span>Location: {entry.caughtLocation}</span>}
                    </div>
                  )}

                  <div className="tagrow collection-entry-flags">
                    {flags.length > 0
                      ? flags.map((flag) => <FlagBadge key={flag} id={flag} />)
                      : <span className="collection-no-flags">No attributes</span>}
                  </div>
                </article>
              );
            })}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
