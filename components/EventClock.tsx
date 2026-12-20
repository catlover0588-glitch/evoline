"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatClock, formatDay, upcomingEvents } from "@/lib/events";
import { dayNight, formatDuration } from "@/lib/sun";

export default function EventClock() {
  const [now, setNow] = useState(() => new Date());
  const [pos, setPos] = useState<{ lat: number; lon: number } | null>(null);
  const [geoError, setGeoError] = useState("");
  const [reminders, setReminders] = useState(false);
  const notified = useRef<Set<string>>(new Set());

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(t);
  }, []);

  const dn = dayNight(now, pos?.lat, pos?.lon);
  const events = useMemo(() => upcomingEvents(now), [now]);

  useEffect(() => {
    if (!reminders) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    for (const e of events) {
      if (e.live) continue;
      if (e.msUntil <= 10 * 60000 && e.msUntil > 0 && !notified.current.has(e.event.id)) {
        notified.current.add(e.event.id);
        new Notification(`${e.event.name} starts soon`, {
          body: `Begins at ${formatClock(e.startsAt)} (in ${formatDuration(e.msUntil)}).`,
        });
      }
    }
  }, [events, reminders]);

  function askLocation() {
    if (!navigator.geolocation) {
      setGeoError("Location is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => setGeoError("Could not read your location — using an approximate day.")
    );
  }

  async function enableReminders() {
    if (typeof Notification === "undefined") {
      setGeoError("Notifications are not supported here.");
      return;
    }
    const perm = await Notification.requestPermission();
    setReminders(perm === "granted");
  }

  return (
    <>
      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0 }}>
              {dn.isDay ? "☀ Daytime" : "☾ Nighttime"}{" "}
              <span className="muted">{dn.approximate ? "approximate" : "from your sunrise/sunset"}</span>
            </h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              {dn.sunrise && dn.sunset
                ? `Sunrise ${formatClock(dn.sunrise)} · Sunset ${formatClock(dn.sunset)}. `
                : ""}
              Flips in {formatDuration(dn.msToFlip)}. Day/night evolutions (Espeon, Umbreon) follow this.
            </p>
            {geoError && <p className="muted" style={{ margin: "4px 0 0" }}>{geoError}</p>}
          </div>
          <button className="btn btn-ghost" onClick={askLocation}>Use my location</button>
        </div>
      </div>

      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Next events</h2>
          <button className="btn" onClick={enableReminders}>
            {reminders ? "Reminders on" : "Enable reminders"}
          </button>
        </div>
        <table>
          <thead>
            <tr><th>Event</th><th>When</th><th>In</th><th>Note</th></tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.event.id}>
                <td>{e.event.name}</td>
                <td>{formatDay(e.startsAt, now)} {formatClock(e.startsAt)}</td>
                <td>{e.live ? <span className="ok">live now</span> : formatDuration(e.msUntil)}</td>
                <td className="muted">{e.event.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted" style={{ marginBottom: 0 }}>
          Weekly rotation, editable in <code>data/events.json</code>. Reminders fire while this app is
          open (or installed as an app) — no account or server needed.
        </p>
      </div>
    </>
  );
}
