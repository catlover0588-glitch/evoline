import type { EvolutionMethodTag, EvolutionRequirement } from "./types";

export interface MethodTag { id: EvolutionMethodTag; label: string; }

/** Trainer-involvement tags for an evolution requirement. */
export function trainerTags(req: EvolutionRequirement): MethodTag[] {
  const tags: MethodTag[] = [];
  tags.push({ id: "candy", label: `${req.candy} Candy` });
  if (req.item) tags.push({ id: "item", label: req.item });
  if (req.walkKm) tags.push({ id: "walking", label: `Walk ${req.walkKm} km` });
  if (req.hearts) tags.push({ id: "buddy", label: `${req.hearts} Hearts` });
  if (req.buddy && !req.walkKm && !req.hearts) tags.push({ id: "buddy", label: "Buddy" });
  if (req.lure) tags.push({ id: "lure", label: req.lure });
  if (req.time) tags.push({ id: "time", label: req.time === "day" ? "Daytime" : "Night" });
  if (req.gender) tags.push({ id: "gender", label: req.gender === "male" ? "Male only" : "Female only" });
  if (req.trade) tags.push({ id: "trading", label: "Trade (free)" });
  if (req.taskType === "raids" || req.taskType === "battle" || req.taskType === "defeat")
    tags.push({ id: "battling", label: "Battling" });
  if (req.taskType === "catch") tags.push({ id: "collecting", label: "Collecting" });
  if (req.taskType === "throws") tags.push({ id: "battling", label: "Throwing" });
  return tags;
}

/** Human-readable, step-by-step requirement lines. */
export function describeRequirement(req: EvolutionRequirement): string[] {
  const lines: string[] = [];
  if (req.candy > 0) lines.push(`${req.candy} Candy`);
  if (req.item) lines.push(`Use a ${req.item}`);
  if (req.walkKm) lines.push(`Walk ${req.walkKm} km with it as your Buddy`);
  if (req.hearts) lines.push(`Earn ${req.hearts} Buddy Hearts with it as your Buddy`);
  if (req.buddy && !req.walkKm && !req.hearts) lines.push("Must be set as your Buddy Pokémon");
  if (req.lure) lines.push(`Evolve while near a ${req.lure}`);
  if (req.time) lines.push(`Evolve during the ${req.time}`);
  if (req.gender) lines.push(`${req.gender === "male" ? "Male" : "Female"} only`);
  if (req.task) lines.push(`Task: ${req.task}${req.buddy ? " (as your Buddy)" : ""}`);
  if (req.trade) lines.push("Shortcut: trade it to evolve for 0 Candy");
  if (req.note) lines.push(req.note);
  return lines;
}
