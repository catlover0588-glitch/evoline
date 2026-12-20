import OddsCalculator from "@/components/OddsCalculator";

export default function OddsPage() {
  return (
    <>
      <h1>Odds and probability</h1>
      <p className="muted">
        Plan realistic goals: how many encounters for a Hundo at each IV floor, and how many
        attempts to reach 50%, 90% or 99% on a Shiny. Everything is calculated locally.
      </p>
      <OddsCalculator />
    </>
  );
}
