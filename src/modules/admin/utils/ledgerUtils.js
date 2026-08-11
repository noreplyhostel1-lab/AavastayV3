// src/modules/admin/utils/ledgerUtils.js

// Helper for formatting currency
export const formatINR = (n) => {
  const num = Number(n || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(num);
};

// Helper for current month
export const monthNow = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** Signed amount of a transaction (income positive, expense negative) */
export const signedAmount = (tx) => {
  const amt = Number(tx.amount || 0);
  return tx.type === 'income' ? amt : -amt;
};

/** Returns true when transaction counts as realised money */
export const isRealised = (tx) => tx.status === 'completed' || tx.status === 'approved';

// Compute summary stats for the dashboard
export const computeStats = (filteredTransactions) => {
  let inflow = 0, outflow = 0, pendingIn = 0, pendingOut = 0;
  let penaltyTotal = 0, maintenanceTotal = 0, rejected = 0;
  let categoryTotals = {};
  let methodTotals = {};
  let largestTx = null;
  let maxAmount = -1;

  filteredTransactions.forEach(tx => {
    const amt = Number(tx.amount || 0);
    if (isRealised(tx)) {
      if (tx.type === 'income') inflow += amt;
      if (tx.type === 'expense') {
        outflow += amt;
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + amt;
      }

      if (amt > maxAmount) {
        maxAmount = amt;
        largestTx = tx;
      }

      if (tx.category === 'Penalty Fee' || tx.category === 'Penalty') penaltyTotal += amt;
      if (tx.category === 'Maintenance' || tx.category === 'Repairs') maintenanceTotal += amt;

      const m = (tx.method || 'Other').trim() || 'Other';
      methodTotals[m] = (methodTotals[m] || 0) + 1;
    } else if (tx.status === 'pending' || tx.status === 'submitted') {
      if (tx.type === 'income') pendingIn += amt;
      if (tx.type === 'expense') pendingOut += amt;
    } else if (tx.status === 'rejected') {
      rejected++;
    }
  });

  let topCatName = 'None';
  let topCatAmount = 0;
  for (const [cat, amt] of Object.entries(categoryTotals)) {
    if (amt > topCatAmount) {
      topCatAmount = amt;
      topCatName = cat;
    }
  }

  let topMethod = '—';
  let topMethodCount = 0;
  for (const [m, c] of Object.entries(methodTotals)) {
    if (c > topMethodCount) { topMethodCount = c; topMethod = m; }
  }

  return {
    inflow, outflow, net: inflow - outflow,
    pendingIn, pendingOut, rejected,
    penaltyTotal, maintenanceTotal,
    topCatName, topCatAmount,
    largestTx, topMethod, topMethodCount,
    totalIncomeTx: inflow > 0 ? filteredTransactions.filter(t => isRealised(t) && t.type === 'income').length : 0
  };
};

// Compute chart data from transactions
export const buildChartData = (transactions) => {
  const map = new Map();
  let total = 0;
  for (const tx of transactions) {
    if (!isRealised(tx)) continue;
    const cat = tx.category || 'Uncategorized';
    const amt = tx.amount || 0;
    total += amt;
    map.set(cat, (map.get(cat) || 0) + amt);
  }
  const colors = ['#ea580c', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4'];
  const list = Array.from(map.entries()).map(([category, amount], i) => ({
    category, amount, percentage: total > 0 ? ((amount / total) * 100).toFixed(1) : '0.0', color: colors[i % colors.length]
  })).sort((a, b) => b.amount - a.amount);
  return { list, total };
};

// Export transactions to CSV
export const exportStatementCSV = (transactions) => {
  if (!transactions || transactions.length === 0) return;

  const headers = ['Date', 'Transaction ID', 'Type', 'Category', 'Amount', 'Method', 'Status', 'Hostel', 'Description', 'Running Balance'];
  const withBalance = computeRunningBalanceMap(transactions);

  const rows = transactions.map(tx => {
    return [
      new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      tx.transaction_id || tx.id || 'N/A',
      (tx.type || '').toUpperCase(),
      tx.category || 'N/A',
      tx.amount || 0,
      tx.method || 'N/A',
      (tx.status || '').toUpperCase(),
      tx.hostel || 'N/A',
      `"${(tx.description || '').replace(/"/g, '""')}"`,
      withBalance.get(tx.id ?? tx.transaction_id) ?? ''
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Ledger_Statement_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/** Running (closing) balance map per tx id, in chronological order. */
export const computeRunningBalanceMap = (transactions) => {
  const map = new Map();
  const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
  let running = 0;
  for (const tx of sorted) {
    if (isRealised(tx)) running += signedAmount(tx) || 0;
    const key = tx.id ?? tx.transaction_id;
    if (key != null) map.set(key, running);
  }
  return map;
};

/* ------------------------------------------------------------------ */
/* SMART SEARCH ENGINE                                                  */
/* ------------------------------------------------------------------ */

const MONTH_WORDS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11,
  dec: 12, december: 12
};

const METHOD_WORDS = {
  upi: 'upi', gpay: 'upi', phonepe: 'upi', paytm: 'upi',
  cash: 'cash', neft: 'bank transfer', transfer: 'bank transfer', bank: 'bank transfer',
  card: 'card', credit: 'card', debit: 'card'
};

const STATUS_WORDS = {
  done: 'completed', completed: 'completed', approved: 'approved', paid: 'completed',
  pending: 'pending', baaki: 'pending', due: 'pending', rejected: 'rejected', cancelled: 'rejected'
};

const TYPE_WORDS = {
  income: 'income', credit: 'income', received: 'income', in: 'income',
  expense: 'expense', debit: 'expense', spent: 'expense', out: 'expense', spend: 'expense'
};

const normalize = (s = '') => String(s).toLowerCase().trim();

/** Parses one smart-search token into a predicate. Returns null when it is a plain keyword. */
const parseToken = (token) => {
  const t = normalize(token);

  // >500, >=500, <500, <=500
  let m = t.match(/^([<>]=?)(\d+)$/);
  if (m) {
    const n = Number(m[2]);
    const op = m[1];
    return (tx) => {
      const amt = Number(tx.amount || 0);
      if (op === '>') return amt > n;
      if (op === '<') return amt < n;
      if (op === '>=') return amt >= n;
      return amt <= n;
    };
  }

  // 500-1000 (range)
  m = t.match(/^(\d+)-(\d+)$/);
  if (m) {
    const lo = Number(m[1]), hi = Number(m[2]);
    return (tx) => {
      const amt = Number(tx.amount || 0);
      return amt >= lo && amt <= hi;
    };
  }

  // 2025 (year) or 2025-01 (month)
  m = t.match(/^(\d{4})(?:-(\d{1,2}))?$/);
  if (m) {
    const year = Number(m[1]);
    const mon = m[2] ? Number(m[2]) : null;
    return (tx) => {
      const d = new Date(tx.date);
      if (d.getFullYear() !== year) return false;
      if (mon != null && d.getMonth() + 1 !== mon) return false;
      return true;
    };
  }

  // month word / month word + year
  m = t.match(/^([a-z]+)(?:\s?(\d{4}))?$/);
  if (m && MONTH_WORDS[m[1]]) {
    const mon = MONTH_WORDS[m[1]];
    const year = m[2] ? Number(m[2]) : null;
    return (tx) => {
      const d = new Date(tx.date);
      if (d.getMonth() + 1 !== mon) return false;
      if (year != null && d.getFullYear() !== year) return false;
      return true;
    };
  }

  if (STATUS_WORDS[t]) {
    const target = STATUS_WORDS[t];
    return (tx) => normalize(tx.status) === target;
  }

  if (TYPE_WORDS[t]) {
    const target = TYPE_WORDS[t];
    return (tx) => normalize(tx.type) === target;
  }

  if (METHOD_WORDS[t]) {
    const target = METHOD_WORDS[t];
    return (tx) => normalize(tx.method).includes(target);
  }

  return null;
};

/** Full smart query matcher. Query is split into tokens; ALL tokens must match (AND). */
export const smartMatch = (tx, rawQuery) => {
  const q = normalize(rawQuery);
  if (!q) return true;

  const tokens = q.split(/[\s,]+/).filter(Boolean);
  for (const token of tokens) {
    const predicate = parseToken(token);
    if (predicate) {
      if (!predicate(tx)) return false;
    } else {
      // Plain keyword: fuzzy contains across key text fields
      const haystack = normalize([
        tx.description, tx.category, tx.hostel, tx.method,
        tx.status, tx.transaction_id, tx.id, tx.type
      ].join(' '));
      const tokens2 = token.split(/-/);
      const hit = tokens2.some(k => k && k.length > 0 && haystack.includes(k));
      if (!hit) return false;
    }
  }
  return true;
};

/* ------------------------------------------------------------------ */
/* SMART INSIGHTS ENGINE                                                */
/* ------------------------------------------------------------------ */

export const computeInsights = (transactions, stats) => {
  const insights = [];
  const realised = transactions.filter(isRealised);
  const now = new Date();
  const currMonth = monthNow();

  // 1. Collection rate
  const totalIncome = stats.inflow + stats.pendingIn;
  if (totalIncome > 0) {
    const rate = (stats.inflow / totalIncome) * 100;
    insights.push({
      type: rate >= 95 ? 'good' : rate >= 80 ? 'warn' : 'bad',
      title: 'Collection Rate',
      text: `${rate.toFixed(1)}% of expected income is realised${stats.pendingIn > 0 ? ` — ${formatINR(stats.pendingIn)} still pending` : ''}.`,
      value: `${rate.toFixed(0)}%`
    });
  }

  // 2. Month-over-month income movement
  const monthTx = transactions.filter(t => t.date && t.date.startsWith(currMonth) && isRealised(t) && t.type === 'income');
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
  const prevTx = transactions.filter(t => t.date && t.date.startsWith(prevMonth) && isRealised(t) && t.type === 'income');
  const currTotal = monthTx.reduce((s, t) => s + Number(t.amount || 0), 0);
  const prevTotal = prevTx.reduce((s, t) => s + Number(t.amount || 0), 0);
  if (prevTotal > 0) {
    const delta = ((currTotal - prevTotal) / prevTotal) * 100;
    insights.push({
      type: delta >= 0 ? 'good' : 'warn',
      title: 'Income Momentum',
      text: `Income ${delta >= 0 ? 'up' : 'down'} ${Math.abs(delta).toFixed(1)}% vs last month${currTotal > 0 ? ` (${formatINR(currTotal)} this month)` : ''}.`,
      value: `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`
    });
  }

  // 3. Recurring expenses detection
  const expMap = new Map();
  for (const tx of realised) {
    if (tx.type !== 'expense') continue;
    const cat = normalize(tx.category);
    const amt = Number(tx.amount || 0);
    const month = (tx.date || '').slice(0, 7);
    const key = `${cat}|${Math.round(amt / 50) * 50}`;
    if (!expMap.has(key)) expMap.set(key, new Set());
    expMap.get(key).add(month);
  }
  const recurring = [];
  for (const [key, months] of expMap.entries()) {
    if (months.size >= 3) {
      const [cat, bucket] = key.split('|');
      recurring.push({ category: cat, amount: Number(bucket), months: months.size });
    }
  }
  recurring.sort((a, b) => b.months - a.months);
  if (recurring.length > 0) {
    const top = recurring.slice(0, 2);
    insights.push({
      type: 'info',
      title: 'Recurring Spend',
      text: `${top.map(r => `${r.category} (${formatINR(r.amount)})`).join(', ')} appear ${top[0].months} months in a row — likely fixed costs.`,
      value: `${recurring.length} pattern${recurring.length > 1 ? 's' : ''}`
    });
  }

  // 4. Largest expense
  if (stats.largestTx) {
    const isExp = stats.largestTx.type === 'expense';
    insights.push({
      type: 'info',
      title: isExp ? 'Biggest Expense' : 'Biggest Income',
      text: `${formatINR(stats.largestTx.amount)} (${stats.largestTx.category}) — ${stats.largestTx.description || 'no note'}`,
      value: formatINR(stats.largestTx.amount)
    });
  }

  // 5. Daily burn rate
  if (realised.length > 0 && stats.outflow > 0) {
    const dates = realised.map(t => new Date(t.date).getTime());
    const days = Math.max(1, Math.round((Math.max(...dates) - Math.min(...dates)) / 86400000));
    insights.push({
      type: 'info',
      title: 'Avg Daily Spend',
      text: `${formatINR(stats.outflow / days)} per day across ${days + 1} days of activity.`,
      value: formatINR(stats.outflow / days)
    });
  }

  // 6. Pending needs attention
  const pendingTotal = stats.pendingIn + stats.pendingOut;
  if (pendingTotal > 0) {
    insights.push({
      type: 'bad',
      title: 'Pending Volume',
      text: `${formatINR(pendingTotal)} caught in pending${stats.pendingIn > 0 ? ` (${formatINR(stats.pendingIn)} income)` : ''}${stats.pendingOut > 0 ? ` + ${formatINR(stats.pendingOut)} expense` : ''} — review needed.`,
      value: formatINR(pendingTotal)
    });
  }

  if (insights.length === 0) {
    insights.push({
      type: 'info',
      title: 'All Clear',
      text: 'No patterns detected in this view. Try expanding the date range for richer insights.',
      value: '—'
    });
  }

  return insights.slice(0, 5);
};

/* ------------------------------------------------------------------ */
/* CASH FLOW TREND (monthly)                                            */
/* ------------------------------------------------------------------ */

export const buildMonthlyTrend = (transactions, hostelFilter = 'all') => {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({
      key,
      label: d.toLocaleDateString('en-IN', { month: 'short' }),
      income: 0, expense: 0, net: 0
    });
  }
  const idx = new Map(months.map((m, i) => [m.key, i]));

  for (const tx of transactions) {
    if (!isRealised(tx)) continue;
    if (hostelFilter !== 'all' && tx.hostel !== hostelFilter) continue;
    const key = (tx.date || '').slice(0, 7);
    const i = idx.get(key);
    if (i == null) continue;
    const amt = Number(tx.amount || 0);
    if (tx.type === 'income') months[i].income += amt;
    else months[i].expense += amt;
  }
  for (const m of months) m.net = m.income - m.expense;
  return months;
};

/* ------------------------------------------------------------------ */
/* LEDGER HEALTH SCORE                                                  */
/* ------------------------------------------------------------------ */

export const computeHealthScore = (transactions, stats) => {
  const totalIncome = stats.inflow + stats.pendingIn;
  const collectionRate = totalIncome > 0 ? stats.inflow / totalIncome : 1;
  const pendingRatio = Math.min(1, (stats.pendingIn + stats.pendingOut) / Math.max(1, stats.inflow + stats.outflow + stats.pendingIn + stats.pendingOut));
  const positiveNet = stats.net >= 0;
  const realisedTx = transactions.filter(isRealised);
  const recency = 1;

  const score = Math.round(
    (collectionRate * 0.5 + (positiveNet ? 0.25 : 0.08) + (1 - pendingRatio) * 0.2 + recency * 0.05) * 100
  );
  return Math.min(100, Math.max(0, score));
};