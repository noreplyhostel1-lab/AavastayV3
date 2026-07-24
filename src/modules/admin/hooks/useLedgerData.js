// src/modules/admin/hooks/useLedgerData.js
import { useState, useCallback } from 'react';
import { getAdminLedger, addLedgerTransaction } from '@/services/financeService';

export function useLedgerData() {
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getAdminLedger();
      setTransactions(data || []);
    } catch (err) {
      console.error('Error fetching ledger:', err);
      throw err; // Let the caller handle the toast
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSaveTransaction = useCallback(async (formData) => {
    const { 
      amount, 
      date, 
      category, 
      type, 
      method, 
      hostelId, 
      description 
    } = formData;

    // Sanitization and validation
    const cleanAmount = Number(amount);
    if (!cleanAmount || isNaN(cleanAmount) || cleanAmount <= 0) {
      throw new Error('Enter a valid positive amount.');
    }
    if (!date) {
      throw new Error('Enter a valid date.');
    }
    if (!category) {
      throw new Error('Select a category.');
    }

    const cleanDescription = description ? description.trim() : null;

    setIsSubmitting(true);
    try {
      await addLedgerTransaction({
        p_hostel_id: hostelId === 'all' || !hostelId ? null : hostelId,
        p_type: type,
        p_category: category,
        p_amount: cleanAmount,
        p_description: cleanDescription,
        p_payment_method: method,
        p_date: new Date(date).toISOString()
      });
      
      await fetchTransactions(); // Refresh data
    } catch (err) {
      console.error('Error saving transaction:', err);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }, [fetchTransactions]);

  return {
    transactions,
    isLoading,
    isSubmitting,
    fetchTransactions,
    handleSaveTransaction
  };
}
