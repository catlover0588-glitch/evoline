"use client";

import { useEffect, useState } from "react";
import { MEDALS, medalProgress, medalsByCategory } from "@/lib/medals";

const KEY = "evoline_medals_v1";

export default function MedalsPanel() {
  const [values, setValues] = useState<Record<string, number>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setValues(JSON.parse(window.localStorage.getItem(KEY) || "{}"));
    } catch {
      setValues({});
    }
    setReady(true);
  }, []);

  function update(id: string, v: number) {
    const next = { ...values, [id]: v };
    setValues(next);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  const earned = MEDALS.filter((m) => (values[m.id] ?? 0) >= m.tiers[0].requirement).length;

  return (
    <>
      <p className="muted">
        {ready ? `${earned} / ${MEDALS.length} medals unlocked` : "Loading…"} — your progress is saved in this browser.
      </p>
      {medalsByCategory().map((group) => (
        <div className="panel" key={group.category}>
          <h2 style={{ marginTop: 0 }}>{group.category}</h2>
          <table>
            <thead>
              <tr>
                <th>Medal</th>
                <th>Progress</th>
                <th>Tier</th>
                <th>Next</th>
              </tr>
            </thead>
            <tbody>
              {group.items.map((m) => {
                const value = values[m.id] ?? 0;
                const p = medalProgress(m, value);
                return (
                  <tr key={m.id}>
                    <td>{m.name}</td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        value={value}
                        onChange={(e) => update(m.id, Number(e.target.value))}
                        style={{ width: 110 }}
                      />
                      <span className="muted" style={{ marginLeft: 8 }}>{m.unit}</span>
                    </td>
                    <td>{p.tier ?? "—"}</td>
                    <td>
                      {p.next ? (
                        <span className="muted">
                          {p.next.tier} in {p.remaining}
                        </span>
                      ) : (
                        <span className="ok">Maxed</span>
                      )}
                      <span className="medalbar">
                        <span className="medalfill" style={{ width: `${p.pct}%` }} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
