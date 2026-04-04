// roles.js — Role management for FinTrack

const ROLE_KEY     = "fintrack_role";
const DEFAULT_ROLE = "viewer";

/* ── getCurrentRole() ── */

function getCurrentRole() {
  return localStorage.getItem(ROLE_KEY) || DEFAULT_ROLE;
}

/* ── setRole(role) ── */

function setRole(role) {
  if (role !== "admin" && role !== "viewer") return;
  localStorage.setItem(ROLE_KEY, role);
  applyRoleUI(role);
}

/* ── applyRoleUI(role) ── */

function applyRoleUI(role) {
  const isAdmin = role === "admin";

  // Add Transaction button
  const addBtn = document.getElementById("add-transaction-btn");
  if (addBtn) addBtn.style.display = isAdmin ? "" : "none";

  // Delete/edit buttons in table rows
  document.querySelectorAll(".td-actions").forEach(cell => {
    cell.style.display = isAdmin ? "" : "none";
  });

  // Actions column header
  const actionsCol = document.getElementById("actions-col");
  if (actionsCol) actionsCol.style.display = isAdmin ? "" : "none";

  // Header role label
  const headerLabel = document.getElementById("header-role-label");
  if (headerLabel) headerLabel.textContent = isAdmin ? "👑 Admin" : "👁 Viewer";

  // Mark active option in header dropdown
  document.querySelectorAll(".header-role-option").forEach(opt => {
    opt.classList.toggle("is-active", opt.dataset.role === role);
  });

  // Sync sidebar dropdown
  const switcher = document.getElementById("role-switcher");
  if (switcher && switcher.value !== role) switcher.value = role;
}

/* ── Init: wire up dropdowns and apply saved role ── */

function initRoles() {
  // Sidebar dropdown
  const switcher = document.getElementById("role-switcher");
  if (switcher) {
    switcher.addEventListener("change", e => {
      setRole(e.target.value);
      if (typeof refreshDashboard === "function") refreshDashboard();
    });
  }

  // Header role dropdown
  const trigger = document.getElementById("header-role-trigger");
  const menu    = document.getElementById("header-role-menu");

  trigger?.addEventListener("click", e => {
    e.stopPropagation();
    const isOpen = !menu.hidden;
    menu.hidden = isOpen;
    trigger.setAttribute("aria-expanded", String(!isOpen));
  });

  document.querySelectorAll(".header-role-option").forEach(opt => {
    opt.addEventListener("click", () => {
      setRole(opt.dataset.role);
      menu.hidden = true;
      trigger?.setAttribute("aria-expanded", "false");
      if (typeof refreshDashboard === "function") refreshDashboard();
    });
  });

  // Close dropdown when clicking outside
  document.addEventListener("click", () => {
    if (menu && !menu.hidden) {
      menu.hidden = true;
      trigger?.setAttribute("aria-expanded", "false");
    }
  });

  // Apply saved or default role on load
  const saved = getCurrentRole();
  if (switcher) switcher.value = saved;
  applyRoleUI(saved);
}
