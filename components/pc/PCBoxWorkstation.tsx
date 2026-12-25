"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "@/components/pc/icons";
import { toast } from "sonner";
import type { CollectionEntry, FlagId, PokemonType, Species } from "@/lib/types";
import { computeCP, ivPercent } from "@/lib/cp";
import { getCpmForLevel, getFamily, getSpeciesByDexId } from "@/lib/data";
import { getForm, statsFor } from "@/lib/forms";
import { FLAGS, flagsForEntry } from "@/lib/flags";
import { suggestedMovesForSpecies } from "@/lib/moves";
import { ALL_TYPES, defensiveProfile } from "@/lib/typechart";
import { artworkUrl, homeUrl, spriteUrl } from "@/lib/sprites";
import TypeBadge from "@/components/TypeBadge";
import FlagBadge from "@/components/FlagBadge";
import {
  BOX_SIZE,
  DEFAULT_BOXES,
  DRAG_MIME,
  WALLPAPERS,
  type PCBoxMeta,
  type PCBoxState,
  type WallpaperId,
} from "./pcTypes";

const BOX_STORAGE_KEY = "evoline_pc_boxes_v1";

function loadBoxState(): PCBoxState {
  if (typeof window === "undefined") {
    return { boxes: DEFAULT_BOXES, placements: {} };
  }
  try {
    const raw = window.localStorage.getItem(BOX_STORAGE_KEY);
    if (!raw) return { boxes: DEFAULT_BOXES, placements: {} };
    const parsed = JSON.parse(raw) as Partial<PCBoxState>;
    return {
      boxes: Array.isArray(parsed.boxes) && parsed.boxes.length > 0 ? parsed.boxes : DEFAULT_BOXES,
      placements: parsed.placements && typeof parsed.placements === "object" ? parsed.placements : {},
    };
  } catch {
    return { boxes: DEFAULT_BOXES, placements: {} };
  }
}

function saveBoxState(state: PCBoxState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BOX_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore storage quota errors */
  }
}

function cryUrl(dexId: number) {
  return `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${dexId}.ogg`;
}

function dexNo(id: number) {
  return `#${String(id).padStart(4, "0")}`;
}

interface PlacedEntry {
  entry: CollectionEntry;
  species: Species;
  box: number;
  slot: number;
  flags: FlagId[];
  cp: number;
  ivPct: number;
  formName?: string;
}

function reconcilePlacements(
  entries: CollectionEntry[],
  state: PCBoxState
): PCBoxState {
  const boxes = state.boxes.length > 0 ? [...state.boxes] : [...DEFAULT_BOXES];
  const validIds = new Set(entries.map((e) => e.id));
  const placements: Record<string, { box: number; slot: number }> = {};
  const occupied = new Set<string>();

  const ensureBox = (idx: number) => {
    if (!boxes.some((b) => b.index === idx)) {
      const wp = WALLPAPERS[idx % WALLPAPERS.length].id;
      boxes.push({ index: idx, name: `BOX ${idx + 1}`, wallpaper: wp });
    }
  };

  // Preserve valid existing placements first
  for (const [id, pos] of Object.entries(state.placements)) {
    if (!validIds.has(id)) continue;
    const key = `${pos.box}:${pos.slot}`;
    if (pos.slot < 0 || pos.slot >= BOX_SIZE || occupied.has(key)) continue;
    ensureBox(pos.box);
    placements[id] = { box: pos.box, slot: pos.slot };
    occupied.add(key);
  }

  // Place any unplaced entries: specials (hundo/shundo/shiny/lucky/shadow/purified) first, then Dex order
  const unplaced = entries.filter((e) => !placements[e.id]);
  if (unplaced.length > 0) {
    unplaced.sort((a, b) => {
      const fa = flagsForEntry(a);
      const fb = flagsForEntry(b);
      const rank = (flags: FlagId[]) =>
        flags.includes("shundo") ? 0
        : flags.includes("hundo") ? 1
        : flags.includes("shiny") ? 2
        : flags.includes("lucky") ? 3
        : flags.includes("shadow") ? 4
        : flags.includes("purified") ? 5
        : 6;
      const ra = rank(fa);
      const rb = rank(fb);
      if (ra !== rb) return ra - rb;
      return a.dexId - b.dexId;
    });

    let bIdx = 0;
    let sIdx = 0;
    const nextOpenSlot = () => {
      while (true) {
        ensureBox(bIdx);
        const key = `${bIdx}:${sIdx}`;
        if (!occupied.has(key)) {
          const res = { box: bIdx, slot: sIdx };
          occupied.add(key);
          return res;
        }
        sIdx++;
        if (sIdx >= BOX_SIZE) {
          sIdx = 0;
          bIdx++;
        }
      }
    };

    for (const entry of unplaced) {
      placements[entry.id] = nextOpenSlot();
    }
  }

  boxes.sort((a, b) => a.index - b.index);
  return { boxes, placements };
}

interface Filters {
  q: string;
  type: string;
  box: string;
  flag: string;
  shinyOnly: boolean;
}

const EMPTY_FILTERS: Filters = {
  q: "",
  type: "all",
  box: "all",
  flag: "all",
  shinyOnly: false,
};

const isFiltering = (f: Filters) =>
  Boolean(f.q.trim() || f.type !== "all" || f.box !== "all" || f.flag !== "all" || f.shinyOnly);

