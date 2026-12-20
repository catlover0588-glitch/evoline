import changelogRaw from "@/data/changelog.json";
import versionRaw from "@/data/version.json";

export interface ChangeEntry { type: string; label: string; }
export interface ChangeSet { date: string; source?: string; entries: ChangeEntry[]; }
export interface DataVersion {
  generatedAt?: string;
  source?: string;
  counts?: Record<string, number>;
}

export const CHANGELOG = changelogRaw as unknown as ChangeSet[];
export const VERSION = versionRaw as unknown as DataVersion;

export function latestChangeSet(): ChangeSet | undefined {
  return [...CHANGELOG].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
}

export const CHANGE_LABELS: Record<string, string> = {
  species_added: "New species",
  species_removed: "Removed species",
  evolution_added: "New evolution",
  evolution_changed: "Evolution changed",
  move_added: "New move",
  move_removed: "Removed move",
  move_buffed: "Move buffed",
  move_nerfed: "Move nerfed",
  form_added: "New form",
};
