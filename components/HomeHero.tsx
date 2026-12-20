"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Species } from "@/lib/types";
import { getSpeciesByDexId } from "@/lib/data";
import { useCollection } from "@/lib/useCollection";
import Sprite from "./Sprite";
import TypeBadge from "./TypeBadge";

export default function HomeHero({ all }: { all: Species[] }) {
  const { list, ready } = useCollection();
  const [query, setQuery] = useState("");
  const speciesCount = new Set(list.map((entry) => entry.dexId)).size;
  const completion = all.length > 0 ? Math.round((speciesCount / all.length) * 100) : 0;
  const spotlight = getSpeciesByDexId(list[0]?.dexId ?? 25) ?? all[0];
  const normalizedQuery = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!normalizedQuery) return [];
    return all
      .filter((species) =>
        species.name.toLowerCase().includes(normalizedQuery) ||
        String(species.dexId) === normalizedQuery ||
        species.types.some((type) => type.toLowerCase() === normalizedQuery)
      )
      .slice(0, 5);
  }, [all, normalizedQuery]);

  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="home-hero-copy">
        <span className="home-hero-kicker">YOUR FIELD GUIDE TO EVERY EVOLUTION</span>
        <h1 id="home-hero-title">The evolution-first Pokédex</h1>
        <p className="hero-tag">See how far every evolution really is.</p>
        <p className="home-hero-description">
          Keep your catches organized, find your next evolution, and make every
          Pokémon count.
        </p>

        <div className="home-hero-search-wrap">
          <label className="home-hero-search-label" htmlFor="home-pokemon-search">
            Find a Pokémon
          </label>
          <div className="home-hero-search-control">
            <svg aria-hidden="true" className="home-search-icon" viewBox="0 0 24 24" fill="none">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.5 4.5" />
            </svg>
            <input
              id="home-pokemon-search"
              className="home-hero-search"
              type="search"
              placeholder="Name, Pokédex number, or type…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
            />
            <span className="home-search-hint">Search</span>
          </div>
          {normalizedQuery && (
            <div className="home-search-results" role="listbox" aria-label="Pokémon search results">
              {results.length > 0 ? results.map((species) => (
                <Link
                  className="home-search-result"
                  href={`/pokemon/${species.dexId}`}
                  key={species.dexId}
                  onClick={() => setQuery("")}
                  role="option"
                  aria-selected="false"
                >
                  <Sprite dexId={species.dexId} size={42} variant="home" alt="" />
                  <span className="home-search-result-name">
                    <strong>{species.name}</strong>
                    <small>#{String(species.dexId).padStart(3, "0")}</small>
                  </span>
                  <span className="home-search-result-types">
                    {species.types.map((type) => <TypeBadge key={type} type={type} />)}
                  </span>
                </Link>
              )) : (
                <p className="home-search-empty">No Pokémon match “{query}”. Try a name, number, or type.</p>
              )}
              {results.length > 0 && (
                <a className="home-search-browse" href="#pokedex">
                  Browse all {all.length.toLocaleString()} Pokémon ↓
                </a>
              )}
            </div>
          )}
        </div>

        <div className="home-hero-actions">
          <Link className="btn home-hero-primary" href="/collection">Open my collection <span aria-hidden="true">→</span></Link>
          <Link className="home-hero-secondary" href="/plan">See evolution goals</Link>
        </div>
      </div>

      <aside className="home-hero-aside" aria-label="Your Pokédex progress and spotlight">
        <div className="home-spotlight">
          <span className="home-spotlight-label">A FRIEND FROM YOUR BOX</span>
          {spotlight && (
            <Link className="home-spotlight-pokemon" href={`/pokemon/${spotlight.dexId}`}>
              <span className="home-spotlight-art">
                <Sprite dexId={spotlight.dexId} size={132} variant="home" alt={spotlight.name} />
              </span>
              <strong>{spotlight.name}</strong>
              <span className="home-spotlight-types">
                {spotlight.types.map((type) => <TypeBadge key={type} type={type} />)}
              </span>
              <span className="home-spotlight-link">View field notes ↗</span>
            </Link>
          )}
        </div>

        <div className="home-progress-card">
          <div className="home-progress-heading">
            <span>YOUR DEX JOURNEY</span>
            <strong>{ready ? `${completion}%` : "—"}</strong>
          </div>
          <div
            className="home-progress-track"
            role="progressbar"
            aria-label="Unique species collected"
            aria-valuemin={0}
            aria-valuemax={all.length}
            aria-valuenow={speciesCount}
          >
            <span style={{ width: `${completion}%` }} />
          </div>
          <p>{ready ? `${speciesCount.toLocaleString()} of ${all.length.toLocaleString()} species collected` : "Loading your collection…"}</p>
        </div>
      </aside>
    </section>
  );
}
