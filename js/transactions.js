// transactions.js — Render, filter, add, delete for FinTrack

/* ── Category badge class map ── */
const CATEGORY_CLASS = {
  Food:          "badge-food",
  Rent:          "badge-rent",
  Transport:     "badge-transport",
  Shopping:      "badge-shopping",
  Entertainment: "badge-entertainment",
  Healthcare:    "badge-healthcare",
  Salary:        "badge-salary",
  Freelance:     "badge-freelance",
};

/* ── Helpers ── */

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split("-");
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatAmount(amount) {
  return "₹" + amount.toLocaleString("en-IN");
}

function getCurrentRole() {
  const el = document.getElementById("role-switcher");
  return el ? el.value : "viewer";
}

function saveToLocalStorage() {
  localStorage.setItem("fintrack_transactions", JSON.stringify(transactions));
}

function generateId() {
  return transactions.length > 0
    ? Math.max(...transactions.map(t => t.id)) + 1
    : 1;
}

/* ── renderTransactions(filteredList) ── */

function renderTransactions(filteredList) {
  const tbody      = document.getElementById("transactions-tbody");
  const emptyState = document.getElementById("empty-state");
  const actionsCol = document.getElementById("actions-col");
  if (!tbody) return;

  const isAdmin = getCurrentRole() === "admin";

  // Show/hide actions column header
  if (actionsCol) actionsCol.style.display = isAdmin ? "" : "none";

  // Empty state
  if (!filteredList || filteredList.length === 0) {
    tbody.innerHTML = "";
    if (emptyState) emptyState.hidden = false;
    return;
  }
  if (emptyState) emptyState.hidden = true;

  tbody.innerHTML = filteredList.map((t, i) => {
    const badgeClass  = CATEGORY_CLASS[t.category] || "badge-food";
    const amountClass = t.type === "income" ? "income" : "expense";
    const amountSign  = t.type === "income" ? "+" : "−";
    const editBtn   = isAdmin
      ? `<button class="icon-btn icon-btn--edit" onclick="openEditModal(${t.id})" title="Edit transaction" aria-label="Edit transaction">
           <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
             <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
           </svg>
         </button>`
      : "";
    const deleteBtn = isAdmin
      ? `<button class="icon-btn icon-btn--delete" onclick="confirmDeleteTransaction(${t.id})" title="Delete transaction" aria-label="Delete transaction">
           <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
             <polyline points="3 6 5 6 21 6"/>
             <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
             <path d="M10 11v6"/>
             <path d="M14 11v6"/>
             <path d="M9 6V4h6v2"/>
           </svg>
         </button>`
      : "";
    const delay = Math.min(i * 0.04, 0.6);

    return `
      <tr data-id="${t.id}" style="animation-delay:${delay}s">
        <td class="td-date" data-label="Date">${formatDate(t.date)}</td>
        <td class="td-description" data-label="Description">${escapeHtml(t.description)}</td>
        <td class="td-category" data-label="Category">
          <span class="badge ${badgeClass}">${t.category}</span>
        </td>
        <td class="td-type" data-label="Type">
          <span class="type-badge ${t.type}">${t.type === "income" ? "↑ Income" : "↓ Expense"}</span>
        </td>
        <td class="td-amount ${amountClass}" data-label="Amount">${amountSign} ${formatAmount(t.amount)}</td>
        <td class="td-actions" data-label="Actions" style="${isAdmin ? "" : "display:none"}">${editBtn}${deleteBtn}</td>
      </tr>`;
  }).join("");
}

/* ── Security: prevent XSS in description ── */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ── filterTransactions(transactions, filters) ── */

function filterTransactions(list, filters = {}) {
  const {
    search = "", category = "all", type = "all", sort = "date-desc",
    dateFrom = "", dateTo = "", amountMin = "", amountMax = "",
  } = filters;

  let result = list.filter(t => {
    const matchSearch    = !search    || t.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory  = category === "all" || t.category === category;
    const matchType      = type === "all"     || t.type === type;
    const matchDateFrom  = !dateFrom  || t.date >= dateFrom;
    const matchDateTo    = !dateTo    || t.date <= dateTo;
    const matchAmountMin = amountMin === "" || t.amount >= parseFloat(amountMin);
    const matchAmountMax = amountMax === "" || t.amount <= parseFloat(amountMax);
    return matchSearch && matchCategory && matchType && matchDateFrom && matchDateTo && matchAmountMin && matchAmountMax;
  });

  result = [...result].sort((a, b) => {
    switch (sort) {
      case "date-desc":   return new Date(b.date) - new Date(a.date);
      case "date-asc":    return new Date(a.date) - new Date(b.date);
      case "amount-desc": return b.amount - a.amount;
      case "amount-asc":  return a.amount - b.amount;
      default:            return 0;
    }
  });

  return result;
}

/* ── handleAddTransaction(formData) ── */

function handleAddTransaction(formData) {
  const { description, amount, date, type, category } = formData;

  const newTransaction = {
    id:          generateId(),
    date:        date,
    description: description.trim(),
    category:    category,
    amount:      parseFloat(amount),
    type:        type,
  };

  transactions.push(newTransaction);
  saveToLocalStorage();
  refreshDashboard();
}

/* ── handleEditTransaction(id, formData) ── */

function handleEditTransaction(id, formData) {
  const index = transactions.findIndex(t => t.id === id);
  if (index === -1) return;
  const { description, amount, date, type, category } = formData;
  transactions[index] = {
    id,
    date,
    description: description.trim(),
    category,
    amount: parseFloat(amount),
    type,
  };
  saveToLocalStorage();
  refreshDashboard();
}

/* ── confirmDeleteTransaction(id) — shows confirmation modal ── */

let _pendingDeleteId = null;

function confirmDeleteTransaction(id) {
  const t = transactions.find(t => t.id === id);
  if (!t) return;
  _pendingDeleteId = id;

  const descEl = document.getElementById("delete-modal-desc");
  if (descEl) descEl.textContent = t.description;

  const overlay = document.getElementById("delete-modal-overlay");
  if (overlay) overlay.hidden = false;
}

function closeDeleteModal() {
  _pendingDeleteId = null;
  const overlay = document.getElementById("delete-modal-overlay");
  if (overlay) overlay.hidden = true;
}

// Wire up cancel + confirm buttons once DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("delete-modal-cancel")
    ?.addEventListener("click", closeDeleteModal);

  document.getElementById("delete-modal-overlay")
    ?.addEventListener("click", e => { if (e.target === e.currentTarget) closeDeleteModal(); });

  document.getElementById("delete-modal-confirm")
    ?.addEventListener("click", () => {
      if (_pendingDeleteId === null) return;
      handleDeleteTransaction(_pendingDeleteId);
      closeDeleteModal();
      if (typeof showToast === "function") showToast("🗑️ Transaction deleted successfully");
    });
});

/* ── handleDeleteTransaction(id) ── */

function handleDeleteTransaction(id) {
  const index = transactions.findIndex(t => t.id === id);
  if (index === -1) return;
  transactions.splice(index, 1);
  saveToLocalStorage();
  refreshDashboard();
}
