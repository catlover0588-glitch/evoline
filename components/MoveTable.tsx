import type { Move } from "@/lib/types";
import { chargedDPS, damagePerEnergy, energyPerSecond, fastDPS, type BuffOptions } from "@/lib/moves";
import TypeBadge from "./TypeBadge";

export default function MoveTable({ moves, opts = {} }: { moves: Move[]; opts?: BuffOptions }) {
  return (
    <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 10, marginTop: 8 }}>
      {moves.map((m) => {
        const dps = m.category === "fast" ? fastDPS(m, opts) : chargedDPS(m, opts);
        const metricLabel = m.category === "fast" ? "EPS" : "DPE";
        const metric =
          m.category === "fast"
            ? `${energyPerSecond(m).toFixed(2)}`
            : `${damagePerEnergy(m, opts).toFixed(2)}`;
        return (
          <div key={m.id} className="card" style={{ padding: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <strong style={{ fontSize: 14 }}>{m.name}{m.legacy ? " ★" : ""}</strong>
              <TypeBadge type={m.type} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 8px", fontSize: 12 }} className="muted">
              <div>Power: <strong style={{ color: "#f8fafc" }}>{m.power}</strong></div>
              <div>Energy: <strong style={{ color: "#f8fafc" }}>{m.category === "charged" ? m.energy : `+${m.energy}`}</strong></div>
              <div>DPS: <strong style={{ color: "#38bdf8" }}>{dps.toFixed(2)}</strong></div>
              <div>{metricLabel}: <strong style={{ color: "#5eead4" }}>{metric}</strong></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
