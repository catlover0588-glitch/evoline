import Link from "next/link";
import PokemonBrowser from "@/components/PokemonBrowser";
import TrainerHQ from "@/components/TrainerHQ";
import { getAllSpecies } from "@/lib/data";
import HomeHero from "@/components/HomeHero";

const SHORTCUTS = [
  { href: "/collection", label: "My collection — Quick Add" },
  { href: "/plan", label: "Trainer plan" },
  { href: "/moves", label: "Moves and calculator" },
  { href: "/forms", label: "Forms and variants" },
  { href: "/matrix", label: "Completion matrix" },
  { href: "/tools", label: "Eggs, medals, rarity" },
  { href: "/odds", label: "Odds and probability" },
  { href: "/audit", label: "Collection audit" },
  { href: "/leagues", label: "League fit" },
  { href: "/calculator", label: "CP calculator" },
  { href: "/type-chart", label: "Type chart" },
  { href: "/changelog", label: "Season changelog" },
];

export default function HomePage() {
  const all = getAllSpecies();

  return (
    <>
      <HomeHero all={all} />

      <TrainerHQ />

      <div className="chiprow" style={{ marginBlock: 14 }}>
        {SHORTCUTS.map((s) => (
          <Link className="chip" href={s.href} key={s.href}>{s.label}</Link>
        ))}
      </div>
      <section className="pokedex-section" id="pokedex" aria-labelledby="pokedex-title">
        <div className="pokedex-section-heading">
          <div>
            <span className="section-eyebrow">THE COMPLETE INDEX</span>
            <h2 id="pokedex-title">Meet your next favorite</h2>
            <p className="muted">Every species, every evolution, all in one place.</p>
          </div>
          <span className="pokedex-count-mark">{all.length.toLocaleString()}<small> species</small></span>
        </div>
        <PokemonBrowser all={all} />
      </section>
    </>
  );
}
