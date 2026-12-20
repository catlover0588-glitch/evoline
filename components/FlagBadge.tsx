import { flagDef } from "@/lib/flags";
import type { FlagId } from "@/lib/types";

export default function FlagBadge({ id }: { id: FlagId }) {
  const d = flagDef(id);
  if (!d) return null;
  return (
    <span
      className="flagbadge"
      style={{ borderColor: d.color, color: d.color }}
      title={d.desc}
    >
      {d.label}
    </span>
  );
}
