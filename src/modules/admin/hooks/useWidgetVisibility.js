// src/modules/admin/hooks/useWidgetVisibility.js
import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'adminLedgerWidgets_v1';

const DEFAULT_WIDGETS = {
  inflow: true,
  outflow: true,
  net: true,
  pending: true,
  penalty: false,
  maintenance: false,
  topExpense: false,
  health: true,
  collection: false,
  avgDaily: false,
  largestTx: false
};

export function useWidgetVisibility() {
  const [visibleWidgets, setVisibleWidgets] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure all default keys exist in parsed to prevent missing keys on updates
        return { ...DEFAULT_WIDGETS, ...parsed };
      }
    } catch (err) {
      console.warn('Failed to parse widget visibility from localStorage, reverting to defaults', err);
    }
    return DEFAULT_WIDGETS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(visibleWidgets));
    } catch (err) {
      console.warn('Failed to save widget visibility to localStorage', err);
    }
  }, [visibleWidgets]);

  const toggleWidget = useCallback((key) => {
    setVisibleWidgets(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  return { visibleWidgets, toggleWidget };
}
