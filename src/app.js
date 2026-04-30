import {
  DEFAULT_FILTERS,
  buildTransactionInput,
  createCsvContent,
  removeTransaction,
  saveTransaction,
  validateTransaction,
} from "./core.js";
import {
  loadStoredTheme,
  loadTransactions,
  saveThemePreference,
  saveTransactions,
} from "./storage.js";
import { renderApp } from "./render.js";

const STORAGE_KEY = "financeTrackerData";
const THEME_KEY = "financeTrackerTheme";

const state = {
  transactions: [],
  filters: { ...DEFAULT_FILTERS },
  editingId: null,
  pendingDeleteId: null,
  theme: "dark",
};

const dom = {
  form: document.getElementById("transactionForm"),
  titleInput: document.getElementById("titleInput"),
  amountInput: document.getElementById("amountInput"),
  categoryInput: document.getElementById("categoryInput"),
  dateInput: document.getElementById("dateInput"),
  titleError: document.getElementById("titleError"),
  amountError: document.getElementById("amountError"),
  categoryError: document.getElementById("categoryError"),
  dateError: document.getElementById("dateError"),
  submitBtn: document.getElementById("submitBtn"),
  cancelEditBtn: document.getElementById("cancelEditBtn"),
  filterCategory: document.getElementById("filterCategory"),
  filterType: document.getElementById("filterType"),
  searchInput: document.getElementById("searchInput"),
  resetFiltersBtn: document.getElementById("resetFiltersBtn"),
  exportCsvBtn: document.getElementById("exportCsvBtn"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  transactionsList: document.getElementById("transactionsList"),
  resultsCount: document.getElementById("resultsCount"),
  totalBalance: document.getElementById("totalBalance"),
  totalIncome: document.getElementById("totalIncome"),
  totalExpenses: document.getElementById("totalExpenses"),
  financeChart: document.getElementById("financeChart"),
  confirmModal: document.getElementById("confirmModal"),
  confirmDeleteBtn: document.getElementById("confirmDeleteBtn"),
  cancelDeleteBtn: document.getElementById("cancelDeleteBtn"),
  toastContainer: document.getElementById("toastContainer"),
  skeleton: document.getElementById("skeleton"),
};

export const initializeApp = () => {
  state.transactions = loadTransactions(window.localStorage, STORAGE_KEY);
  setTheme(loadStoredTheme(window.localStorage, THEME_KEY));
  renderApp(dom, state);

  setTimeout(() => {
    dom.skeleton.classList.add("is-hidden");
  }, 300);

  bindEvents();
};

const bindEvents = () => {
  dom.form.addEventListener("submit", handleSubmit);
  dom.cancelEditBtn.addEventListener("click", resetFormState);
  dom.transactionsList.addEventListener("click", handleTransactionListClick);
  dom.filterCategory.addEventListener("change", handleCategoryFilterChange);
  dom.filterType.addEventListener("change", handleTypeFilterChange);
  dom.searchInput.addEventListener("input", handleSearchChange);
  dom.resetFiltersBtn.addEventListener("click", resetFilters);
  dom.exportCsvBtn.addEventListener("click", exportToCsv);
  dom.themeToggleBtn.addEventListener("click", toggleTheme);
  dom.confirmDeleteBtn.addEventListener("click", confirmDeletion);
  dom.cancelDeleteBtn.addEventListener("click", closeConfirmModal);
  dom.confirmModal.addEventListener("click", handleModalClick);
};

const handleSubmit = (event) => {
  event.preventDefault();

  const rawInput = readFormInput();
  const validation = validateTransaction(rawInput);

  clearErrors();

  if (!validation.isValid) {
    showValidationErrors(validation.errors);
    showToast("Please fix the highlighted fields.", "error");
    return;
  }

  const transactionInput = buildTransactionInput(rawInput);
  const isEditing = Boolean(state.editingId);

  state.transactions = saveTransaction(
    state.transactions,
    transactionInput,
    state.editingId,
  );

  resetFormState();
  persistTransactions();
  renderApp(dom, state);
  showToast(isEditing ? "Transaction updated." : "Transaction added.");
};

const handleTransactionListClick = (event) => {
  const deleteButton = event.target.closest(".delete-btn");
  const editButton = event.target.closest(".edit-btn");
  const emptyAddButton = event.target.closest(".empty-add-btn");

  if (deleteButton?.dataset?.id) {
    openConfirmModal(deleteButton.dataset.id);
  }

  if (editButton?.dataset?.id) {
    startEditing(editButton.dataset.id);
  }

  if (emptyAddButton) {
    dom.titleInput.focus();
  }
};

const handleCategoryFilterChange = (event) => {
  state.filters.category = event.target.value;
  renderApp(dom, state);
};

const handleTypeFilterChange = (event) => {
  state.filters.type = event.target.value;
  renderApp(dom, state);
};

const handleSearchChange = (event) => {
  state.filters.search = event.target.value;
  renderApp(dom, state);
};

const handleModalClick = (event) => {
  if (event.target.dataset.close) {
    closeConfirmModal();
  }
};

const readFormInput = () => {
  return {
    title: dom.titleInput.value,
    amountValue: dom.amountInput.value,
    category: dom.categoryInput.value,
    date: dom.dateInput.value,
  };
};

const showToast = (message, variant = "success") => {
  const toast = document.createElement("div");
  toast.className = `toast${variant === "error" ? " toast--error" : ""}`;
  toast.textContent = message;
  dom.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 2400);
};

