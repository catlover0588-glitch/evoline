import dynamic from "next/dynamic";

const EggPanel = dynamic(() => import("@/components/EggPanel"));
const MedalsPanel = dynamic(() => import("@/components/MedalsPanel"));
const RarityScanner = dynamic(() => import("@/components/RarityScanner"));

export default function ToolsPage() {
  return (
    <>
      <h1>Trainer tools</h1>
      <p className="muted">
        Egg hatch pools, medal tracking and a rarity scanner. Medals and scans stay in your
        browser — nothing is uploaded.
      </p>

      <h2>Eggs</h2>
      <EggPanel />

      <h2>Medals</h2>
      <MedalsPanel />

      <h2>Rarity scanner</h2>
      <RarityScanner />
    </>
  );
}
