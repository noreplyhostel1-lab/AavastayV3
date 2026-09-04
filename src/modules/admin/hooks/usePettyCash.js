import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/services/supabase';
import { 
  getPettyCashAllocations, 
  getPettyCashExpenses, 
  getPettyCashSummary, 
  allocatePettyCash, 
  deletePettyCashAllocation, 
  reviewPettyCashExpense,
  getPettyCashBillSignedUrl
} from '@/services/financeService';
import { monthValueFromDate, monthNow } from '../utils/pettyCashConstants.jsx';
import { useSubscription } from '@/context/SubscriptionContext';

export const usePettyCash = (contextHostels) => {
  const { isHostelManaged } = useSubscription();
  const managedContextHostels = useMemo(() => (contextHostels || []).filter((h) => isHostelManaged(h.id)), [contextHostels, isHostelManaged]);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const showToast = (message, type = 'success') => setToast({ message, type });

  const [activeTab, setActiveTab] = useState('send_money');
  const [infoModal, setInfoModal] = useState(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyMessage, setBusyMessage] = useState('Updating Balance...');
  
  const [hostels, setHostels] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [replenishments, setReplenishments] = useState([]);
  const [reopeningExpenseId, setReopeningExpenseId] = useState(null);

  const [selectedHostel, setSelectedHostel] = useState('');
  const [month, setMonth] = useState(monthNow());
  const [amount, setAmount] = useState('');
  const [groupBy, setGroupBy] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState(new Set());

  const [recordsMonthFilter, setRecordsMonthFilter] = useState('all');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('All'); 
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [confirm, setConfirm] = useState({ open: false, title: '', message: '', confirmText: 'Confirm', onConfirm: () => {} });
  const closeConfirm = () => setConfirm({ open: false, title: '', message: '', confirmText: 'Confirm', onConfirm: () => {} });

  const [reject, setReject] = useState({ open: false, expenseId: null, reason: '' });
  const [billViewer, setBillViewer] = useState({ open: false, url: '', urls: [], activeIndex: 0, scale: 1 });
  const [memoViewer, setMemoViewer] = useState({ open: false, url: '', html: '', meta: '' });

  const [remainingCard, setRemainingCard] = useState({
    loading: false,
    remaining: null,
    base: 0,
    carry: 0,
    spent: 0,
    replenished: 0
  });

  const [visibleAllocationCount, setVisibleAllocationCount] = useState(5);
  const [visibleReplenishmentCount, setVisibleReplenishmentCount] = useState(6);

  // Computed Lookups
  const allocationById = useMemo(() => {
    const map = new Map();
    for (const a of (allocations || [])) {
      map.set(a.id, a);
    }
    return map;
  }, [allocations]);

  const hostelIdToName = useMemo(() => {
    const map = {};
    for (const h of (hostels || [])) {
      map[h.id] = h.name || 'Unnamed Hostel';
    }
    return map;
  }, [hostels]);

  const availableRecordMonths = useMemo(() => {
    const s = new Set();
    for (const a of (allocations || [])) {
      if (a.month_year) s.add(a.month_year);
    }
    for (const e of (expenses || [])) {
      const m = e.month_year || monthValueFromDate(e.expense_date || e.created_at);
      if (m) s.add(m);
    }
    for (const r of (replenishments || [])) {
      const m = monthValueFromDate(r.created_at);
      if (m) s.add(m);
    }
    return Array.from(s).sort().reverse();
  }, [allocations, expenses, replenishments]);

  const normalizedRecordsMonth = useMemo(() => {
    if (recordsMonthFilter && recordsMonthFilter !== 'all') return recordsMonthFilter;
    return 'all';
  }, [recordsMonthFilter]);

  const viewAllocations = useMemo(() => {
    return (allocations || []).filter(a => {
      if (!isHostelManaged(a.hostel_id)) return false;
      if (selectedHostel && String(a.hostel_id) !== String(selectedHostel)) return false;
      if (normalizedRecordsMonth !== 'all' && String(a.month_year) !== String(normalizedRecordsMonth)) return false;
      return true;
    });
  }, [allocations, selectedHostel, normalizedRecordsMonth, isHostelManaged]);

  const viewExpenses = useMemo(() => {
    return (expenses || []).filter(e => {
      const alloc = allocationById.get(e.allocation_id);
      const hostelId = alloc?.hostel_id || e.hostel_id;
      if (hostelId && !isHostelManaged(hostelId)) return false;
      if (selectedHostel) {
        if (alloc && String(alloc.hostel_id) !== String(selectedHostel)) return false;
        if (!alloc && String(e.hostel_id) !== String(selectedHostel)) return false;
      }
      if (normalizedRecordsMonth !== 'all') {
        const eMonth = e.month_year || alloc?.month_year || monthValueFromDate(e.expense_date || e.created_at);
        if (String(eMonth) !== String(normalizedRecordsMonth)) return false;
      }
      return true;
    });
  }, [expenses, selectedHostel, normalizedRecordsMonth, allocationById, isHostelManaged]);

  const viewReplenishments = useMemo(() => {
    return (replenishments || []).filter(r => {
      if (r.hostel_id && !isHostelManaged(r.hostel_id)) return false;
      if (selectedHostel && String(r.hostel_id) !== String(selectedHostel)) return false;
      if (normalizedRecordsMonth !== 'all') {
        const rMonth = monthValueFromDate(r.created_at);
        if (String(rMonth) !== String(normalizedRecordsMonth)) return false;
      }
      return true;
    });
  }, [replenishments, selectedHostel, normalizedRecordsMonth, isHostelManaged]);

  const summaryStats = useMemo(() => {
    const totalAllocated = viewAllocations.reduce((acc, a) => acc + Number(a.amount || a.allocated_amount || 0), 0);
    let approved = 0, submitted = 0, rejected = 0;
    for (const e of viewExpenses) {
      const s = String(e.status || '').toLowerCase();
      const amt = Number(e.amount || 0);
      if (s === 'approved') approved += amt;
      else if (s === 'submitted' || s === 'pending' || s === 'draft') submitted += amt;
      else if (s === 'rejected') rejected += amt;
    }
    const remaining = totalAllocated - approved;
    return { totalAllocated, approved, submitted, rejected, remaining };
  }, [viewAllocations, viewExpenses]);

  const expenseStats = useMemo(() => {
    let submitted = 0, approved = 0, rejected = 0;
    for (const e of viewExpenses) {
      const s = String(e.status || '').toLowerCase();
      if (s === 'submitted' || s === 'pending' || s === 'draft') submitted++;
      else if (s === 'approved') approved++;
      else if (s === 'rejected') rejected++;
    }
    return { total: viewExpenses.length, submitted, approved, rejected };
  }, [viewExpenses]);

  const filteredExpenses = useMemo(() => {
    return viewExpenses.filter(e => {
      if (filterCategory && String(e.category || '') !== filterCategory) return false;
      if (filterStatus !== 'All') {
        const s = String(e.status || '').toLowerCase();
        if (filterStatus === 'submitted' && s !== 'submitted' && s !== 'pending' && s !== 'draft') return false;
        if (filterStatus !== 'submitted' && s !== filterStatus) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const desc = String(e.description || '').toLowerCase();
        const cat = String(e.category || '').toLowerCase();
        const hName = String(hostelIdToName[allocationById.get(e.allocation_id)?.hostel_id || e.hostel_id] || '').toLowerCase();
        if (!desc.includes(q) && !cat.includes(q) && !hName.includes(q)) return false;
      }
      return true;
    });
  }, [viewExpenses, filterCategory, filterStatus, searchQuery, hostelIdToName, allocationById]);

  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / rowsPerPage));
  const pageSlice = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredExpenses.slice(start, start + rowsPerPage);
  }, [filteredExpenses, currentPage, rowsPerPage]);

  const allocationRows = useMemo(() => {
    if (!groupBy) {
      return viewAllocations.map(a => ({ kind: 'row', id: a.id, allocation: a }));
    }
    const map = new Map();
    for (const a of viewAllocations) {
      const key = `${a.hostel_id}||${a.month_year}`;
      if (!map.has(key)) {
        map.set(key, { key, hostel_id: a.hostel_id, month_year: a.month_year, total: 0, items: [] });
      }
      const g = map.get(key);
      g.total += Number(a.amount || a.allocated_amount || 0);
      g.items.push(a);
    }
    const out = [];
    for (const g of map.values()) {
      out.push({ kind: 'group', key: g.key, group: g });
      if (expandedGroups.has(g.key)) {
        for (const item of g.items) {
          out.push({ kind: 'child', parentKey: g.key, id: item.id, allocation: item });
        }
      }
    }
    return out;
  }, [viewAllocations, groupBy, expandedGroups]);

  const shouldVirtualizeHistorySections = normalizedRecordsMonth === 'all';
  const visibleAllocationRows = useMemo(() => {
    return shouldVirtualizeHistorySections
      ? allocationRows.slice(0, visibleAllocationCount)
      : allocationRows;
  }, [shouldVirtualizeHistorySections, allocationRows, visibleAllocationCount]);

  const visibleReplenishments = useMemo(() => {
    return shouldVirtualizeHistorySections
      ? viewReplenishments.slice(0, visibleReplenishmentCount)
      : viewReplenishments;
  }, [shouldVirtualizeHistorySections, viewReplenishments, visibleReplenishmentCount]);

  const hasMoreAllocationRows = shouldVirtualizeHistorySections && visibleAllocationRows.length < allocationRows.length;
  const hasMoreReplenishments = shouldVirtualizeHistorySections && visibleReplenishments.length < viewReplenishments.length;

  const handleAllocationHistoryScroll = (e) => {
    if (!hasMoreAllocationRows) return;
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 48) {
      setVisibleAllocationCount(prev => Math.min(prev + 5, allocationRows.length));
    }
  };

  const handleReplenishmentScroll = (e) => {
    if (!hasMoreReplenishments) return;
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 48) {
      setVisibleReplenishmentCount(prev => Math.min(prev + 5, viewReplenishments.length));
    }
  };

  // Actions & API Methods
  const resolveStorageUrl = async (rawUrl) => {
    if (!rawUrl) return '';
    if (String(rawUrl).startsWith('http://') || String(rawUrl).startsWith('https://')) return rawUrl;
    try {
      const signedUrl = await getPettyCashBillSignedUrl(rawUrl);
      if (!signedUrl) return rawUrl;
      return signedUrl;
    } catch (err) {
      return rawUrl;
    }
  };

  const loadAllocations = async (hostelId = '') => {
    if (hostelId && !isHostelManaged(hostelId)) { setAllocations([]); return; }
    try {
      const data = await getPettyCashAllocations(hostelId || null);
      // Defensive: filter to paid hostels even if backend leaks unpaid rows
      const filtered = Array.isArray(data) ? data.filter((a) => isHostelManaged(a.hostel_id)) : data;
      setAllocations(filtered || []);
    } catch (e) {
      console.warn('loadAllocations error:', e);
      setAllocations([]);
    }
  };

  const loadExpenses = async (hostelId = '') => {
    if (hostelId && !isHostelManaged(hostelId)) { setExpenses([]); return; }
    try {
      const data = await getPettyCashExpenses(hostelId || null, null);
      // Defensive: allocations map may contain unpaid hostels; will be filtered in viewExpenses via isHostelManaged
      setExpenses(data || []);
    } catch (e) {
      console.warn('loadExpenses error:', e);
      setExpenses([]);
    }
  };

  const loadReplenishments = async (hostelId = '') => {
    setReplenishments([]);
  };

  const loadRemainingAtWarden = async (hostelId, monthYear) => {
    const safeHostelId = String(hostelId || '').trim();
    if (!safeHostelId || !monthYear) return;
    if (!isHostelManaged(safeHostelId)) { setRemainingCard({ loading: false, remaining: null, base: 0, carry: 0, spent: 0, replenished: 0 }); return; }

    setRemainingCard(s => ({ ...s, loading: true }));
    try {
      const summaryData = await getPettyCashSummary(safeHostelId, monthYear);
      setRemainingCard({
          loading: false,
          remaining: summaryData.remaining_balance,
          base: summaryData.monthly_allocation,
          carry: summaryData.carry_forward,
          spent: summaryData.monthly_spent,
          replenished: 0
        });
    } catch (e) {
      setRemainingCard({ loading: false, remaining: null, base: 0, carry: 0, spent: 0, replenished: 0 });
    }
  };

  // Guard: never show unpaid hostel in internal list
  useEffect(() => {
    if (selectedHostel && !isHostelManaged(selectedHostel)) setSelectedHostel('');
  }, [selectedHostel, isHostelManaged]);

  const refreshAll = async (targetHostel = selectedHostel, targetMonth = month) => {
    // Defensive: block unpaid hostel id from triggering fetches
    if (targetHostel && !isHostelManaged(targetHostel)) return;
    setLoading(true);
    try {
      if (managedContextHostels && managedContextHostels.length > 0) {
        setHostels(managedContextHostels);
      }
      await loadAllocations(targetHostel);
      await loadExpenses(targetHostel);
      await loadReplenishments(targetHostel);
      if (targetHostel && targetMonth) {
        await loadRemainingAtWarden(targetHostel, targetMonth);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (managedContextHostels && managedContextHostels.length > 0) {
      setHostels(managedContextHostels);
    }
  }, [managedContextHostels]);

  useEffect(() => {
    refreshAll(selectedHostel, month);

    const channel = supabase.channel('admin_petty_cash_expenses_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'petty_cash_expenses' },
        () => {
          refreshAll(selectedHostel, month);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedHostel, month]);

  const handleAllocate = async (e) => {
    if (e) e.preventDefault();
    if (!selectedHostel) {
      showToast('Please select a target hostel', 'error');
      return;
    }
    if (!isHostelManaged(selectedHostel)) {
      showToast('This property requires an active paid plan.', 'error');
      return;
    }
    if (!month) {
      showToast('Please select a valid month', 'error');
      return;
    }
    const rawVal = String(amount || '').trim();
    const amt = Number(rawVal);
    if (!rawVal || isNaN(amt) || amt <= 0) {
      showToast('Please enter a valid allocation amount greater than ₹0', 'error');
      return;
    }

    const targetHostelObj = (hostels || []).find(h => h.id === selectedHostel);
    const hostelName = targetHostelObj ? targetHostelObj.name : 'Selected Hostel';

    setConfirm({
      open: true,
      title: 'Confirm Cash Assignment',
      message: `Are you sure you want to assign ₹${amt} to ${hostelName} for the month of ${month}? This will immediately increase the warden's available petty cash budget.`,
      confirmText: 'Yes, Send Cash',
      onConfirm: async () => {
        closeConfirm();
        const verifyAmt = Number(amount);
        if (isNaN(verifyAmt) || verifyAmt <= 0) {
          showToast('Cannot send ₹0 or negative amounts.', 'error');
          return;
        }
        setBusy(true);
        try {
          await allocatePettyCash(selectedHostel, month, verifyAmt);
          showToast(`Successfully assigned ₹${verifyAmt} to the warden's account`, 'success');
          setAmount('');
          await refreshAll(selectedHostel, month);
        } catch (err) {
          showToast(err?.message || 'Failed to assign money', 'error');
        } finally {
          setBusy(false);
        }
      }
    });
  };

  const handleDeleteAllocation = (allocationId) => {
    setConfirm({
      open: true,
      title: 'Remove Assigned Budget',
      message: 'Are you sure you want to remove this assigned amount? The warden balance will decrease by this exact amount.',
      confirmText: 'Remove Budget',
      onConfirm: async () => {
        closeConfirm();
        setBusy(true);
        try {
          await deletePettyCashAllocation(allocationId);
          showToast('Assigned budget removed successfully', 'success');
          await refreshAll();
        } catch (err) {
          showToast(err?.message || 'Removal failed', 'error');
        } finally {
          setBusy(false);
        }
      }
    });
  };

  const handleApproveExpense = async (expenseId) => {
    try {
      await reviewPettyCashExpense(expenseId, 'approved', null);
      showToast('Bill approved and deducted successfully.', 'success');
      refreshAll(selectedHostel, month);
    } catch (err) {
      showToast('Error approving bill.', 'error');
    }
  };

  const handleConfirmExpense = (expenseId) => {
    setConfirm({
      open: true,
      title: 'Confirm Approval',
      message: 'Are you sure you want to approve this bill? The amount will be deducted from the hostel allocation.',
      confirmText: 'Approve Bill',
      onConfirm: async () => {
        closeConfirm();
        await handleApproveExpense(expenseId);
      }
    });
  };

  const handleOpenReject = (expenseId) => {
    setReject({ open: true, expenseId, reason: '' });
  };

  const handleSubmitReject = async () => {
    if (!reject.expenseId) return;
    setReject(prev => ({ ...prev, isDeclining: true }));
    try {
      await reviewPettyCashExpense(reject.expenseId, 'rejected', reject.reason || 'Rejected by admin');
      showToast('Bill rejected.', 'success');
      setReject({ open: false, expenseId: null, reason: '', isDeclining: false });
      refreshAll(selectedHostel, month);
    } catch (err) {
      showToast('Error rejecting bill.', 'error');
      setReject(prev => ({ ...prev, isDeclining: false }));
    }
  };

  const handleReopenExpense = async (expenseId) => {
    setReopeningExpenseId(expenseId);
    try {
      await reviewPettyCashExpense(expenseId, 'submitted', null);
      showToast('Bill moved back to Pending.', 'success');
      setReopeningExpenseId(null);
      refreshAll(selectedHostel, month);
    } catch (err) {
      showToast('Error modifying bill.', 'error');
      setReopeningExpenseId(null);
    }
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Hostel', 'Description', 'Category', 'Amount (INR)', 'Status'];
    const rows = pageSlice.map(e => [
      e.expense_date || '',
      hostelIdToName[allocationById.get(e.allocation_id)?.hostel_id || e.hostel_id] || '',
      (e.description || '').replace(/"/g, '""'),
      e.category || '',
      Number(e.amount || 0).toFixed(2),
      e.status || ''
    ]);

    const csv = [
      headers.map(h => `"${h}"`).join(','),
      ...rows.map(r => r.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `petty-cash-bills-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const openBill = async (billUrlOrArray) => {
    setBusyMessage('Opening Attachment...');
    setBusy(true);
    try {
      let rawList = [];
      let submitter = '';
      if (Array.isArray(billUrlOrArray)) {
        rawList = billUrlOrArray;
      } else if (typeof billUrlOrArray === 'object' && billUrlOrArray !== null) {
        submitter = billUrlOrArray.submitted_by_name || '';
        if (billUrlOrArray.bill_urls && Array.isArray(billUrlOrArray.bill_urls) && billUrlOrArray.bill_urls.length > 0) {
          rawList = billUrlOrArray.bill_urls;
        } else if (billUrlOrArray.bill_url) {
          rawList = [billUrlOrArray.bill_url];
        }
      } else if (billUrlOrArray) {
        rawList = [billUrlOrArray];
      }
      if (rawList.length === 0) throw new Error('Bill URL missing');
      
      const resolvedList = [];
      for (const raw of rawList) {
        const r = await resolveStorageUrl(raw);
        if (r) resolvedList.push(r);
      }
      if (resolvedList.length === 0) throw new Error('Could not resolve signed URLs');
      setBillViewer({ open: true, url: resolvedList[0], urls: resolvedList, activeIndex: 0, scale: 1, submitter });
    } catch (err) {
      showToast('Could not load attachment image', 'error');
    } finally {
      setBusy(false);
      setTimeout(() => setBusyMessage('Updating Balance...'), 300);
    }
  };

  const openMemo = async (memoUrl, memoItems = null, exp = null) => {
    setBusyMessage('Opening Voucher...');
    setBusy(true);
    try {
      if (memoItems && Array.isArray(memoItems) && memoItems.length > 0) {
        const alloc = allocationById.get(exp?.allocation_id);
        const hostelName = hostelIdToName[alloc?.hostel_id || exp?.hostel_id] || 'Assigned Property';
        const submitterHtml = exp?.submitted_by_name ? ` <span class="hidden sm:inline">&nbsp;|&nbsp;</span><span class="sm:hidden"><br/></span> <strong style="color:#0f172a;">Submitted By:</strong> ${exp.submitted_by_name}` : '';
        let itemsHtml = `
          <div style="font-family: system-ui, -apple-system, sans-serif; padding: 0; color: #1e293b; max-width: 600px; margin: 0 auto; width: 100%; box-sizing: border-box;">
            <div style="border-bottom: 2px solid #ea580c; padding-bottom: 12px; margin-bottom: 15px;">
              <h2 style="margin: 0 0 8px 0; color: #ea580c; font-size: 1.15rem; font-weight: 800; line-height: 1.3;">🧾 Itemized Cash Voucher</h2>
              <p style="margin: 0; font-size: 0.75rem; color: #64748b; line-height: 1.6;"><strong style="color:#0f172a;">Hostel:</strong> ${hostelName} <span class="hidden sm:inline">&nbsp;|&nbsp;</span><span class="sm:hidden"><br/></span> <strong style="color:#0f172a;">Date:</strong> ${exp?.expense_date || '—'}${submitterHtml}</p>
            </div>
            <div style="overflow-x: auto;">
              <table style="width: 100%; min-width: 260px; border-collapse: collapse; font-size: 0.8rem;">
                <thead>
                  <tr style="background: #f8fafc; border-bottom: 2px solid #cbd5e1; text-align: left;">
                    <th style="padding: 8px 6px; color: #334155;">Description</th>
                    <th style="padding: 8px 6px; color: #334155; width: 40px; text-align: center;">Qty</th>
                    <th style="padding: 8px 6px; color: #334155; width: 80px; text-align: right;">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${memoItems.map(it => `
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                      <td style="padding: 10px 6px; font-weight: 600; color: #0f172a; word-break: break-word;">${it.desc || it.item_name || '—'}</td>
                      <td style="padding: 10px 6px; text-align: center; color: #475569;">${it.quantity || 1}</td>
                      <td style="padding: 10px 6px; text-align: right; font-weight: 700; color: #1e293b;">₹${Number(it.amount || 0).toFixed(2)}</td>
                    </tr>
                  `).join('')}
                </tbody>
                <tfoot>
                  <tr style="background: #fff7ed; font-weight: 800; border-top: 2px solid #fdba74;">
                    <td colspan="2" style="padding: 12px 6px; text-align: right; color: #9a3412;">TOTAL CLAIMED:</td>
                    <td style="padding: 12px 6px; text-align: right; color: #ea580c; font-size: 1rem;">₹${Number(exp?.amount || 0).toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            ${exp?.description ? `<p style="margin-top: 15px; font-size: 0.75rem; color: #64748b; background: #f8fafc; padding: 10px; border-radius: 8px;"><strong style="color:#0f172a;">Warden Note:</strong> ${exp.description}</p>` : ''}
          </div>
        `;
        setMemoViewer({ open: true, url: memoUrl || '', html: itemsHtml, meta: `Digital Cash Voucher by ${exp?.submitted_by_name || 'Warden'}` });
        return;
      }
      const resolved = await resolveStorageUrl(memoUrl);
      if (!resolved) throw new Error('Memo URL missing');
      const resp = await fetch(resolved);
      if (!resp.ok) throw new Error('Failed to fetch memo HTML');
      const html = await resp.text();
      setMemoViewer({ open: true, url: resolved, html, meta: 'Voucher loaded' });
    } catch (err) {
      showToast('Could not load digital voucher', 'error');
    } finally {
      setBusy(false);
      setTimeout(() => setBusyMessage('Updating Balance...'), 300);
    }
  };

  const handleDownload = async (url, type = 'bill') => {
    if (!url) {
      showToast('No file available to download', 'error');
      return;
    }
    try {
      setBusy(true);
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch file from storage');
      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      let filename = url.split('?')[0].split('/').pop() || `petty-cash-${type}`;
      if (!filename.includes('.')) {
        filename += type === 'memo' ? '.html' : '.jpg';
      }
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        window.URL.revokeObjectURL(objectUrl);
        document.body.removeChild(a);
      }, 100);
      showToast('Download started', 'success');
    } catch (err) {
      console.error('Download failed:', err);
      showToast('Download failed. Please check your connection.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return {
    // State
    toast, setToast, showToast,
    loading, busy, busyMessage,
    activeTab, setActiveTab,
    infoModal, setInfoModal,
    hostels, setHostels,
    selectedHostel, setSelectedHostel,
    month, setMonth,
    amount, setAmount,
    groupBy, setGroupBy,
    expandedGroups, setExpandedGroups,
    recordsMonthFilter, setRecordsMonthFilter,
    filterCategory, setFilterCategory,
    filterStatus, setFilterStatus,
    searchQuery, setSearchQuery,
    currentPage, setCurrentPage,
    rowsPerPage, setRowsPerPage,
    confirm, setConfirm, closeConfirm,
    reject, setReject,
    billViewer, setBillViewer,
    memoViewer, setMemoViewer,
    remainingCard, setRemainingCard,
    visibleAllocationRows, visibleReplenishments,
    
    // Computed Maps and Derived Data
    hostelIdToName, allocationById, availableRecordMonths, normalizedRecordsMonth,
    viewExpenses,
    summaryStats, expenseStats, filteredExpenses,
    totalPages, pageSlice, allocationRows,
    hasMoreAllocationRows, hasMoreReplenishments,

    // Handlers
    handleAllocate, handleDeleteAllocation,
    handleApproveExpense, handleConfirmExpense,
    handleOpenReject, handleSubmitReject, handleReopenExpense,
    exportToCSV, openBill, openMemo, handleDownload,
    handleAllocationHistoryScroll, handleReplenishmentScroll,
    refreshAll,
    reopeningExpenseId
  };
};
