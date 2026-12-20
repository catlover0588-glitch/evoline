import eventsRaw from "@/data/events.json";

export interface RecurringEvent {
  id: string;
  name: string;
  weekday: number;      // 0 = Sunday … 6 = Saturday
  time: string;         // "18:00" local
  durationMin: number;
  note?: string;
}

const EVENTS = eventsRaw as unknown as RecurringEvent[];

export function recurringEvents(): RecurringEvent[] { return EVENTS; }

export interface UpcomingEvent {
  event: RecurringEvent;
  startsAt: Date;
  endsAt: Date;
  msUntil: number;
  live: boolean;
}

function occurrence(now: Date, ev: RecurringEvent, weeksAhead: number): Date {
  const d = new Date(now);
  const daysAhead = (((ev.weekday - now.getDay()) % 7) + 7) % 7 + weeksAhead * 7;
  d.setDate(d.getDate() + daysAhead);
  const [h, m] = ev.time.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

export function upcomingEvents(now = new Date(), events: RecurringEvent[] = EVENTS): UpcomingEvent[] {
  const out: UpcomingEvent[] = [];
  for (const ev of events) {
    let start = occurrence(now, ev, 0);
    if (start.getTime() < now.getTime()) start = occurrence(now, ev, 1);
    const end = new Date(start.getTime() + ev.durationMin * 60000);
    const prevStart = new Date(start);
    prevStart.setDate(prevStart.getDate() - 7);
    const prevEnd = new Date(prevStart.getTime() + ev.durationMin * 60000);
    const live = now >= prevStart && now < prevEnd;
    out.push({
      event: ev,
      startsAt: live ? prevStart : start,
      endsAt: live ? prevEnd : end,
      msUntil: live ? 0 : start.getTime() - now.getTime(),
      live,
    });
  }
  return out.sort((a, b) => a.msUntil - b.msUntil);
}

export function formatClock(d: Date): string {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatDay(d: Date, now = new Date()): string {
  const same = d.toDateString() === now.toDateString();
  if (same) return "today";
  const t = new Date(now.getTime() + 86400000);
  if (d.toDateString() === t.toDateString()) return "tomorrow";
  return d.toLocaleDateString([], { weekday: "long" });
}
