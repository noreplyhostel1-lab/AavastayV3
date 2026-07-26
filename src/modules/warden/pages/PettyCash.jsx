import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { 
  PlusCircle, 
  HelpCircle, 
  FileText, 
  Receipt, 
  Paperclip, 
  Trash2, 
  Edit3, 
  ExternalLink, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  IndianRupee,
  Calendar,
  Filter,
  Eye,
  Building2,
  Coins,
  ShieldCheck,
  PieChart as PieChartIcon,
  Sparkles,
  TrendingUp,
  Layers,
  Send,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize
} from 'lucide-react';

function monthNow() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthStr) {
  if (!monthStr) return '';
  try {
    const [y, m] = monthStr.split('-');
    const date = new Date(Number(y), Number(m) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  } catch {
    return monthStr;
  }
}

function formatINR(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '₹0.00';
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function convertToWebP(file) {
  if (!file) return null;
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    return file;
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('Only Image and PDF files are allowed.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 2048;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
          const webpFile = new File([blob], `${baseName}.webp`, {
            type: 'image/webp',
            lastModified: Date.now()
          });
          resolve(webpFile);
        }, 'image/webp', 0.85);
      };
      img.onerror = () => reject(new Error('Failed to load image for WebP conversion'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file for WebP conversion'));
    reader.readAsDataURL(file);
  });
}

const resolveStorageUrl = async (rawUrl) => {
  if (!rawUrl) return '';
  if (String(rawUrl).startsWith('http://') || String(rawUrl).startsWith('https://')) return rawUrl;
  try {
    const { data, error } = await supabase.storage.from('petty-cash-bills').createSignedUrl(rawUrl, 3600);
    if (error || !data?.signedUrl) {
      return rawUrl;
    }
    return data.signedUrl;
  } catch (err) {
    return rawUrl;
  }
};

const Skeleton = ({ className }) => <div className={`animate-pulse bg-slate-200 dark:bg-slate-800 ${className || ''}`} />;

