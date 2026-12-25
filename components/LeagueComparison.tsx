"use client";

import { useEffect, useState } from "react";
import { computeCP, ivPercent } from "@/lib/cp";
import { getCpmForLevel, getSpeciesByDexId } from "@/lib/data";
import {
  LEAGUES,
  bestLevelForLeague,
  getGreatLeagueEvaluation,
  leaguePower,
} from "@/lib/league";
import { loadCollection } from "@/lib/collection";
import type { CollectionEntry } from "@/lib/types";

interface Row {
  entry: CollectionEntry;
  name: string;
  level: number;
  cp: number;
  power: number;
  glEval?: {
    efficiency: number;
    label: string;
    isRuleOfThumbIdeal: boolean;
  };
}

export default function LeagueComparison() {
  const [entries, setEntries] = useState<CollectionEntry[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setEntries(loadCollection());
    setReady(true);
  }, []);

  if (!ready) return null;
  if (entries.length === 0) {
    return (
      <p className="muted">
        Add Pokémon on the <a href="/collection">Collection</a> page first — then come back to see
        your best fit for each league.
      </p>
    );
  }

  return (
    <>
      {LEAGUES.map((lg) => {
        const isGreatLeague = lg.id === "great";

        const rows: Row[] = entries
          .flatMap((e) => {
            const sp = getSpeciesByDexId(e.dexId);
            if (!sp) return [];
            const level = bestLevelForLeague(sp.stats, e.ivs, lg.cap);
            const cp = computeCP(sp.stats, e.ivs, getCpmForLevel(level));
            const power = leaguePower(sp.stats, e.ivs, level);
            const glEval = isGreatLeague
              ? getGreatLeagueEvaluation(sp.stats, e.ivs, level)
              : undefined;

            return [{ entry: e, name: sp.name, level, cp, power, glEval }];
          })
          .sort((a, b) => {
            if (isGreatLeague && a.glEval && b.glEval) {
              return b.glEval.efficiency - a.glEval.efficiency || b.power - a.power;
            }
            return b.power - a.power;
          });

        const best = rows[0];
        return (
          <div className="panel" key={lg.id}>
            <h2 style={{ marginTop: 0 }}>
              {lg.name}{" "}
              <span className="muted">{lg.cap ? `(CP ≤ ${lg.cap})` : "(no CP cap)"}</span>
            </h2>

            {isGreatLeague && (
              <p className="muted" style={{ marginTop: -4, marginBottom: 12, fontSize: 13 }}>
                💡 <strong>Great League Rule of Thumb:</strong> Low Attack IV (0–5) + High Defense &amp; Stamina (12–15) is ideal. Low attack lets your Pokémon reach a higher level under 1500 CP for maximum bulk and stat product.
              </p>
            )}

            {best && (
              <p style={{ marginTop: 0 }}>
                <span className="big-cp">{best.name}</span>{" "}
                <span className="muted">
                  is your best fit — {best.cp} CP at level {best.level}
                  {best.glEval ? ` (${best.glEval.label})` : ""}
                </span>
              </p>
            )}

            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Pokémon</th>
                  <th>IV Spread (A/D/S)</th>
                  <th>Best level</th>
                  <th>CP</th>
                  <th>{isGreatLeague ? "GL Stat Efficiency" : "Fit score"}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.entry.id}>
                    <td>{i + 1}</td>
                    <td>{r.name}</td>
                    <td>
                      {r.entry.ivs.attack}/{r.entry.ivs.defense}/{r.entry.ivs.stamina}{" "}
                      <span className="muted">({ivPercent(r.entry.ivs).toFixed(0)}%)</span>
                    </td>
                    <td>{r.level}</td>
                    <td>{r.cp}</td>
                    <td>
                      {r.glEval ? (
                        <span style={{ color: r.glEval.isRuleOfThumbIdeal ? "#15803d" : "#18181b", fontWeight: r.glEval.isRuleOfThumbIdeal ? 700 : 500 }}>
                          {r.glEval.label}
                        </span>
                      ) : (
                        Math.round(r.power).toLocaleString()
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </>
  );
}
