import { parseStoredTransactions } from "./core.js";

export const loadTransactions = (storage, key) => {
  return parseStoredTransactions(storage.getItem(key));
};

export const saveTransactions = (storage, key, transactions) => {
  storage.setItem(key, JSON.stringify(transactions));
};

export const loadStoredTheme = (storage, key, fallbackTheme = "dark") => {
  return storage.getItem(key) || fallbackTheme;
};

export const saveThemePreference = (storage, key, theme) => {
  storage.setItem(key, theme);
};
