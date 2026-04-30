import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_FILTERS,
  buildTransactionInput,
  calculateSummary,
  createCsvContent,
  filterTransactions,
  formatDate,
  groupTransactionsByMonth,
  parseStoredTransactions,
  removeTransaction,
  saveTransaction,
  validateTransaction,
} from "../src/core.js";

const sampleTransactions = [
  {
    id: "tx_1",
    title: "Salary",
    amount: 3200,
    category: "Salary",
    date: "2026-04-15",
  },
  {
    id: "tx_2",
    title: "Rent",
    amount: -1200,
    category: "Housing",
    date: "2026-04-01",
  },
  {
    id: "tx_3",
    title: "Dinner",
    amount: -40,
    category: "Food",
    date: "2026-03-28",
  },
];

test("validateTransaction reports missing required values", () => {
  const result = validateTransaction({
    title: " ",
    amountValue: "0",
    category: "",
    date: "",
  });

  assert.equal(result.isValid, false);
  assert.deepEqual(result.errors, {
    title: "Title is required.",
    amount: "Enter a valid amount.",
    category: "Select a category.",
    date: "Pick a date.",
  });
});

test("buildTransactionInput normalizes form values", () => {
  assert.deepEqual(
    buildTransactionInput({
      title: " Freelance ",
      amountValue: "250",
      category: "Business",
      date: "2026-04-30",
    }),
    {
      title: "Freelance",
      amount: 250,
      category: "Business",
      date: "2026-04-30",
    },
  );
});

test("saveTransaction adds a new transaction when editingId is missing", () => {
  const result = saveTransaction(
    sampleTransactions,
    {
      title: "Bonus",
      amount: 500,
      category: "Salary",
      date: "2026-04-20",
    },
    null,
    () => "tx_new",
  );

  assert.equal(result[0].id, "tx_new");
  assert.equal(result.length, 4);
});

test("saveTransaction updates an existing transaction when editingId exists", () => {
  const result = saveTransaction(
    sampleTransactions,
    {
      title: "Updated Rent",
      amount: -1250,
      category: "Housing",
      date: "2026-04-01",
    },
    "tx_2",
  );

  assert.equal(result[1].title, "Updated Rent");
  assert.equal(result[1].amount, -1250);
});

test("removeTransaction deletes the matching transaction", () => {
  const result = removeTransaction(sampleTransactions, "tx_2");
  assert.equal(result.length, 2);
  assert.equal(result.find((item) => item.id === "tx_2"), undefined);
});

test("calculateSummary returns income expense and balance totals", () => {
  assert.deepEqual(calculateSummary(sampleTransactions), {
    totalIncome: 3200,
    totalExpenses: 1240,
    totalBalance: 1960,
  });
});

test("filterTransactions applies category type and search filters together", () => {
  const result = filterTransactions(sampleTransactions, {
    ...DEFAULT_FILTERS,
    category: "Food",
    type: "expense",
    search: "din",
  });

  assert.deepEqual(result, [sampleTransactions[2]]);
});

test("groupTransactionsByMonth groups and sorts by local calendar month", () => {
  const groups = groupTransactionsByMonth(sampleTransactions);

  assert.equal(groups.length, 2);
  assert.equal(groups[0].label, "April 2026");
  assert.deepEqual(
    groups[0].items.map((item) => item.id),
    ["tx_1", "tx_2"],
  );
});

test("parseStoredTransactions ignores invalid or corrupted storage values", () => {
  assert.deepEqual(parseStoredTransactions("not-json"), []);
  assert.deepEqual(parseStoredTransactions('{"bad":true}'), []);
  assert.deepEqual(
    parseStoredTransactions(
      JSON.stringify([
        sampleTransactions[0],
        { foo: "bar" },
      ]),
    ),
    [sampleTransactions[0]],
  );
});

test("formatDate uses the provided calendar date without timezone drift", () => {
  assert.equal(formatDate("2026-04-01"), "Apr 1, 2026");
});

test("createCsvContent escapes quotes correctly", () => {
  const csv = createCsvContent([
    {
      id: "tx_4",
      title: 'Client "A"',
      amount: 100,
      category: "Business",
      date: "2026-04-30",
    },
  ]);

  assert.match(csv, /"Client ""A"""/);
});
