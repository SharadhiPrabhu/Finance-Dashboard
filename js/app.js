// app.js — Main entry point for FinTrack

const STORAGE_KEY = "fintrack_transactions";

/* ── Load transactions ── */
(function loadTransactions() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        transactions.length = 0;
        parsed.forEach(t => transactions.push(t));
      }
    } catch (e) {
      // Corrupt data — fall back to mock data already in transactions[]
    }
  }
})();

/* ── Summary card computation ── */

function computeSummary(list) {
  let income = 0, expense = 0;
  list.forEach(t => {
    if (t.type === "income")  income  += t.amount;
    if (t.type === "expense") expense += t.amount;
  });
  return { income, expense, balance: income - expense };
}

/* ── Animated counter ── */

function animateCounter(element, target, duration = 1000) {
  const start     = performance.now();
  const formatter = v => "₹" + Math.round(v).toLocaleString("en-IN");

  function step(now) {
    const elapsed  = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // Ease-out cubic
    const eased    = 1 - Math.pow(1 - progress, 3);
    element.textContent = formatter(eased * target);
    if (progress < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

function renderSummaryCards(list) {
  const { income, expense, balance } = computeSummary(list);
  const total = list.length;
  const incomeCount  = list.filter(t => t.type === "income").length;
  const expenseCount = list.filter(t => t.type === "expense").length;

  const balanceEl = document.getElementById("total-balance");
  const incomeEl  = document.getElementById("total-income");
  const expenseEl = document.getElementById("total-expense");

  if (balanceEl) animateCounter(balanceEl, balance);
  if (incomeEl)  animateCounter(incomeEl,  income);
  if (expenseEl) animateCounter(expenseEl, expense);

  const balanceSub = document.getElementById("balance-sub");
  const incomeSub  = document.getElementById("income-sub");
  const expenseSub = document.getElementById("expense-sub");

  if (balanceSub) balanceSub.textContent = `${total} transaction${total !== 1 ? "s" : ""} total`;
  if (incomeSub)  incomeSub.textContent  = `${incomeCount} income entr${incomeCount !== 1 ? "ies" : "y"}`;
  if (expenseSub) expenseSub.textContent = `${expenseCount} expense${expenseCount !== 1 ? "s" : ""} recorded`;
}

/* ── Read current filter state from controls ── */

function getFilters() {
  return {
    search:    (document.getElementById("search-input")?.value         || "").trim(),
    category:  document.getElementById("filter-category")?.dataset.value || "all",
    type:      document.getElementById("filter-type")?.dataset.value     || "all",
    sort:      document.getElementById("sort-select")?.dataset.value     || "date-desc",
    dateFrom:  document.getElementById("filter-date-from")?.value       || "",
    dateTo:    document.getElementById("filter-date-to")?.value         || "",
    amountMin: document.getElementById("filter-amount-min")?.value      || "",
    amountMax: document.getElementById("filter-amount-max")?.value      || "",
  };
}

/* ── Filter tags ── */

function renderFilterTags(filters) {
  const tagsRow = document.getElementById("filter-tags-row");
  const tagsEl  = document.getElementById("filter-tags");
  if (!tagsEl || !tagsRow) return;

  const tags = [];

  if (filters.search)              tags.push({ label: `"${filters.search}"`,    key: "search" });
  if (filters.type !== "all")      tags.push({ label: filters.type,             key: "type" });
  if (filters.category !== "all")  tags.push({ label: filters.category,         key: "category" });
  if (filters.dateFrom)            tags.push({ label: `From ${filters.dateFrom}`, key: "dateFrom" });
  if (filters.dateTo)              tags.push({ label: `To ${filters.dateTo}`,   key: "dateTo" });
  if (filters.amountMin)           tags.push({ label: `Min ₹${filters.amountMin}`, key: "amountMin" });
  if (filters.amountMax)           tags.push({ label: `Max ₹${filters.amountMax}`, key: "amountMax" });

  tagsRow.hidden = tags.length === 0;

  tagsEl.innerHTML = tags.map(({ label, key }) =>
    `<span class="filter-tag">
       ${label}
       <button class="filter-tag-remove" onclick="clearFilter('${key}')" aria-label="Remove filter">&times;</button>
     </span>`
  ).join("");
}

function clearFilter(key) {
  const map = {
    search:    () => { const el = document.getElementById("search-input");    if (el) el.value = ""; },
    type:      () => resetCustomSelect("filter-type"),
    category:  () => resetCustomSelect("filter-category"),
    dateFrom:  () => { const el = document.getElementById("filter-date-from"); if (el) el.value = ""; },
    dateTo:    () => { const el = document.getElementById("filter-date-to");   if (el) el.value = ""; },
    amountMin: () => { const el = document.getElementById("filter-amount-min"); if (el) el.value = ""; },
    amountMax: () => { const el = document.getElementById("filter-amount-max"); if (el) el.value = ""; },
  };
  if (map[key]) { map[key](); applyFilters(); }
}

function countActiveFilters(filters) {
  let n = 0;
  if (filters.search)             n++;
  if (filters.type !== "all")     n++;
  if (filters.category !== "all") n++;
  if (filters.dateFrom)           n++;
  if (filters.dateTo)             n++;
  if (filters.amountMin)          n++;
  if (filters.amountMax)          n++;
  return n;
}

function updateFilterBtnLabel() {
  const label  = document.getElementById("filter-btn-label");
  const toggle = document.getElementById("advanced-filters-toggle");
  if (!label) return;
  const count = countActiveFilters(getFilters());
  label.textContent = count > 0 ? `Filters (${count})` : "Filters";
  if (toggle) toggle.classList.toggle("active", count > 0 || toggle.getAttribute("aria-expanded") === "true");
}

function applyFilters() {
  const filters  = getFilters();
  const filtered = filterTransactions(transactions, filters);
  renderTransactions(filtered);
  renderFilterTags(filters);
  updateFilterBtnLabel();
}

/* ── Central refresh — called after every mutation ── */

function refreshDashboard() {
  const filters  = getFilters();
  const filtered = filterTransactions(transactions, filters);

  renderSummaryCards(transactions);         // summary always uses full list
  renderMonthlyChart(transactions);
  renderDoughnutChart(transactions);
  renderInsights(transactions);
  renderCategoryBarChart(transactions);
  renderTransactions(filtered);
  renderFilterTags(filters);
  applyRoleUI(getCurrentRole());            // keep role UI in sync
}

/* ── Modal helpers ── */

let editingId = null; // null = add mode, number = edit mode

function openModal() {
  editingId = null;
  document.getElementById("modal-title").textContent        = "Add Transaction";
  document.querySelector("#transaction-form .btn-primary").textContent = "Add Transaction";
  const dateInput = document.getElementById("form-date");
  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().split("T")[0];
  }
  document.getElementById("modal-overlay").hidden = false;
  document.getElementById("form-description")?.focus();
}

function openEditModal(id) {
  const t = transactions.find(t => t.id === id);
  if (!t) return;
  editingId = id;

  document.getElementById("modal-title").textContent        = "Edit Transaction";
  document.querySelector("#transaction-form .btn-primary").textContent = "Save Changes";

  document.getElementById("form-description").value = t.description;
  document.getElementById("form-amount").value       = t.amount;
  document.getElementById("form-date").value         = t.date;
  document.getElementById("form-type").value         = t.type;
  document.getElementById("form-category").value     = t.category;

  const err = document.getElementById("form-error");
  if (err) { err.hidden = true; err.textContent = ""; }

  document.getElementById("modal-overlay").hidden = false;
  document.getElementById("form-description")?.focus();
}

function closeModal() {
  const overlay = document.getElementById("modal-overlay");
  if (!overlay || overlay.hidden) return;

  function finishClose() {
    overlay.classList.remove("is-closing");
    overlay.hidden = true;
    editingId = null;
    document.getElementById("transaction-form")?.reset();
    document.getElementById("modal-title").textContent        = "Add Transaction";
    document.querySelector("#transaction-form .btn-primary").textContent = "Add Transaction";
    const err = document.getElementById("form-error");
    if (err) { err.hidden = true; err.textContent = ""; }
  }

  let closed = false;
  function safeClose() { if (!closed) { closed = true; finishClose(); } }

  overlay.classList.add("is-closing");
  overlay.addEventListener("animationend", safeClose, { once: true });
  setTimeout(safeClose, 300); // fallback for reduced-motion
}

function showFormError(msg) {
  const err = document.getElementById("form-error");
  if (!err) return;
  err.textContent = msg;
  err.hidden = false;
}

/* ── Form submit handler ── */

function onFormSubmit(e) {
  e.preventDefault();

  const description = document.getElementById("form-description")?.value.trim();
  const amount      = parseFloat(document.getElementById("form-amount")?.value);
  const date        = document.getElementById("form-date")?.value;
  const type        = document.getElementById("form-type")?.value;
  const category    = document.getElementById("form-category")?.value;

  if (!description) { showFormError("Description is required."); return; }
  if (!amount || amount <= 0 || isNaN(amount)) { showFormError("Enter a valid amount greater than 0."); return; }
  if (!date) { showFormError("Date is required."); return; }

  if (editingId !== null) {
    handleEditTransaction(editingId, { description, amount, date, type, category });
  } else {
    handleAddTransaction({ description, amount, date, type, category });
  }
  closeModal();
}

/* ── Debounce for search input ── */

function debounce(fn, delay = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/* ── Custom select dropdowns ── */

function setCustomSelect(container, value) {
  const option = container.querySelector(`.custom-select-option[data-value="${value}"]`);
  if (!option) return;
  container.dataset.value = value;
  container.querySelector(".custom-select-value").textContent = option.textContent;
  container.querySelectorAll(".custom-select-option").forEach(o => o.classList.remove("selected"));
  option.classList.add("selected");
}

function resetCustomSelect(id) {
  const container = document.getElementById(id);
  if (!container) return;
  const first = container.querySelector(".custom-select-option");
  if (first) setCustomSelect(container, first.dataset.value);
}

function initCustomSelects() {
  document.querySelectorAll(".custom-select").forEach(container => {
    const trigger = container.querySelector(".custom-select-trigger");

    trigger.addEventListener("click", e => {
      e.stopPropagation();
      const isOpen = container.classList.contains("open");
      // Close all other open custom selects
      document.querySelectorAll(".custom-select.open").forEach(other => {
        if (other !== container) other.classList.remove("open");
      });
      container.classList.toggle("open", !isOpen);
    });

    container.querySelectorAll(".custom-select-option").forEach(option => {
      option.addEventListener("click", () => {
        setCustomSelect(container, option.dataset.value);
        container.classList.remove("open");
        applyFilters();
      });
    });
  });

  // Close all on outside click
  document.addEventListener("click", () => {
    document.querySelectorAll(".custom-select.open").forEach(c => c.classList.remove("open"));
  });
}

/* ── Attach all event listeners ── */

function attachEventListeners() {
  // Search
  document.getElementById("search-input")
    ?.addEventListener("input", debounce(applyFilters));

  // Date range + amount range
  ["filter-date-from", "filter-date-to", "filter-amount-min", "filter-amount-max"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", debounce(applyFilters));
  });

  // Reset all filters (panel button)
  document.getElementById("clear-all-filters")?.addEventListener("click", () => {
    ["search-input", "filter-date-from", "filter-date-to", "filter-amount-min", "filter-amount-max"]
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
    ["filter-type", "filter-category", "sort-select"].forEach(id => resetCustomSelect(id));
    applyFilters();
  });

  // Filter panel toggle
  const advToggle = document.getElementById("advanced-filters-toggle");
  const advRow    = document.getElementById("advanced-filters-row");

  advToggle?.addEventListener("click", () => {
    const isOpen = advRow.classList.contains("is-open");
    advRow.classList.toggle("is-open", !isOpen);
    advToggle.setAttribute("aria-expanded", String(!isOpen));
    updateFilterBtnLabel();
  });

  // Export CSV button
  document.getElementById("export-csv-btn")?.addEventListener("click", () => {
    const btn = document.getElementById("export-csv-btn");
    exportCSV();
    if (btn && !btn.classList.contains("exported")) {
      const orig = btn.textContent;
      btn.textContent = "✓ Exported!";
      btn.classList.add("exported");
      setTimeout(() => { btn.textContent = orig; btn.classList.remove("exported"); }, 1500);
    }
  });

  // Add Transaction button
  document.getElementById("add-transaction-btn")
    ?.addEventListener("click", openModal);

  // Modal close / cancel
  document.getElementById("modal-close")?.addEventListener("click",  closeModal);
  document.getElementById("modal-cancel")?.addEventListener("click", closeModal);

  // Close on overlay backdrop click
  document.getElementById("modal-overlay")?.addEventListener("click", e => {
    if (e.target === e.currentTarget) closeModal();
  });

  // Close on Escape key
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeModal();
  });

  // Form submit
  document.getElementById("transaction-form")
    ?.addEventListener("submit", onFormSubmit);
}

