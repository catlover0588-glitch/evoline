import MoveCalculator from "@/components/MoveCalculator";
import MovesBrowser from "@/components/MovesBrowser";

export default function MovesPage() {
  return (
    <>
      <h1>Moves</h1>
      <p className="muted">
        DPS (damage per second), EPS (energy per second), DPE (damage per energy) and a full
        calculator for level, IVs and battle buffs. Power and durations are PvE; the numbers
        here are a sample set until you run the game-master import.
      </p>
      <MoveCalculator />
      <h2>Move list</h2>
      <MovesBrowser />
    </>
  );
}