function StatusBadge({ status }) {
  const s = String(status || '').toLowerCase();
  const map = {
    draft: {
      bg: 'bg-amber-100 dark:bg-amber-950/60',
      text: 'text-amber-800 dark:text-amber-300',
      border: 'border-amber-300 dark:border-amber-700/60',
      icon: <Clock size={12} className="mr-1 inline" />
    },
    submitted: {
      bg: 'bg-blue-100 dark:bg-blue-950/60',
      text: 'text-blue-800 dark:text-blue-300',
      border: 'border-blue-300 dark:border-blue-700/60',
      icon: <Clock size={12} className="mr-1 inline" />
    },
    pending: {
      bg: 'bg-blue-100 dark:bg-blue-950/60',
      text: 'text-blue-800 dark:text-blue-300',
      border: 'border-blue-300 dark:border-blue-700/60',
      icon: <Clock size={12} className="mr-1 inline" />
    },
    approved: {
      bg: 'bg-emerald-100 dark:bg-emerald-950/60',
      text: 'text-emerald-800 dark:text-emerald-300',
      border: 'border-emerald-300 dark:border-emerald-700/60',
      icon: <CheckCircle2 size={12} className="mr-1 inline" />
    },
    rejected: {
      bg: 'bg-rose-100 dark:bg-rose-950/60',
      text: 'text-rose-800 dark:text-rose-300',
      border: 'border-rose-300 dark:border-rose-700/60',
      icon: <XCircle size={12} className="mr-1 inline" />
    }
  };
  const config = map[s] || {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-300 dark:border-slate-700',
    icon: null
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${config.bg} ${config.text} ${config.border}`}>
      {config.icon}
      {status || 'Unknown'}
    </span>
  );
}

function SummaryCard({ title, value, sub, tone = 'default', loading, isDarkMode, icon }) {
  const cardStyles = {
    default: {
      border: 'border-slate-200 dark:border-slate-800 hover:border-orange-500/50',
      bg: 'bg-white dark:bg-slate-900',
      text: 'text-slate-900 dark:text-white',
      iconBg: 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400',
      badge: 'text-slate-500 dark:text-slate-400'
    },
    ok: {
      border: 'border-emerald-500/30 dark:border-emerald-500/30 hover:border-emerald-500 bg-emerald-600 text-white shadow-md',
      bg: 'bg-emerald-600 text-white',
      text: 'text-white font-black',
      iconBg: 'bg-emerald-700/80 text-emerald-100 shadow-inner',
      badge: 'text-emerald-100'
    },
    warn: {
      border: 'border-amber-200 dark:border-amber-900/50 hover:border-amber-500 bg-white dark:bg-slate-900',
      bg: 'bg-white dark:bg-slate-900',
      text: 'text-amber-600 dark:text-amber-400',
      iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400',
      badge: 'text-slate-500 dark:text-slate-400'
    },
    rose: {
      border: 'border-rose-200 dark:border-rose-900/50 hover:border-rose-500 bg-white dark:bg-slate-900',
      bg: 'bg-white dark:bg-slate-900',
      text: 'text-rose-600 dark:text-rose-400',
      iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400',
      badge: 'text-slate-500 dark:text-slate-400'
    }
  }[tone] || {
    border: 'border-slate-200 dark:border-slate-800 hover:border-orange-500/50',
    bg: 'bg-white dark:bg-slate-900',
    text: 'text-slate-900 dark:text-white',
    iconBg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
    badge: 'text-slate-500 dark:text-slate-400'
  };

  return (
    <div className={`relative overflow-hidden rounded-2xl border p-4 shadow-sm transition-all duration-200 flex flex-col justify-between ${cardStyles.border} ${cardStyles.bg}`}>
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[11px] font-bold uppercase tracking-wider ${cardStyles.badge}`}>{title}</span>
          {icon && (
            <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform hover:scale-105 ${cardStyles.iconBg}`}>
              {icon}
            </div>
          )}
        </div>
        {loading ? (
          <Skeleton className="h-7 w-28 mt-2 rounded-lg" />
        ) : (
          <div className={`text-lg sm:text-xl font-black mt-2 tracking-tight ${cardStyles.text}`}>{value}</div>
        )}
      </div>
      {sub && (
        loading ? (
          <Skeleton className="h-3.5 w-36 mt-2 rounded-md" />
        ) : (
          <div className={`text-[11px] font-semibold mt-2 pt-2 border-t ${tone === 'ok' ? 'border-emerald-500/40 text-emerald-100' : 'border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400'}`}>
            <span className="truncate block">{sub}</span>
          </div>
        )
      )}
    </div>
  );
}

function ExpenseModal({
  open,
  onClose,
  isDarkMode,
  hostelName,
  month,
  isEditing,
  initial,
  onSave,
  isSaving,
  availableAmount
}) {
  const modalRef = useRef(null);
  const [billType, setBillType] = useState('bill');
  const [category, setCategory] = useState('Mess');
  const [expenseDate, setExpenseDate] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');

  // Cash memo items
  const [memoItems, setMemoItems] = useState([{ desc: '', amount: '' }]);
  const memoTotal = useMemo(() => memoItems.reduce((s, it) => s + (Number(it.amount) || 0), 0), [memoItems]);

  const [files, setFiles] = useState([]);
  const [existingBillUrls, setExistingBillUrls] = useState([]);
  const [cashMemoGenerated, setCashMemoGenerated] = useState(false);
  const [memoPreviewOpen, setMemoPreviewOpen] = useState(false);
  const [memoPreviewHtml, setMemoPreviewHtml] = useState('');

  const initialKey = initial?.id || 'new';

  useEffect(() => {
    if (!open) return;

    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');

    setBillType(initial?.bill_type || 'bill');
    setCategory(initial?.category || 'Mess');
    setExpenseDate(initial?.expense_date || `${yyyy}-${mm}-${dd}`);
    setDescription(initial?.description || '');
    setAmount(initial?.amount != null ? String(initial.amount) : '');
    
    let urls = [];
    if (initial?.bill_urls && Array.isArray(initial.bill_urls) && initial.bill_urls.length > 0) {
      urls = initial.bill_urls;
    } else if (initial?.bill_url) {
      urls = [initial.bill_url];
    }
    setExistingBillUrls(urls);
    setFiles([]);

    if (initial?.memo_items && Array.isArray(initial.memo_items) && initial.memo_items.length > 0) {
      setMemoItems(initial.memo_items);
      setBillType('memo');
    } else {
      setMemoItems([{ desc: '', amount: '' }]);
    }
    setCashMemoGenerated(false);
    setMemoPreviewOpen(false);
    setMemoPreviewHtml('');
  }, [open, initialKey, initial]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    if (open) document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const maxAllowed = Number(availableAmount || 0);
  const currentAmount = billType === 'memo' ? memoTotal : Number(amount || 0);
  const exceedsLimit = currentAmount > maxAllowed && !isEditing;

  const canSubmit = () => {
    if (!category || !expenseDate) return false;
    if (billType === 'bill') return !!description && !!amount && (files.length > 0 || existingBillUrls.length > 0);
    if (!memoItems.length) return false;
    for (const it of memoItems) {
      if (!String(it.desc || '').trim()) return false;
      if (!Number(it.amount)) return false;
    }
    return cashMemoGenerated || memoItems.length > 0;
  };

  const buildMemoHtml = (items, total) => {
    const dateStr = new Date().toLocaleString('en-IN');
    const rows = items
      .map((it, idx) => {
        const a = Number(it.amount) || 0;
        return `
          <tr style="border-bottom:1px solid #e2e8f0;">
            <td style="padding:10px 12px; color:#334155;">${idx + 1}.</td>
            <td style="padding:10px 12px; font-weight:600; color:#0f172a;">${String(it.desc || '').replace(/</g, '&lt;')}</td>
            <td style="padding:10px 12px; text-align:right; font-weight:700; color:#0f172a;">₹${a.toFixed(2)}</td>
          </tr>
        `;
      })
      .join('');

    return `
      <div style="width:100%; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background:#ffffff; padding:24px; border-radius:16px; border:2px solid #cbd5e1; color:#0f172a;">
        <div style="text-align:center; padding-bottom:16px; border-bottom:2px solid #f1f5f9; margin-bottom:20px;">
          <div style="font-size:22px; font-weight:800; color:#ea580c; letter-spacing:-0.5px;">AAVASTAY CASH MEMO</div>
          <div style="font-size:14px; font-weight:700; color:#334155; margin-top:4px;">${String(hostelName || 'Hostel Property')}</div>
          <div style="font-size:12px; color:#64748b; margin-top:4px;">Generated on ${dateStr} • Month: ${month || 'Current'}</div>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:14px;">
          <thead>
            <tr style="background:#f8fafc; border-bottom:2px solid #e2e8f0;">
              <th style="padding:12px; text-align:left; font-weight:700; color:#475569; width:50px;">#</th>
              <th style="padding:12px; text-align:left; font-weight:700; color:#475569;">Item Description</th>
              <th style="padding:12px; text-align:right; font-weight:700; color:#475569; width:120px;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
          <tfoot>
            <tr style="background:#fff7ed; border-top:2px solid #fdba74;">
              <td colspan="2" style="padding:14px 12px; text-align:right; font-weight:800; color:#9a3412;">TOTAL AMOUNT</td>
              <td style="padding:14px 12px; text-align:right; font-weight:800; font-size:16px; color:#ea580c;">₹${Number(total || 0).toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  };

  const onGenerateMemo = () => {
    const cleaned = memoItems
      .map(it => ({ desc: String(it.desc || '').trim(), amount: Number(it.amount) || 0 }))
      .filter(it => it.desc && it.amount > 0);

    if (!cleaned.length) return;
    const total = cleaned.reduce((s, it) => s + it.amount, 0);
    const html = buildMemoHtml(cleaned, total);

    setMemoPreviewHtml(html);
    setMemoPreviewOpen(true);
    setCashMemoGenerated(true);
  };

  const handleSave = async () => {
    if (!canSubmit()) return;

    const payload = {
      id: initial?.id,
      category,
      expense_date: expenseDate,
      description: billType === 'memo' ? `Cash Memo (${memoItems.length} items)` : description,
      amount: billType === 'memo' ? memoTotal : Number(amount),
      bill_type: billType,
      memo_items: billType === 'memo' ? memoItems : null,
      files,
      existingBillUrls,
      status: initial?.status || 'submitted'
    };

    await onSave(payload);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-2.5 sm:p-5 bg-slate-900/60 backdrop-blur-sm">
      <div 
        ref={modalRef}
        className="relative w-full max-w-2xl max-h-[90vh] sm:max-h-[92vh] flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl transition-all"
      >
        {/* Solid Header */}
        <div className="shrink-0 z-10 border-b-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 sm:px-6 py-2.5 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-white truncate">
                {isEditing ? 'Edit Expense Bill' : 'Submit New Expense Bill'}
              </h2>
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {billType === 'bill' ? 'Upload official vendor receipt or invoice' : 'Create itemized cash memo for miscellaneous expenses'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-bold text-base sm:text-lg shrink-0"
            >
              ×
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 flex-1 overflow-y-auto">
          {/* Bill vs Memo Tabs (Solid Switcher, No Gradients) */}
          <div>
            <label className="block text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 sm:mb-2">
              Expense Mode
            </label>
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1 rounded-xl sm:rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
              {[
                { id: 'bill', label: 'Receipt', icon: <Receipt size={15} className="sm:w-[16px] sm:h-[16px]" /> },
                { id: 'memo', label: 'Cash Memo', icon: <FileText size={15} className="sm:w-[16px] sm:h-[16px]" /> }
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBillType(opt.id)}
                  className={`py-2 sm:py-3 px-3 sm:px-4 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 sm:gap-2.5 ${
                    billType === opt.id
                      ? 'bg-orange-600 text-white shadow-md shadow-orange-500/20'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Basic Info Box */}
          <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3 sm:space-y-4">
            <h3 className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span>📌</span> Basic Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 sm:mb-2">
                  Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg sm:rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 sm:px-3.5 sm:py-2.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white outline-none focus:border-orange-600 transition-colors"
                >
                  {['Mess', 'Cleaning', 'Stationery', 'Repairs', 'Branding', 'Maintenance', 'Food & Refreshments', 'Utilities', 'Miscellaneous'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 sm:mb-2">
                  Expense Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full rounded-lg sm:rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 sm:px-3.5 sm:py-2.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white outline-none focus:border-orange-600 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Dynamic Section: Bill or Memo */}
          {billType === 'bill' ? (
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3 sm:space-y-4">
              <h3 className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span>💰</span> Bill / Invoice Details
              </h3>

              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 sm:mb-2">
                  Description <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Purchased water filters and cartridges"
                  className="w-full rounded-lg sm:rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 sm:px-4 sm:py-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white outline-none focus:border-orange-600 transition-colors"
                />
              </div>

              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 sm:mb-2">
                  Total Bill Amount (₹) <span className="text-rose-500">*</span>
                </label>
                <div className={`relative rounded-lg sm:rounded-xl border-2 bg-white dark:bg-slate-900 overflow-hidden transition-colors ${exceedsLimit ? 'border-rose-500 focus-within:border-rose-600' : 'border-slate-300 dark:border-slate-700 focus-within:border-orange-600'}`}>
                  <span className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    onWheel={(e) => e.target.blur()}
                    placeholder="0.00"
                    className="w-full pl-7 sm:pl-9 pr-3 sm:pr-4 py-2 sm:py-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-white bg-transparent outline-none"
                  />
                </div>
                {exceedsLimit && (
                  <p className="mt-1.5 text-[10px] sm:text-xs font-bold text-rose-600 flex items-center gap-1"><AlertCircle size={13} className="shrink-0"/> Amount {formatINR(currentAmount)} exceeds balance ({formatINR(maxAllowed)})</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0">
                  <span>Attachments (PDF, JPG, PNG up to 30MB each) <span className="text-rose-500">*</span></span>
                  <span className="text-[10px] sm:text-[11px] text-orange-600 font-extrabold">{files.length + existingBillUrls.length} / 5 max</span>
                </label>
                {(files.length === 0 && existingBillUrls.length === 0) && (
                  <p className="mb-2 text-[10px] sm:text-xs font-bold text-rose-600 flex items-center gap-1"><AlertCircle size={13} className="shrink-0"/> At least 1 receipt image or PDF is required.</p>
                )}

                {existingBillUrls.length > 0 && (
                  <div className="mb-3 space-y-1.5">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Existing Attachments ({existingBillUrls.length}):</div>
                    <div className="flex flex-wrap gap-2">
                      {existingBillUrls.map((url, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300">
                          <Paperclip size={12} className="text-orange-500" />
                          <span className="max-w-[140px] truncate">File #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => setExistingBillUrls(list => list.filter((_, i) => i !== idx))}
                            className="text-rose-500 hover:text-rose-700 ml-1"
                            title="Remove attachment"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {files.length > 0 && (
                  <div className="mb-3 space-y-1.5">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">New Selected Files ({files.length}):</div>
                    <div className="flex flex-wrap gap-2">
                      {files.map((f, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-orange-200 dark:border-orange-900/60 bg-orange-50/50 dark:bg-orange-950/40 text-xs font-bold text-orange-900 dark:text-orange-200">
                          <Paperclip size={12} className="text-orange-600" />
                          <span className="max-w-[140px] truncate">{f.name}</span>
                          <span className="text-[10px] text-slate-400">({(f.size / 1024 / 1024).toFixed(1)} MB)</span>
                          <button
                            type="button"
                            onClick={() => setFiles(list => list.filter((_, i) => i !== idx))}
                            className="text-rose-500 hover:text-rose-700 ml-1"
                            title="Remove file"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(files.length + existingBillUrls.length < 5) && (
                  <div className="relative rounded-xl sm:rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-orange-600 transition-colors p-4 sm:p-6 text-center cursor-pointer">
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf"
                      onChange={(e) => {
                        const selected = Array.from(e.target.files || []);
                        const valid = [];
                        for (const f of selected) {
                          if (f.size > 31457280) {
                            alert(`File "${f.name}" exceeds 30MB limit.`);
                            continue;
                          }
                          if (f.type.startsWith('video/') || f.name.toLowerCase().endsWith('.gif') || f.type === 'image/gif') {
                            alert(`File "${f.name}" is a video or GIF, which is not supported. Only Images & PDFs are allowed.`);
                            continue;
                          }
                          valid.push(f);
                        }
                        if (valid.length + files.length + existingBillUrls.length > 5) {
                          alert('Maximum 5 files allowed per bill.');
                          const allowed = valid.slice(0, 5 - (files.length + existingBillUrls.length));
                          setFiles(prev => [...prev, ...allowed]);
                        } else {
                          setFiles(prev => [...prev, ...valid]);
                        }
                        e.target.value = null;
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <div className="space-y-1.5 pointer-events-none">
                      <Paperclip className="w-6 h-6 sm:w-8 sm:h-8 mx-auto text-slate-400" />
                      <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
                        Click to select or drag & drop (up to {5 - (files.length + existingBillUrls.length)} more)
                      </div>
                      <div className="text-[10px] font-medium text-slate-400">
                        PDF, JPG, PNG, WebP • Max 30 MB each
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3 sm:space-y-4">
              <h3 className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span className="flex items-center gap-1.5"><span>📋</span> Itemized Cash Memo Entries</span>
                <span className="text-orange-600 font-black">{memoItems.length} items</span>
              </h3>

              <div className="space-y-2.5 sm:space-y-3">
                {memoItems.map((it, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row sm:items-center gap-2.5 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <div className="flex-1 w-full min-w-0">
                      <label className="block text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">
                        Item #{idx + 1} Description
                      </label>
                      <input
                        type="text"
                        value={it.desc}
                        onChange={(e) => {
                          const v = e.target.value;
                          setMemoItems(items => items.map((x, i) => i === idx ? { ...x, desc: v } : x));
                        }}
                        placeholder="Item specification"
                        className="w-full rounded-lg border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-orange-600 transition-colors"
                      />
                    </div>

                    <div className="flex items-end gap-2 w-full sm:w-auto">
                      <div className="flex-1 sm:w-32 sm:flex-none">
                        <label className="block text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">
                          Amount (₹)
                        </label>
                        <div className="relative rounded-lg border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden focus-within:border-orange-600 transition-colors">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                          <input
                            type="number"
                            step="0.01"
                            value={it.amount}
                            onChange={(e) => {
                              const v = e.target.value;
                              setMemoItems(items => items.map((x, i) => i === idx ? { ...x, amount: v } : x));
                            }}
                            onWheel={(e) => e.target.blur()}
                            placeholder="0.00"
                            className="w-full pl-5 pr-2 py-1.5 text-right text-xs font-bold text-slate-900 dark:text-white bg-transparent outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setMemoItems(items => items.length <= 1 ? items : items.filter((_, i) => i !== idx))}
                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-rose-500 hover:bg-rose-50 hover:border-rose-200 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center font-bold shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setMemoItems(items => [...items, { desc: '', amount: '' }])}
                className="w-full py-2 rounded-lg sm:rounded-xl border-2 border-dashed border-orange-300 dark:border-orange-800 bg-orange-50/60 dark:bg-orange-950/20 text-orange-600 font-bold text-xs hover:bg-orange-100/60 transition-colors flex items-center justify-center gap-1.5"
              >
                <PlusCircle size={14} />
                <span>Add Another Item Row</span>
              </button>

              <div className={`p-3 sm:p-4 rounded-lg sm:rounded-xl border-2 ${exceedsLimit ? 'border-rose-400 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30' : 'border-orange-200 dark:border-orange-900/60 bg-orange-50 dark:bg-orange-950/30'} flex items-center justify-between gap-2`}>
                <span className="text-xs sm:text-sm font-extrabold text-slate-700 dark:text-slate-300">Total Calculated Amount</span>
                <span className={`text-base sm:text-lg font-black ${exceedsLimit ? 'text-rose-600' : 'text-orange-600'}`}>{formatINR(memoTotal)}</span>
              </div>
              {exceedsLimit && (
                <p className="mt-1 mb-2 text-xs font-bold text-rose-600 flex items-center gap-1"><AlertCircle size={13} className="shrink-0"/> Total {formatINR(currentAmount)} exceeds balance ({formatINR(maxAllowed)})</p>
              )}

              <button
                type="button"
                onClick={onGenerateMemo}
                className="w-full py-2.5 rounded-lg sm:rounded-xl border-2 border-slate-900 dark:border-white bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs sm:text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                <FileText size={15} />
                <span>Preview Memo</span>
              </button>

              {memoPreviewOpen && (
                <div className="rounded-xl border-2 border-slate-200 dark:border-slate-800 overflow-hidden bg-white">
                  <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>📋 Cash Memo Preview Document</span>
                    <span className="text-[10px] text-emerald-600 font-black">READY</span>
                  </div>
                  <div className="p-3 overflow-x-auto">
                    <div dangerouslySetInnerHTML={{ __html: memoPreviewHtml }} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Inline Limit Alerts are now placed next to the amount fields */}
        </div>

        {/* Solid Footer Actions */}
        <div className="shrink-0 border-t-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 sm:px-6 py-3 sm:py-4 flex items-center justify-end gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold text-xs sm:text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit() || isSaving}
            onClick={handleSave}
            className={`px-5 sm:px-6 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-extrabold text-xs sm:text-sm transition-all flex items-center gap-1.5 sm:gap-2 shadow-md ${
              (!canSubmit() || isSaving)
                ? 'opacity-50 cursor-not-allowed border-2 border-slate-300 bg-slate-200 text-slate-500'
                : 'bg-orange-600 hover:bg-orange-700 text-white border-2 border-orange-600 shadow-orange-500/20'
            }`}
          >
            {isSaving ? (
              <>
                <Clock className="w-4 h-4 animate-spin" />
                <span>Saving Bill...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                <span>Save</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function CategoryBreakdownChart({ expenses, isDarkMode, loading }) {
  const categoryData = useMemo(() => {
    const approvedExpenses = (expenses || []).filter(e => e?.status === 'approved' || e?.status === 'submitted');
    const grouped = {};
    approvedExpenses.forEach(e => {
      const cat = e.category || 'Other';
      grouped[cat] = (grouped[cat] || 0) + Number(e.amount || 0);
    });
    return Object.entries(grouped).map(([name, value]) => ({
      name,
      value: Number(value.toFixed(2))
    }));
  }, [expenses]);

  const total = useMemo(() => categoryData.reduce((s, d) => s + d.value, 0), [categoryData]);
  const COLORS = ['#EA580C', '#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#64748B', '#06B6D4'];

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
        <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2.5">
          <PieChartIcon className="text-orange-500" size={20} />
          <span>Spending Breakdown by Category</span>
        </h2>
        <Skeleton className="h-64 w-full mt-6 rounded-2xl" />
      </div>
    );
  }

  if (!categoryData || categoryData.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0 font-bold">
              <PieChartIcon size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">Spending Breakdown by Category</h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Where your monthly cash is being spent across categories</p>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-extrabold text-xs self-start sm:self-auto shrink-0">
            <span>Total Spent:</span>
            <span className="text-orange-600 dark:text-orange-400">₹0.00</span>
          </div>
        </div>

        <div className="mt-6 py-10 px-6 rounded-2xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-center max-w-2xl mx-auto my-4">
          <div className="w-14 h-14 rounded-3xl bg-orange-500/10 text-orange-600 dark:text-orange-400 mx-auto flex items-center justify-center mb-3.5">
            <Sparkles size={24} />
          </div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">No Expense Bills Submitted Yet</h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed max-w-md mx-auto">
            As soon as you submit purchase bills or memos for kitchen ration, repairs, cleaning, or office supplies, your itemized category chart and percentages will automatically update here.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-5 pt-5 border-t border-slate-200 dark:border-slate-800">
            {['Mess / Kitchen', 'Grocery / Ration', 'Cleaning & Sanitation', 'Plumbing & Repairs', 'Electrical & Lights', 'Office / Stationery', 'Medical / First Aid'].map(catName => (
              <span key={catName} className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                {catName}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0 font-bold">
            <PieChartIcon size={20} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">Spending Breakdown by Category</h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Where your monthly cash is being spent across categories</p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-extrabold text-xs sm:text-sm self-start sm:self-auto shrink-0">
          <span>Total Spent:</span>
          <span className="text-orange-600 dark:text-orange-400">{formatINR(total)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6 items-center">
        {/* Pie Chart */}
        <div className="flex items-center justify-center h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                innerRadius={68}
                outerRadius={100}
                paddingAngle={4}
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => formatINR(value)}
                contentStyle={{
                  backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
                  border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                  borderRadius: '16px',
                  fontWeight: '800',
                  color: isDarkMode ? '#ffffff' : '#0f172a',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Modern Breakdown Progress Rows */}
        <div className="space-y-3">
          {categoryData.map((cat, idx) => {
            const percentage = total > 0 ? ((cat.value / total) * 100).toFixed(1) : '0';
            const isTop = idx === 0 && cat.value > 0;
            const color = COLORS[idx % COLORS.length];
            return (
              <div 
                key={cat.name} 
                className={`p-4 rounded-2xl border transition-all ${
                  isTop
                    ? 'border-orange-500/40 bg-orange-50/40 dark:bg-orange-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5 font-black text-slate-900 dark:text-white truncate">
                    <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <span className="truncate">{cat.name}</span>
                    {isTop && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-orange-600 text-white uppercase tracking-wider shrink-0">
                        Top Expense
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{percentage}%</span>
                    <span className="font-extrabold text-slate-900 dark:text-white">{formatINR(cat.value)}</span>
                  </div>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 mt-2.5 overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500" 
                    style={{ width: `${percentage}%`, backgroundColor: color }} 
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function PettyCash() {
  const navigate = useNavigate();
  const { wardenData, hasCashAccess, loading: authLoading } = useWardenAuth();
  const assignedHostels = useMemo(() => wardenData?.hostels || [], [wardenData]);
  const currentHostel = useMemo(() => assignedHostels[0] || null, [assignedHostels]);
  
  const [isDarkMode, setIsDarkMode] = useState(() => 
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const checkDark = () => setIsDarkMode(document.documentElement.classList.contains('dark'));
    checkDark();
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const [selectedMonth, setSelectedMonth] = useState(monthNow());
  const [selectedHostelId, setSelectedHostelId] = useState('');
  const [activeTab, setActiveTab] = useState('expenses'); // 'expenses' | 'allocations'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'submitted' | 'approved' | 'rejected' | 'draft'
  
  const [loading, setLoading] = useState(false);
  const [allocations, setAllocations] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [summaryStats, setSummaryStats] = useState({
    monthly_allocation: 0,
    carry_forward: 0,
    total_available: 0,
    monthly_spent: 0,
    remaining_balance: 0
  });
  const [currentPage, setCurrentPage] = useState(1);
  
  // Modal states
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Keep selectedHostelId strictly synchronized with assignedHostels
  useEffect(() => {
    if (!assignedHostels || assignedHostels.length === 0) {
      setSelectedHostelId('');
      return;
    }
    const exists = assignedHostels.some(h => h.id === selectedHostelId);
    if (!exists) {
      setSelectedHostelId(assignedHostels[0].id);
    }
  }, [assignedHostels, selectedHostelId]);

  // Clean fetch with RPC and fallback
  useEffect(() => {
    async function loadData() {
      if (!selectedHostelId) return;
      setLoading(true);
      try {
        // 1. Fetch Summary Stats using new RPC
        const { data: summaryData, error: summaryErr } = await supabase
          .rpc('rpc_get_petty_cash_summary', { p_hostel_id: selectedHostelId, p_month_year: selectedMonth });

        if (!summaryErr && summaryData && summaryData.ok) {
          setSummaryStats(summaryData);
        } else {
          setSummaryStats({ monthly_allocation: 0, carry_forward: 0, total_available: 0, monthly_spent: 0, remaining_balance: 0 });
        }

        // 2. Fetch Expenses with dual dates and submitter tracking via secure RPC
        const { data: rpcExpData, error: rpcExpErr } = await supabase
          .rpc('warden_get_petty_cash_expenses', { p_hostel_id: selectedHostelId, p_month_year: selectedMonth });

        if (!rpcExpErr && Array.isArray(rpcExpData)) {
          setExpenses(rpcExpData);
        } else {
          // Fallback if RPC not ready or direct access needed
          const { data: expData, error: expErr } = await supabase
            .from('petty_cash_expenses')
            .select('*')
            .eq('hostel_id', selectedHostelId)
            .eq('month_year', selectedMonth)
            .order('submitted_at', { ascending: false });

          if (!expErr && expData) {
            setExpenses(expData);
          } else {
            setExpenses([]);
          }
        }
      } catch (err) {
        console.warn('Warden Petty Cash load notice:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();

    const channel = supabase.channel('warden_petty_cash_expenses_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'petty_cash_expenses' },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedHostelId, selectedMonth]);

  // Calculations (Now coming strictly from the backend summary RPC)
  const totalAllocated = summaryStats.monthly_allocation;
  const carryForward = summaryStats.carry_forward;
  const totalAvailable = summaryStats.total_available;
  const totalSpent = summaryStats.monthly_spent;
  const availableBalance = summaryStats.remaining_balance;

  const pendingCount = useMemo(() => {
    return expenses.filter(e => e.status === 'submitted' || e.status === 'pending').length;
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    if (statusFilter === 'all') return expenses;
    return expenses.filter(e => String(e.status || '').toLowerCase() === statusFilter);
  }, [expenses, statusFilter]);

  // Reset page when filter or month changes
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, selectedMonth, selectedHostelId]);

  const ITEMS_PER_PAGE = 15;
  const totalPages = Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE);
  const currentExpenses = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredExpenses.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredExpenses, currentPage]);

  // Handle Save Expense with real database persistence
  const handleSaveExpense = async (payload) => {
    setIsSaving(true);
    try {
      let finalUrls = [...(payload.existingBillUrls || [])];

      if (payload.files && payload.files.length > 0) {
        for (let idx = 0; idx < payload.files.length; idx++) {
          const rawFile = payload.files[idx];
          try {
            const processedFile = await convertToWebP(rawFile);
            const ext = processedFile.name.split('.').pop() || 'webp';
            const cleanName = `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
            const filePath = `${selectedHostelId}/${cleanName}`;

            const { error: uploadError } = await supabase.storage
              .from('petty-cash-bills')
              .upload(filePath, processedFile, {
                cacheControl: '3600',
                upsert: true
              });

            if (uploadError) {
              alert(`Failed to upload file "${rawFile.name}": ${uploadError.message}`);
              setIsSaving(false);
              return;
            }
            finalUrls.push(filePath);
          } catch (convErr) {
            alert(`Error processing file "${rawFile.name}": ${convErr.message}`);
            setIsSaving(false);
            return;
          }
        }
      }

      const primaryUrl = finalUrls.length > 0 ? finalUrls[0] : null;
      const jsonbUrls = finalUrls;

      if (editingExpense) {
        const { error } = await supabase
          .from('petty_cash_expenses')
          .update({
            bill_type: payload.bill_type || 'bill',
            category: payload.category || 'Mess',
            expense_date: payload.expense_date,
            description: payload.description || '',
            amount: Number(payload.amount),
            bill_url: primaryUrl,
            bill_urls: jsonbUrls,
            memo_items: payload.memo_items || null,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingExpense.id);

        if (error) {
          alert('Failed to update expense: ' + error.message);
          return;
        }
      } else {
        const { data, error } = await supabase.rpc('warden_submit_petty_cash_expense', {
          p_hostel_id: selectedHostelId,
          p_month_year: selectedMonth,
          p_bill_type: payload.bill_type || 'bill',
          p_category: payload.category || 'Mess',
          p_expense_date: payload.expense_date,
          p_description: payload.description || '',
          p_amount: Number(payload.amount),
          p_bill_url: primaryUrl,
          p_bill_urls: jsonbUrls,
          p_memo_items: payload.memo_items || null,
          p_status: 'draft'
        });

        if (error || (data && !data.ok)) {
          const errMsg = error?.message || data?.error || 'Unknown error occurred while submitting bill.';
          alert('Failed to save draft expense: ' + errMsg);
          return;
        }
      }

      // Reload expenses right after save to get fresh dual dates & submitter details
      const { data: rpcExpData, error: rpcExpErr } = await supabase
        .rpc('warden_get_petty_cash_expenses', { p_hostel_id: selectedHostelId, p_month_year: selectedMonth });

      if (!rpcExpErr && Array.isArray(rpcExpData)) {
        setExpenses(rpcExpData);
      } else {
        const { data: expData } = await supabase
          .from('petty_cash_expenses')
          .select('*')
          .eq('hostel_id', selectedHostelId)
          .eq('month_year', selectedMonth)
          .order('submitted_at', { ascending: false });
        if (expData) setExpenses(expData);
      }

      setExpenseModalOpen(false);
      setEditingExpense(null);
    } catch (err) {
      console.error('Error saving expense record:', err);
      alert('An unexpected error occurred while saving the record.');
    } finally {
      setIsSaving(false);
    }
  };

  const draftCount = useMemo(() => {
    return (expenses || []).filter(e => String(e?.status || '').toLowerCase() === 'draft').length;
  }, [expenses]);

  const handleSubmitDraftsToAdmin = async () => {
    if (!selectedHostelId) {
      alert('Please select a property.');
      return;
    }
    if (draftCount === 0) {
      alert('No draft expenses found for the selected property and month. Click "Submit New Bill" first to create draft entries.');
      return;
    }
    if (!window.confirm(`Submit ${draftCount} draft expense(s) to Admin for review? Once submitted, they will shift to Pending review status.`)) {
      return;
    }
    setIsSaving(true);
    try {
      const { data, error } = await supabase.rpc('warden_submit_draft_expenses_to_admin', {
        p_hostel_id: selectedHostelId,
        p_month_year: selectedMonth
      });
      if (error || (data && !data.ok)) {
        alert('Failed to submit draft expenses: ' + (error?.message || data?.error || 'Unknown error occurred'));
        return;
      }
      alert(`Successfully submitted ${data.submitted_count || draftCount} expense bill(s) to Admin for review!`);
      // Reload expenses list immediately
      const { data: rpcExpData, error: rpcExpErr } = await supabase
        .rpc('warden_get_petty_cash_expenses', { p_hostel_id: selectedHostelId, p_month_year: selectedMonth });
      if (!rpcExpErr && Array.isArray(rpcExpData)) {
        setExpenses(rpcExpData);
      } else {
        const { data: expData } = await supabase
          .from('petty_cash_expenses')
          .select('*')
          .eq('hostel_id', selectedHostelId)
          .eq('month_year', selectedMonth)
          .order('submitted_at', { ascending: false });
        if (expData) setExpenses(expData);
      }
    } catch (e) {
      console.error('Error submitting drafts:', e);
      alert('An unexpected error occurred while submitting drafts to Admin.');
    } finally {
      setIsSaving(false);
    }
  };

  const activeHostelName = useMemo(() => {
    const h = (assignedHostels || []).find(x => x.id === selectedHostelId) || currentHostel;
    return h?.name || 'Assigned Hostel Property';
  }, [assignedHostels, selectedHostelId, currentHostel]);

  const [billViewer, setBillViewer] = useState({ open: false, urls: [], activeIndex: 0, scale: 1 });
  const [digitalMemoViewer, setDigitalMemoViewer] = useState({ open: false, html: '', meta: '' });

  const openBillViewer = async (exp) => {
    let rawList = [];
    if (exp.bill_urls && Array.isArray(exp.bill_urls) && exp.bill_urls.length > 0) {
      rawList = exp.bill_urls;
    } else if (exp.bill_url) {
      rawList = [exp.bill_url];
    }
    if (rawList.length === 0) {
      alert('No attachments found for this record.');
      return;
    }
    setLoading(true);
    try {
      const resolved = [];
      for (const path of rawList) {
        const u = await resolveStorageUrl(path);
        if (u) resolved.push(u);
      }
      if (resolved.length === 0) throw new Error('Could not resolve signed URLs');
      setBillViewer({ open: true, urls: resolved, activeIndex: 0, scale: 1 });
    } catch (err) {
      alert('Failed to load attachment image: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const openMemoViewer = (exp) => {
    if (!exp.memo_items || !Array.isArray(exp.memo_items) || exp.memo_items.length === 0) {
      alert('No memo items found.');
      return;
    }
    const dateStr = new Date(exp.submitted_at || exp.created_at || Date.now()).toLocaleString('en-IN');
    const total = Number(exp.amount || 0);
    const rows = exp.memo_items
      .map((it, idx) => `
        <tr style="border-bottom:1px solid #e2e8f0;">
          <td style="padding:10px 12px; color:#334155;">${idx + 1}.</td>
          <td style="padding:10px 12px; font-weight:600; color:#0f172a;">${String(it.desc || '').replace(/</g, '&lt;')}</td>
          <td style="padding:10px 12px; text-align:right; font-weight:700; color:#0f172a;">₹${Number(it.amount || 0).toFixed(2)}</td>
        </tr>
      `)
      .join('');

    const html = `
      <div style="width:100%; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background:#ffffff; padding:24px; border-radius:16px; border:2px solid #cbd5e1; color:#0f172a; max-width:600px; margin:0 auto;">
        <div style="text-align:center; padding-bottom:16px; border-bottom:2px solid #f1f5f9; margin-bottom:20px;">
          <div style="font-size:22px; font-weight:800; color:#ea580c; letter-spacing:-0.5px;">AAVASTAY CASH MEMO</div>
          <div style="font-size:14px; font-weight:700; color:#334155; margin-top:4px;">${String(activeHostelName || 'Hostel Property')}</div>
          <div style="font-size:12px; color:#64748b; margin-top:4px;">Expense Date: ${exp.expense_date || '—'} • Submitted: ${dateStr}</div>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:14px;">
          <thead>
            <tr style="background:#f8fafc; border-bottom:2px solid #e2e8f0;">
              <th style="padding:12px; text-align:left; font-weight:700; color:#475569; width:50px;">#</th>
              <th style="padding:12px; text-align:left; font-weight:700; color:#475569;">Item Description</th>
              <th style="padding:12px; text-align:right; font-weight:700; color:#475569; width:120px;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
          <tfoot>
            <tr style="background:#fff7ed; border-top:2px solid #fdba74;">
              <td colspan="2" style="padding:14px 12px; text-align:right; font-weight:800; color:#9a3412;">TOTAL AMOUNT</td>
              <td style="padding:14px 12px; text-align:right; font-weight:800; font-size:16px; color:#ea580c;">₹${total.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
        ${exp.description ? `<p style="margin-top:20px; font-size:13px; color:#64748b; background:#f8fafc; padding:12px; border-radius:8px;"><strong>Note:</strong> ${exp.description}</p>` : ''}
      </div>
    `;

    setDigitalMemoViewer({ open: true, html, meta: `Cash Voucher by ${exp.submitted_by_name || 'Warden'}` });
  };

  const handleDownload = async (url, filename = 'attachment') => {
    if (!url) {
      alert('No file available to download');
      return;
    }
    try {
      setLoading(true);
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch file from storage');
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${filename}_${Date.now()}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (e) {
      alert('Failed to download file: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full animate-in fade-in duration-500">
      <div className="min-h-screen pb-16 pt-3 sm:pt-4 px-4 sm:px-6 lg:px-8 space-y-6 max-w-7xl mx-auto">
        
        {/* 1. HERO CONTROLS BAR (No Title/Paragraph, Ordered 4 Controls) */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 items-center">
            {/* 1. Hostel Dropdown (col-span-1 on mobile = 2-column layout with Month selector) */}
            <div className="col-span-1 flex items-center gap-2 px-2.5 sm:px-4 h-[44px] sm:h-[48px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 min-w-0">
              <Building2 size={16} className="text-orange-600 shrink-0" />
              <select
                value={selectedHostelId}
                onChange={(e) => setSelectedHostelId(e.target.value)}
                className="bg-transparent outline-none cursor-pointer font-bold text-xs sm:text-sm w-full truncate"
              >
                {assignedHostels.length > 0 ? (
                  assignedHostels.map(h => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))
                ) : (
                  <option value={currentHostel?.id || 'default'}>{activeHostelName}</option>
                )}
              </select>
            </div>

            {/* 2. Month Filter Selection (col-span-1 on mobile = 2-column layout with Hostel dropdown) */}
            <div className="col-span-1 flex items-center gap-2 px-2.5 sm:px-4 h-[44px] sm:h-[48px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 min-w-0">
              <Calendar size={16} className="text-orange-600 shrink-0" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent outline-none cursor-pointer font-bold text-xs sm:text-sm w-full min-w-0"
              />
            </div>

            {/* 3. Add New Expense / Submit New Bill Button */}
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setExpenseModalOpen(true);
              }}
              className="col-span-2 sm:col-span-1 w-full h-[44px] sm:h-[48px] px-3 sm:px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs sm:text-sm border-2 border-orange-600 shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2"
            >
              <PlusCircle size={16} className="shrink-0" />
              <span>Submit New Bill</span>
            </button>

            {/* 5. Submit Expenses to Admin Button */}
            <button
              type="button"
              onClick={handleSubmitDraftsToAdmin}
              disabled={isSaving}
              className={`col-span-2 sm:col-span-1 w-full h-[44px] sm:h-[48px] px-3 sm:px-4 rounded-xl font-extrabold text-xs sm:text-sm border-2 transition-all flex items-center justify-center gap-2 ${
                draftCount > 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Send size={15} className={`shrink-0 ${draftCount > 0 ? 'animate-bounce' : ''}`} />
              <span>Submit to Admin {draftCount > 0 ? `(${draftCount})` : ''}</span>
            </button>
          </div>
        </div>

        {/* 2. SUMMARY STATS GRID (4 Concise, Essential Warden Cards - 1 col per row on mobile) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
          <SummaryCard
            title="Total Available Funds"
            value={formatINR(totalAvailable)}
            sub={`₹${totalAllocated} (Month) + ₹${carryForward} (Carry Forward)`}
            tone="default"
            icon={<IndianRupee size={18} strokeWidth={2.5} />}
            loading={loading}
            isDarkMode={isDarkMode}
          />
          <SummaryCard
            title="Bills Approved"
            value={formatINR(totalSpent)}
            sub={`${expenses.filter(e => e.status === 'approved').length} verified bills`}
            tone="rose"
            icon={<FileText size={18} strokeWidth={2.5} />}
            loading={loading}
            isDarkMode={isDarkMode}
          />
          <SummaryCard
            title="Waiting Review"
            value={String(pendingCount)}
            sub="Submitted bills pending check"
            tone="warn"
            icon={<Clock size={18} strokeWidth={2.5} />}
            loading={loading}
            isDarkMode={isDarkMode}
          />
          <SummaryCard
            title="Available Balance"
            value={formatINR(availableBalance)}
            sub={availableBalance < 2000 ? 'Low balance remaining' : 'Ready for billing'}
            tone="ok"
            icon={<ShieldCheck size={18} strokeWidth={2.5} />}
            loading={loading}
            isDarkMode={isDarkMode}
          />
        </div>

        {/* 3. SPENDING BREAKDOWN CHART */}
        <CategoryBreakdownChart expenses={expenses} isDarkMode={isDarkMode} loading={loading} />

        {/* 4. TABS & MAIN SECTION */}
        <div className="space-y-4 sm:space-y-6">
          {/* Responsive Tab & Filter Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b-2 border-slate-200 dark:border-slate-800">
            <div className="grid grid-cols-2 sm:flex gap-1.5 sm:gap-2 w-full sm:w-auto">
              {[
                { id: 'expenses', shortLabel: 'Expenses', fullLabel: 'Submitted Bills & Expenses', count: expenses.length },
                { id: 'allocations', shortLabel: 'Allocations', fullLabel: 'Received Allocations History', count: allocations.length || 1 }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full sm:w-auto px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm transition-all flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 border-2 text-center ${
                    activeTab === tab.id
                      ? 'border-orange-600 bg-orange-600 text-white shadow-md shadow-orange-500/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  <span className="hidden sm:inline">{tab.fullLabel}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {activeTab === 'expenses' && (
              <div className="flex items-center gap-1 sm:gap-1.5 p-1 rounded-xl sm:rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-x-auto w-full sm:w-auto shrink-0 scrollbar-none">
                {['all', 'submitted', 'approved', 'rejected', 'draft'].map(filter => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setStatusFilter(filter)}
                    className={`flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl font-bold text-[11px] sm:text-xs capitalize transition-colors text-center whitespace-nowrap ${
                      statusFilter === filter
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* TAB CONTENT 1: EXPENSES LIST */}
          {activeTab === 'expenses' ? (
            <div className="space-y-3 sm:space-y-4">
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 sm:h-24 w-full rounded-2xl sm:rounded-3xl" />)}
                </div>
              ) : filteredExpenses.length === 0 ? (
                <div className="p-8 sm:p-12 text-center rounded-2xl sm:rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <Receipt className="w-10 h-10 sm:w-12 sm:h-12 mx-auto text-slate-300 dark:text-slate-700 mb-2 sm:mb-3" />
                  <h3 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-200">No Expense Records Found</h3>
                  <p className="text-xs font-semibold text-slate-400 max-w-sm mx-auto mt-1">
                    No bills matching this filter criteria for {selectedMonth}. Click 'Submit New Bill' to create an entry.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:gap-4">
                  {currentExpenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="relative p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border-2 border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all hover:border-orange-500/40 group flex flex-col gap-2.5 sm:gap-4"
                    >
                      {/* Header: Icon, Title, Badges */}
                      <div className="flex items-start justify-between gap-2.5 sm:gap-4 min-w-0">
                        <div className="flex items-start gap-2.5 sm:gap-4 flex-1 min-w-0">
                          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 flex items-center justify-center text-orange-600 shrink-0 font-bold text-base sm:text-lg group-hover:border-orange-200 group-hover:bg-orange-50 transition-colors">
                            {exp.bill_type === 'memo' ? <FileText className="w-4 h-4 sm:w-[22px] sm:h-[22px]" /> : <Receipt className="w-4 h-4 sm:w-[22px] sm:h-[22px]" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1 text-[10px] sm:text-xs">
                              <span className="font-black uppercase tracking-wider px-2 py-0.5 rounded-md sm:rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 truncate">
                                {exp.category}
                              </span>
                              {exp.petty_cash_id && (
                                <span className="font-black tracking-wider px-2 py-0.5 rounded-md sm:rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 truncate">
                                  {exp.petty_cash_id}
                                </span>
                              )}
                              <StatusBadge status={exp.status} />
                            </div>
                            <h4 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
                              {exp.description}
                            </h4>
                          </div>
                        </div>

                        {/* Top Right Quick Action Buttons */}
                        <div className="shrink-0 flex items-center gap-1.5 sm:gap-2 justify-end">
                          {exp.bill_type === 'memo' && exp.memo_items && (
                            <button
                              type="button"
                              onClick={() => openMemoViewer(exp)}
                              className="px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 font-bold text-[10px] sm:text-xs flex items-center gap-1 transition-colors shadow-sm"
                              title="View Cash Voucher"
                            >
                              <Receipt size={12} className="sm:w-[14px] sm:h-[14px]" />
                              <span>Voucher</span>
                            </button>
                          )}
                          {(exp.status === 'draft' || exp.status === 'returned') && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingExpense(exp);
                                setExpenseModalOpen(true);
                              }}
                              className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 transition-colors shadow-sm"
                              title="Edit Record"
                            >
                              <Edit3 size={14} className="sm:w-[16px] sm:h-[16px]" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Footer: Metadata & Amount */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-1 border-t border-dashed border-slate-100 dark:border-slate-800/80 pt-2.5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1">
                            <Calendar size={12} className="text-blue-500 sm:w-[14px] sm:h-[14px]" />
                            <span>Date: <span className="text-blue-600 dark:text-blue-400 font-bold">{exp.expense_date}</span></span>
                          </div>
                          {(exp.submitted_at || exp.created_at) && (
                            <div className="flex items-center gap-1">
                              <Clock size={12} className="text-teal-500 sm:w-[14px] sm:h-[14px]" />
                              <span>Submitted: <span className="text-teal-600 dark:text-teal-400 font-bold">{new Date(exp.submitted_at || exp.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span></span>
                            </div>
                          )}
                          {exp.submitted_by_name && (
                            <div className="flex items-center gap-1">
                              <span className="text-purple-500 uppercase font-black">By</span>
                              <span className="text-purple-700 dark:text-purple-400 font-bold">{exp.submitted_by_name}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
                          {((exp.bill_urls && exp.bill_urls.length > 0) || exp.bill_url) && (
                            <button
                              type="button"
                              onClick={() => openBillViewer(exp)}
                              className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border-2 border-orange-200 dark:border-orange-900/60 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/60 font-bold text-[10px] sm:text-xs flex items-center gap-1 transition-colors"
                              title="View Attachments"
                            >
                              <Paperclip size={12} className="sm:w-[14px] sm:h-[14px]" />
                              <span>Attachments</span>
                              {(exp.bill_urls?.length > 1) && (
                                <span className="bg-orange-600 text-white px-1 py-0.5 rounded-md text-[9px] font-black leading-none">
                                  {exp.bill_urls.length}
                                </span>
                              )}
                            </button>
                          )}

                          <div className="text-right shrink-0 ml-auto sm:ml-0">
                            <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Total Amount</div>
                            <div className="text-lg sm:text-2xl font-black text-orange-600 dark:text-orange-500">{formatINR(exp.amount)}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {totalPages > 1 && (
                  <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-2xl mt-4">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto px-2">
                      {Array.from({ length: totalPages }).map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setCurrentPage(i + 1)}
                          className={`w-8 h-8 shrink-0 rounded-xl font-bold text-sm flex items-center justify-center transition-colors ${
                            currentPage === i + 1 
                              ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400' 
                              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                )}
                </>
              )}
            </div>
          ) : (
            /* TAB CONTENT 2: ALLOCATIONS LIST */
            <div className="space-y-4">
              <div className="rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
                <div className="p-3.5 sm:p-5 border-b-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">Admin Budget Top-Ups History</h3>
                  <span className="text-[11px] sm:text-xs font-bold text-slate-500 truncate">Hostel: {activeHostelName}</span>
                </div>

                <div className="p-3.5 sm:p-6">
                  {allocations.length === 0 ? (
                    <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold shrink-0">
                          <IndianRupee size={18} />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight">Monthly Base Budget Top-Up</div>
                          <div className="text-[10px] sm:text-xs font-semibold text-slate-400 mt-0.5">Assigned for period {selectedMonth}</div>
                        </div>
                      </div>
                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start w-full sm:w-auto border-t sm:border-t-0 border-slate-200/60 dark:border-slate-800 pt-2.5 sm:pt-0">
                        <div className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400">{formatINR(totalAllocated)}</div>
                        <span className="text-[9px] sm:text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50">Verified</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 sm:space-y-3">
                      {allocations.map((a) => (
                        <div key={a.id} className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold shrink-0">
                              <CheckCircle2 size={18} />
                            </div>
                            <div>
                              <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight">Admin Fund Transfer</div>
                              <div className="text-[10px] sm:text-xs font-semibold text-slate-400 mt-0.5">{new Date(a.created_at || Date.now()).toLocaleDateString('en-IN')}</div>
                            </div>
                          </div>
                          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start w-full sm:w-auto border-t sm:border-t-0 border-slate-200/60 dark:border-slate-800 pt-2 sm:pt-0">
                            <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white">{formatINR(a.amount || a.allocated_amount)}</div>
                            <span className="text-[10px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400">Allocated</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* EXPENSE MODAL */}
        <ExpenseModal
          open={expenseModalOpen}
          onClose={() => {
            setExpenseModalOpen(false);
            setEditingExpense(null);
          }}
          isDarkMode={isDarkMode}
          hostelName={activeHostelName}
          month={selectedMonth}
          isEditing={!!editingExpense}
          initial={editingExpense}
          onSave={handleSaveExpense}
          isSaving={isSaving}
          availableAmount={availableBalance}
        />

        {/* Bill Viewer Modal (Supports Multi-attachment Navigation & Zoom) */}
        {typeof document !== 'undefined' && billViewer.open && createPortal(
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6">
            <div
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
              onClick={() => setBillViewer({ open: false, urls: [], activeIndex: 0, scale: 1 })}
            />
            <div className="relative w-full max-w-5xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 z-10 flex flex-col">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-4 bg-slate-50/60 dark:bg-slate-950/60">
                {/* Row 1: Title & Close Button */}
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-lg font-[1000] text-slate-900 dark:text-white flex items-center gap-2.5">
                      <FileText className="text-orange-500" size={22} /> Expense Bill Photo
                    </h3>
                    {billViewer.urls.length > 1 && (
                      <div className="flex items-center gap-1.5 bg-orange-100 dark:bg-orange-950/60 px-3 py-1 rounded-full border border-orange-200 dark:border-orange-800">
                        <span className="text-xs font-black text-orange-700 dark:text-orange-300">
                          Attachment {billViewer.activeIndex + 1} of {billViewer.urls.length}
                        </span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setBillViewer({ open: false, urls: [], activeIndex: 0, scale: 1 })}
                    className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors shrink-0"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Row 2: Zoom, Nav, Download Actions */}
                <div className="flex flex-wrap items-center gap-2 justify-end w-full">
                  {billViewer.urls.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setBillViewer(s => ({ ...s, activeIndex: (s.activeIndex - 1 + s.urls.length) % s.urls.length, scale: 1 }))}
                        className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors flex items-center gap-1"
                      >
                        <ChevronLeft size={16} /> Prev
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillViewer(s => ({ ...s, activeIndex: (s.activeIndex + 1) % s.urls.length, scale: 1 }))}
                        className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors flex items-center gap-1"
                      >
                        Next <ChevronRight size={16} />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setBillViewer(s => ({ ...s, scale: Math.max(0.3, Number(s.scale || 1) - 0.25) }))}
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
                    title="Zoom Out"
                  >
                    <ZoomOut size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillViewer(s => ({ ...s, scale: 1 }))}
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
                    title="Reset Zoom"
                  >
                    <Maximize size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillViewer(s => ({ ...s, scale: Math.min(3.5, Number(s.scale || 1) + 0.25) }))}
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
                    title="Zoom In"
                  >
                    <ZoomIn size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(billViewer.urls[billViewer.activeIndex], `bill_${billViewer.activeIndex + 1}`)}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold text-xs flex items-center gap-2 transition-all shadow-sm"
                  >
                    <Download size={14} /> Download
                  </button>
                </div>
              </div>
              <div className="p-6 bg-slate-100/80 dark:bg-slate-950/80 overflow-auto flex-1 flex items-center justify-center min-h-[50vh]">
                {String(billViewer.urls[billViewer.activeIndex] || '').toLowerCase().includes('.pdf') ? (
                  <iframe
                    src={billViewer.urls[billViewer.activeIndex]}
                    className="w-full h-[75vh] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white"
                    title="PDF Viewer"
                  />
                ) : (
                  <div className="relative transition-transform duration-200 ease-out" style={{ transform: `scale(${billViewer.scale})` }}>
                    <img
                      alt="Attached Bill"
                      src={billViewer.urls[billViewer.activeIndex]}
                      className="max-w-full h-auto max-h-[75vh] object-contain shadow-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white"
                      onDragStart={(e) => e.preventDefault()}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Digital Cash Memo Viewer Modal */}
        {typeof document !== 'undefined' && digitalMemoViewer.open && createPortal(
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6">
            <div
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
              onClick={() => setDigitalMemoViewer({ open: false, html: '', meta: '' })}
            />
            <div className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 z-10 flex flex-col">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-950/60">
                <h3 className="text-lg font-[1000] text-slate-900 dark:text-white flex items-center gap-2.5">
                  <Receipt className="text-orange-500" size={22} /> Digital Cash Voucher
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDigitalMemoViewer({ open: false, html: '', meta: '' })}
                    className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 dark:bg-slate-950/50">
                <div
                  className="rounded-2xl overflow-hidden shadow-sm"
                  dangerouslySetInnerHTML={{ __html: digitalMemoViewer.html }}
                />
              </div>
              <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900">
                <span className="text-xs font-bold text-slate-400">{digitalMemoViewer.meta}</span>
                <button
                  type="button"
                  onClick={() => setDigitalMemoViewer({ open: false, html: '', meta: '' })}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold text-xs hover:bg-slate-800 transition-colors"
                >
                  Close Voucher
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      </div>
    </div>
  );
}
