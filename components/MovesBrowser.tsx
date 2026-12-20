"use client";

import { useState } from "react";
import { allMoves } from "@/lib/moves";
import type { MoveCategory } from "@/lib/types";
import MoveTable from "./MoveTable";

const ALL = allMoves();

export default function MovesBrowser() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"all" | MoveCategory>("all");
  const query = q.trim().toLowerCase();

  const list = ALL.filter(
    (m) =>
      (cat === "all" || m.category === cat) &&
      (!query || m.name.toLowerCase().includes(query) || m.type.toLowerCase() === query)
  );

  return (
    <>
      <div className="toolbar">
        <input
          className="search"
          placeholder="Search a move by name or type…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ margin: 0 }}
        />
        <div className="chiprow">
          {(["all", "fast", "charged"] as const).map((c) => (
            <button
              key={c}
              className={`chip${cat === c ? " active" : ""}`}
              onClick={() => setCat(c)}
              style={{ textTransform: "capitalize" }}
            >
              {c === "all" ? "All moves" : `${c} moves`}
            </button>
          ))}
        </div>
      </div>
      <div className="muted" style={{ margin: "10px 0" }}>{list.length} moves</div>
      <MoveTable moves={list} />
    </>
  );
}
