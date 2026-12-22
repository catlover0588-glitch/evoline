"use client";

import Link from "next/link";
import { Plus } from "@/components/pc/icons";
import { useCollection } from "@/lib/useCollection";
import SiteNavigation from "@/components/SiteNavigation";

export default function ConsoleHeader() {
  const { list, ready } = useCollection();
  const stored = list.length;
  const capacity = Math.max(240, Math.ceil(stored / 30) * 30);
  const pct = capacity > 0 ? Math.min(100, Math.round((stored / capacity) * 100)) : 0;

  return (
    <div className="console-header-wrap">
      <header className="site-header" data-testid="console-header">
        <div className="header-inner">
          <Link href="/" className="brand-group">
            <span className="power-led" data-testid="power-led" aria-hidden="true" />
            <span>
              <span className="brand">
                Evoline<span>.</span>
              </span>
              <span className="brand-sub">Pokémon Storage System</span>
            </span>
          </Link>

          <SiteNavigation variant="desktop" />

          <div className="header-meta">
            <div className="capacity-meter" data-testid="capacity-meter">
              <span className="capacity-label">Storage</span>
              <div className="capacity-track">
                <div
                  className="capacity-fill"
                  style={{ width: `${ready ? Math.max(pct, stored > 0 ? 3 : 0) : 0}%` }}
                />
              </div>
              <span className="capacity-count" data-testid="capacity-count">
                {ready ? `${stored}/${capacity}` : "—"}
              </span>
            </div>
            <Link href="/collection#quick-add" className="header-cta" data-testid="deposit-modal-trigger">
              <Plus className="size-3.5" aria-hidden="true" />
              Add
            </Link>
          </div>
        </div>
      </header>
    </div>
  );
}
