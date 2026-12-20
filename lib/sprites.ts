/**
 * Sprite URLs. Sprites come from the open PokéAPI sprite repository (by National
 * Dex number). Sprites/artwork are copyrighted — keep the fan-project disclaimer.
 * For Pokémon without a sprite, use the local fallback so nothing ever breaks.
 */
const BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

export function spriteUrl(dexId: number, shiny = false): string {
  return `${BASE}${shiny ? "/shiny" : ""}/${dexId}.png`;
}

export function artworkUrl(dexId: number): string {
  return `${BASE}/other/official-artwork/${dexId}.png`;
}

/** Home/GO-style rendered sprite (falls back gracefully in the UI). */
export function homeUrl(dexId: number, shiny = false): string {
  return `${BASE}/other/home/${shiny ? "shiny/" : ""}${dexId}.png`;
}
