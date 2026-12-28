import { APP_CONFIG } from "./config.js";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function nowISO() {
  return new Date().toISOString();
}

export function createEmptyState() {
  return {
    schemaVersion: APP_CONFIG.schemaVersion,
    updatedAt: nowISO(),
    settings: { ...APP_CONFIG.defaultSettings },
    cards: {},
    completed: {
      cyrillic: [],
      patterns: [],
      readings: []
    },
    streak: {
      count: 0,
      lastActiveDate: null
    }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKey);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw);
    return {
      ...createEmptyState(),
      ...parsed,
      settings: { ...APP_CONFIG.defaultSettings, ...(parsed.settings || {}) },
      completed: {
        cyrillic: parsed.completed?.cyrillic || [],
        patterns: parsed.completed?.patterns || [],
        readings: parsed.completed?.readings || []
      },
      streak: parsed.streak || { count: 0, lastActiveDate: null }
    };
  } catch (err) {
    console.warn("Could not load state, resetting to default.", err);
    return createEmptyState();
  }
}

export function saveState(state) {
  state.updatedAt = nowISO();
  localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(state));
  return state;
}

export function recordActivity(state) {
  const today = todayISO();
  const last = state.streak.lastActiveDate;
  if (last === today) return saveState(state);

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  state.streak.count = last === yesterday ? state.streak.count + 1 : 1;
  state.streak.lastActiveDate = today;
  return saveState(state);
}

export function markCompleted(state, moduleKey, itemId) {
  if (!state.completed[moduleKey]) return state;
  if (!state.completed[moduleKey].includes(itemId)) {
    state.completed[moduleKey].push(itemId);
    recordActivity(state);
  }
  return state;
}

export function exportStateJSON(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `provida-backup-${todayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importStateJSON(file) {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== "object" || !parsed.cards) {
    throw new Error("Invalid Provida backup file.");
  }
  const merged = {
    ...createEmptyState(),
    ...parsed,
    settings: { ...APP_CONFIG.defaultSettings, ...(parsed.settings || {}) }
  };
  return saveState(merged);
}