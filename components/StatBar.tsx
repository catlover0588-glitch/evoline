export default function StatBar({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const fillColor = value >= 250 ? "linear-gradient(90deg, #f43f5e, #fb7185)" : value >= 180 ? "linear-gradient(90deg, #fbbf24, #f59e0b)" : "linear-gradient(90deg, #22d3ee, #38bdf8)";

  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-track">
        <span className="stat-fill" style={{ width: `${pct}%`, background: fillColor }} />
      </span>
    </div>
  );
}
