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
    search:    (document.getElementById("search-input")?.value    || "").trim(),
    category:  document.getElementById("filter-category")?.value  || "all",
    type:      document.getElementById("filter-type")?.value      || "all",
    sort:      document.getElementById("sort-select")?.value      || "date-desc",
    dateFrom:  document.getElementById("filter-date-from")?.value || "",
    dateTo:    document.getElementById("filter-date-to")?.value   || "",
    amountMin: document.getElementById("filter-amount-min")?.value || "",
    amountMax: document.getElementById("filter-amount-max")?.value || "",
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
    type:      () => { const el = document.getElementById("filter-type");     if (el) el.value = "all"; },
    category:  () => { const el = document.getElementById("filter-category"); if (el) el.value = "all"; },
    dateFrom:  () => { const el = document.getElementById("filter-date-from"); if (el) el.value = ""; },
    dateTo:    () => { const el = document.getElementById("filter-date-to");   if (el) el.value = ""; },
    amountMin: () => { const el = document.getElementById("filter-amount-min"); if (el) el.value = ""; },
    amountMax: () => { const el = document.getElementById("filter-amount-max"); if (el) el.value = ""; },
  };
  if (map[key]) { map[key](); applyFilters(); }
}

function applyFilters() {
  const filters  = getFilters();
  const filtered = filterTransactions(transactions, filters);
  renderTransactions(filtered);
  renderFilterTags(filters);
}

/* ── Central refresh — called after every mutation ── */

function refreshDashboard() {
  const filters  = getFilters();
  const filtered = filterTransactions(transactions, filters);

  renderSummaryCards(transactions);         // summary always uses full list
  renderMonthlyChart(transactions);
  renderDoughnutChart(transactions);
  renderInsights(transactions);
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
  if (!overlay) return;
  overlay.hidden = true;
  editingId = null;
  document.getElementById("transaction-form")?.reset();
  // Reset modal title back to add mode
  document.getElementById("modal-title").textContent        = "Add Transaction";
  document.querySelector("#transaction-form .btn-primary").textContent = "Add Transaction";
  const err = document.getElementById("form-error");
  if (err) { err.hidden = true; err.textContent = ""; }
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

/* ── Attach all event listeners ── */

function attachEventListeners() {
  // Search
  document.getElementById("search-input")
    ?.addEventListener("input", debounce(applyFilters));

  // Dropdowns
  ["filter-category", "filter-type", "sort-select"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", applyFilters);
  });

  // Date range + amount range
  ["filter-date-from", "filter-date-to", "filter-amount-min", "filter-amount-max"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", debounce(applyFilters));
  });

  // Clear all filters
  document.getElementById("clear-all-filters")?.addEventListener("click", () => {
    ["search-input", "filter-date-from", "filter-date-to", "filter-amount-min", "filter-amount-max"]
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
    ["filter-type", "filter-category"]
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = "all"; });
    applyFilters();
  });

  // Advanced filters toggle
  const advToggle = document.getElementById("advanced-filters-toggle");
  const advRow    = document.getElementById("advanced-filters-row");
  advToggle?.addEventListener("click", () => {
    const isOpen = advRow.classList.contains("is-open");
    advRow.classList.toggle("is-open", !isOpen);
    advToggle.setAttribute("aria-expanded", String(!isOpen));
    advToggle.classList.toggle("active", !isOpen);
    advToggle.textContent = isOpen ? "⚙ Filters" : "⚙ Filters ✕";
  });

  // Export CSV button
  document.getElementById("export-csv-btn")
    ?.addEventListener("click", exportCSV);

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

function updateDarkModeLabel(on) {
  const label = document.getElementById("dark-mode-label");
  if (label) label.textContent = on ? "☀️ Light Mode" : "🌙 Dark Mode";
}

function initDarkMode() {
  const isDark = localStorage.getItem(DARK_MODE_KEY) === "true";
  const toggle = document.getElementById("dark-mode-toggle");
  if (isDark) document.body.classList.add("dark-mode");
  if (toggle) toggle.checked = isDark;
  updateDarkModeLabel(isDark);

  toggle?.addEventListener("change", e => {
    const on = e.target.checked;
    document.body.classList.toggle("dark-mode", on);
    localStorage.setItem(DARK_MODE_KEY, on);
    updateDarkModeLabel(on);
    // Re-render charts so grid color updates
    renderMonthlyChart(transactions);
    renderDoughnutChart(transactions);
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

  // Set exactly one nav link as active
  function setActiveLink(sectionId) {
    document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
    const match = document.querySelector(`.nav-link[data-section="${sectionId}"]`);
    if (match) match.classList.add("active");
  }

  // On click: immediately highlight + smooth scroll.
  // Lock observer for 1s so it doesn't fight the programmatic scroll.
  const sectionIds = ["summary-section", "transactions-section", "insights-section"];
  let scrollLockTimer = null;
  let lockedSection   = null;

  document.querySelectorAll(".nav-link[data-section]").forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      const id     = link.dataset.section;
      const target = document.getElementById(id);
      if (target) {
        setActiveLink(id);
        lockedSection = id;
        clearTimeout(scrollLockTimer);
        scrollLockTimer = setTimeout(() => { lockedSection = null; }, 1000);
        target.scrollIntoView({ behavior: "smooth" });
      }
      closeSidebar();
    });
  });

  // Scroll spy: track intersectionRatio for each section.
  // Pick the section with the highest ratio — works for any section height.
  const ratios = {};
  sectionIds.forEach(id => { ratios[id] = 0; });

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      ratios[entry.target.id] = entry.intersectionRatio;
    });

    // Don't override while a click-scroll is in progress
    if (lockedSection) return;

    let bestId = sectionIds[0], bestRatio = -1;
    sectionIds.forEach(id => {
      if (ratios[id] > bestRatio) { bestRatio = ratios[id]; bestId = id; }
    });

    if (bestRatio > 0) setActiveLink(bestId);
  }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1.0] });

  sectionIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });

  // Default: Overview active on load
  setActiveLink("summary-section");
}

/* ── DOMContentLoaded: boot sequence ── */

document.addEventListener("DOMContentLoaded", () => {
  initDarkMode();
  initSidebar();
  initRoles();           // roles.js — applies saved role + wires role switcher
  attachEventListeners();
  refreshDashboard();    // initial full render
});
