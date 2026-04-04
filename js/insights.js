// insights.js — Insight cards computation for FinTrack

const INSIGHT_ICONS = {
  topCategory: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>`,
  comparison:  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  daily:       `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  biggest:     `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 1 0 0 7h5a3.5 3.5 0 1 1 0 7H6"/></svg>`,
};

function renderInsights(transactions) {
  const grid = document.getElementById("insights-grid");
  if (!grid) return;

  const now            = new Date();
  const actualMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // Use the most recent month that has expense data as the reference "current month"
  const expenseMonthKeys = [
    ...new Set(transactions.filter(t => t.type === "expense").map(t => t.date.slice(0, 7)))
  ].sort().reverse();

  const thisMonthKey = expenseMonthKeys[0] || actualMonthKey;
  const [effYearStr, effMonthStr] = thisMonthKey.split("-");
  const effYear  = parseInt(effYearStr, 10);
  const effMonth = parseInt(effMonthStr, 10) - 1; // 0-indexed

  const isCurrentMonth = thisMonthKey === actualMonthKey;
  const daysPassed = isCurrentMonth
    ? now.getDate()
    : new Date(effYear, effMonth + 1, 0).getDate();

  const lastMonth     = effMonth === 0 ? 11 : effMonth - 1;
  const lastMonthYear = effMonth === 0 ? effYear - 1 : effYear;
  const lastMonthKey  = `${lastMonthYear}-${String(lastMonth + 1).padStart(2, "0")}`;

  const thisMonthExpenses = transactions.filter(
    t => t.type === "expense" && t.date.startsWith(thisMonthKey)
  );
  const lastMonthExpenses = transactions.filter(
    t => t.type === "expense" && t.date.startsWith(lastMonthKey)
  );
  const allExpenses = transactions.filter(t => t.type === "expense");
  const allExpenseTotal = allExpenses.reduce((s, t) => s + t.amount, 0);

  /* ── 1. Highest Spending Category ── */
  let topCategoryName  = "No data yet";
  let topCategoryValue = "";
  let topCategoryPct   = 0;

  if (allExpenses.length > 0) {
    const totals = {};
    allExpenses.forEach(({ category, amount }) => {
      totals[category] = (totals[category] || 0) + amount;
    });
    const topCat = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
    topCategoryName  = topCat[0];
    topCategoryValue = "₹" + topCat[1].toLocaleString("en-IN");
    topCategoryPct   = allExpenseTotal > 0 ? Math.round((topCat[1] / allExpenseTotal) * 100) : 0;
  }

  const topCategoryExtra = topCategoryName !== "No data yet" ? `
    <div class="insight-progress">
      <div class="insight-progress__bar">
        <div class="insight-progress__fill" style="width:${topCategoryPct}%;background:#4F46E5"></div>
      </div>
      <span class="insight-progress__label">${topCategoryPct}% of total expenses</span>
    </div>` : "";

  /* ── 2. Monthly Comparison ── */
  const thisTotal = thisMonthExpenses.reduce((s, t) => s + t.amount, 0);
  const lastTotal = lastMonthExpenses.reduce((s, t) => s + t.amount, 0);

  let comparisonValue = "No data yet";
  let comparisonDesc  = "";
  let comparisonColor = "";
  let comparisonExtra = "";

  if (thisTotal === 0 && lastTotal === 0) {
    comparisonValue = "No data yet";
  } else if (thisTotal === 0) {
    comparisonValue = "No data yet";
    comparisonDesc  = "No expenses this month";
  } else if (lastTotal === 0) {
    comparisonValue = "New month";
    comparisonDesc  = "No last month data";
  } else {
    const pct    = ((thisTotal - lastTotal) / lastTotal) * 100;
    const absPct = Math.abs(pct).toFixed(1);
    const fmtThis = "₹" + thisTotal.toLocaleString("en-IN");
    const fmtLast = "₹" + lastTotal.toLocaleString("en-IN");
    comparisonDesc = `Spent ${fmtThis} this month vs ${fmtLast} last month`;
    if (pct > 0) {
      comparisonValue = `↑ ${absPct}%`;
      comparisonColor = "color:#DC2626";
    } else if (pct < 0) {
      comparisonValue = `↓ ${absPct}%`;
      comparisonColor = "color:#16A34A";
    } else {
      comparisonValue = "0%";
    }

    const thisColor = pct > 0 ? "#DC2626" : "#16A34A";
    comparisonExtra = `
      <div class="insight-comparison-rows">
        <div class="insight-comparison-row">
          <span class="insight-comparison-label">Last Month</span>
          <span class="insight-comparison-value" style="color:#94A3B8">${fmtLast}</span>
        </div>
        <div class="insight-comparison-row">
          <span class="insight-comparison-label">This Month</span>
          <span class="insight-comparison-value" style="color:${thisColor}">${fmtThis}</span>
        </div>
      </div>`;
  }

  /* ── 3. Average Daily Spend ── */
  let avgDailyValue = "No data yet";
  let avgDailyDesc  = "";

  if (thisMonthExpenses.length > 0 && daysPassed > 0) {
    const avg = thisTotal / daysPassed;
    avgDailyValue = "₹" + Math.round(avg).toLocaleString("en-IN");
    avgDailyDesc  = "Daily average this month";
  }

  /* ── 4. Biggest Transaction This Month ── */
  let biggestValue = "No data yet";
  let biggestDesc  = "";

  if (thisMonthExpenses.length > 0) {
    const biggest = thisMonthExpenses.reduce(
      (max, t) => (t.amount > max.amount ? t : max),
      thisMonthExpenses[0]
    );
    biggestValue = "₹" + biggest.amount.toLocaleString("en-IN");
    biggestDesc  = biggest.description;
  }

  /* ── Card definitions ── */
  const cards = [
    {
      icon:  INSIGHT_ICONS.topCategory,
      label: "You Spent The Most On",
      value: topCategoryName,
      desc:  topCategoryValue,
      extra: topCategoryExtra,
    },
    {
      icon:  INSIGHT_ICONS.comparison,
      label: "Monthly Comparison",
      value: comparisonValue,
      desc:  comparisonDesc,
      style: comparisonColor,
      extra: comparisonExtra,
    },
    {
      icon:  INSIGHT_ICONS.daily,
      label: "Avg Daily Spend",
      value: avgDailyValue,
      desc:  avgDailyDesc,
    },
    {
      icon:  INSIGHT_ICONS.biggest,
      label: "Biggest Transaction",
      value: biggestValue,
      desc:  biggestDesc,
    },
  ];

  grid.innerHTML = cards.map(({ icon, label, value, desc, style = "", extra = "" }, i) => `
    <div class="insight-card" style="animation-delay:${0.05 + i * 0.08}s">
      <div class="insight-icon">${icon}</div>
      <div class="insight-label">${label}</div>
      <div class="insight-value" style="${style}">${value}</div>
      <div class="insight-desc">${desc}</div>
      ${extra}
    </div>
  `).join("");
}
