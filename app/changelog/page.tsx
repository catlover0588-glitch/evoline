import { CHANGELOG, CHANGE_LABELS, VERSION } from "@/lib/changelog";

export default function ChangelogPage() {
  const sets = [...CHANGELOG].sort((a, b) => (a.date < b.date ? 1 : -1));
  return (
    <>
      <h1>Season changelog</h1>
      <p className="muted">
        What changed in the game data since the last import — new species, new and rebalanced
        moves, new forms. Re-run the import each season to add an entry.
      </p>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Data version</h2>
        <p style={{ margin: 0 }}>
          Generated <strong>{VERSION.generatedAt ?? "unknown"}</strong>
          <br />
          <span className="muted">Source: {VERSION.source ?? "unknown"}</span>
        </p>
        {VERSION.counts && (
          <div className="chiprow" style={{ marginTop: 8 }}>
            {Object.entries(VERSION.counts).map(([k, v]) => (
              <span className="pill" key={k}>{k}: {v}</span>
            ))}
          </div>
        )}
      </div>

      {sets.map((s) => (
        <div className="panel" key={s.date}>
          <h2 style={{ marginTop: 0 }}>{s.date} <span className="muted">{s.source}</span></h2>
          <ul className="reqlist">
            {s.entries.map((e, i) => (
              <li key={i}>
                <strong>{CHANGE_LABELS[e.type] ?? e.type}</strong> — {e.label}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
