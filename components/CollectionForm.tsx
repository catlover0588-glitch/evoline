"use client";

import { useState } from "react";
import { getAllSpecies } from "@/lib/data";
import { formsForSpecies } from "@/lib/forms";
import { deriveFlags } from "@/lib/flags";
import type { CollectionEntry, FlagId } from "@/lib/types";
import { useCollection } from "@/lib/useCollection";
import FlagPicker from "./FlagPicker";

const ALL = getAllSpecies();

export default function CollectionForm({ fixedDexId }: { fixedDexId?: number }) {
  const { add } = useCollection();
  const fixedName = fixedDexId != null ? ALL.find((s) => s.dexId === fixedDexId)?.name : undefined;

  const [dexId, setDexId] = useState(fixedDexId ?? ALL[0].dexId);
  const [level, setLevel] = useState(20);
  const [atk, setAtk] = useState(15);
  const [def, setDef] = useState(15);
  const [sta, setSta] = useState(15);
  const [flags, setFlags] = useState<FlagId[]>([]);
  const [formId, setFormId] = useState("");
  const [msg, setMsg] = useState("");

  const ivs = { attack: atk, defense: def, stamina: sta };
  const derived = deriveFlags(ivs, flags);
  const forms = formsForSpecies(dexId);

  function submit() {
    const entry: CollectionEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      dexId,
      ivs,
      level,
      addedAt: Date.now(),
      flags,
      formId: formId || undefined,
    };
    add(entry);
    setMsg("Added to your collection ✓");
    window.setTimeout(() => setMsg(""), 1800);
  }

  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>
        {fixedDexId != null ? `Add ${fixedName} to your collection` : "Add a Pokémon"}
      </h2>

      {fixedDexId == null && (
        <label>
          Species{" "}
          <select value={dexId} onChange={(e) => { setDexId(Number(e.target.value)); setFormId(""); }}>
            {ALL.map((s) => (
              <option key={s.dexId} value={s.dexId}>#{s.dexId} {s.name}</option>
            ))}
          </select>
        </label>
      )}

      <div className="row" style={{ margin: "14px 0" }}>
        <label>
          Level{" "}
          <input
            type="number"
            min={1}
            max={50}
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
            style={{ width: 84 }}
          />
        </label>
        {forms.length > 0 && (
          <label>
            Form{" "}
            <select value={formId} onChange={(e) => setFormId(e.target.value)}>
              <option value="">Base form</option>
              {forms.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div style={{ marginBottom: 10 }}>
        <div className="muted">Attack IV: {atk}</div>
        <input type="range" min={0} max={15} value={atk} onChange={(e) => setAtk(Number(e.target.value))} />
      </div>
      <div style={{ marginBottom: 10 }}>
        <div className="muted">Defense IV: {def}</div>
        <input type="range" min={0} max={15} value={def} onChange={(e) => setDef(Number(e.target.value))} />
      </div>
      <div style={{ marginBottom: 16 }}>
        <div className="muted">Stamina IV: {sta}</div>
        <input type="range" min={0} max={15} value={sta} onChange={(e) => setSta(Number(e.target.value))} />
      </div>

      <div className="muted" style={{ marginBottom: 6 }}>Attributes</div>
      <FlagPicker value={flags} onChange={setFlags} />
      <p className="muted">Auto-flagged: {derived.filter((d) => d === "hundo" || d === "shundo").map((d) => d === "hundo" ? "Hundo" : "Shundo").join(", ") || "—"}</p>

      <button className="btn" onClick={submit}>Add to collection</button>
      {msg && <span className="ok" style={{ marginLeft: 12 }}>{msg}</span>}
    </div>
  );
}
