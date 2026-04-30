import {
  calculateSummary,
  filterTransactions,
  formatCurrency,
  formatDate,
  groupTransactionsByMonth,
} from "./core.js";

export const renderApp = (dom, state) => {
  renderSummary(dom, state.transactions);
  renderTransactions(dom, state);
  renderChart(dom, state.transactions);
};

export const renderSummary = (dom, transactions) => {
  const summary = calculateSummary(transactions);
  dom.totalIncome.textContent = formatCurrency(summary.totalIncome);
  dom.totalExpenses.textContent = formatCurrency(summary.totalExpenses);
  dom.totalBalance.textContent = formatCurrency(summary.totalBalance);
};

export const renderTransactions = (dom, state) => {
  const filteredTransactions = filterTransactions(
    state.transactions,
    state.filters,
  );

  dom.resultsCount.textContent = `${filteredTransactions.length} results`;

  if (filteredTransactions.length === 0) {
    dom.transactionsList.innerHTML = `
      <div class="transactions__empty">
        <div class="empty__icon">+</div>
        <p>No transactions yet. Add your first one to get started.</p>
        <button class="btn btn--accent empty-add-btn" type="button">Add First Transaction</button>
      </div>
    `;
    return;
  }

  const groups = groupTransactionsByMonth(filteredTransactions);

  dom.transactionsList.innerHTML = groups
    .map(
      (group) => `
        <div class="month-group">
          <p class="month-title">${group.label}</p>
          ${group.items.map(renderTransactionItem).join("")}
        </div>
      `,
    )
    .join("");
};

export const renderChart = (dom, transactions) => {
  const canvas = dom.financeChart;

  if (!canvas) {
    return;
  }

  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const displayWidth = canvas.clientWidth;
  const displayHeight = 260;

  canvas.width = displayWidth * dpr;
  canvas.height = displayHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const summary = calculateSummary(transactions);
  const maxValue = Math.max(summary.totalIncome, summary.totalExpenses, 1);
  const barWidth = 120;
  const gap = 80;
  const baseY = displayHeight - 40;
  const incomeHeight = (summary.totalIncome / maxValue) * (displayHeight - 80);
  const expenseHeight =
    (summary.totalExpenses / maxValue) * (displayHeight - 80);

  ctx.clearRect(0, 0, displayWidth, displayHeight);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.moveTo(40, baseY);
  ctx.lineTo(displayWidth - 40, baseY);
  ctx.stroke();

  ctx.fillStyle = "#22c55e";
  ctx.fillRect(160, baseY - incomeHeight, barWidth, incomeHeight);

  ctx.fillStyle = "#f97316";
  ctx.fillRect(
    160 + barWidth + gap,
    baseY - expenseHeight,
    barWidth,
    expenseHeight,
  );

  ctx.fillStyle = "#f8f4e9";
  ctx.font = "14px sans-serif";
  ctx.fillText("Income", 170, baseY + 20);
  ctx.fillText("Expense", 160 + barWidth + gap, baseY + 20);
  ctx.fillText(formatCurrency(summary.totalIncome), 150, baseY - incomeHeight - 10);
  ctx.fillText(
    formatCurrency(summary.totalExpenses),
    150 + barWidth + gap,
    baseY - expenseHeight - 10,
  );
};

const renderTransactionItem = (transaction) => {
  const typeClass =
    transaction.amount >= 0 ? "amount--income" : "amount--expense";

  return `
    <div class="transaction">
      <div>
        <p class="transaction__title">${transaction.title}</p>
        <div class="transaction__meta">
          <span class="badge">${transaction.category}</span>
          <span>${formatDate(transaction.date)}</span>
        </div>
      </div>
      <div>
        <p class="amount ${typeClass}">${formatCurrency(transaction.amount)}</p>
        <button class="edit-btn" data-id="${transaction.id}">Edit</button>
        <button class="delete-btn" data-id="${transaction.id}">Delete</button>
      </div>
    </div>
  `;
};
