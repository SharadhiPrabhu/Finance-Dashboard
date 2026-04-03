# FinTrack — Personal Finance Dashboard

A clean, responsive personal finance dashboard to track income, expenses, and spending patterns — built with zero dependencies beyond Chart.js.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Markup | HTML5 (semantic) |
| Styling | CSS3 (custom, no framework) |
| Logic | Vanilla JavaScript (ES6+) |
| Charts | Chart.js 4.4 (CDN) |
| Font | Inter — Google Fonts |

---

## Getting Started

No build step. No install.

1. Clone or download the repository
2. Open `index.html` in any modern browser

```
open index.html
```

That's it.

---

## Features

- **Summary Cards** — Live totals for Balance, Income, and Expenses with animated count-up on load
- **Monthly Bar Chart** — Side-by-side Income vs Expense for the last 3 months
- **Expense Doughnut Chart** — Breakdown by category with percentage tooltips
- **Insight Cards** — Top spending category, month-over-month comparison, average daily spend, biggest transaction
- **Transaction Table** — Full list with date, description, category badge, type badge, and colour-coded amounts
- **Search** — Real-time debounced search by description
- **Filters** — Filter by type (income/expense) and category
- **Sort** — By date (newest/oldest) or amount (high/low)
- **Add Transaction** — Modal form with validation; persists to localStorage
- **Delete Transaction** — Per-row delete (admin only); persists to localStorage
- **Role Switcher** — Toggle between Admin (read/write) and Viewer (read-only) roles
- **Persistent State** — Transactions and role saved to localStorage; survive page refresh
- **Responsive Design** — Table transforms to card list on mobile; all grids reflow at 768px and 1024px

---

## Folder Structure

```
finance-dashboard/
├── index.html           # Shell — layout, sections, modal
├── css/
│   └── styles.css       # Full design system, components, responsive
├── js/
│   ├── data.js          # 30 mock transactions (INR, last 3 months)
│   ├── charts.js        # renderMonthlyChart(), renderDoughnutChart()
│   ├── transactions.js  # renderTransactions(), filterTransactions(),
│   │                    # handleAddTransaction(), handleDeleteTransaction()
│   ├── insights.js      # renderInsights() — 4 computed insight cards
│   ├── roles.js         # getCurrentRole(), setRole(), applyRoleUI(), initRoles()
│   └── app.js           # Entry point — boot sequence, event listeners, refreshDashboard()
└── README.md
```

---

## Design Decisions

**Why Indigo (`#4F46E5`) as the primary colour**
Indigo sits between blue (trust, stability — conventional for finance) and violet (modern, premium). It avoids the overused banking blues while still reading as professional and reliable. The lighter tint (`#EEF2FF`) works cleanly as a hover/active surface without adding visual noise.

**Why Inter**
Inter was designed specifically for screen readability at small sizes — critical for dense data tables and number-heavy UIs. Its tabular numeral variant keeps columns aligned without layout shifts as numbers animate. It is neutral enough to not compete with the data itself.

**Why no framework**
The entire UI can be expressed in straightforward DOM manipulation and CSS. Adding React or Vue would introduce a build pipeline, a virtual DOM, and hundreds of kilobytes of runtime for a single-page app with no routing and no shared component state. Vanilla JS keeps the project portable — open the file, it works.

---

## Mock Data

`js/data.js` contains 30 realistic transactions spanning January–March 2026 in Indian Rupees:

- **Income sources:** Monthly salary (₹85,000 × 3) + 3 freelance projects (₹22k, ₹8k, ₹35k)
- **Expense categories:** Food, Rent (₹18,000/month), Transport, Shopping, Entertainment, Healthcare
- **Total income:** ₹3,20,000 — **Total expenses:** ₹62,706 — **Net balance:** ₹2,57,294

Any transactions added via the form are saved to localStorage and merged with this dataset on next load.
