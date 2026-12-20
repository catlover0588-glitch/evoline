import { flagsForEntry } from "./flags";
import type { CollectionEntry, FlagId } from "./types";

const STORAGE_KEY = "evoline_trainer_v1";
const XP_PER_LEVEL = 250;

export interface TrainerProfile {
  xp: number;
  totalLogged: number;
  seenEntryIds: string[];
  seenDexIds: number[];
  seenFlags: FlagId[];
  seenFormIds: string[];
  claimedResearch: string[];
}

export interface TrainerResult {
  profile: TrainerProfile;
  error?: string;
}

export interface ResearchTask {
  id: string;
  period: "Today" | "This week";
  title: string;
  detail: string;
  progress: number;
  target: number;
  reward: number;
}

export interface TrainerBadge {
  id: string;
  title: string;
  detail: string;
  progress: number;
  target: number;
  unlocked: boolean;
}

export const EMPTY_TRAINER_PROFILE: TrainerProfile = {
  xp: 0,
  totalLogged: 0,
  seenEntryIds: [],
  seenDexIds: [],
  seenFlags: [],
  seenFormIds: [],
  claimedResearch: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function numberArray(value: unknown): number[] {
  return Array.isArray(value)
    ? value.filter((item): item is number => typeof item === "number" && Number.isFinite(item))
    : [];
}

function readProfile(): TrainerResult {
  if (typeof window === "undefined") return { profile: { ...EMPTY_TRAINER_PROFILE } };

  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error("Could not read Evoline Trainer progress from browser storage.", error);
    return {
      profile: { ...EMPTY_TRAINER_PROFILE },
      error: "Trainer progress could not be read from this browser.",
    };
  }
  if (raw == null) return { profile: { ...EMPTY_TRAINER_PROFILE } };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.error("Saved Evoline Trainer progress is not valid JSON.", error);
    return {
      profile: { ...EMPTY_TRAINER_PROFILE },
      error: "Saved Trainer progress could not be read. Your collection is unchanged.",
    };
  }

  if (!isRecord(parsed)) {
    return {
      profile: { ...EMPTY_TRAINER_PROFILE },
      error: "Saved Trainer progress has an unexpected format. Your collection is unchanged.",
    };
  }

  const validFlags: FlagId[] = [
    "shadow", "purified", "shiny", "lucky", "xxl", "xxs",
    "dynamax", "gigantamax", "mega", "hundo", "shundo",
  ];
  const flags = Array.isArray(parsed.seenFlags)
    ? parsed.seenFlags.filter((item): item is FlagId => validFlags.includes(item as FlagId))
    : [];

  return {
    profile: {
      xp: typeof parsed.xp === "number" && Number.isFinite(parsed.xp) ? Math.max(0, parsed.xp) : 0,
      totalLogged:
        typeof parsed.totalLogged === "number" && Number.isFinite(parsed.totalLogged)
          ? Math.max(0, parsed.totalLogged)
          : 0,
      seenEntryIds: stringArray(parsed.seenEntryIds),
      seenDexIds: numberArray(parsed.seenDexIds),
      seenFlags: flags,
      seenFormIds: stringArray(parsed.seenFormIds),
      claimedResearch: stringArray(parsed.claimedResearch),
    },
  };
}

function saveProfile(profile: TrainerProfile): string | undefined {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (error) {
    console.error("Could not save Evoline Trainer progress to browser storage.", error);
    return "Trainer progress could not be saved. Your collection is still available.";
  }
  return undefined;
}

export function recordCollectionProgress(entries: CollectionEntry[]): TrainerResult {
  const loaded = readProfile();
  if (loaded.error) return loaded;

  const profile: TrainerProfile = {
    ...loaded.profile,
    seenEntryIds: [...loaded.profile.seenEntryIds],
    seenDexIds: [...loaded.profile.seenDexIds],
    seenFlags: [...loaded.profile.seenFlags],
    seenFormIds: [...loaded.profile.seenFormIds],
    claimedResearch: [...loaded.profile.claimedResearch],
  };
  const seenEntryIds = new Set(profile.seenEntryIds);
  const seenDexIds = new Set(profile.seenDexIds);
  const seenFlags = new Set(profile.seenFlags);
  const seenFormIds = new Set(profile.seenFormIds);
  let changed = false;

  for (const entry of entries) {
    if (seenEntryIds.has(entry.id)) continue;
    seenEntryIds.add(entry.id);
    profile.totalLogged += 1;
    profile.xp += 10;
    changed = true;

    if (!seenDexIds.has(entry.dexId)) {
      seenDexIds.add(entry.dexId);
      profile.xp += 25;
    }

    for (const flag of flagsForEntry(entry)) {
      if (seenFlags.has(flag)) continue;
      seenFlags.add(flag);
      profile.xp += 15;
    }

    if (entry.formId && !seenFormIds.has(entry.formId)) {
      seenFormIds.add(entry.formId);
      profile.xp += 15;
    }
  }

  if (!changed) return { profile };

  profile.seenEntryIds = [...seenEntryIds];
  profile.seenDexIds = [...seenDexIds];
  profile.seenFlags = [...seenFlags];
  profile.seenFormIds = [...seenFormIds];
  const error = saveProfile(profile);
  return error ? { profile: loaded.profile, error } : { profile };
}

