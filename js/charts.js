// charts.js — Chart.js rendering for FinTrack

const CHART_COLORS = {
  income:     "#16A34A",
  incomeBg:   "rgba(22,163,74,0.15)",
  expense:    "#DC2626",
  expenseBg:  "rgba(220,38,38,0.15)",
  muted:      "#94A3B8",
  border:     "#E2E8F0",
  categories: ["#4F46E5","#16A34A","#D97706","#DC2626","#0284C7","#7C3AED","#DB2777","#059669"],
};

// Shared Chart.js defaults
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.color = "#94A3B8";

// Track instances so we can destroy before re-render
let monthlyChartInstance = null;
let doughnutChartInstance = null;

/* ── Helpers ── */

function getLastThreeMonths() {
  const months = [];
  const now = new Date();
  for (let i = 2; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key:   `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("default", { month: "short", year: "numeric" }),
    });
  }
  return months;
}

function aggregateByMonth(transactions, months) {
  const income  = {};
  const expense = {};
  months.forEach(({ key }) => { income[key] = 0; expense[key] = 0; });

  transactions.forEach(({ date, amount, type }) => {
    const key = date.slice(0, 7); // "YYYY-MM"
    if (!(key in income)) return;
    if (type === "income")  income[key]  += amount;
    if (type === "expense") expense[key] += amount;
  });

  return {
    incomeData:  months.map(({ key }) => income[key]),
    expenseData: months.map(({ key }) => expense[key]),
  };
}

function aggregateExpenseByCategory(transactions) {
  const totals = {};
  transactions
    .filter(t => t.type === "expense")
    .forEach(({ category, amount }) => {
      totals[category] = (totals[category] || 0) + amount;
    });
  return totals;
}

/* ── renderMonthlyChart(transactions) ── */

function renderMonthlyChart(transactions) {
  const ctx = document.getElementById("monthly-chart");
  if (!ctx) return;

  if (monthlyChartInstance) {
    monthlyChartInstance.destroy();
    monthlyChartInstance = null;
  }

  const months = getLastThreeMonths();
  const { incomeData, expenseData } = aggregateByMonth(transactions, months);
  const labels = months.map(m => m.label);

  monthlyChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Income",
          data: incomeData,
          backgroundColor: CHART_COLORS.income,
          borderColor:     CHART_COLORS.income,
          borderWidth: 0,
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: "Expense",
          data: expenseData,
          backgroundColor: CHART_COLORS.expense,
          borderColor:     CHART_COLORS.expense,
          borderWidth: 0,
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          position: "top",
          align: "end",
          labels: {
            boxWidth: 12,
            boxHeight: 12,
            borderRadius: 3,
            useBorderRadius: true,
            padding: 16,
            font: { size: 12, weight: "500" },
          },
        },
        tooltip: {
          backgroundColor: "#0F172A",
          titleColor: "#F8FAFC",
          bodyColor: "#94A3B8",
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: ctx => ` ₹${ctx.parsed.y.toLocaleString("en-IN")}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { font: { size: 12 } },
        },
        y: {
          grid: { color: document.body.classList.contains("dark-mode") ? "#334155" : CHART_COLORS.border },
          border: { display: false, dash: [4, 4] },
          ticks: {
            font: { size: 11 },
            callback: v => "₹" + (v >= 1000 ? (v / 1000).toFixed(0) + "k" : v),
          },
          beginAtZero: true,
        },
      },
    },
  });
}

/* ── renderCategoryBarChart(transactions) ── */

let categoryBarChartInstance = null;

function renderCategoryBarChart(transactions) {
  const ctx = document.getElementById("category-bar-chart");
  if (!ctx) return;

  if (categoryBarChartInstance) {
    categoryBarChartInstance.destroy();
    categoryBarChartInstance = null;
  }

  // Aggregate expenses by category, take top 5
  const totals = {};
  transactions
    .filter(t => t.type === "expense")
    .forEach(({ category, amount }) => {
      totals[category] = (totals[category] || 0) + amount;
    });

  const sorted = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (sorted.length === 0) return;

  const labels = sorted.map(([cat]) => cat);
  const data   = sorted.map(([, amt]) => amt);
  const isDark = document.body.classList.contains("dark-mode");

  categoryBarChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: "rgba(79,70,229,0.8)",
        hoverBackgroundColor: "rgba(79,70,229,1)",
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#0F172A",
          titleColor: "#F8FAFC",
          bodyColor: "#94A3B8",
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: ctx => ` ₹${ctx.parsed.x.toLocaleString("en-IN")}`,
          },
        },
      },
      scales: {
        x: {
          grid: { color: isDark ? "#334155" : CHART_COLORS.border },
          border: { display: false },
          ticks: {
            font: { size: 11 },
            color: "#94A3B8",
            callback: v => "₹" + (v >= 1000 ? (v / 1000).toFixed(0) + "k" : v),
          },
          beginAtZero: true,
        },
        y: {
          grid: { display: false },
          border: { display: false },
          ticks: { font: { size: 12 }, color: isDark ? "#94A3B8" : "#334155" },
        },
      },
    },
  });
}

/* ── renderDoughnutChart(transactions) ── */

function renderDoughnutChart(transactions) {
  const ctx = document.getElementById("category-chart");
  if (!ctx) return;

  if (doughnutChartInstance) {
    doughnutChartInstance.destroy();
    doughnutChartInstance = null;
  }

  const totals = aggregateExpenseByCategory(transactions);
  const labels = Object.keys(totals);
  const data   = Object.values(totals);

  if (labels.length === 0) return;

  doughnutChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: CHART_COLORS.categories.slice(0, labels.length),
        borderColor:     "#FFFFFF",
        borderWidth: 3,
        hoverOffset: 8,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "65%",
      plugins: {
        legend: {
          position: "right",
          labels: {
            boxWidth: 12,
            boxHeight: 12,
            borderRadius: 3,
            useBorderRadius: true,
            padding: 12,
            font: { size: 12, weight: "500" },
          },
        },
        tooltip: {
          backgroundColor: "#0F172A",
          titleColor: "#F8FAFC",
          bodyColor: "#94A3B8",
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: ctx => {
              const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
              const pct   = ((ctx.parsed / total) * 100).toFixed(1);
              return ` ₹${ctx.parsed.toLocaleString("en-IN")} (${pct}%)`;
            },
          },
        },
      },
    },
  });
}
