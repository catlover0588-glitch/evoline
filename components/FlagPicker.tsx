"use client";

import { FLAGS } from "@/lib/flags";
import type { FlagId } from "@/lib/types";

export default function FlagPicker({
  value,
  onChange,
}: {
  value: FlagId[];
  onChange: (next: FlagId[]) => void;
}) {
  const derived: FlagId[] = ["hundo", "shundo"];
  function toggle(id: FlagId) {
    if (derived.includes(id)) return;
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  }
  return (
    <div className="flagpicker">
      {FLAGS.map((f) => {
        const on = value.includes(f.id);
        return (
          <button
            key={f.id}
            type="button"
            className={`flagchip${on ? " on" : ""}`}
            style={on ? { borderColor: f.color, color: f.color } : undefined}
            onClick={() => toggle(f.id)}
            title={f.desc}
          >
            {f.label}
          </button>
        );
      })}
    </div>
  );
}
