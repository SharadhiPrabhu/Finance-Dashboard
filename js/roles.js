// roles.js — Role management for FinTrack

const ROLE_KEY     = "fintrack_role";
const DEFAULT_ROLE = "viewer";

const ROLE_ICON_ADMIN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>`;
const ROLE_ICON_VIEWER = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;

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
  if (headerLabel) headerLabel.innerHTML = isAdmin
    ? `${ROLE_ICON_ADMIN}<span>Admin</span>`
    : `${ROLE_ICON_VIEWER}<span>Viewer</span>`;

  // Mark active option in header dropdown
  document.querySelectorAll(".header-role-option").forEach(opt => {
    opt.classList.toggle("is-active", opt.dataset.role === role);
  });

}

/* ── Init: wire up dropdowns and apply saved role ── */

function initRoles() {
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
  applyRoleUI(getCurrentRole());
}
