"use client";

import { useState } from "react";
import { ALL_TYPES, effectivenessMultiplier, describeMultiplier } from "@/lib/typechart";
import type { PokemonType } from "@/lib/types";

export default function TypeChartPage() {
  const [attack, setAttack] = useState<PokemonType>("Water");
  const [defenders, setDefenders] = useState<PokemonType[]>(["Fire"]);

  function toggle(t: PokemonType) {
    setDefenders((prev) => {
      if (prev.includes(t)) return prev.filter((x) => x !== t);
      if (prev.length >= 2) return [prev[1], t];
      return [...prev, t];
    });
  }

  const mult = effectivenessMultiplier(attack, defenders);

  return (
    <>
      <h1>Type Chart</h1>
      <p className="muted">
        Attacking type versus one or two defending types, using GO multipliers
        (×1.6 super effective, ×0.625 resisted).
      </p>

      <div className="panel">
        <label>
          Attacking type&nbsp;
          <select value={attack} onChange={(e) => setAttack(e.target.value as PokemonType)}>
            {ALL_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <h2>Defending type(s) — pick up to two</h2>
        <div className="chiprow">
          {ALL_TYPES.map((t) => (
            <button
              key={t}
              className={`chip${defenders.includes(t) ? " active" : ""}`}
              onClick={() => toggle(t)}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="panel" style={{ background: "#0f1626" }}>
          <p style={{ margin: 0 }}>
            <span className="big-cp">×{mult.toFixed(3)}</span>{" "}
            <span className="muted">{describeMultiplier(mult)}</span>
          </p>
          <p className="muted" style={{ marginBottom: 0 }}>
            {attack} → {defenders.length ? defenders.join(" / ") : "—"}
          </p>
        </div>
      </div>
    </>
  );
}
