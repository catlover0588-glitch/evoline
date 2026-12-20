import PlanBoard from "@/components/PlanBoard";
import EvolutionFamilyTracker from "@/components/EvolutionFamilyTracker";
import EventClock from "@/components/EventClock";

export default function PlanPage() {
  return (
    <>
      <h1>Trainer plan</h1>
      <p className="muted">
        A to-do list built from what you own: candies still needed, buddy walks, items to gather,
        trade shortcuts, day/night windows and eggs about to hatch — plus the next events.
      </p>
      <PlanBoard />
      <EvolutionFamilyTracker />
      <h2>Time and events</h2>
      <EventClock />
    </>
  );
}
