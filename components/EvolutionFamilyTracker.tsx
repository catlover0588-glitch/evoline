"use client";

import { useMemo } from "react";
import Link from "next/link";
import { loadCollection } from "@/lib/collection";
import { getAllSpecies, getSpeciesByDexId } from "@/lib/data";
import { familyRoot } from "@/lib/plan";
import Sprite from "./Sprite";

const ALL = getAllSpecies();

export default function EvolutionFamilyTracker() {
  const collection = loadCollection();

  // Group all species by family root
  const familyMap = useMemo(() => {
    const map = new Map<number, typeof ALL>();
    for (const s of ALL) {
      const root = familyRoot(s.dexId);
      const list = map.get(root) ?? [];
      list.push(s);
      map.set(root, list);
    }
    return map;
  }, []);

  // Owned dexIds and collection lookup
  const ownedDexIds = useMemo(() => new Set(collection.map((e) => e.dexId)), [collection]);

  const familiesSummary = useMemo(() => {
    const results: Array<{
      root: number;
      rootSpecies: ReturnType<typeof getSpeciesByDexId>;
      members: typeof ALL;
      ownedCount: number;
      totalCount: number;
      pct: number;
    }> = [];

    for (const [root, members] of familyMap.entries()) {
      const rootSpecies = getSpeciesByDexId(root);
      if (!rootSpecies) continue;
      const totalCount = members.length;
      const ownedCount = members.filter((m) => ownedDexIds.has(m.dexId)).length;
      const pct = Math.round((ownedCount / totalCount) * 100);
      results.push({ root, rootSpecies, members, ownedCount, totalCount, pct });
    }

    // Sort by completion percentage or root dexId
    return results.sort((a, b) => b.ownedCount - a.ownedCount || a.root - b.root);
  }, [familyMap, ownedDexIds]);

  const fullyCompleted = familiesSummary.filter((f) => f.pct === 100).length;
  const inProgress = familiesSummary.filter((f) => f.ownedCount > 0 && f.pct < 100).length;

  return (
    <div className="panel" style={{ marginTop: 24 }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0 }}>Evolution Family Tracker</h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Track your completion across every evolutionary family tree. {fullyCompleted} families fully completed!
          </p>
        </div>
        <div className="owned-summary" style={{ fontSize: "14px", fontWeight: 700 }}>
          {fullyCompleted} / {familiesSummary.length} families 100%
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, Minimax(260px, 1fr))" }}>
        {familiesSummary.slice(0, 12).map((fam) => {
          const isComplete = fam.pct === 100;
          return (
            <div
              key={fam.root}
              className="card"
              style={{
                borderColor: isComplete ? "#2dd4bf" : fam.ownedCount > 0 ? "#38bdf8" : "#1e293b",
                background: isComplete
                  ? "linear-gradient(145deg, #0c2824 0%, #0b1220 70%)"
                  : fam.ownedCount > 0
                  ? "linear-gradient(145deg, #0c2030 0%, #0b1220 70%)"
                  : "#0b1220",
              }}
            >
              <div className="row" style={{ justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div className="row" style={{ gap: 10, alignItems: "center" }}>
                  <Sprite dexId={fam.root} size={48} variant="home" />
                  <div>
                    <div className="card-id">#{String(fam.root).padStart(3, "0")}</div>
                    <div className="card-title" style={{ fontSize: "16px", margin: 0 }}>
                      {fam.rootSpecies?.name} Family
                    </div>
                  </div>
                </div>
                <div
                  className="owned-pill"
                  style={{
                    color: isComplete ? "#5read4" : "#38bdf8",
                    borderColor: isComplete ? "#0f766e" : "#0369a1",
                    background: isComplete ? "#102e33" : "#082f49",
                  }}
                >
                  {fam.pct}%
                </div>
              </div>

              <div className="muted" style={{ fontSize: "13px", marginBottom: 10 }}>
                {fam.ownedCount} of {fam.totalCount} stages registered in your box
              </div>

              <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                {fam.members.map((m) => {
                  const owned = ownedDexIds.has(m.dexId);
                  return (
                    <Link
                      key={m.dexId}
                      href={`/pokemon/${m.dexId}`}
                      title={`${m.name} (#${m.dexId}) — ${owned ? "Owned" : "Missing"}`}
                      style={{
                        padding: "4px 8px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        background: owned ? "#102e33" : "#111827",
                        color: owned ? "#5read4" : "#64748b",
                        border: `1px solid ${owned ? "#0f766e" : "#1f2937"}`,
                        textDecoration: "none",
                        fontWeight: 600,
                      }}
                    >
                      #{m.dexId} {m.name} {owned ? "✓" : "·"}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