export function claimResearchReward(task: ResearchTask): TrainerResult {
  const loaded = readProfile();
  if (loaded.error) return loaded;
  if (loaded.profile.claimedResearch.includes(task.id)) return loaded;

  const profile: TrainerProfile = {
    ...loaded.profile,
    xp: loaded.profile.xp + task.reward,
    claimedResearch: [...loaded.profile.claimedResearch, task.id],
  };
  const error = saveProfile(profile);
  return error ? { profile: loaded.profile, error } : { profile };
}

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getResearchTasks(entries: CollectionEntry[], now: Date): ResearchTask[] {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const todayEntries = entries.filter((entry) => entry.addedAt >= todayStart && entry.addedAt <= now.getTime());
  const weekEntries = entries.filter((entry) => entry.addedAt >= weekStart.getTime() && entry.addedAt <= now.getTime());
  const speciesBeforeWeek = new Set(
    entries.filter((entry) => entry.addedAt < weekStart.getTime()).map((entry) => entry.dexId)
  );
  const newSpeciesThisWeek = new Set(
    weekEntries
      .map((entry) => entry.dexId)
      .filter((dexId) => !speciesBeforeWeek.has(dexId))
  );
  const weekKey = localDateKey(weekStart);

  return [
    {
      id: `daily-log-${localDateKey(now)}`,
      period: "Today",
      title: "Add a Pokémon to your collection",
      detail: "Log one entry in Evoline today.",
      progress: todayEntries.length,
      target: 1,
      reward: 35,
    },
    {
      id: `weekly-discovery-${weekKey}`,
      period: "This week",
      title: "Discover a new species",
      detail: "Add a species that was not in your collection before this week.",
      progress: Math.min(1, newSpeciesThisWeek.size),
      target: 1,
      reward: 50,
    },
    {
      id: `weekly-log-${weekKey}`,
      period: "This week",
      title: "Grow your collection",
      detail: "Log three Pokémon entries this week.",
      progress: weekEntries.length,
      target: 3,
      reward: 75,
    },
  ];
}

export function getLevelProgress(xp: number) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const current = xp % XP_PER_LEVEL;
  return {
    level,
    current,
    needed: XP_PER_LEVEL,
    percent: (current / XP_PER_LEVEL) * 100,
  };
}

export function getTrainerBadges(profile: TrainerProfile): TrainerBadge[] {
  const species = profile.seenDexIds.length;
  const shiny = profile.seenFlags.includes("shiny");
  const perfect = profile.seenFlags.includes("hundo") || profile.seenFlags.includes("shundo");
  const form = profile.seenFormIds.length;

  return [
    {
      id: "first-entry",
      title: "First in the box",
      detail: "Log your first Pokémon.",
      progress: Math.min(profile.totalLogged, 1),
      target: 1,
      unlocked: profile.totalLogged >= 1,
    },
    {
      id: "species-scout",
      title: "Species scout",
      detail: "Log 10 different species.",
      progress: Math.min(species, 10),
      target: 10,
      unlocked: species >= 10,
    },
    {
      id: "dex-explorer",
      title: "Dex explorer",
      detail: "Log 50 different species.",
      progress: Math.min(species, 50),
      target: 50,
      unlocked: species >= 50,
    },
    {
      id: "shiny-finder",
      title: "Shiny finder",
      detail: "Record a Shiny in your collection.",
      progress: shiny ? 1 : 0,
      target: 1,
      unlocked: shiny,
    },
    {
      id: "perfect-appraisal",
      title: "Perfect appraisal",
      detail: "Record a Hundo or Shundo.",
      progress: perfect ? 1 : 0,
      target: 1,
      unlocked: perfect,
    },
    {
      id: "form-finder",
      title: "Form finder",
      detail: "Record an alternate form.",
      progress: Math.min(form, 1),
      target: 1,
      unlocked: form > 0,
    },
  ];
}