export default function PCBoxWorkstation({
  entries,
  onUpdateEntry,
  onRemoveEntry,
  onAddNew,
}: {
  entries: CollectionEntry[];
  onUpdateEntry: (id: string, patch: Partial<CollectionEntry>) => void;
  onRemoveEntry: (id: string) => void;
  onAddNew: () => void;
}) {
  const [boxState, setBoxState] = useState<PCBoxState>(() => ({
    boxes: DEFAULT_BOXES,
    placements: {},
  }));
  const [hydrated, setHydrated] = useState(false);
  const [boxIdx, setBoxIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewDexId, setPreviewDexId] = useState<number | null>(null);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sfx, setSfx] = useState(true);
  const [editingBoxName, setEditingBoxName] = useState(false);
  const [boxNameDraft, setBoxNameDraft] = useState("");
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [dragOverBox, setDragOverBox] = useState<number | null>(null);
  const hoverTimer = useRef<number | null>(null);

  useEffect(() => {
    const loaded = loadBoxState();
    const reconciled = reconcilePlacements(entries, loaded);
    setBoxState(reconciled);
    setHydrated(true);
    // Intentionally run once on mount; entries changes reconcile below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    setBoxState((prev) => {
      const next = reconcilePlacements(entries, prev);
      saveBoxState(next);
      return next;
    });
  }, [entries, hydrated]);

  const persistBoxes = (updater: (prev: PCBoxState) => PCBoxState) => {
    setBoxState((prev) => {
      const next = updater(prev);
      saveBoxState(next);
      return next;
    });
  };

  const placedList = useMemo<PlacedEntry[]>(() => {
    const out: PlacedEntry[] = [];
    for (const entry of entries) {
      const species = getSpeciesByDexId(entry.dexId);
      if (!species) continue;
      const pos = boxState.placements[entry.id];
      if (!pos) continue;
      const flags = flagsForEntry(entry);
      const cp = computeCP(statsFor(entry.dexId, entry.formId), entry.ivs, getCpmForLevel(entry.level));
      const formName = entry.formId ? getForm(entry.formId)?.name : undefined;
      out.push({ entry, species, box: pos.box, slot: pos.slot, flags, cp, ivPct: ivPercent(entry.ivs), formName });
    }
    return out;
  }, [entries, boxState.placements]);

  const boxes = boxState.boxes.length > 0 ? boxState.boxes : DEFAULT_BOXES;
  const currentPos = Math.max(0, boxes.findIndex((b) => b.index === boxIdx));
  const currentBox = boxes[currentPos];
  const darkWallpaper = WALLPAPERS.find((w) => w.id === currentBox.wallpaper)?.dark ?? false;

  const boxCounts = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of placedList) {
      map.set(item.box, (map.get(item.box) ?? 0) + 1);
    }
    return map;
  }, [placedList]);

  const inCurrentBox = useMemo(
    () => placedList.filter((p) => p.box === currentBox.index),
    [placedList, currentBox.index]
  );

  const bySlot = useMemo(() => {
    const map = new Map<number, PlacedEntry>();
    for (const item of inCurrentBox) map.set(item.slot, item);
    return map;
  }, [inCurrentBox]);

  const selectedPlaced = useMemo(
    () => placedList.find((p) => p.entry.id === selectedId) ?? null,
    [placedList, selectedId]
  );

  const filtering = isFiltering(filters);
  const filteredResults = useMemo(() => {
    const q = filters.q.trim().toLowerCase().replace(/^#0*/, "");
    return placedList.filter((item) => {
      if (filters.type !== "all" && !item.species.types.includes(filters.type as PokemonType)) return false;
      if (filters.box !== "all" && String(item.box) !== filters.box) return false;
      if (filters.shinyOnly && !item.flags.includes("shiny")) return false;
      if (filters.flag !== "all" && !item.flags.includes(filters.flag as FlagId)) return false;
      if (!q) return true;
      const haystack = [
        item.species.name,
        item.entry.nickname ?? "",
        String(item.entry.dexId),
        item.formName ?? "",
        item.entry.caughtLocation ?? "",
        item.species.types.join(" "),
        item.flags.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [placedList, filters]);

  const highlightIds = useMemo(
    () => (filtering ? new Set(filteredResults.map((r) => r.entry.id)) : null),
    [filtering, filteredResults]
  );

  const blip = () => {
    if (!sfx) return;
    try {
      const ctx = new AudioContext();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "square";
      o.frequency.value = 880;
      g.gain.value = 0.035;
      o.connect(g).connect(ctx.destination);
      o.start();
      o.frequency.setValueAtTime(1320, ctx.currentTime + 0.045);
      o.stop(ctx.currentTime + 0.09);
    } catch {
      /* audio unsupported */
    }
  };

  const selectItem = (item: PlacedEntry) => {
    blip();
    setSelectedId(item.entry.id);
    setPreviewDexId(null);
  };

  const moveToSlot = (id: string, targetBox: number, targetSlot: number) => {
    blip();
    persistBoxes((prev) => {
      const from = prev.placements[id];
      if (!from) return prev;
      if (from.box === targetBox && from.slot === targetSlot) return prev;
      const nextPlacements = { ...prev.placements };
      const occupant = Object.entries(nextPlacements).find(
        ([, pos]) => pos.box === targetBox && pos.slot === targetSlot
      );
      if (occupant) {
        nextPlacements[occupant[0]] = { box: from.box, slot: from.slot };
      }
      nextPlacements[id] = { box: targetBox, slot: targetSlot };
      return { ...prev, placements: nextPlacements };
    });
  };

  const moveToBox = (id: string, targetBox: number) => {
    blip();
    persistBoxes((prev) => {
      const from = prev.placements[id];
      if (!from || from.box === targetBox) return prev;
      const used = new Set(
        Object.values(prev.placements)
          .filter((p) => p.box === targetBox)
          .map((p) => p.slot)
      );
      let openSlot = -1;
      for (let i = 0; i < BOX_SIZE; i++) {
        if (!used.has(i)) {
          openSlot = i;
          break;
        }
      }
      if (openSlot === -1) {
        toast.error("That box is full (30/30).");
        return prev;
      }
      return {
        ...prev,
        placements: {
          ...prev.placements,
          [id]: { box: targetBox, slot: openSlot },
        },
      };
    });
  };

  const addBox = () => {
    persistBoxes((prev) => {
      const maxIndex = prev.boxes.reduce((m, b) => Math.max(m, b.index), -1);
      const nextIndex = maxIndex + 1;
      const wp = WALLPAPERS[nextIndex % WALLPAPERS.length].id;
      const nextBox: PCBoxMeta = { index: nextIndex, name: `BOX ${nextIndex + 1}`, wallpaper: wp };
      setBoxIdx(nextIndex);
      return { ...prev, boxes: [...prev.boxes, nextBox] };
    });
  };

  const renameBox = (index: number, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    persistBoxes((prev) => ({
      ...prev,
      boxes: prev.boxes.map((b) => (b.index === index ? { ...b, name: trimmed } : b)),
    }));
  };

  const setBoxWallpaper = (index: number, wallpaper: WallpaperId) => {
    persistBoxes((prev) => ({
      ...prev,
      boxes: prev.boxes.map((b) => (b.index === index ? { ...b, wallpaper } : b)),
    }));
    setWallpaperOpen(false);
  };

  const goBox = (dir: number) => {
    const target = boxes[(currentPos + dir + boxes.length) % boxes.length];
    setBoxIdx(target.index);
    setWallpaperOpen(false);
    setEditingBoxName(false);
  };

  const arrowDragProps = (dir: "prev" | "next") => ({
    onDragEnter: () => {
      if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
      hoverTimer.current = window.setTimeout(() => goBox(dir === "prev" ? -1 : 1), 550);
    },
    onDragLeave: () => {
      if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    },
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
  });

  const commitBoxName = () => {
    setEditingBoxName(false);
    if (boxNameDraft.trim() && boxNameDraft.trim() !== currentBox.name) {
      renameBox(currentBox.index, boxNameDraft.trim());
    } else {
      setBoxNameDraft(currentBox.name);
    }
  };

  const boxNameOf = (idx: number) => boxes.find((b) => b.index === idx)?.name ?? `BOX ${idx + 1}`;
  const totalShiny = placedList.filter((p) => p.flags.includes("shiny")).length;
  const uniqueCount = new Set(placedList.map((p) => p.entry.dexId)).size;

  return (
    <div className="space-y-4">
      {/* Workstation mini-toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">
          Bill&apos;s PC · {boxes.length} boxes · {placedList.length} stored
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSfx((s) => !s)}
            data-testid="audio-sfx-toggle"
            className="px-btn flex h-8 items-center gap-1.5 bg-white px-2.5 font-mono text-[10px] font-bold uppercase text-zinc-900 hover:bg-yellow-100"
          >
            {sfx ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
            SFX {sfx ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={onAddNew}
            className="px-btn flex h-8 items-center gap-1.5 bg-red-600 px-3 font-mono text-[10px] font-bold uppercase text-white hover:bg-red-500"
          >
            <Plus className="size-3.5" />
            Quick Add
          </button>
        </div>
      </div>

      {/* 3-Column Tactical Workstation */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)] xl:grid-cols-[248px_minmax(0,1fr)_420px]">
        {/* Col 1: Box List + Search & Filter */}
        <div className="order-2 space-y-4 lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 xl:order-1 xl:col-span-1 xl:block xl:space-y-4">
          {/* Box List */}
          <div data-testid="box-list" className="bezel bg-white">
            <div className="flex items-center justify-between border-b-[3px] border-black bg-zinc-900 px-3 py-2 text-white">
              <h3 className="font-heading text-sm font-bold uppercase tracking-tight">Boxes</h3>
              <button
                type="button"
                onClick={addBox}
                data-testid="add-box-button"
                className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-300 hover:text-yellow-300"
              >
                <Plus className="size-3" /> Add
              </button>
            </div>
            <ul className="max-h-[300px] overflow-y-auto p-2">
              {boxes.map((b) => {
                const count = boxCounts.get(b.index) ?? 0;
                const active = currentBox.index === b.index;
                const isOver = dragOverBox === b.index;
                return (
                  <li key={b.index}>
                    <button
                      type="button"
                      data-testid={`box-list-item-${b.index}`}
                      onClick={() => {
                        setBoxIdx(b.index);
                        setWallpaperOpen(false);
                        setEditingBoxName(false);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverBox(b.index);
                      }}
                      onDragLeave={() => setDragOverBox(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverBox(null);
                        const id = e.dataTransfer.getData(DRAG_MIME);
                        if (id) moveToBox(id, b.index);
                      }}
                      className={`mb-1 flex w-full items-center gap-2 border-2 px-2 py-1.5 text-left transition-colors ${
                        isOver
                          ? "border-blue-600 bg-blue-100"
                          : active
                          ? "border-black bg-yellow-200"
                          : "border-transparent hover:border-black hover:bg-zinc-50"
                      }`}
                    >
                      <span className={`size-5 shrink-0 border-2 border-black wp-${b.wallpaper}`} />
                      <span className="flex-1 truncate font-heading text-xs font-bold uppercase text-zinc-900">
                        {b.name}
                      </span>
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          count >= BOX_SIZE ? "text-red-600" : "text-zinc-500"
                        }`}
                      >
                        {count}/{BOX_SIZE}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="border-t-2 border-black bg-zinc-50 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Drop a Pokémon here to move it
            </p>
          </div>

          {/* Search & Filter */}
          <div data-testid="search-filter-bar" className="bezel bg-white">
            <div className="border-b-[3px] border-black bg-zinc-900 px-3 py-2 text-white">
              <h3 className="font-heading text-sm font-bold uppercase tracking-tight">Search PC</h3>
            </div>
            <div className="space-y-2 p-3">
              <div className="flex items-center gap-2 border-2 border-black bg-white px-2 focus-within:bg-yellow-50">
                <Search className="size-4 shrink-0 text-zinc-500" />
                <input
                  data-testid="global-search-input"
                  value={filters.q}
                  onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
                  placeholder="Name, nickname, #, location"
                  className="h-9 w-full border-0 bg-transparent text-sm text-zinc-900 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  data-testid="filter-type-select"
                  value={filters.type}
                  onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
                  className="h-9 w-full border-2 border-black bg-white px-1.5 text-xs font-semibold text-zinc-900"
                >
                  <option value="all">All types</option>
                  {ALL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  data-testid="filter-box-select"
                  value={filters.box}
                  onChange={(e) => setFilters((f) => ({ ...f, box: e.target.value }))}
                  className="h-9 w-full border-2 border-black bg-white px-1.5 text-xs font-semibold text-zinc-900"
                >
                  <option value="all">All boxes</option>
                  {boxes.map((b) => (
                    <option key={b.index} value={String(b.index)}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <select
                data-testid="filter-tag-select"
                value={filters.flag}
                onChange={(e) => setFilters((f) => ({ ...f, flag: e.target.value }))}
                className="h-9 w-full border-2 border-black bg-white px-1.5 text-xs font-semibold text-zinc-900"
              >
                <option value="all">All GO attributes</option>
                {FLAGS.map((flag) => (
                  <option key={flag.id} value={flag.id}>
                    {flag.label}
                  </option>
                ))}
              </select>
              <div className="flex items-center justify-between pt-0.5">
                <button
                  type="button"
                  data-testid="filter-shiny-toggle"
                  aria-pressed={filters.shinyOnly}
                  onClick={() => setFilters((f) => ({ ...f, shinyOnly: !f.shinyOnly }))}
                  className={`px-btn px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-900 ${
                    filters.shinyOnly ? "bg-yellow-300" : "bg-white hover:bg-yellow-50"
                  }`}
                >
                  ✦ Shiny only
                </button>
                {filtering && (
                  <button
                    type="button"
                    data-testid="search-clear-button"
                    onClick={() => setFilters(EMPTY_FILTERS)}
                    className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-red-600 hover:underline"
                  >
                    <X className="size-3" /> Clear
                  </button>
                )}
              </div>
            </div>
            {filtering && (
              <div className="border-t-2 border-black">
                <p
                  data-testid="search-results-counter"
                  className="px-3 pt-2 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500"
                >
                  {filteredResults.length} match{filteredResults.length === 1 ? "" : "es"}
                </p>
                <ul className="max-h-[240px] overflow-y-auto p-2">
                  {filteredResults.map((item) => (
                    <li key={item.entry.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setBoxIdx(item.box);
                          selectItem(item);
                        }}
                        className="flex w-full items-center gap-2 border-2 border-transparent px-1 py-1 text-left hover:border-black hover:bg-yellow-50"
                      >
                        <img
                          src={spriteUrl(item.entry.dexId, item.flags.includes("shiny"))}
                          alt=""
                          loading="lazy"
                          className="pixelated size-9 object-contain"
                        />
                        <span className="flex-1 truncate text-xs font-bold text-zinc-900">
                          {item.entry.nickname || item.species.name}
                          <span className="ml-1 font-mono text-[10px] font-normal text-zinc-500">
                            Lv{item.entry.level}
                          </span>
                        </span>
                        <span className="font-mono text-[9px] uppercase text-zinc-500">
                          {boxNameOf(item.box)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Col 2: 6x5 30-Slot PC Box Grid */}
        <div className="order-1 xl:order-2">
          <section data-testid="pc-box-container" className="bezel flex flex-col bg-white">
            {/* Box Title Bar */}
            <div className="relative flex items-center gap-2 border-b-[3px] border-black bg-zinc-100 p-2">
              <button
                type="button"
                data-testid="box-prev-button"
                onClick={() => goBox(-1)}
                aria-label="Previous box"
                className="px-btn grid size-9 shrink-0 place-items-center bg-white text-zinc-900 hover:bg-yellow-100"
                {...arrowDragProps("prev")}
              >
                <ChevronLeft className="size-5" />
              </button>

              <div className="flex flex-1 items-center justify-center gap-2">
                {editingBoxName ? (
                  <input
                    data-testid="box-rename-input"
                    autoFocus
                    value={boxNameDraft}
                    maxLength={16}
                    onChange={(e) => setBoxNameDraft(e.target.value)}
                    onBlur={commitBoxName}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitBoxName();
                      if (e.key === "Escape") {
                        setBoxNameDraft(currentBox.name);
                        setEditingBoxName(false);
                      }
                    }}
                    className="w-40 border-2 border-black bg-yellow-50 px-2 py-1 text-center font-heading text-base font-bold uppercase text-zinc-900 outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    data-testid="box-title-display"
                    onClick={() => {
                      setBoxNameDraft(currentBox.name);
                      setEditingBoxName(true);
                    }}
                    className="group flex items-center gap-1.5 border-2 border-black bg-white px-3.5 py-1 font-heading text-base font-bold uppercase tracking-tight text-zinc-900 shadow-[2px_2px_0_0_#000] hover:bg-yellow-50"
                  >
                    {currentBox.name}
                    <Pencil className="size-3 opacity-40 transition-opacity group-hover:opacity-100" />
                  </button>
                )}

                <div className="relative">
                  <button
                    type="button"
                    data-testid="box-wallpaper-picker"
                    onClick={() => setWallpaperOpen((o) => !o)}
                    className={`px-btn size-9 wp-${currentBox.wallpaper}`}
                    aria-label="Change box wallpaper"
                    title="Change wallpaper"
                  />
                  {wallpaperOpen && (
                    <div className="absolute left-1/2 top-full z-30 mt-2 w-56 -translate-x-1/2 border-2 border-black bg-white p-3 shadow-[4px_4px_0_0_#000]">
                      <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                        Wallpaper
                      </p>
                      <div className="grid grid-cols-4 gap-2">
                        {WALLPAPERS.map((w) => (
                          <button
                            key={w.id}
                            type="button"
                            title={w.label}
                            onClick={() => setBoxWallpaper(currentBox.index, w.id)}
                            className={`aspect-square border-2 border-black transition-transform hover:scale-105 wp-${w.id} ${
                              currentBox.wallpaper === w.id ? "ring-2 ring-red-600 ring-offset-1" : ""
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                data-testid="box-next-button"
                onClick={() => goBox(1)}
                aria-label="Next box"
                className="px-btn grid size-9 shrink-0 place-items-center bg-white text-zinc-900 hover:bg-yellow-100"
                {...arrowDragProps("next")}
              >
                <ChevronRight className="size-5" />
              </button>
            </div>

            {/* 6x5 30-Slot Grid */}
            <div
              role="grid"
              aria-label={currentBox.name}
              className={`grid grid-cols-6 gap-1.5 p-3 md:gap-2 md:p-4 wp-${currentBox.wallpaper}`}
            >
              {Array.from({ length: BOX_SIZE }, (_, slot) => {
                const item = bySlot.get(slot);
                const isSelected = Boolean(item && selectedId === item.entry.id);
                const dimmed = Boolean(highlightIds && item && !highlightIds.has(item.entry.id));
                const lit = Boolean(highlightIds && item && highlightIds.has(item.entry.id));
                const isDragOver = dragOverSlot === slot;
                const shiny = Boolean(item?.flags.includes("shiny"));
                const hundo = Boolean(item?.flags.includes("hundo"));
                const shadow = Boolean(item?.flags.includes("shadow"));
                const lucky = Boolean(item?.flags.includes("lucky"));

                return (
                  <div
                    key={slot}
                    role="gridcell"
                    tabIndex={0}
                    data-testid={`pc-box-slot-${slot}`}
                    aria-label={
                      item
                        ? `${item.entry.nickname || item.species.name}, level ${item.entry.level}`
                        : `Empty slot ${slot + 1}`
                    }
                    draggable={Boolean(item)}
                    onDragStart={(e) => {
                      if (!item) return;
                      e.dataTransfer.setData(DRAG_MIME, item.entry.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverSlot(slot);
                    }}
                    onDragLeave={() => setDragOverSlot((s) => (s === slot ? null : s))}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverSlot(null);
                      const id = e.dataTransfer.getData(DRAG_MIME);
                      if (id) moveToSlot(id, currentBox.index, slot);
                    }}
                    onClick={() => (item ? selectItem(item) : onAddNew())}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (item) selectItem(item);
                        else onAddNew();
                      }
                    }}
                    className={`group relative flex aspect-square cursor-pointer items-center justify-center border-2 border-zinc-900 transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      item
                        ? "cursor-grab bg-white/90 shadow-[1px_1px_0_0_rgba(0,0,0,0.6)] active:cursor-grabbing"
                        : darkWallpaper
                        ? "bg-white/10"
                        : "bg-white/40"
                    } ${isSelected ? "!bg-yellow-200 ring-2 ring-red-600" : ""} ${
                      isDragOver ? "scale-105 !bg-yellow-100 ring-2 ring-blue-600" : ""
                    } ${dimmed ? "opacity-25" : ""} ${lit ? "ring-2 ring-yellow-400" : ""}`}
                  >
                    {item ? (
                      <>
                        <img
                          src={spriteUrl(item.entry.dexId, shiny)}
                          alt={item.species.name}
                          draggable={false}
                          loading="lazy"
                          className={`pixelated h-full w-full object-contain ${isSelected ? "animate-bob" : ""}`}
                        />
                        <span className="absolute bottom-0 left-0.5 font-mono text-[9px] font-bold leading-none text-zinc-900 md:text-[10px]">
                          {item.entry.level}
                        </span>
                        {hundo && (
                          <span
                            className="absolute bottom-0 right-0 bg-red-600 px-0.5 font-mono text-[8px] font-bold leading-tight text-white"
                            data-testid={`slot-hundo-${slot}`}
                          >
                            100
                          </span>
                        )}
                        {shadow && (
                          <span className="pointer-events-none absolute inset-0 bg-violet-700/15" aria-hidden="true" />
                        )}
                        {lucky && (
                          <span className="pointer-events-none absolute inset-0 bg-amber-300/25" aria-hidden="true" />
                        )}
                        {item.entry.formId && (
                          <span
                            className="absolute left-1/2 top-0.5 size-1.5 -translate-x-1/2 rounded-full bg-sky-600"
                            title={item.formName || "Special form"}
                            aria-hidden="true"
                          />
                        )}
                        {shiny && (
                          <Sparkles className="animate-sparkle absolute left-0.5 top-0.5 size-3 text-amber-500" />
                        )}
                      </>
                    ) : (
                      <Plus
                        className={`size-4 opacity-0 transition-opacity group-hover:opacity-70 ${
                          darkWallpaper ? "text-indigo-100" : "text-zinc-700"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <p className="border-t-2 border-black bg-zinc-100 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Click to inspect · Drag to swap or move · Hover arrows while dragging to switch boxes
            </p>
          </section>

          <div
            className="mt-2.5 flex flex-wrap gap-3 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-600"
            data-testid="box-summary"
          >
            <span>
              {inCurrentBox.length}/{BOX_SIZE} in {currentBox.name}
            </span>
            <span>·</span>
            <span>{totalShiny} shiny total</span>
            <span>·</span>
            <span>{uniqueCount} unique species</span>
          </div>
        </div>

        {/* Col 3: Green CRT Pokémon Detail Inspector */}
        <div className="order-3">
          <DetailInspector
            placed={previewDexId ? null : selectedPlaced}
            previewDexId={previewDexId}
            boxes={boxes}
            sfx={sfx}
            onPreviewSpecies={(id) => {
              if (selectedPlaced && selectedPlaced.entry.dexId === id) setPreviewDexId(null);
              else setPreviewDexId(id);
            }}
            onMoveToBox={moveToBox}
            onUpdateEntry={onUpdateEntry}
            onRemoveEntry={(id) => {
              onRemoveEntry(id);
              setSelectedId(null);
            }}
          />
          {previewDexId && selectedPlaced && (
            <button
              type="button"
              onClick={() => setPreviewDexId(null)}
              className="px-btn mt-2 w-full bg-white py-2 font-mono text-xs font-bold uppercase text-zinc-900 hover:bg-yellow-50"
            >
              ← Back to {selectedPlaced.entry.nickname || selectedPlaced.species.name}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailInspector({
  placed,
  previewDexId,
  boxes,
  sfx,
  onPreviewSpecies,
  onMoveToBox,
  onUpdateEntry,
  onRemoveEntry,
}: {
  placed: PlacedEntry | null;
  previewDexId: number | null;
  boxes: PCBoxMeta[];
  sfx: boolean;
  onPreviewSpecies: (dexId: number) => void;
  onMoveToBox: (id: string, box: number) => void;
  onUpdateEntry: (id: string, patch: Partial<CollectionEntry>) => void;
  onRemoveEntry: (id: string) => void;
}) {
  const activeDexId = placed?.entry.dexId ?? previewDexId;
  const species = activeDexId ? getSpeciesByDexId(activeDexId) : undefined;
  const [tab, setTab] = useState<"dex" | "stats" | "moves" | "evo" | "edit">("dex");
  const [view, setView] = useState<"art" | "home" | "sprite">("art");
  const [shiny, setShiny] = useState(false);
  const [playingCry, setPlayingCry] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [nickname, setNickname] = useState("");
  const [level, setLevel] = useState(20);
  const [caughtLocation, setCaughtLocation] = useState("");

  useEffect(() => {
    setShiny(placed ? placed.flags.includes("shiny") : false);
    if (placed) {
      setNickname(placed.entry.nickname ?? "");
      setLevel(placed.entry.level);
      setCaughtLocation(placed.entry.caughtLocation ?? "");
    } else if (tab === "edit") {
      setTab("dex");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed?.entry.id, previewDexId]);

  if (!activeDexId || !species) {
    return (
      <aside
        data-testid="pokemon-detail-panel"
        className="bezel flex min-h-[420px] flex-col items-center justify-center gap-3 bg-white p-8 text-center"
      >
        <div className="grid size-20 place-items-center rounded-full border-[3px] border-black bg-[linear-gradient(#dc2626_0_46%,#000_46%_54%,#fff_54%)]">
          <span className="size-6 rounded-full border-[3px] border-black bg-white" />
        </div>
        <h3 className="font-heading text-lg font-bold uppercase text-zinc-900">
          No Pokémon selected
        </h3>
        <p className="max-w-[260px] text-sm text-zinc-600">
          Click any Pokémon in the box to open its Game Boy CRT dossier, IV bars, moves, and evolution chain.
        </p>
      </aside>
    );
  }

  const form = placed?.entry.formId ? getForm(placed.entry.formId) : undefined;
  const activeTypes = form?.types?.length ? form.types : species.types;
  const effectiveStats = placed ? statsFor(species.dexId, placed.entry.formId) : species.stats;
  const profile = defensiveProfile(activeTypes);
  const moves = suggestedMovesForSpecies(species);
  const family = getFamily(species.dexId);
  const currentPlacement = placed ? boxes.find((b) => b.index === placed.box) : undefined;

  const imgSrc =
    view === "art"
      ? artworkUrl(species.dexId)
      : view === "home"
      ? homeUrl(species.dexId, shiny)
      : spriteUrl(species.dexId, shiny);

  const playCry = () => {
    audioRef.current?.pause();
    const audio = new Audio(cryUrl(species.dexId));
    audio.volume = sfx ? 0.5 : 0.25;
    audioRef.current = audio;
    setPlayingCry(true);
    audio.onended = () => setPlayingCry(false);
    audio.onerror = () => {
      setPlayingCry(false);
      toast.error("Couldn't play the cry");
    };
    void audio.play().catch(() => {
      setPlayingCry(false);
      toast.error("Couldn't play the cry");
    });
  };

  const title = placed?.entry.nickname || form?.name || species.name;

  return (
    <aside data-testid="pokemon-detail-panel" className="bezel flex flex-col bg-white">
      {/* Pokédex Red Header */}
      <div className="flex items-center justify-between gap-2 border-b-[3px] border-black bg-red-600 px-4 py-2.5 text-white">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-bold text-red-100">
            {dexNo(species.dexId)}
            {placed?.entry.nickname ? ` · ${species.name}` : ""}
          </p>
          <h3
            className="truncate font-heading text-2xl font-bold uppercase leading-tight tracking-tight"
            data-testid="pokemon-detail-name"
          >
            {title}
          </h3>
        </div>
        {placed ? (
          <span
            className="shrink-0 border-2 border-white px-2 py-0.5 font-mono text-sm font-bold"
            data-testid="pokemon-detail-level"
          >
            Lv.{placed.entry.level}
          </span>
        ) : (
          <Link
            href={`/pokemon/${species.dexId}`}
            className="px-btn flex shrink-0 items-center gap-1 bg-white px-2 py-1 font-mono text-[10px] font-bold uppercase text-black"
          >
            <ExternalLink className="size-3" /> Dex
          </Link>
        )}
      </div>

      <div className="space-y-4 p-4">
        {/* Green CRT Sprite Screen */}
        <div className="scanlines relative border-[3px] border-black bg-[#8ba888]">
          <div className="relative z-10 grid h-48 place-items-center">
            <img
              key={`${imgSrc}-${shiny}`}
              src={imgSrc}
              alt={species.name}
              data-testid="pokemon-detail-sprite"
              className={`max-h-44 object-contain drop-shadow-[3px_3px_0_rgba(15,40,30,0.35)] ${
                view === "sprite" ? "pixelated h-36 w-36" : "h-44 w-44"
              }`}
            />
            {shiny && (
              <Sparkles className="animate-sparkle absolute right-3 top-3 size-6 text-yellow-200" />
            )}
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-1.5 border-t-[3px] border-black bg-zinc-900 p-2">
            <div className="flex" data-testid="sprite-view-toggle">
              {(["art", "home", "sprite"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className={`border-2 border-black px-2 py-1 font-mono text-[10px] font-bold uppercase ${
                    view === v
                      ? "bg-yellow-300 text-black"
                      : "bg-zinc-700 text-zinc-200 hover:bg-zinc-600"
                  }`}
                >
                  {v === "art" ? "Art" : v === "home" ? "Home" : "Pixel"}
                </button>
              ))}
            </div>
            <button
              type="button"
              data-testid="shiny-toggle-button"
              aria-pressed={shiny}
              onClick={() => setShiny((s) => !s)}
              className={`px-btn px-2 py-1 font-mono text-[10px] font-bold uppercase text-black ${
                shiny ? "bg-yellow-300" : "bg-white"
              }`}
            >
              ✦ Shiny
            </button>
            <button
              type="button"
              data-testid="cry-audio-button"
              onClick={playCry}
              className="px-btn ml-auto flex items-center gap-1.5 bg-red-600 px-2 py-1 font-mono text-[10px] font-bold uppercase text-white"
            >
              {playingCry ? (
                <span className="flex h-3 items-end gap-0.5">
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className="animate-wave h-3 w-0.5 bg-white"
                      style={{ animationDelay: `${i * 0.1}s` }}
                    />
                  ))}
                </span>
              ) : (
                <Play className="size-3" />
              )}
              Cry
            </button>
          </div>
        </div>

        {/* Types & Metadata */}
        <div className="flex flex-wrap items-center gap-2">
          {activeTypes.map((t) => (
            <TypeBadge key={t} type={t} />
          ))}
          <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
            Gen {species.generation}
          </span>
          {(species.legendary || species.mythical) && (
            <span className="border-2 border-black bg-yellow-300 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-zinc-900">
              {species.mythical ? "Mythical" : "Legendary"}
            </span>
          )}
          <Link
            href={`/pokemon/${species.dexId}`}
            className="ml-auto font-mono text-[10px] font-bold uppercase text-blue-700 underline underline-offset-2"
          >
            Full page ↗
          </Link>
        </div>

        {/* Evoline GO Data Card */}
        {placed && (
          <div className="border-[3px] border-black bg-zinc-50" data-testid="go-details-card">
            <div className="flex items-center justify-between border-b-2 border-black bg-zinc-900 px-3 py-1.5 text-white">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest">
                Evoline GO · CP {placed.cp.toLocaleString()}
              </span>
              <span className="font-mono text-xs font-bold" data-testid="go-iv-percent">
                {placed.ivPct.toFixed(0)}% IV
              </span>
            </div>
            <div className="space-y-2 p-3">
              {(placed.flags.length > 0 || placed.formName) && (
                <div className="flex flex-wrap gap-1">
                  {placed.flags.map((flag) => (
                    <FlagBadge key={flag} id={flag} />
                  ))}
                  {placed.formName && (
                    <span className="border-2 border-black bg-sky-200 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-sky-900">
                      {placed.formName}
                    </span>
                  )}
                </div>
              )}
              <div className="space-y-1">
                {(["attack", "defense", "stamina"] as const).map((k) => {
                  const val = placed.entry.ivs[k];
                  return (
                    <div key={k} className="flex items-center gap-2">
                      <span className="w-8 font-mono text-[10px] font-bold uppercase text-zinc-700">
                        {k === "attack" ? "Atk" : k === "defense" ? "Def" : "HP"}
                      </span>
                      <div className="flex flex-1 gap-0.5">
                        {Array.from({ length: 15 }, (_, i) => (
                          <span
                            key={i}
                            className={`h-3 flex-1 border border-black ${
                              i < val ? (val === 15 ? "bg-red-600" : "bg-amber-400") : "bg-white"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="w-5 text-right font-mono text-xs font-bold text-zinc-900">
                        {val}
                      </span>
                    </div>
                  );
                })}
              </div>
              <dl className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div>
                  <dt className="font-mono text-[9px] uppercase text-zinc-500">Caught</dt>
                  <dd className="text-xs font-bold text-zinc-900">
                    {placed.entry.caughtDate || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase text-zinc-500">Height</dt>
                  <dd className="text-xs font-bold text-zinc-900">
                    {placed.entry.heightM != null ? `${placed.entry.heightM.toFixed(2)} m` : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase text-zinc-500">Weight</dt>
                  <dd className="text-xs font-bold text-zinc-900">
                    {placed.entry.weightKg != null ? `${placed.entry.weightKg.toFixed(2)} kg` : "—"}
                  </dd>
                </div>
              </dl>
              {placed.entry.caughtLocation && (
                <p className="border-t border-dashed border-zinc-300 pt-1.5 font-mono text-[10px] text-zinc-600">
                  Location: {placed.entry.caughtLocation}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Inspector Tabs */}
        <div>
          <div className="grid grid-cols-5 border-2 border-black bg-zinc-100">
            {(
              [
                ["dex", "Dex"],
                ["stats", "Stats"],
                ["moves", "Moves"],
                ["evo", "Evo"],
                ["edit", "Edit"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                disabled={id === "edit" && !placed}
                onClick={() => setTab(id)}
                className={`border-r-2 border-black py-1.5 font-mono text-[10px] font-bold uppercase last:border-r-0 disabled:opacity-40 ${
                  tab === id ? "bg-zinc-900 text-white" : "text-zinc-900 hover:bg-yellow-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pt-3">
            {tab === "dex" && (
              <div className="space-y-3 text-sm">
                <div className="grid grid-cols-3 gap-2">
                  <div className="statcell">
                    <span className="k">GO ATK</span>
                    <span className="v text-base">{effectiveStats.attack}</span>
                  </div>
                  <div className="statcell">
                    <span className="k">GO DEF</span>
                    <span className="v text-base">{effectiveStats.defense}</span>
                  </div>
                  <div className="statcell">
                    <span className="k">GO STA</span>
                    <span className="v text-base">{effectiveStats.stamina}</span>
                  </div>
                </div>
                {currentPlacement && (
                  <p className="font-mono text-[11px] uppercase text-zinc-600">
                    Stored in <strong>{currentPlacement.name}</strong> · Slot {placed!.slot + 1}
                  </p>
                )}
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                    Evolution flags
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {species.shadow && <span className="tag">Shadow avail.</span>}
                    {species.mega && <span className="tag">Mega avail.</span>}
                    {species.gigantamax && <span className="tag">G-Max avail.</span>}
                    {species.dynamax && <span className="tag">Dynamax avail.</span>}
                    {!species.shadow && !species.mega && !species.gigantamax && !species.dynamax && (
                      <span className="font-mono text-[10px] text-zinc-500">Standard species</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === "stats" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  {(
                    [
                      ["ATK", effectiveStats.attack, "#ef4444"],
                      ["DEF", effectiveStats.defense, "#f59e0b"],
                      ["STA", effectiveStats.stamina, "#22c55e"],
                    ] as const
                  ).map(([lbl, val, color]) => (
                    <div key={lbl} className="flex items-center gap-2">
                      <span className="w-9 font-mono text-[11px] font-bold text-zinc-700">{lbl}</span>
                      <span className="w-9 text-right font-mono text-sm font-bold text-zinc-900">
                        {val}
                      </span>
                      <div className="h-3.5 flex-1 border-2 border-black bg-zinc-100">
                        <div
                          className="h-full"
                          style={{
                            width: `${Math.min(100, (val / 350) * 100)}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                    Type defenses (Pokémon GO)
                  </p>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="w-14 font-mono text-[10px] font-bold uppercase text-red-700">
                      Weak
                    </span>
                    {profile.weaknesses.map((w) => (
                      <span key={w.type} className="flex items-center gap-0.5">
                        <TypeBadge type={w.type} className="!px-1.5 !text-[9px]" />
                        <span className="font-mono text-[9px] font-bold text-zinc-700">
                          ×{w.mult.toFixed(1)}
                        </span>
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="w-14 font-mono text-[10px] font-bold uppercase text-green-700">
                      Resist
                    </span>
                    {profile.resistances.map((r) => (
                      <span key={r.type} className="flex items-center gap-0.5">
                        <TypeBadge type={r.type} className="!px-1.5 !text-[9px]" />
                        <span className="font-mono text-[9px] font-bold text-zinc-700">
                          ×{r.mult.toFixed(2)}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "moves" && (
              <div className="max-h-[260px] space-y-3 overflow-y-auto pr-1">
                <div>
                  <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                    Fast moves ({moves.fast.length})
                  </p>
                  <div className="space-y-1">
                    {moves.fast.slice(0, 12).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs"
                      >
                        <span className="font-bold text-zinc-900">{m.name}</span>
                        <span className="flex items-center gap-2">
                          <TypeBadge type={m.type} className="!px-1 !text-[8px]" />
                          <span className="font-mono text-[10px] text-zinc-600">{m.power} pow</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                    Charged moves ({moves.charged.length})
                  </p>
                  <div className="space-y-1">
                    {moves.charged.slice(0, 16).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs"
                      >
                        <span className="font-bold text-zinc-900">{m.name}</span>
                        <span className="flex items-center gap-2">
                          <TypeBadge type={m.type} className="!px-1 !text-[8px]" />
                          <span className="font-mono text-[10px] text-zinc-600">{m.power} pow</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "evo" && (
              <div>
                {family.length <= 1 ? (
                  <p className="py-4 text-center font-mono text-xs uppercase text-zinc-500">
                    This Pokémon does not evolve.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {family.map((member, i) => (
                      <div key={member.dexId} className="flex items-center gap-2">
                        {i > 0 && <ArrowRight className="size-4 text-zinc-900" />}
                        <button
                          type="button"
                          onClick={() => onPreviewSpecies(member.dexId)}
                          className={`flex w-[96px] flex-col items-center border-2 border-black p-1.5 shadow-[2px_2px_0_0_#000] transition-transform hover:-translate-y-0.5 ${
                            member.dexId === species.dexId
                              ? "bg-yellow-200"
                              : "bg-white hover:bg-yellow-50"
                          }`}
                        >
                          <img
                            src={spriteUrl(member.dexId)}
                            alt=""
                            loading="lazy"
                            className="pixelated size-14 object-contain"
                          />
                          <span className="font-mono text-[9px] text-zinc-500">
                            {dexNo(member.dexId)}
                          </span>
                          <span className="w-full truncate text-center text-[11px] font-bold text-zinc-900">
                            {member.name}
                          </span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "edit" && placed && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 text-xs">
                    <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                      Nickname
                    </span>
                    <input
                      data-testid="edit-nickname-input"
                      type="text"
                      value={nickname}
                      maxLength={20}
                      placeholder={species.name}
                      onChange={(e) => setNickname(e.target.value)}
                      className="h-9 w-full border-2 border-black bg-white px-2 text-sm text-zinc-900"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                      Level
                    </span>
                    <input
                      data-testid="edit-level-input"
                      type="number"
                      min={1}
                      max={50}
                      step={0.5}
                      value={level}
                      onChange={(e) =>
                        setLevel(Math.min(50, Math.max(1, Number(e.target.value) || 1)))
                      }
                      className="h-9 w-full border-2 border-black bg-white px-2 text-sm text-zinc-900"
                    />
                  </label>
                  <label className="col-span-2 space-y-1 text-xs">
                    <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                      Location
                    </span>
                    <input
                      type="text"
                      value={caughtLocation}
                      onChange={(e) => setCaughtLocation(e.target.value)}
                      className="h-9 w-full border-2 border-black bg-white px-2 text-sm text-zinc-900"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateEntry(placed.entry.id, {
                      nickname: nickname.trim() || undefined,
                      level,
                      caughtLocation: caughtLocation.trim() || undefined,
                    });
                    toast.success("Saved to Evoline");
                  }}
                  className="px-btn h-9 w-full bg-blue-600 font-mono text-xs font-bold uppercase text-white hover:bg-blue-500"
                >
                  Save changes
                </button>
                <div className="grid grid-cols-2 gap-2 border-t-2 border-dashed border-zinc-300 pt-3">
                  <select
                    data-testid="move-to-box-select"
                    value={String(placed.box)}
                    onChange={(e) => onMoveToBox(placed.entry.id, Number(e.target.value))}
                    className="h-9 border-2 border-black bg-white px-2 text-xs font-bold text-zinc-900"
                  >
                    {boxes.map((b) => (
                      <option key={b.index} value={String(b.index)}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    data-testid="release-pokemon-button"
                    onClick={() => {
                      const label = placed.entry.nickname || species.name;
                      if (window.confirm(`Remove ${label} from your Evoline collection?`)) {
                        onRemoveEntry(placed.entry.id);
                        toast(`${label} removed.`);
                      }
                    }}
                    className="px-btn flex h-9 items-center justify-center gap-1.5 bg-white font-mono text-xs font-bold uppercase text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
