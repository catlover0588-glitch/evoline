import type { EvolutionRequirement } from "@/lib/types";
import { describeRequirement, trainerTags } from "@/lib/evolution";

export default function EvolutionRequirements({ req }: { req: EvolutionRequirement }) {
  const tags = trainerTags(req);
  const lines = describeRequirement(req);
  return (
    <div>
      <div className="tagrow">
        {tags.map((t) => (
          <span key={t.id + t.label} className={`tag tag-${t.id}`}>
            {t.label}
          </span>
        ))}
      </div>
      {lines.length > 0 && (
        <ul className="reqlist">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
