import { APP_CONFIG } from "./config.js";

const weekCache = new Map();
let manifestCache = null;

export async function loadManifest() {
  if (manifestCache) return manifestCache;
  const res = await fetch(APP_CONFIG.manifestPath);
  if (!res.ok) throw new Error(`Failed to load manifest: ${res.status}`);
  manifestCache = await res.json();
  return manifestCache;
}

export async function loadWeek(weekNumber) {
  const key = String(weekNumber).padStart(2, "0");
  if (weekCache.has(key)) return weekCache.get(key);

  const res = await fetch(`./data/week-${key}.json`);
  if (!res.ok) throw new Error(`Failed to load week-${key}.json: ${res.status}`);
  const data = await res.json();
  weekCache.set(key, data);
  return data;
}

export function clearLoaderCache() {
  manifestCache = null;
  weekCache.clear();
}