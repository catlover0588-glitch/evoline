import LeagueComparison from "@/components/LeagueComparison";

export default function LeaguesPage() {
  return (
    <>
      <h1>League Comparison</h1>
      <p className="muted">
        Which of your collected Pokémon fits each league best. The fit score is a simplified stat
        product (Attack x Defense x Stamina at the best legal level under the CP cap) — a plain
        best-for-the-league guide, not the full PvP rank system.
      </p>
      <LeagueComparison />
    </>
  );
}
