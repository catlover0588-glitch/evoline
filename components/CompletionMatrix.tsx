"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loadCollection } from "@/lib/collection";
import { completionMatrix } from "@/lib/variants";
import type { CollectionEntry } from "@/lib/types";
import Sprite from "./Sprite";

export default function CompletionMatrix() {
  const [entries, setEntries] = useState<CollectionEntry[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setEntries(loadCollection());
    setReady(true);
  }, []);

  const dims = useMemo(() => completionMatrix(entries), [entries]);
  const scored = dims.filter((d) => d.total > 0);
  const overall = scored.length
    ? scored.reduce((s, d) => s + d.pct, 0) / scored.length
    : 0;

  if (!ready) return null;

  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>
        Overall completion <span className="big-cp">{overall.toFixed(1)}%</span>
      </h2>
      <p className="muted">
        Every way a species can be “collected”. Add entries with the right attributes on the{" "}
        <Link href="/collection" style={{ color: "#dc2626", fontWeight: 700, textDecoration: "underline" }}>Collection</Link> page and this fills in.
      </p>

      <div style={{ display: "grid", gap: 14, marginTop: 10 }}>
        {dims.map((d) => (
          <div key={d.id}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>{d.label} <span className="muted">{d.description}</span></strong>
              <span className="muted">
                {d.total > 0 ? `${d.done} / ${d.total} · ${d.pct.toFixed(1)}%` : "not in sample data"}
              </span>
            </div>
            <div className="medalbar" style={{ width: "100%", marginTop: 6 }}>
              <span className="medalfill" style={{ width: `${Math.min(100, d.pct)}%` }} />
            </div>
            {d.missing.length > 0 && (
              <div className="chiprow" style={{ marginTop: 8 }}>
                {d.missing.slice(0, 14).map((dexId) => (
                  <Link key={dexId} href={`/pokemon/${dexId}`} title={`#${dexId}`}>
                    <Sprite dexId={dexId} size={34} variant="home" />
                  </Link>
                ))}
                {d.missing.length > 14 && (
                  <span className="muted">+{d.missing.length - 14} more</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
