import type { MetadataRoute } from "next";
import { publicPath } from "@/lib/publicPath";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Evoline — the evolution-first Pokédex",
    short_name: "Evoline",
    description: "See how far every Pokémon GO evolution really is.",
    start_url: publicPath("/"),
    scope: publicPath("/"),
    display: "standalone",
    background_color: "#020617",
    theme_color: "#020617",
    icons: [
      {
        src: publicPath("/icon.svg"),
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
