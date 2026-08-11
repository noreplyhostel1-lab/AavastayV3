// src/modules/admin/constants/ledgerConstants.js

export const CATEGORIES = [
  'Penalty Fee',
  'Maintenance',
  'Utility Bill',
  'Petty Cash',
  'Refund',
  'Marketing',
  'Other'
];

export const PAYMENT_METHODS = [
  'UPI',
  'Bank Transfer / NEFT',
  'Cash',
  'Card'
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'amount_high', label: 'Highest Amount' },
  { value: 'amount_low', label: 'Lowest Amount' }
];

export const WIDGET_DEFINITIONS = [
  { key: 'inflow', label: 'Total Income' },
  { key: 'outflow', label: 'Total Expense' },
  { key: 'net', label: 'Total Balance' },
  { key: 'pending', label: 'Pending (Needs Review)' },
  { key: 'penalty', label: 'Penalties Collected' },
  { key: 'maintenance', label: 'Maintenance Spent' },
  { key: 'topExpense', label: 'Top Expense Category' },
  { key: 'health', label: 'Ledger Health Score' },
  { key: 'collection', label: 'Collection Rate' },
  { key: 'avgDaily', label: 'Avg Daily Spend' },
  { key: 'largestTx', label: 'Largest Transaction' }
];

/** Search syntax cheat-sheet shown under the smart search box */
export const SMART_SEARCH_HINTS = [
  'upi', 'cash', '>500', '<1000', '500-2500', 'jan', '2025-01', 'pending', 'maintenance'
];