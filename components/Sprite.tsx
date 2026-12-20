"use client";

import { useState } from "react";
import { artworkUrl, homeUrl, spriteUrl } from "@/lib/sprites";

type Variant = "artwork" | "home" | "sprite";

export default function Sprite({
  dexId,
  shiny = false,
  size = 72,
  variant = "artwork",
  alt,
  className,
}: {
  dexId: number;
  shiny?: boolean;
  size?: number;
  variant?: Variant;
  alt?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const label = `#${String(dexId).padStart(3, "0")}`;

  if (failed) {
    return (
      <span
        className={`sprite-fallback ${className ?? ""}`}
        style={{ width: size, height: size, lineHeight: `${size}px` }}
        title={alt ?? label}
      >
        {label}
      </span>
    );
  }

  const src =
    variant === "artwork" ? artworkUrl(dexId)
    : variant === "home" ? homeUrl(dexId, shiny)
    : spriteUrl(dexId, shiny);

  return (
    <img
      src={src}
      alt={alt ?? label}
      width={size}
      height={size}
      className={`sprite ${className ?? ""}`}
      style={{ width: size, height: size }}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
