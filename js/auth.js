import { APP_CONFIG } from "./config.js";

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function readLocalAccounts() {
  let raw;
  try {
    raw = localStorage.getItem(APP_CONFIG.accountStorageKey);
  } catch (error) {
    throw new Error(`Could not read local profiles: ${error.message}`);
  }
  if (raw === null) return [];

  let accounts;
  try {
    accounts = JSON.parse(raw);
  } catch {
    throw new Error("Saved local profiles are unreadable. Clear this site's stored data to reset them.");
  }

  if (
    !Array.isArray(accounts) ||
    accounts.some(
      (account) =>
        !account ||
        typeof account.firstName !== "string" ||
        typeof account.email !== "string" ||
        typeof account.createdAt !== "string"
    )
  ) {
    throw new Error("Saved local profiles have an invalid format. Clear this site's stored data to reset them.");
  }
  return accounts;
}

export function createLocalCode() {
  const values = new Uint32Array(1);
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error("Secure local code generation is unavailable in this browser.");
  }

  const range = 2 ** 32;
  const limit = Math.floor(range / 1_000_000) * 1_000_000;
  do {
    globalThis.crypto.getRandomValues(values);
  } while (values[0] >= limit);

  return String(values[0] % 1_000_000).padStart(6, "0");
}

export function findLocalAccount(email) {
  const normalizedEmail = normalizeEmail(email);
  return readLocalAccounts().find((account) => normalizeEmail(account.email) === normalizedEmail) || null;
}

export function saveLocalAccount(firstName, email) {
  const accounts = readLocalAccounts();
  const normalizedEmail = normalizeEmail(email);
  if (accounts.some((account) => normalizeEmail(account.email) === normalizedEmail)) {
    throw new Error("A local profile already exists for this email. Choose Sign in instead.");
  }

  const account = {
    firstName: firstName.trim(),
    email: normalizedEmail,
    createdAt: new Date().toISOString()
  };
  try {
    localStorage.setItem(APP_CONFIG.accountStorageKey, JSON.stringify([...accounts, account]));
  } catch (error) {
    throw new Error(`Could not save the local profile: ${error.message}`);
  }
  return account;
}
