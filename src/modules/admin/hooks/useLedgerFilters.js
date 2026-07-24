// src/modules/admin/hooks/useLedgerFilters.js
import { useState, useMemo } from 'react';
import { monthNow } from '../utils/ledgerUtils';

export function useLedgerFilters(transactions, availableHostels) {
  const [selectedHostel, setSelectedHostel] = useState('all');
  const [txTypeFilter, setTxTypeFilter] = useState('all'); 
  const [statusFilter, setStatusFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState(monthNow());
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('list'); 
  
  // ADVANCED FILTERS
  const [isAdvancedFiltersOpen, setIsAdvancedFiltersOpen] = useState(false);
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
      
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!tx.description.toLowerCase().includes(q) && !tx.category.toLowerCase().includes(q) && !tx.id.toLowerCase().includes(q)) return false;
      }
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
    filteredTransactions
  };
}
