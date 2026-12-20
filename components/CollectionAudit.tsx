"use client";

import { useEffect, useMemo, useState } from "react";
import { loadCollection } from "@/lib/collection";
import { DEFAULT_AUDIT_RULES, auditCollection, type AuditRules } from "@/lib/audit";
import { useStored } from "@/lib/useStored";
import type { CollectionEntry } from "@/lib/types";
import Sprite from "./Sprite";

export default function CollectionAudit() {
  const [entries, setEntries] = useState<CollectionEntry[]>([]);
  const [ready, setReady] = useState(false);
  const rules = useStored<AuditRules>("evoline_audit_v1", DEFAULT_AUDIT_RULES);

  useEffect(() => {
    setEntries(loadCollection());
    setReady(true);
  }, []);

  const result = useMemo(() => auditCollection(entries, rules.value), [entries, rules.value]);

  function patch(next: Partial<AuditRules>) {
    rules.set((prev) => ({ ...prev, ...next }));
  }

  if (!ready) return null;

  return (
    <>
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Rules</h2>
        <div className="row">
          <label>
            Keep IV ≥ {rules.value.minIvPercent}%{" "}
            <input type="range" min={0} max={100} value={rules.value.minIvPercent}
              onChange={(e) => patch({ minIvPercent: Number(e.target.value) })} />
          </label>
          <label>
            Max per species{" "}
            <input type="number" min={0} max={20} value={rules.value.maxPerSpecies}
              onChange={(e) => patch({ maxPerSpecies: Number(e.target.value) })} style={{ width: 80 }} />
          </label>
        </div>
        <div className="flagpicker" style={{ marginTop: 12 }}>
          {([
            ["keepShiny", "Always keep Shiny"],
            ["keepHundo", "Always keep Hundo"],
            ["keepLucky", "Always keep Lucky"],
            ["keepShadow", "Always keep Shadow"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              className={`flagchip${rules.value[key] ? " on" : ""}`}
              onClick={() => patch({ [key]: !rules.value[key] } as Partial<AuditRules>)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Verdict</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Keep <strong>{result.keep.length}</strong> · Transfer candidates <strong>{result.transfer.length}</strong>{" "}
          of {entries.length}.
        </p>

        {entries.length === 0 ? (
          <p className="muted">Nothing in your collection yet.</p>
        ) : (
          <>
            <h2>Transfer candidates</h2>
            {result.transfer.length === 0 ? (
              <p className="muted">Nothing flagged — your box looks tidy.</p>
            ) : (
              <table>
                <thead><tr><th /><th>Pokémon</th><th>CP</th><th>IV</th><th>Why it can go</th></tr></thead>
                <tbody>
                  {result.transfer.map((r) => (
                    <tr key={r.entry.id}>
                      <td style={{ width: 42 }}><Sprite dexId={r.dexId} size={32} /></td>
                      <td>{r.name}</td>
                      <td>{r.cp}</td>
                      <td>{r.ivPct.toFixed(1)}%</td>
                      <td className="muted">{r.reasons.join("; ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <h2>Keeping</h2>
            <table>
              <thead><tr><th /><th>Pokémon</th><th>CP</th><th>IV</th><th>Reason</th></tr></thead>
              <tbody>
                {result.keep.map((r) => (
                  <tr key={r.entry.id}>
                    <td style={{ width: 42 }}><Sprite dexId={r.dexId} size={32} /></td>
                    <td>{r.name}</td>
                    <td>{r.cp}</td>
                    <td>{r.ivPct.toFixed(1)}%</td>
                    <td className="muted">{r.reasons.join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </>
  );
}
