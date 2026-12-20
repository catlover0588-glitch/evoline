import Link from "next/link";
import { notFound } from "next/navigation";
import TypeBadge from "@/components/TypeBadge";
import StatBar from "@/components/StatBar";
import Sprite from "@/components/Sprite";
import FlagBadge from "@/components/FlagBadge";
import VariantGrid from "@/components/VariantGrid";
import MoveTable from "@/components/MoveTable";
import EvolutionChain from "@/components/EvolutionChain";
import EvolutionRequirements from "@/components/EvolutionRequirements";
import QuickAdd from "@/components/QuickAdd";
import {
  getAllSpecies,
  getFamily,
  getIncomingEvolution,
  getSpeciesByDexId,
  getCpmForLevel,
} from "@/lib/data";
import { computeCP, maxIVs } from "@/lib/cp";
import { defensiveProfile } from "@/lib/typechart";
import { suggestedMovesForSpecies } from "@/lib/moves";
import { formsForSpecies } from "@/lib/forms";
import type { FlagId } from "@/lib/types";

export function generateStaticParams() {
  return getAllSpecies().map((s) => ({ id: String(s.dexId) }));
}

export default async function PokemonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const dexId = Number(id);
  const sp = getSpeciesByDexId(dexId);
  if (!sp) notFound();

  const cpm40 = getCpmForLevel(40);
  const cpm50 = getCpmForLevel(50);
  const maxCP40 = computeCP(sp.stats, maxIVs(), cpm40);
  const maxCP50 = computeCP(sp.stats, maxIVs(), cpm50);
  const family = getFamily(dexId);
  const incoming = getIncomingEvolution(dexId);
  const { weaknesses, resistances } = defensiveProfile(sp.types);
  const outgoing = sp.evolvesTo ?? [];

  const forms = formsForSpecies(dexId);
  const regions = [...new Set(forms.filter((f) => f.kind === "regional" && f.region).map((f) => f.region as string))];
  const attrFlags: FlagId[] = [];
  if (sp.shadow) attrFlags.push("shadow");
  if (sp.mega || forms.some((f) => f.kind === "mega")) attrFlags.push("mega");
  if (sp.gigantamax || forms.some((f) => f.kind === "gigantamax")) attrFlags.push("gigantamax");
  if (sp.dynamax) attrFlags.push("dynamax");

  const { fast, charged } = suggestedMovesForSpecies(sp);

  return (
    <>
      <p>
        <Link href="/" className="muted">← Back to Pokédex</Link>
      </p>

      <div className="hero">
        <Sprite dexId={dexId} size={132} />
        <div>
          <h1 style={{ marginBottom: 4 }}>
            #{String(sp.dexId).padStart(3, "0")} {sp.name}
          </h1>
          <div className="chiprow">
            {sp.types.map((t) => <TypeBadge key={t} type={t} />)}
            {sp.legendary && <span className="tag tag-item">Legendary</span>}
            {sp.mythical && <span className="tag tag-item">Mythical</span>}
            {regions.map((r) => <span className="tag tag-lure" key={r}>{r} form</span>)}
            {attrFlags.map((f) => <FlagBadge key={f} id={f} />)}
          </div>
        </div>
      </div>

      <div className="row" style={{ alignItems: "stretch" }}>
        <div className="panel" style={{ flex: "1 1 320px" }}>
          <h2 style={{ marginTop: 0 }}>Base stats</h2>
          <StatBar label="Attack" value={sp.stats.attack} max={300} />
          <StatBar label="Defense" value={sp.stats.defense} max={300} />
          <StatBar label="Stamina" value={sp.stats.stamina} max={300} />
        </div>
        <div className="panel" style={{ flex: "1 1 240px" }}>
          <h2 style={{ marginTop: 0 }}>Max CP (15/15/15)</h2>
          <p style={{ margin: 0 }}>
            <span className="big-cp">{maxCP50}</span> <span className="muted">at Level 50</span>
          </p>
          <p className="muted">Level 40: {maxCP40}</p>
        </div>
      </div>

      {(fast.length > 0 || charged.length > 0) && (
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>Moves</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Suggested moveset (sample). Open <Link href="/moves" style={{ color: "#38bdf8" }}>Moves</Link> to adjust
            level, IVs and buffs.
          </p>
          {fast.length > 0 && (
            <>
              <div className="muted">Fast moves</div>
              <MoveTable moves={fast} />
            </>
          )}
          {charged.length > 0 && (
            <>
              <div className="muted" style={{ marginTop: 12 }}>Charged moves</div>
              <MoveTable moves={charged} />
            </>
          )}
        </div>
      )}

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Evolution paths</h2>
        {incoming && (
          <div style={{ marginBottom: 16 }}>
            <div className="muted" style={{ marginBottom: 6 }}>From {incoming.from.name}</div>
            <EvolutionRequirements req={incoming.requirement} />
          </div>
        )}
        {outgoing.length === 0 && !incoming && <p className="muted">This Pokémon does not evolve.</p>}
        {outgoing.length > 0 && (
          <>
            <div className="muted" style={{ marginBottom: 6 }}>Evolves into</div>
            <div style={{ display: "grid", gap: 16 }}>
              {outgoing.map((link) => (
                <div key={link.dexId}>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>
                    → <Link href={`/pokemon/${link.dexId}`} style={{ color: "#38bdf8" }}>{link.name}</Link>
                  </div>
                  <EvolutionRequirements req={link.requirement} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Evolution family</h2>
        <EvolutionChain family={family} current={dexId} />
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Forms and variants</h2>
        <VariantGrid dexId={dexId} />
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Type matchups (GO multipliers)</h2>
        <p className="muted" style={{ marginBottom: 6 }}>Weak to</p>
        <div className="chiprow">
          {weaknesses.length === 0 && <span className="muted">None</span>}
          {weaknesses.map((w) => (
            <span key={w.type} className="chip">x{w.mult.toFixed(2)} {w.type}</span>
          ))}
        </div>
        <p className="muted" style={{ margin: "12px 0 6px" }}>Resists</p>
        <div className="chiprow">
          {resistances.length === 0 && <span className="muted">None</span>}
          {resistances.map((r) => (
            <span key={r.type} className="chip">x{r.mult.toFixed(2)} {r.type}</span>
          ))}
        </div>
      </div>

      <QuickAdd fixedDexId={dexId} />
    </>
  );
}
