"use client";

import { useMemo, useState } from "react";
import {
  IV_FLOORS,
  SHINY_PRESETS,
  atLeastOnce,
  confidenceTable,
  expectedTries,
  hundoProbability,
  oneIn,
  pct,
} from "@/lib/odds";

export default function OddsCalculator() {
  const [floorIdx, setFloorIdx] = useState(5); // raid / egg (10/10/10)
  const [presetIdx, setPresetIdx] = useState(0);
  const [customOneIn, setCustomOneIn] = useState(500);
  const [attempts, setAttempts] = useState(50);

  const floor = IV_FLOORS[floorIdx];
  const hundoP = hundoProbability(floor.floor);
  const hundoConf = useMemo(() => confidenceTable(hundoP), [hundoP]);

  const shinyP = presetIdx === -1 ? 1 / Math.max(1, customOneIn) : SHINY_PRESETS[presetIdx].p;
  const shinyConf = useMemo(() => confidenceTable(shinyP), [shinyP]);
  const shinyChance = atLeastOnce(shinyP, attempts);

  return (
    <>
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Hundo (perfect 15/15/15) odds</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          The IV floor changes the odds enormously. Pick where the encounter comes from.
        </p>
        <div className="row">
          <label>
            Encounter{" "}
            <select value={floorIdx} onChange={(e) => setFloorIdx(Number(e.target.value))}>
              {IV_FLOORS.map((f, i) => <option key={f.id} value={i}>{f.label}</option>)}
            </select>
          </label>
          <span className="pill">{oneIn(hundoP)}</span>
          <span className="muted">≈ {pct(hundoP, 3)} per encounter</span>
        </div>
        <table style={{ marginTop: 10 }}>
          <thead><tr><th>Confidence</th><th>Encounters needed</th><th>Expected</th></tr></thead>
          <tbody>
            {hundoConf.map((c) => (
              <tr key={c.target}>
                <td>{pct(c.target, 0)}</td>
                <td>{c.tries}</td>
                <td className="muted">{expectedTries(hundoP)?.toFixed(0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Shiny odds</h2>
        <div className="row">
          <label>
            Source{" "}
            <select value={presetIdx} onChange={(e) => setPresetIdx(Number(e.target.value))}>
              {SHINY_PRESETS.map((p, i) => <option key={p.id} value={i}>{p.label}</option>)}
              <option value={-1}>Custom (1 in N)</option>
            </select>
          </label>
          {presetIdx === -1 && (
            <label>
              1 in{" "}
              <input type="number" min={1} value={customOneIn}
                onChange={(e) => setCustomOneIn(Number(e.target.value))} style={{ width: 90 }} />
            </label>
          )}
          <span className="pill">{oneIn(shinyP)}</span>
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <label>
            Attempts: {attempts}{" "}
            <input type="range" min={1} max={500} value={attempts}
              onChange={(e) => setAttempts(Number(e.target.value))} />
          </label>
          <span className="big-cp">{pct(shinyChance, 1)}</span>
          <span className="muted">chance of at least one in {attempts}</span>
        </div>

        <table style={{ marginTop: 10 }}>
          <thead><tr><th>Confidence</th><th>Attempts needed</th></tr></thead>
          <tbody>
            {shinyConf.map((c) => (
              <tr key={c.target}><td>{pct(c.target, 0)}</td><td>{c.tries}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
