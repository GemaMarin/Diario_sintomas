import type { Weather } from './types';

/** Posición aproximada (se redondea a ~1 km; no se guarda en ningún sitio). */
function getPosition(): Promise<{ lat: number; lon: number } | null> {
  if (!('geolocation' in navigator)) return Promise.resolve(null);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }),
      () => resolve(null),
      { maximumAge: 6 * 3600_000, timeout: 10_000, enableHighAccuracy: false },
    );
  });
}

/**
 * Tiempo en la hora de inicio del episodio y cambio de presión en 24 h,
 * usando la API gratuita de Open-Meteo (sin clave). Solo hasta 90 días atrás.
 */
export async function fetchWeatherFor(startIso: string): Promise<Weather | null> {
  const start = new Date(startIso);
  const ageDays = (Date.now() - start.getTime()) / 86400000;
  if (ageDays > 90 || ageDays < -1) return null;
  const pos = await getPosition();
  if (!pos) return null;
  const pastDays = Math.min(92, Math.ceil(ageDays) + 2);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${pos.lat}&longitude=${pos.lon}` +
    `&hourly=temperature_2m,relative_humidity_2m,surface_pressure&past_days=${pastDays}&forecast_days=1&timeformat=unixtime`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const j = (await res.json()) as {
      hourly: { time: number[]; temperature_2m: number[]; relative_humidity_2m: number[]; surface_pressure: number[] };
    };
    const t = Math.floor(start.getTime() / 1000);
    const times = j.hourly.time;
    let idx = 0;
    for (let i = 0; i < times.length; i++) if (times[i] <= t) idx = i;
    const prev = idx - 24;
    const p = j.hourly.surface_pressure[idx];
    return {
      temperature: round1(j.hourly.temperature_2m[idx]),
      humidity: Math.round(j.hourly.relative_humidity_2m[idx]),
      pressure: round1(p),
      pressureChange24h: prev >= 0 ? round1(p - j.hourly.surface_pressure[prev]) : undefined,
    };
  } catch {
    return null;
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10;
