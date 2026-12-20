"use client";

import { useRef, useState } from "react";
import { getAllSpecies } from "@/lib/data";
import {
  makeResolver,
  parseCSV,
  parseJSON,
  parsePaste,
  toCSV,
  toJSON,
  type ImportResult,
} from "@/lib/importExport";
import { useCollection } from "@/lib/useCollection";
import { toast } from "sonner";

const ALL = getAllSpecies();
const resolve = makeResolver(ALL);
const nameOf = (dexId: number) => ALL.find((s) => s.dexId === dexId)?.name ?? `#${dexId}`;

function download(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function BulkImport() {
  const { list, addMany, mergeBySourceId } = useCollection();
  const [tab, setTab] = useState<"paste" | "backup">("paste");
  const [paste, setPaste] = useState("");
  const [raw, setRaw] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [status, setStatus] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function report(res: ImportResult, label: string) {
    setResult(res);
    if (res.entries.length === 0) {
      const msg = `Nothing to add from ${label}.`;
      setStatus(msg);
      toast.info(msg);
      return;
    }
    if (res.mergeBySourceId) {
      mergeBySourceId(res.entries);
    } else {
      addMany(res.entries);
    }
    const msg = res.mergeBySourceId
      ? `Imported or updated ${res.entries.length} Pokémon from ${label}`
      : `Imported ${res.entries.length} Pokémon from ${label}`;
    setStatus(`${msg} ✓`);
    toast.success(msg);
    for (const notice of res.notices ?? []) toast.info(notice);
    window.setTimeout(() => setStatus(""), 2600);
  }

  function importPaste() {
    report(parsePaste(paste, resolve), "your notes");
  }

  function importRaw(text: string, label: string) {
    const trimmed = text.trim();
    if (!trimmed) { setStatus("Nothing to read yet."); return; }
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      report(parseJSON(trimmed, resolve), label);
    } else {
      report(parseCSV(trimmed, resolve), label);
    }
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => importRaw(String(reader.result ?? ""), file.name);
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>Bulk import & backup</h2>
      <p className="muted" style={{ marginTop: -6 }}>
        Add a whole batch at once, or copy your collection out so you never lose it.
      </p>

      <div className="tabs" style={{ marginBottom: 14 }}>
        <button className={`tab ${tab === "paste" ? "active" : ""}`} onClick={() => setTab("paste")}>Paste a list</button>
        <button className={`tab ${tab === "backup" ? "active" : ""}`} onClick={() => setTab("backup")}>Backup & restore</button>
      </div>

      {tab === "paste" && (
        <>
          <p className="muted">One Pokémon per line — species, then IVs, then an optional level and tags.</p>
          <textarea
            className="code-area"
            rows={7}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={"Charizard 15/15/14 @20 shiny\n#25 13/12/15 lucky\nGyarados 15/15/15\nMetagross 14/15/15 @30 shadow"}
          />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn" onClick={importPaste}>Import list</button>
            <button className="btn btn-ghost" onClick={() => { setPaste(""); setResult(null); setStatus(""); }}>Clear</button>
          </div>
        </>
      )}

      {tab === "backup" && (
        <>
          <div className="row" style={{ marginBottom: 12 }}>
            <button className="btn" onClick={() => download("evoline-collection.csv", toCSV(list, nameOf), "text/csv")} disabled={list.length === 0}>
              Download CSV
            </button>
            <button className="btn" onClick={() => download("evoline-collection.json", toJSON(list, nameOf), "application/json")} disabled={list.length === 0}>
              Download JSON
            </button>
          </div>
          <p className="muted">Restore an Evoline backup or import a Pokémon GO Stats JSON export. Evoline backups are added; Pokémon GO records update matching imported Pokémon without duplicating them.</p>
          <input ref={fileRef} type="file" accept=".csv,.json,text/csv,application/json" onChange={onFile} style={{ marginBottom: 10 }} />
          <textarea
            className="code-area"
            rows={5}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="Paste exported CSV or JSON here…"
          />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn" onClick={() => importRaw(raw, "the pasted data")}>Import pasted data</button>
            <button className="btn btn-ghost" onClick={() => { setRaw(""); setResult(null); setStatus(""); }}>Clear</button>
          </div>
        </>
      )}

      {status && <p className="ok">{status}</p>}
      {result && result.errors.length > 0 && (
        <div className="warn" style={{ marginTop: 8 }}>
          <strong>Skipped {result.errors.length} line{result.errors.length === 1 ? "" : "s"}:</strong>
          <ul style={{ margin: "6px 0 0 18px" }}>
            {result.errors.slice(0, 8).map((err, i) => <li key={i}>{err}</li>)}
          </ul>
        </div>
      )}
      {result?.notices?.map((notice) => (
        <p className="muted" key={notice}>{notice}</p>
      ))}
    </div>
  );
}
