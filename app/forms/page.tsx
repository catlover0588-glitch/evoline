import Link from "next/link";
import Sprite from "@/components/Sprite";
import TypeBadge from "@/components/TypeBadge";
import { FORM_KIND_LABELS, formsByKind } from "@/lib/forms";
import { getSpeciesByDexId } from "@/lib/data";

export default function FormsPage() {
  const groups = formsByKind();
  return (
    <>
      <h1>Forms and variants</h1>
      <p className="muted">
        Regional forms, costumes, Mega Evolutions and Gigantamax forms. Each card links back to
        the species page. This list is a curated sample — the game-master import extends it.
      </p>
      {groups.map((g) => (
        <div className="panel" key={g.kind}>
          <h2 style={{ marginTop: 0 }}>{FORM_KIND_LABELS[g.kind]}</h2>
          <div className="grid">
            {g.items.map((f) => {
              const base = getSpeciesByDexId(f.baseDexId);
              return (
                <div className="card" key={f.id}>
                  <Sprite dexId={f.baseDexId} size={64} variant="home" />
                  <div className="card-title" style={{ marginTop: 6 }}>
                    <Link href={`/pokemon/${f.baseDexId}`} style={{ color: "#dc2626", fontWeight: 700, textDecoration: "underline" }}>{f.name}</Link>
                  </div>
                  <div className="muted">
                    {f.region ? `${f.region} · ` : ""}{base?.name ?? `#${f.baseDexId}`}
                  </div>
                  {f.types && (
                    <div className="card-types">
                      {f.types.map((t) => <TypeBadge key={t} type={t} />)}
                    </div>
                  )}
                  {f.note && <div className="muted" style={{ marginTop: 6 }}>{f.note}</div>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
