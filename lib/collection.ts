import type { CollectionEntry } from "./types";

const KEY = "evoline_collection_v1";
const CHANGE_EVENT = "evoline-collection-changed";

export function loadCollection(): CollectionEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CollectionEntry[]) : [];
  } catch {
    return [];
  }
}

export function subscribeCollection(onChange: (list: CollectionEntry[]) => void): () => void {
  if (typeof window === "undefined") return () => {};

  const refresh = () => onChange(loadCollection());
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) refresh();
  };

  window.addEventListener(CHANGE_EVENT, refresh);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, refresh);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveCollection(list: CollectionEntry[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
