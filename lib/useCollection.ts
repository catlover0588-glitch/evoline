"use client";

import { useCallback, useEffect, useState } from "react";
import type { CollectionEntry } from "./types";
import { loadCollection, saveCollection, subscribeCollection } from "./collection";
import { getAllSpecies } from "./data";
import { makeResolver, parseJSON } from "./importExport";
import { publicPath } from "./publicPath";

const SEED_VERSION_KEY = "evoline_seed_version_v5";

async function checkAndApplySeed(): Promise<CollectionEntry[] | null> {
  if (typeof window === "undefined") return null;
  const seedVer = window.localStorage.getItem(SEED_VERSION_KEY);
  const current = loadCollection();

  if (seedVer === "5" && current.length > 0) return null;

  try {
    const response = await fetch(publicPath("/evoline-collection.json"), { cache: "no-store" });
    if (!response.ok) return null;

    const text = await response.text();
    const result = parseJSON(text, makeResolver(getAllSpecies()));
    if (result.entries.length > 0) {
      saveCollection(result.entries);
      window.localStorage.setItem(SEED_VERSION_KEY, "5");
      return result.entries;
    }
  } catch (err) {
    console.error("Could not auto-seed collection:", err);
  }
  return null;
}

export function useCollection() {
  const [list, setList] = useState<CollectionEntry[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const initial = loadCollection();
    setList(initial);
    setReady(true);

    void checkAndApplySeed().then((newEntries) => {
      if (newEntries) setList(newEntries);
    });

    return subscribeCollection(setList);
  }, []);

  const persist = useCallback((next: CollectionEntry[]) => {
    setList(next);
    saveCollection(next);
  }, []);

  const add = useCallback(
    (entry: CollectionEntry) => persist([...loadCollection(), entry]),
    [persist]
  );
  const addMany = useCallback(
    (entries: CollectionEntry[]) => persist([...loadCollection(), ...entries]),
    [persist]
  );
  const mergeBySourceId = useCallback((entries: CollectionEntry[]) => {
    const next = loadCollection();
    const indexes = new Map<string, number>();
    next.forEach((entry, index) => {
      if (entry.sourceId) indexes.set(entry.sourceId, index);
    });

    for (const entry of entries) {
      const index = entry.sourceId ? indexes.get(entry.sourceId) : undefined;
      if (index == null) {
        if (entry.sourceId) indexes.set(entry.sourceId, next.length);
        next.push(entry);
      } else {
        next[index] = { ...entry, id: next[index].id };
      }
    }
    persist(next);
  }, [persist]);
  const update = useCallback(
    (id: string, patch: Partial<CollectionEntry>) =>
      persist(loadCollection().map((e) => (e.id === id ? { ...e, ...patch } : e))),
    [persist]
  );
  const remove = useCallback(
    (id: string) => persist(loadCollection().filter((e) => e.id !== id)),
    [persist]
  );
  const clear = useCallback(() => persist([]), [persist]);

  return { list, ready, add, addMany, mergeBySourceId, update, remove, clear, persist };
}