const clearErrors = () => {
  const fieldMap = [
    [dom.titleInput, dom.titleError],
    [dom.amountInput, dom.amountError],
    [dom.categoryInput, dom.categoryError],
    [dom.dateInput, dom.dateError],
  ];

  fieldMap.forEach(([input, error]) => {
    input.classList.remove("is-invalid");
    error.textContent = "";
  });
};

const showValidationErrors = (errors) => {
  setFieldError(dom.titleInput, dom.titleError, errors.title);
  setFieldError(dom.amountInput, dom.amountError, errors.amount);
  setFieldError(dom.categoryInput, dom.categoryError, errors.category);
  setFieldError(dom.dateInput, dom.dateError, errors.date);
};

const setFieldError = (input, errorElement, message) => {
  if (!message) {
    return;
  }

  input.classList.add("is-invalid");
  errorElement.textContent = message;
};

const resetFormState = () => {
  dom.form.reset();
  state.editingId = null;
  dom.submitBtn.textContent = "Add Transaction";
  dom.cancelEditBtn.hidden = true;
  clearErrors();
};

const startEditing = (id) => {
  const transaction = state.transactions.find((item) => item.id === id);

  if (!transaction) {
    return;
  }

  dom.titleInput.value = transaction.title;
  dom.amountInput.value = transaction.amount;
  dom.categoryInput.value = transaction.category;
  dom.dateInput.value = transaction.date;

  state.editingId = id;
  dom.submitBtn.textContent = "Save Changes";
  dom.cancelEditBtn.hidden = false;
  dom.titleInput.focus();
  showToast("Editing mode enabled.");
};

const openConfirmModal = (id) => {
  state.pendingDeleteId = id;
  dom.confirmModal.classList.add("is-open");
  dom.confirmModal.setAttribute("aria-hidden", "false");
};

const closeConfirmModal = () => {
  state.pendingDeleteId = null;
  dom.confirmModal.classList.remove("is-open");
  dom.confirmModal.setAttribute("aria-hidden", "true");
};

const confirmDeletion = () => {
  if (!state.pendingDeleteId) {
    closeConfirmModal();
    return;
  }

  state.transactions = removeTransaction(
    state.transactions,
    state.pendingDeleteId,
  );
  persistTransactions();
  renderApp(dom, state);
  closeConfirmModal();
  showToast("Transaction deleted.");
};

const resetFilters = () => {
  state.filters = { ...DEFAULT_FILTERS };
  dom.filterCategory.value = DEFAULT_FILTERS.category;
  dom.filterType.value = DEFAULT_FILTERS.type;
  dom.searchInput.value = DEFAULT_FILTERS.search;
  renderApp(dom, state);
};

const exportToCsv = () => {
  if (state.transactions.length === 0) {
    showToast("No data to export.", "error");
    return;
  }

  const csvContent = createCsvContent(state.transactions);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "transactions.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  showToast("CSV exported.");
};

const toggleTheme = () => {
  setTheme(state.theme === "dark" ? "light" : "dark");
};

const setTheme = (theme) => {
  state.theme = theme;
  document.body.classList.toggle("theme-light", theme === "light");
  dom.themeToggleBtn.textContent =
    theme === "light" ? "Dark Mode" : "Light Mode";
  saveThemePreference(window.localStorage, THEME_KEY, theme);
};

const persistTransactions = () => {
  saveTransactions(window.localStorage, STORAGE_KEY, state.transactions);
};
