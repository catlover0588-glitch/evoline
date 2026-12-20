"use client";

import { useState } from "react";
import { getAllSpecies, getCpmForLevel, getCpmTable } from "@/lib/data";
import { computeCP, ivPercent } from "@/lib/cp";

const all = getAllSpecies();
const levels = getCpmTable().map((e) => e.level);

export default function CalculatorPage() {
  const [dexId, setDexId] = useState(all[0].dexId);
  const [level, setLevel] = useState(40);
  const [atk, setAtk] = useState(15);
  const [def, setDef] = useState(15);
  const [sta, setSta] = useState(15);

  const sp = all.find((s) => s.dexId === dexId) ?? all[0];
  const cpm = getCpmForLevel(level);
  const ivs = { attack: atk, defense: def, stamina: sta };
  const cp = computeCP(sp.stats, ivs, cpm);
  const pct = ivPercent(ivs);

  return (
    <>
      <h1>CP / IV Calculator</h1>
      <p className="muted">
        Estimate CP from base stats, level and IVs using the Pokémon GO CP formula.
      </p>

      <div className="panel">
        <div className="row" style={{ marginBottom: 16 }}>
          <label>
            Pokémon&nbsp;
            <select value={dexId} onChange={(e) => setDexId(Number(e.target.value))}>
              {all.map((s) => (
                <option key={s.dexId} value={s.dexId}>
                  #{s.dexId} {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Level&nbsp;
            <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>
              {levels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ marginBottom: 10 }}>
          <div className="muted">Attack IV: {atk}</div>
          <input type="range" min={0} max={15} value={atk} onChange={(e) => setAtk(Number(e.target.value))} />
        </div>
        <div style={{ marginBottom: 10 }}>
          <div className="muted">Defense IV: {def}</div>
          <input type="range" min={0} max={15} value={def} onChange={(e) => setDef(Number(e.target.value))} />
        </div>
        <div>
          <div className="muted">Stamina IV: {sta}</div>
          <input type="range" min={0} max={15} value={sta} onChange={(e) => setSta(Number(e.target.value))} />
        </div>
      </div>

      <div className="panel">
        <p style={{ margin: 0 }}>
          <span className="big-cp">{cp}</span> <span className="muted">CP</span>
        </p>
        <p className="muted" style={{ marginBottom: 0 }}>
          IV {pct.toFixed(1)}% · ATK {atk} / DEF {def} / STA {sta} · Level {level}
        </p>
      </div>
    </>
  );
}
