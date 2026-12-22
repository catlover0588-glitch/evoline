import { flagDef } from "@/lib/flags";
import type { FlagId } from "@/lib/types";

const FLAG_STYLES: Partial<Record<FlagId, { bg: string; text: string }>> = {
  hundo: { bg: "#dc2626", text: "#ffffff" },
  shundo: { bg: "#db2777", text: "#ffffff" },
  shiny: { bg: "#fef08a", text: "#713f12" },
  lucky: { bg: "#fde68a", text: "#78350f" },
  shadow: { bg: "#4c1d95", text: "#f5f3ff" },
  purified: { bg: "#bae6fd", text: "#0c4a6e" },
  mega: { bg: "#f5d0fe", text: "#701a75" },
  dynamax: { bg: "#fecaca", text: "#7f1d1d" },
  gigantamax: { bg: "#fed7aa", text: "#7c2d12" },
  xxl: { bg: "#fecdd3", text: "#881337" },
  xl: { bg: "#ffe4e6", text: "#9f1239" },
  xs: { bg: "#dbeafe", text: "#1e3a8a" },
  xxs: { bg: "#e0e7ff", text: "#312e81" },
};

export default function FlagBadge({ id }: { id: FlagId }) {
  const d = flagDef(id);
  if (!d) return null;
  const style = FLAG_STYLES[id] ?? { bg: "#f4f4f5", text: "#18181b" };
  return (
    <span
      className="flagbadge"
      style={{ backgroundColor: style.bg, color: style.text }}
      title={d.desc}
      data-testid={`go-tag-${id}`}
    >
      {d.label}
    </span>
  );
}
