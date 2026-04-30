import test from "node:test";
import assert from "node:assert/strict";

import {
  loadStoredTheme,
  loadTransactions,
  saveThemePreference,
  saveTransactions,
} from "../src/storage.js";

const createStorageMock = (initialValues = {}) => {
  const values = new Map(Object.entries(initialValues));
  const writes = [];

  return {
    writes,
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, value);
      writes.push([key, value]);
    },
  };
};

test("loadTransactions returns parsed transaction data from storage", () => {
  const storage = createStorageMock({
    financeTrackerData: JSON.stringify([
      {
        id: "tx_1",
        title: "Salary",
        amount: 2500,
        category: "Salary",
        date: "2026-04-30",
      },
    ]),
  });

  const transactions = loadTransactions(storage, "financeTrackerData");

  assert.deepEqual(transactions, [
    {
      id: "tx_1",
      title: "Salary",
      amount: 2500,
      category: "Salary",
      date: "2026-04-30",
    },
  ]);
});

test("loadTransactions returns an empty array when storage data is invalid", () => {
  const corruptedStorage = createStorageMock({
    financeTrackerData: "{broken-json",
  });
  const wrongShapeStorage = createStorageMock({
    financeTrackerData: JSON.stringify({ value: "not-an-array" }),
  });

  assert.deepEqual(loadTransactions(corruptedStorage, "financeTrackerData"), []);
  assert.deepEqual(loadTransactions(wrongShapeStorage, "financeTrackerData"), []);
});

test("saveTransactions stores serialized transactions under the provided key", () => {
  const storage = createStorageMock();
  const transactions = [
    {
      id: "tx_2",
      title: "Groceries",
      amount: -80,
      category: "Food",
      date: "2026-04-29",
    },
  ];

  saveTransactions(storage, "financeTrackerData", transactions);

  assert.deepEqual(storage.writes, [
    ["financeTrackerData", JSON.stringify(transactions)],
  ]);
});

test("loadStoredTheme returns the saved theme or the fallback theme", () => {
  const storageWithTheme = createStorageMock({
    financeTrackerTheme: "light",
  });
  const emptyStorage = createStorageMock();

  assert.equal(
    loadStoredTheme(storageWithTheme, "financeTrackerTheme", "dark"),
    "light",
  );
  assert.equal(loadStoredTheme(emptyStorage, "financeTrackerTheme", "dark"), "dark");
});

test("saveThemePreference stores the selected theme", () => {
  const storage = createStorageMock();

  saveThemePreference(storage, "financeTrackerTheme", "light");

  assert.deepEqual(storage.writes, [["financeTrackerTheme", "light"]]);
});