/* ── Dark Mode ── */

const DARK_MODE_KEY = "fintrack_darkmode";

const DM_ICON_MOON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
const DM_ICON_SUN  = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;

function updateDarkModeLabel(on) {
  // Header button: moon shown in light mode (click to go dark), sun shown in dark mode (click to go light)
  const btn = document.getElementById("header-dm-btn");
  if (btn) btn.innerHTML = on ? DM_ICON_SUN : DM_ICON_MOON;
}

function applyDarkMode(on) {
  document.body.classList.toggle("dark-mode", on);
  localStorage.setItem(DARK_MODE_KEY, on);
  updateDarkModeLabel(on);
  renderMonthlyChart(transactions);
  renderDoughnutChart(transactions);
  renderCategoryBarChart(transactions);
}

function initDarkMode() {
  const isDark = localStorage.getItem(DARK_MODE_KEY) === "true";
  if (isDark) document.body.classList.add("dark-mode");
  updateDarkModeLabel(isDark);

  // Header icon button
  document.getElementById("header-dm-btn")?.addEventListener("click", () => {
    applyDarkMode(!document.body.classList.contains("dark-mode"));
    const btn = document.getElementById("header-dm-btn");
    if (btn) {
      btn.classList.remove("dm-spin");
      requestAnimationFrame(() => btn.classList.add("dm-spin"));
      btn.addEventListener("animationend", () => btn.classList.remove("dm-spin"), { once: true });
    }
  });
}

