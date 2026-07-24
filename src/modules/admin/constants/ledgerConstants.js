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
];
