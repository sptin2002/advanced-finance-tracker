export const DEFAULT_FILTERS = {
  category: "all",
  type: "all",
  search: "",
};

export const generateId = () => {
  return `tx_${Date.now()}_${Math.random().toString(16).slice(2)}`;
};

export const parseStoredTransactions = (storedValue) => {
  if (!storedValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(storedValue);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isValidTransaction);
  } catch {
    return [];
  }
};

export const validateTransaction = ({ title, amountValue, category, date }) => {
  const errors = {};
  const trimmedTitle = title.trim();
  const trimmedAmountValue = amountValue.trim();
  const amount = Number(trimmedAmountValue);

  if (!trimmedTitle) {
    errors.title = "Title is required.";
  }

  if (!trimmedAmountValue || Number.isNaN(amount) || amount === 0) {
    errors.amount = "Enter a valid amount.";
  }

  if (!category) {
    errors.category = "Select a category.";
  }

  if (!date) {
    errors.date = "Pick a date.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const buildTransactionInput = ({ title, amountValue, category, date }) => {
  return {
    title: title.trim(),
    amount: Number(amountValue),
    category,
    date,
  };
};

export const saveTransaction = (
  transactions,
  transactionInput,
  editingId,
  createId = generateId,
) => {
  if (editingId) {
    return transactions.map((transaction) =>
      transaction.id === editingId
        ? { ...transaction, ...transactionInput }
        : transaction,
    );
  }

  const newTransaction = {
    id: createId(),
    ...transactionInput,
  };

  return [newTransaction, ...transactions];
};

export const removeTransaction = (transactions, id) => {
  return transactions.filter((transaction) => transaction.id !== id);
};

export const calculateSummary = (transactions) => {
  const amounts = transactions.map((transaction) => transaction.amount);
  const totalIncome = amounts
    .filter((amount) => amount > 0)
    .reduce((sum, amount) => sum + amount, 0);
  const totalExpenses = amounts
    .filter((amount) => amount < 0)
    .reduce((sum, amount) => sum + amount, 0);

  return {
    totalIncome,
    totalExpenses: Math.abs(totalExpenses),
    totalBalance: totalIncome + totalExpenses,
  };
};

export const filterTransactions = (transactions, filters) => {
  const { category, type, search } = filters;
  const searchQuery = search.toLowerCase();

  return transactions.filter((transaction) => {
    const matchesCategory =
      category === "all" || transaction.category === category;
    const matchesType =
      type === "all" ||
      (type === "income" && transaction.amount > 0) ||
      (type === "expense" && transaction.amount < 0);
    const matchesSearch = transaction.title.toLowerCase().includes(searchQuery);

    return matchesCategory && matchesType && matchesSearch;
  });
};

export const groupTransactionsByMonth = (
  transactions,
  locale = "en-US",
) => {
  const sorted = [...transactions].sort((left, right) => {
    return parseDateString(right.date) - parseDateString(left.date);
  });

  const groups = [];
  const lookup = new Map();

  sorted.forEach((transaction) => {
    const label = getMonthLabel(transaction.date, locale);

    if (!lookup.has(label)) {
      const group = { label, items: [] };
      lookup.set(label, group);
      groups.push(group);
    }

    lookup.get(label).items.push(transaction);
  });

  return groups;
};

export const formatCurrency = (
  amount,
  locale = "en-US",
  currency = "USD",
) => {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
};

export const formatDate = (dateString, locale = "en-US") => {
  const parsedDate = parseDateString(dateString);

  return parsedDate.toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const createCsvContent = (transactions) => {
  const headers = ["Title", "Amount", "Category", "Date"];
  const rows = transactions.map((transaction) => [
    transaction.title,
    transaction.amount,
    transaction.category,
    transaction.date,
  ]);

  return [headers, ...rows]
    .map((row) =>
      row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","),
    )
    .join("\n");
};

export const parseDateString = (dateString) => {
  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(year, month - 1, day);
};

const getMonthLabel = (dateString, locale) => {
  return parseDateString(dateString).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });
};

const isValidTransaction = (value) => {
  return Boolean(
    value &&
      typeof value.id === "string" &&
      typeof value.title === "string" &&
      typeof value.amount === "number" &&
      typeof value.category === "string" &&
      typeof value.date === "string",
  );
};
