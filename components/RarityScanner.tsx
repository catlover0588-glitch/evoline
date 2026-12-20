"use client";

import { useMemo, useState } from "react";
import { getAllSpecies } from "@/lib/data";
import { rarityScore } from "@/lib/rarity";
import { deriveFlags } from "@/lib/flags";
import { loadCollection } from "@/lib/collection";
import { ivPercent } from "@/lib/cp";
import type { FlagId } from "@/lib/types";
import FlagPicker from "./FlagPicker";
import FlagBadge from "./FlagBadge";
import Sprite from "./Sprite";

const ALL = getAllSpecies();

export default function RarityScanner() {
  const [dexId, setDexId] = useState(ALL[0].dexId);
  const [atk, setAtk] = useState(10);
  const [def, setDef] = useState(10);
  const [sta, setSta] = useState(10);
  const [flags, setFlags] = useState<FlagId[]>([]);
  const [scan, setScan] = useState<{ entries: { dexId: number; score: number; tier: string }[] } | null>(null);

  const sp = useMemo(() => ALL.find((s) => s.dexId === dexId) ?? ALL[0], [dexId]);
  const ivs = { attack: atk, defense: def, stamina: sta };
  const allFlags = deriveFlags(ivs, flags);
  const result = rarityScore(sp, ivs, allFlags);

  function scanCollection() {
    const entries = loadCollection().map((e) => {
      const s = ALL.find((x) => x.dexId === e.dexId) ?? ALL[0];
      const r = rarityScore(s, e.ivs, deriveFlags(e.ivs, e.flags ?? []));
      return { dexId: e.dexId, score: r.score, tier: r.tier };
    }).sort((a, b) => b.score - a.score);
    setScan({ entries });
  }

  return (
    <>
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Rarity scanner</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Score a Pokémon from its species tier, IV quality and its Shadow / Shiny / Lucky / size
          and transform attributes.
        </p>
        <div className="row">
          <label>
            Pokémon{" "}
            <select value={dexId} onChange={(e) => setDexId(Number(e.target.value))}>
              {ALL.map((s) => (
                <option key={s.dexId} value={s.dexId}>#{s.dexId} {s.name}</option>
              ))}
            </select>
          </label>
          <label>ATK {atk}<input type="range" min={0} max={15} value={atk} onChange={(e) => setAtk(Number(e.target.value))} /></label>
          <label>DEF {def}<input type="range" min={0} max={15} value={def} onChange={(e) => setDef(Number(e.target.value))} /></label>
          <label>STA {sta}<input type="range" min={0} max={15} value={sta} onChange={(e) => setSta(Number(e.target.value))} /></label>
          <span className="muted">IV {ivPercent(ivs).toFixed(1)}%</span>
        </div>
        <FlagPicker value={flags} onChange={setFlags} />
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>
          {sp.name} <span className="big-cp">{result.score}</span> <span className="muted">/ 100</span>
        </h2>
        <p style={{ marginTop: 0 }}>
          Tier: <strong>{result.tier}</strong>
        </p>
        <div className="tagrow">
          {allFlags.map((f) => <FlagBadge key={f} id={f} />)}
        </div>
        <table>
          <thead><tr><th>Factor</th><th>Points</th></tr></thead>
          <tbody>
            {result.breakdown.map((b) => (
              <tr key={b.label}><td>{b.label}</td><td>+{b.points}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Scan my collection</h2>
          <button className="btn" onClick={scanCollection}>Scan collection</button>
        </div>
        {scan && (
          scan.entries.length === 0 ? (
            <p className="muted">Your collection is empty — add Pokémon on the Collection page.</p>
          ) : (
            <table>
              <thead><tr><th>#</th><th>Pokémon</th><th>Rarity</th><th>Tier</th></tr></thead>
              <tbody>
                {scan.entries.map((e, i) => (
                  <tr key={`${e.dexId}-${i}`}>
                    <td>{i + 1}</td>
                    <td><Sprite dexId={e.dexId} size={28} />{" "}{(ALL.find((s) => s.dexId === e.dexId) ?? ALL[0]).name}</td>
                    <td><strong>{e.score}</strong></td>
                    <td>{e.tier}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )}
      </div>
    </>
  );
}
