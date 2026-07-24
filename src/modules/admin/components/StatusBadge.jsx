// src/modules/admin/components/StatusBadge.jsx
import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';

export default function StatusBadge({ status }) {
  const s = String(status).toLowerCase();
  
  if (s === 'completed' || s === 'approved') {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
        <CheckCircle2 size={12} /><span>Completed</span>
      </div>
    );
  }
  
  if (s === 'pending' || s === 'submitted') {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
        <Clock size={12} className="animate-pulse" /><span>Pending</span>
      </div>
    );
  }
  
  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
      <XCircle size={12} /><span>Failed/Rejected</span>
    </div>
  );
}
