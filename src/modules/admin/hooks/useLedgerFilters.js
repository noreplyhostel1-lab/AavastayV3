// src/modules/admin/hooks/useLedgerFilters.js
import { useState, useMemo } from 'react';
import { monthNow, smartMatch } from '../utils/ledgerUtils';

export const DATE_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'last30', label: 'Last 30 Days' },
  { id: 'quarter', label: 'This Quarter' },
  { id: 'year', label: 'This Year' }
];

export function useLedgerFilters(transactions, availableHostels) {
  const [selectedHostel, setSelectedHostel] = useState('all');
  const [txTypeFilter, setTxTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState(monthNow());
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [activePreset, setActivePreset] = useState('all');

  // ADVANCED FILTERS
  const [isAdvancedFiltersOpen, setIsAdvancedFiltersOpen] = useState(false);
  const [isDateRangeApplied, setIsDateRangeApplied] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Generate last 6 months for dropdown
  const recentMonths = useMemo(() => {
    const list = [{ value: 'all', label: 'All Time' }];
    for (let i = 0; i < 6; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      list.push({ value: val, label });
    }
    return list;
  }, []);

  /** Apply a quick date preset chip. */
  const applyPreset = (presetId) => {
    setActivePreset(presetId);
    setIsDateRangeApplied(false);
    const now = new Date();

    if (presetId === 'all') {
      setMonthFilter('all');
      setDateFrom('');
      setDateTo('');
    } else if (presetId === 'thisMonth') {
      setMonthFilter(monthNow());
      setDateFrom('');
      setDateTo('');
    } else if (presetId === 'last30') {
      setMonthFilter('all');
      const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
      setDateFrom(from.toISOString().slice(0, 10));
      setDateTo('');
    } else if (presetId === 'quarter') {
      setMonthFilter('all');
      const qStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
      setDateFrom(qStart.toISOString().slice(0, 10));
      setDateTo('');
    } else if (presetId === 'year') {
      setMonthFilter('all');
      setDateFrom(`${now.getFullYear()}-01-01`);
      setDateTo('');
    }
  };

  // Filter Data
  const filteredTransactions = useMemo(() => {
    let filtered = transactions.filter(tx => {
      if (selectedHostel !== 'all' && tx.hostel !== availableHostels.find(h => h.id === selectedHostel)?.name && tx.hostel !== 'All Hostels') return false;
      if (txTypeFilter !== 'all' && tx.type !== txTypeFilter) return false;
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
      if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;

      if (minAmount && tx.amount < Number(minAmount)) return false;
      if (maxAmount && tx.amount > Number(maxAmount)) return false;

      if (dateFrom && new Date(tx.date) < new Date(dateFrom)) return false;
      if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        if (new Date(tx.date) > toDate) return false;
      }

      if (searchQuery && !smartMatch(tx, searchQuery)) return false;
      return true;
    });

    // Apply Sorting
    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.date) - new Date(b.date);
        case 'amount_high':
          return b.amount - a.amount;
        case 'amount_low':
          return a.amount - b.amount;
        case 'newest':
        default:
          return new Date(b.date) - new Date(a.date);
      }
    });
  }, [
    selectedHostel, txTypeFilter, statusFilter, monthFilter, searchQuery,
    categoryFilter, minAmount, maxAmount, dateFrom, dateTo, sortBy,
    transactions, availableHostels
  ]);

  // Manual date range overrides the active preset chip
  const overridePreset = !!dateFrom || !!dateTo;

  return {
    selectedHostel, setSelectedHostel,
    txTypeFilter, setTxTypeFilter,
    statusFilter, setStatusFilter,
    monthFilter, setMonthFilter,
    searchQuery, setSearchQuery,
    viewMode, setViewMode,
    isAdvancedFiltersOpen, setIsAdvancedFiltersOpen,
    dateFrom, setDateFrom,
    dateTo, setDateTo,
    categoryFilter, setCategoryFilter,
    minAmount, setMinAmount,
    maxAmount, setMaxAmount,
    sortBy, setSortBy,
    recentMonths,
    applyPreset, activePreset,
    DATE_PRESETS,
    overridePreset,
    filteredTransactions
  };
}