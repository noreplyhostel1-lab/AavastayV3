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

// Compute summary stats for the dashboard
export const computeStats = (filteredTransactions) => {
  let inflow = 0, outflow = 0, pendingIn = 0, pendingOut = 0;
  let penaltyTotal = 0, maintenanceTotal = 0;
  let categoryTotals = {};

  filteredTransactions.forEach(tx => {
    if (tx.status === 'completed' || tx.status === 'approved') {
      if (tx.type === 'income') inflow += tx.amount;
      if (tx.type === 'expense') {
        outflow += tx.amount;
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
      }

      if (tx.category === 'Penalty Fee' || tx.category === 'Penalty') penaltyTotal += tx.amount;
      if (tx.category === 'Maintenance' || tx.category === 'Repairs') maintenanceTotal += tx.amount;
      
    } else if (tx.status === 'pending' || tx.status === 'submitted') {
      if (tx.type === 'income') pendingIn += tx.amount;
      if (tx.type === 'expense') pendingOut += tx.amount;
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

  return { 
    inflow, outflow, net: inflow - outflow, 
    pendingIn, pendingOut, 
    penaltyTotal, maintenanceTotal, 
    topCatName, topCatAmount 
  };
};

// Compute chart data from transactions
export const buildChartData = (transactions) => {
  const map = new Map();
  let total = 0;
  for (const tx of transactions) {
    if (tx.status !== 'completed' && tx.status !== 'approved') continue;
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
  if (!transactions || transactions.length === 0) {
    return;
  }

  // Define CSV headers
  const headers = [
    'Date',
    'Transaction ID',
    'Type',
    'Category',
    'Amount',
    'Method',
    'Status',
    'Hostel',
    'Description'
  ];

  // Map transactions to CSV rows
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
      `"${(tx.description || '').replace(/"/g, '""')}"` // Escape quotes for CSV
    ].join(',');
  });

  // Combine headers and rows
  const csvContent = [headers.join(','), ...rows].join('\n');
  
  // Create a Blob and trigger download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Ledger_Statement_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
