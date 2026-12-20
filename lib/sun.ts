/**
 * Local sunrise / sunset so day-and-night evolution windows match the player's
 * actual location — a detail almost no tracker bothers with.
 * Standard "sunrise equation" (Meeus / NOAA), fully offline.
 */

const RAD = Math.PI / 180;
const msToJulian = (ms: number) => ms / 86400000 + 2440587.5;
const julianToMs = (j: number) => (j - 2440587.5) * 86400000;

export interface SunTimes { sunrise: Date; sunset: Date; dayLengthHours: number; }

/** Returns sunrise/sunset for a calendar day, or null in polar day/night. */
export function sunTimes(date: Date, lat: number, lon: number): SunTimes | null {
  const J = msToJulian(date.getTime());
  const n = Math.round(J - 2451545.0 + 0.0008);
  const jStar = n + lon / 360; // lon east-positive
  const M = (357.5291 + 0.98560028 * jStar) % 360;
  const C =
    1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const jTransit =
    2451545.0 + jStar + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lambda * RAD);
  const decl = Math.asin(Math.sin(lambda * RAD) * Math.sin(23.44 * RAD));
  const cosOmega =
    (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(decl)) /
    (Math.cos(lat * RAD) * Math.cos(decl));
  if (cosOmega > 1 || cosOmega < -1) return null;
  const omega = Math.acos(cosOmega) / RAD;
  const sunrise = new Date(julianToMs(jTransit - omega / 360));
  const sunset = new Date(julianToMs(jTransit + omega / 360));
  return {
    sunrise,
    sunset,
    dayLengthHours: (sunset.getTime() - sunrise.getTime()) / 3600000,
  };
}

export interface DayNight {
  isDay: boolean;
  sunrise?: Date;
  sunset?: Date;
  /** Milliseconds until the current phase flips. */
  msToFlip: number;
  /** Fallback flag when no location is available (assumes 06:00–18:00). */
  approximate: boolean;
}

const APPROX_START = 6;
const APPROX_END = 18;

/**
 * Day/night in the player's local time. With a location we use the real sun;
 * otherwise we fall back to an approximate 06:00–18:00 day.
 */
export function dayNight(now: Date, lat?: number, lon?: number): DayNight {
  if (lat != null && lon != null) {
    const times = sunTimes(now, lat, lon);
    if (times) {
      const t = now.getTime();
      const isDay = t >= times.sunrise.getTime() && t < times.sunset.getTime();
      const flip = isDay ? times.sunset.getTime() : nextSunrise(now, lat, lon).getTime();
      return { isDay, sunrise: times.sunrise, sunset: times.sunset, msToFlip: flip - t, approximate: false };
    }
  }
  const h = now.getHours() + now.getMinutes() / 60;
  const isDay = h >= APPROX_START && h < APPROX_END;
  const flip = new Date(now);
  if (isDay) flip.setHours(APPROX_END, 0, 0, 0);
  else {
    if (h >= APPROX_END) flip.setDate(flip.getDate() + 1);
    flip.setHours(APPROX_START, 0, 0, 0);
  }
  return { isDay, msToFlip: flip.getTime() - now.getTime(), approximate: true };
}

/** Sunrise for the next day (used after sunset). */
export function nextSunrise(now: Date, lat: number, lon: number): Date {
  const today = sunTimes(now, lat, lon);
  if (today && now.getTime() < today.sunrise.getTime()) return today.sunrise;
  const tomorrow = new Date(now.getTime() + 86400000);
  const t2 = sunTimes(tomorrow, lat, lon);
  return t2 ? t2.sunrise : new Date(now.getTime() + 86400000);
}

export function formatDuration(ms: number): string {
  if (ms <= 0) return "now";
  const mins = Math.floor(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h <= 0) return `${m}m`;
  return `${h}h ${m}m`;
}
