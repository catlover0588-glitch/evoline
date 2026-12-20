"use client";

import { useMemo, useState } from "react";
import { getAllSpecies, getSpeciesByDexId } from "@/lib/data";
import { formsForSpecies, statsFor } from "@/lib/forms";
import { APPRAISAL_RANGES, solveIvs } from "@/lib/solver";
import { ivPercent } from "@/lib/cp";
import { deriveFlags } from "@/lib/flags";
import { newId } from "@/lib/importExport";
import type { CollectionEntry, FlagId } from "@/lib/types";
import { useCollection } from "@/lib/useCollection";
import { toast } from "sonner";
import FlagPicker from "./FlagPicker";

const ALL = getAllSpecies();

const UNKNOWN = -1;

function ivLabel(a: number, d: number, s: number): string {
  return `${a}/${d}/${s}`;
}

function barStyle(iv: number): { background: string; width: string } {
  const pct = iv === 15 ? 100 : iv >= 13 ? 78 : iv >= 8 ? 52 : 22;
  const color = iv === 15 ? "#34d399" : iv >= 13 ? "#4ade80" : iv >= 8 ? "#fbbf24" : "#fb7185";
  return { background: color, width: `${pct}%` };
}

export default function QuickAdd({
  fixedDexId,
  collapsible = false,
}: {
  fixedDexId?: number;
  collapsible?: boolean;
}) {
  const { add } = useCollection();

  const [expanded, setExpanded] = useState(!collapsible);
  const [mode, setMode] = useState<"scan" | "manual">("scan");
  const [dexId, setDexId] = useState(fixedDexId ?? ALL[0].dexId);
  const [formId, setFormId] = useState("");
  const [cp, setCp] = useState<number | "">("");
  const [hp, setHp] = useState<number | "">("");
  const [dust, setDust] = useState<number | "">("");
  const [appr, setAppr] = useState<number[]>([UNKNOWN, UNKNOWN, UNKNOWN]);
  const [flags, setFlags] = useState<FlagId[]>([]);

  const [atk, setAtk] = useState(15);
  const [def, setDef] = useState(15);
  const [sta, setSta] = useState(15);
  const [level, setLevel] = useState(20);

  const [picked, setPicked] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  const species = getSpeciesByDexId(dexId) ?? ALL[0];
  const forms = formsForSpecies(dexId);

  const result = useMemo(() => {
    if (mode !== "scan") return null;
    const cpNum = typeof cp === "number" ? cp : NaN;
    if (!Number.isFinite(cpNum) || cpNum <= 0) return null;
    return solveIvs({
      stats: statsFor(dexId, formId || undefined),
      cp: cpNum,
      hp: typeof hp === "number" ? hp : undefined,
      dust: typeof dust === "number" ? dust : undefined,
      appraisal: appr,
    });
  }, [mode, cp, hp, dust, appr, dexId, formId]);

  const candidates = result?.candidates ?? [];

  function chooseSpecies(id: number) { setDexId(id); setFormId(""); setPicked(null); }

  function resetScan() { setCp(""); setHp(""); setDust(""); setAppr([UNKNOWN, UNKNOWN, UNKNOWN]); setPicked(null); }

  function commit(ivs: { attack: number; defense: number; stamina: number }, lvl: number) {
    const entry: CollectionEntry = {
      id: newId(),
      dexId,
      ivs,
      level: lvl,
      addedAt: Date.now(),
      flags: deriveFlags(ivs, flags).filter((f) => f !== "hundo" && f !== "shundo"),
      formId: formId || undefined,
    };

    add(entry);
    const labelMsg = `Added ${species.name} ${ivLabel(ivs.attack, ivs.defense, ivs.stamina)} at L${lvl}`;
    setMsg(`${labelMsg} ✓`);
    toast.success(labelMsg);
    window.setTimeout(() => setMsg(""), 2200);
  }

  const chosen = picked != null ? candidates[picked] : null;

  return (
    <div className={`panel quick-add-panel${collapsible ? " quick-add-panel-collapsible" : ""}`}>
      {collapsible ? (
        <div className="quick-add-heading">
          <div>
            <h2>Quick Add{fixedDexId != null ? ` — ${species.name}` : ""}</h2>
            <p className="muted">Scan CP or enter IVs manually to add a Pokémon.</p>
          </div>
          <button
            className="btn btn-ghost quick-add-toggle"
            type="button"
            aria-expanded={expanded}
            aria-controls={collapsible ? "quick-add-form" : undefined}
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? "Close" : "Add Pokémon"}
          </button>
        </div>
      ) : (
        <>
          <h2 style={{ marginTop: 0 }}>Quick Add{fixedDexId != null ? ` — ${species.name}` : ""}</h2>
          <p className="muted" style={{ marginTop: -6 }}>
            Type in what the app shows you and we&apos;ll work out the rest. Two ways to do it:
          </p>
        </>
      )}

      <div
        id={collapsible ? "quick-add-form" : undefined}
        className={collapsible ? "quick-add-form" : undefined}
        hidden={!expanded}
      >
      <div className="tabs" style={{ marginBottom: 14 }}>
        <button className={`tab ${mode === "scan" ? "active" : ""}`} onClick={() => setMode("scan")}>
          Scan from CP
        </button>
        <button className={`tab ${mode === "manual" ? "active" : ""}`} onClick={() => setMode("manual")}>
          I know the IVs
        </button>
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        {fixedDexId == null && (
          <label>
            Species{" "}
            <select value={dexId} onChange={(e) => chooseSpecies(Number(e.target.value))}>
              {ALL.map((s) => (
                <option key={s.dexId} value={s.dexId}>#{s.dexId} {s.name}</option>
              ))}
            </select>
          </label>
        )}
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

      {mode === "scan" && (
        <>
          <div className="row" style={{ marginBottom: 12 }}>
            <label>
              CP{" "}
              <input
                type="number"
                inputMode="numeric"
                placeholder="e.g. 2145"
                value={cp}
                onChange={(e) => { setCp(e.target.value === "" ? "" : Number(e.target.value)); setPicked(null); }}
                style={{ width: 110 }}
              />
            </label>
            <label>
              HP{" "}
              <input
                type="number"
                inputMode="numeric"
                placeholder="optional"
                value={hp}
                onChange={(e) => { setHp(e.target.value === "" ? "" : Number(e.target.value)); setPicked(null); }}
                style={{ width: 110 }}
              />
            </label>
            <label>
              Stardust to power up{" "}
              <input
                type="number"
                inputMode="numeric"
                placeholder="optional"
                value={dust}
                onChange={(e) => { setDust(e.target.value === "" ? "" : Number(e.target.value)); setPicked(null); }}
                style={{ width: 130 }}
              />
            </label>
          </div>

          <div className="muted" style={{ marginBottom: 6 }}>
            Appraisal — tap the bar the game shows for each stat (skip if you don&apos;t know)
          </div>
          <div className="appr-grid">
            {(["Attack", "Defense", "HP"] as const).map((label, idx) => (
              <div key={label}>
                <div className="muted" style={{ fontSize: 12, textAlign: "center" }}>{label}</div>
                <div className="appr-col">
                  {APPRAISAL_RANGES.map((r) => (
                    <button
                      key={r.id}
                      className={`appr-pip ${appr[idx] === r.id ? "sel" : ""}`}
                      onClick={() => {
                        setAppr((prev) => {
                          const next = [...prev];
                          next[idx] = prev[idx] === r.id ? UNKNOWN : r.id;
                          return next;
                        });
                        setPicked(null);
                      }}
                    >
                      <span className="appr-bar"><span style={barStyle(r.max)} /></span>
                      <span style={{ fontSize: 11 }}>{r.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="row" style={{ margin: "12px 0" }}>
            <button className="btn" onClick={() => setPicked(candidates.length === 1 ? 0 : null)} disabled={candidates.length === 0}>
              {candidates.length === 0 ? "Enter a CP to scan" : `${candidates.length} match${candidates.length === 1 ? "" : "es"} found`}
            </button>
            <button className="btn btn-ghost" onClick={resetScan}>Clear</button>
          </div>

          {result?.dustIgnored && (
            <p className="muted">That stardust value didn&apos;t match a level exactly, so I ignored it — narrow it down with HP or the appraisal.</p>
          )}
          {result?.truncated && (
            <p className="muted">Lots of matches — add HP or the appraisal to narrow it down.</p>
          )}

          {candidates.length > 0 && (
            <div className="solver-list">
              {candidates.map((c, i) => (
                <button
                  key={`${c.ivs.attack}-${c.ivs.defense}-${c.ivs.stamina}-${c.level}`}
                  className={`solver-row ${picked === i ? "sel" : ""}`}
                  onClick={() => setPicked(i)}
                >
                  <span className="solver-iv">{ivLabel(c.ivs.attack, c.ivs.defense, c.ivs.stamina)}</span>
                  <span className="muted">{ivPercent(c.ivs).toFixed(1)}%</span>
                  <span>L{c.level}</span>
                  <span className="muted">CP {c.cp} · HP {c.hp}</span>
                </button>
              ))}
            </div>
          )}

          <div className="muted" style={{ margin: "14px 0 6px" }}>Attributes (optional)</div>
          <FlagPicker value={flags} onChange={setFlags} />

          <button
            className="btn"
            style={{ marginTop: 12 }}
            disabled={!chosen}
            onClick={() => chosen && commit(chosen.ivs, chosen.level)}
          >
            {chosen ? `Add ${ivLabel(chosen.ivs.attack, chosen.ivs.defense, chosen.ivs.stamina)} at L${chosen.level}` : "Pick a match above"}
          </button>
        </>
      )}

      {mode === "manual" && (
        <>
          {([["Attack", atk, setAtk], ["Defense", def, setDef], ["Stamina", sta, setSta]] as const).map(([label, val, set]) => (
            <div key={label} style={{ marginBottom: 10 }}>
              <div className="muted">{label} IV: {val}</div>
              <input type="range" min={0} max={15} value={val} onChange={(e) => set(Number(e.target.value))} />
            </div>
          ))}
          <label>
            Level{" "}
            <input type="number" min={1} max={50} value={level} onChange={(e) => setLevel(Number(e.target.value))} style={{ width: 84 }} />
          </label>

          <div className="muted" style={{ margin: "14px 0 6px" }}>Attributes</div>
          <FlagPicker value={flags} onChange={setFlags} />

          <button className="btn" style={{ marginTop: 12 }} onClick={() => commit({ attack: atk, defense: def, stamina: sta }, level)}>
            Add {ivLabel(atk, def, sta)} at L{level}
          </button>
        </>
      )}
      </div>

      {msg && <span className="ok" style={{ marginLeft: 12 }}>{msg}</span>}
    </div>
  );
}