/* ── CSV Export ── */

function formatDateCSV(dateStr) {
  const [y, m, d] = dateStr.split("-");
  return `${d}-${m}-${y}`;
}

function exportCSV() {
  const filters  = getFilters();
  const filtered = filterTransactions(transactions, filters);

  if (filtered.length === 0) {
    showToast("⚠️ No transactions to export.");
    return;
  }

  const header = ["Date", "Description", "Category", "Type", "Amount"];
  const rows   = filtered.map(t => [
    formatDateCSV(t.date),
    `"${t.description.replace(/"/g, '""')}"`,
    t.category,
    t.type,
    t.amount,
  ]);

  const csv  = [header, ...rows].map(r => r.join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = "fintrack_transactions.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(`✅ Exported ${filtered.length} transaction${filtered.length !== 1 ? "s" : ""} successfully`);
}

/* ── Toast notification ── */

function showToast(message) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);

  // Trigger enter animation
  requestAnimationFrame(() => toast.classList.add("toast--visible"));

  setTimeout(() => {
    toast.classList.remove("toast--visible");
    toast.addEventListener("transitionend", () => toast.remove(), { once: true });
  }, 3000);
}

/* ── Sidebar ── */

function initSidebar() {
  const sidebar   = document.getElementById("sidebar");
  const overlay   = document.getElementById("sidebar-overlay");
  const hamburger = document.getElementById("hamburger-btn");

  function openSidebar()  { sidebar.classList.add("open");    overlay.classList.add("visible"); }
  function closeSidebar() { sidebar.classList.remove("open"); overlay.classList.remove("visible"); }

  hamburger?.addEventListener("click", () => {
    sidebar.classList.contains("open") ? closeSidebar() : openSidebar();
  });

  overlay?.addEventListener("click", closeSidebar);

  // Map section ID → URL hash, and hash → section ID
  const HASH_MAP = {
    "overview-section":     "#overview",
    "transactions-section": "#transactions",
    "insights-section":     "#insights",
  };
  const ID_FROM_HASH = {
    "overview":     "overview-section",
    "transactions": "transactions-section",
    "insights":     "insights-section",
  };

  function setActiveLink(sectionId) {
    document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
    const match = document.querySelector(`.nav-link[data-section="${sectionId}"]`);
    if (match) match.classList.add("active");
  }

  function showSection(sectionId) {
    document.querySelectorAll(".page-section").forEach(s => s.classList.remove("is-active"));
    const target = document.getElementById(sectionId);
    if (target) target.classList.add("is-active");
    setActiveLink(sectionId);
    history.replaceState(null, "", HASH_MAP[sectionId] || "#overview");
    window.scrollTo({ top: 0 });

    // Re-render charts now that their canvas is visible
    if (sectionId === "overview-section") {
      renderMonthlyChart(transactions);
      renderDoughnutChart(transactions);
    } else if (sectionId === "insights-section") {
      renderCategoryBarChart(transactions);
    }
  }

  document.querySelectorAll(".nav-link[data-section]").forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      showSection(link.dataset.section);
      closeSidebar();
    });
  });

  // On load: read URL hash or default to overview
  const hash = location.hash.replace("#", "");
  showSection(ID_FROM_HASH[hash] || "overview-section");
}

/* ── DOMContentLoaded: boot sequence ── */

document.addEventListener("DOMContentLoaded", () => {
  initDarkMode();
  initRoles();           // roles.js — applies saved role + wires role switcher
  initCustomSelects();
  attachEventListeners();
  initSidebar();         // shows initial section (triggers chart render for visible section)
  refreshDashboard();    // renders summary cards, transactions, insights cards
});
