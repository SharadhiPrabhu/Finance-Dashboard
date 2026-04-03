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

  // Delete buttons in table rows
  document.querySelectorAll(".td-actions").forEach(cell => {
    cell.style.display = isAdmin ? "" : "none";
  });

  // Actions column header
  const actionsCol = document.getElementById("actions-col");
  if (actionsCol) actionsCol.style.display = isAdmin ? "" : "none";

  // Role badge in header
  let badge = document.getElementById("role-badge");
  if (!badge) {
    badge = document.createElement("span");
    badge.id = "role-badge";
    badge.style.cssText = [
      "display:inline-flex",
      "align-items:center",
      "padding:6px 14px",
      "border-radius:20px",
      "font-size:13px",
      "font-weight:600",
      "margin-right:8px",
    ].join(";");
    const controls = document.querySelector(".header-controls");
    if (controls) controls.prepend(badge);
  }

  if (isAdmin) {
    badge.textContent = "Admin";
    badge.style.background = "#EEF2FF";
    badge.style.color      = "#4F46E5";
  } else {
    badge.textContent = "Viewer";
    badge.style.background = "#F1F5F9";
    badge.style.color      = "#64748B";
  }

  // Sync dropdown to current role
  const switcher = document.getElementById("role-switcher");
  if (switcher && switcher.value !== role) switcher.value = role;
}

/* ── Init: wire up dropdown and apply saved role ── */

function initRoles() {
  const switcher = document.getElementById("role-switcher");
  if (switcher) {
    switcher.addEventListener("change", e => {
      setRole(e.target.value);
      // Re-render transactions so delete buttons appear/disappear
      if (typeof refreshDashboard === "function") refreshDashboard();
    });
  }

  // Apply saved or default role on load
  const saved = getCurrentRole();
  if (switcher) switcher.value = saved;
  applyRoleUI(saved);
}
