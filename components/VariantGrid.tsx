import Sprite from "./Sprite";
import TypeBadge from "./TypeBadge";
import { formsForSpecies } from "@/lib/forms";

export default function VariantGrid({ dexId }: { dexId: number }) {
  const forms = formsForSpecies(dexId);
  if (forms.length === 0) {
    return <p className="muted">No alternate forms, costumes or special transforms recorded for this species yet.</p>;
  }
  return (
    <div className="grid">
      {forms.map((f) => (
        <div className="card" key={f.id}>
          <Sprite dexId={f.baseDexId} size={64} variant="home" />
          <div className="card-title" style={{ marginTop: 6 }}>{f.name}</div>
          <div className="muted" style={{ textTransform: "capitalize" }}>
            {f.kind}{f.region ? ` · ${f.region}` : ""}
          </div>
          {f.types && (
            <div className="card-types">
              {f.types.map((t) => <TypeBadge key={t} type={t} />)}
            </div>
          )}
          {f.note && <div className="muted" style={{ marginTop: 6 }}>{f.note}</div>}
        </div>
      ))}
    </div>
  );
}
