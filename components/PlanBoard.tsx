"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loadCollection } from "@/lib/collection";
import { getSpeciesByDexId } from "@/lib/data";
import { eggPools } from "@/lib/eggs";
import { buildPlan, familyRoot, type Incubating, type PlanAction } from "@/lib/plan";
import { dayNight, formatDuration } from "@/lib/sun";
import { useStored } from "@/lib/useStored";
import Sprite from "./Sprite";

const CATEGORY_LABEL: Record<string, string> = {
  evolution: "Evolve",
  buddy: "Buddy",
  item: "Item",
  trade: "Trade",
  window: "Timing",
  egg: "Egg",
  candy: "Candy",
};

function urgency(priority: number): { label: string; cls: string } {
  if (priority >= 85) return { label: "Do now", cls: "urgent" };
  if (priority >= 60) return { label: "Soon", cls: "soon" };
  return { label: "Later", cls: "later" };
}

export default function PlanBoard() {
  const [entries, setEntries] = useState<ReturnType<typeof loadCollection>>([]);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [pos, setPos] = useState<{ lat: number; lon: number } | null>(null);
  const [geoError, setGeoError] = useState("");

  const candy = useStored<Record<string, number>>("evoline_candy_v1", {});
  const incubator = useStored<Incubating[]>("evoline_incubator_v1", []);

  useEffect(() => {
    setEntries(loadCollection());
    setReady(true);
    const t = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(t);
  }, []);

  function askLocation() {
    if (!navigator.geolocation) {
      setGeoError("Location is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => setGeoError("Could not read your location — using an approximate 06:00–18:00 day.")
    );
  }

  const dn = dayNight(now, pos?.lat, pos?.lon);

  const plan = useMemo(
    () => buildPlan({ entries, candy: candy.value, incubator: incubator.value, now }),
    [entries, candy.value, incubator.value, now]
  );

  const families = useMemo(() => {
    const roots = [...new Set(entries.map((e) => familyRoot(e.dexId)))].sort((a, b) => a - b);
    return roots.map((r) => ({ root: r, name: getSpeciesByDexId(r)?.name ?? `#${r}` }));
  }, [entries]);

  function setCandy(root: number, value: number) {
    candy.set((prev) => ({ ...prev, [root]: Math.max(0, value) }));
  }

  const pools = eggPools();

  return (
    <>
      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0 }}>
              {dn.isDay ? "☀ Daytime" : "☾ Nighttime"}{" "}
              <span className="muted">
                {dn.approximate ? "approximate 06:00–18:00" : "from your local sunrise/sunset"}
              </span>
            </h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              {dn.sunrise && dn.sunset
                ? `Sunrise ${dn.sunrise.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}, sunset ${dn.sunset.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}. `
                : ""}
              Flips in {formatDuration(dn.msToFlip)}.
            </p>
            {geoError && <p className="muted" style={{ margin: "4px 0 0" }}>{geoError}</p>}
          </div>
          <button className="btn btn-ghost" onClick={askLocation}>Use my location</button>
        </div>
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Next best actions</h2>
        {!ready ? null : plan.length === 0 ? (
          <p className="muted">
            Nothing queued yet — add Pokémon on the <Link href="/collection" style={{ color: "#dc2626", fontWeight: 700, textDecoration: "underline" }}>Collection</Link> page and set your candy below.
          </p>
        ) : (
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
            {plan.slice(0, 24).map((a) => {
              const u = urgency(a.priority);
              return (
                <div className="actioncard" key={a.id} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div className="actionhead" style={{ marginBottom: 6 }}>
                      <span className={`pill urg-${u.cls}`}>{u.label}</span>
                      <span className="pill">{CATEGORY_LABEL[a.category] ?? a.category}</span>
                      <strong style={{ display: "block", marginTop: 4 }}>{a.title}</strong>
                    </div>
                    <div className="muted" style={{ fontSize: 13 }}>{a.detail}</div>
                  </div>
                  <div>
                    {a.progress && (
                      <div className="medalbar" style={{ width: "100%", marginTop: 8 }}>
                        <span
                          className="medalfill"
                          style={{ width: `${Math.min(100, (a.progress.current / a.progress.target) * 100)}%` }}
                        />
                      </div>
                    )}
                    {a.href && (
                      <div style={{ marginTop: 8 }}>
                        <Link href={a.href} style={{ color: "#dc2626", fontWeight: 700, textDecoration: "underline" }}>Open →</Link>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Candy for your families</h2>
        <p className="muted">Candy is shared across an evolution family. Enter what you have to unlock progress.</p>
        {families.length === 0 ? (
          <p className="muted">No families in your collection yet.</p>
        ) : (
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10, marginTop: 12 }}>
            {families.map((f) => (
              <div key={f.root} className="card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Sprite dexId={f.root} size={32} />
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{f.name}</span>
                </div>
                <input
                  type="number"
                  min={0}
                  value={candy.value[f.root] ?? 0}
                  onChange={(e) => setCandy(f.root, Number(e.target.value))}
                  style={{ width: 64, padding: "4px 8px", borderRadius: 0, background: "#ffffff", border: "2px solid #000", color: "#09090b", textAlign: "right" }}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Incubator</h2>
          <button
            className="btn"
            onClick={() =>
              incubator.set((prev) => [
                ...prev,
                { id: `${Date.now()}`, km: pools[0]?.km ?? 2, walked: 0 },
              ])
            }
          >
            Add egg
          </button>
        </div>
        {incubator.value.length === 0 ? (
          <p className="muted">Track an egg to get a hatch countdown in your plan.</p>
        ) : (
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
            {incubator.value.map((inc) => (
              <div key={inc.id} className="card" style={{ padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <select
                    value={inc.km}
                    onChange={(e) =>
                      incubator.set((prev) =>
                        prev.map((x) => (x.id === inc.id ? { ...x, km: Number(e.target.value) } : x))
                      )
                    }
                    style={{ background: "#ffffff", color: "#09090b", padding: "4px 8px", borderRadius: 0, border: "2px solid #000" }}
                  >
                    {pools.map((p) => <option key={p.km} value={p.km}>{p.label}</option>)}
                  </select>
                  <button
                    className="btn btn-ghost"
                    style={{ fontSize: 12, padding: "2px 8px" }}
                    onClick={() => incubator.set((prev) => prev.filter((x) => x.id !== inc.id))}
                  >
                    Remove
                  </button>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }} className="muted">
                  <span>Walked:</span>
                  <input
                    type="number" min={0} step={0.1} value={inc.walked}
                    onChange={(e) =>
                      incubator.set((prev) =>
                        prev.map((x) => (x.id === inc.id ? { ...x, walked: Number(e.target.value) } : x))
                      )
                    }
                    style={{ width: 70, padding: "2px 6px", borderRadius: 0, background: "#ffffff", border: "2px solid #000", color: "#09090b", textAlign: "right" }}
                  />
                </div>
                <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700, color: "#dc2626" }}>
                  Remaining: {Math.max(0, inc.km - inc.walked).toFixed(1)} km
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
