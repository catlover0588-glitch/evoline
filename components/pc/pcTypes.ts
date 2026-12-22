export type WallpaperId =
  | "forest"
  | "city"
  | "desert"
  | "volcano"
  | "space"
  | "sea"
  | "cave"
  | "savanna";

export interface PCBoxMeta {
  index: number;
  name: string;
  wallpaper: WallpaperId;
}

export interface PCBoxState {
  boxes: PCBoxMeta[];
  /** Maps CollectionEntry.id -> { box, slot } */
  placements: Record<string, { box: number; slot: number }>;
}

export const BOX_SIZE = 30;
export const DRAG_MIME = "application/x-evoline-mon-id";

export const WALLPAPERS: { id: WallpaperId; label: string; dark?: boolean }[] = [
  { id: "forest", label: "Forest" },
  { id: "city", label: "City" },
  { id: "desert", label: "Desert" },
  { id: "volcano", label: "Volcano" },
  { id: "space", label: "Space", dark: true },
  { id: "sea", label: "Deep Sea" },
  { id: "cave", label: "Crystal Cave" },
  { id: "savanna", label: "Savanna" },
];

export const DEFAULT_BOXES: PCBoxMeta[] = [
  { index: 0, name: "BOX 1", wallpaper: "forest" },
  { index: 1, name: "BOX 2", wallpaper: "city" },
  { index: 2, name: "BOX 3", wallpaper: "desert" },
  { index: 3, name: "BOX 4", wallpaper: "volcano" },
  { index: 4, name: "BOX 5", wallpaper: "space" },
  { index: 5, name: "BOX 6", wallpaper: "sea" },
  { index: 6, name: "BOX 7", wallpaper: "cave" },
  { index: 7, name: "BOX 8", wallpaper: "savanna" },
];
