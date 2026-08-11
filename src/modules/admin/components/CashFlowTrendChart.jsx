import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { LineChart, ChevronUp, ChevronDown, TrendingUp } from 'lucide-react';
import { formatINR, buildMonthlyTrend } from '../utils/ledgerUtils';

const TrendTooltip = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white/95 backdrop-blur rounded-2xl border border-slate-100 px-4 py-3 shadow-xl">
      <div className="text-xs font-black text-slate-900 mb-2">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center gap-2 text-[11px] font-bold mb-1">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-slate-500 capitalize">{entry.dataKey}</span>
          <span className="ml-auto text-slate-900 font-black pl-4">{formatINR(entry.value)}</span>
        </div>
      ))}
    </div>
  );
};

const CashFlowTrendChart = ({ transactions = [], hostelFilter = 'all' }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const data = useMemo(() => buildMonthlyTrend(transactions, hostelFilter), [transactions, hostelFilter]);
  const hasData = data.some(d => d.income > 0 || d.expense > 0);

  const totalIncome = data.reduce((s, d) => s + d.income, 0);
  const totalExpense = data.reduce((s, d) => s + d.expense, 0);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 transition-all duration-300">
      <div
        className="flex items-center justify-between gap-3 cursor-pointer select-none group"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-colors ${isExpanded ? 'bg-orange-500 text-white' : 'bg-orange-50 text-orange-600 group-hover:bg-orange-100'}`}>
            <LineChart className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-lg font-bold text-slate-900 truncate">Cash Flow Trend</h3>
            <p className="text-[11px] sm:text-sm text-slate-500 mt-0.5 truncate hidden sm:block">Month-wise income vs expense — last 6 months</p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
          <div className="hidden sm:flex items-center gap-4 text-right">
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Income</div>
              <div className="text-sm font-black text-emerald-600 leading-tight">{formatINR(totalIncome)}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Expense</div>
              <div className="text-sm font-black text-rose-600 leading-tight">{formatINR(totalExpense)}</div>
            </div>
          </div>
          <div className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl transition-colors ${isExpanded ? 'bg-slate-100' : 'bg-slate-50 group-hover:bg-slate-100'}`}>
            {isExpanded ? <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" /> : <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" />}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="pt-6 mt-6 border-t border-slate-100">
              {!hasData ? (
                <div className="py-10 text-center">
                  <TrendingUp className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-bold text-slate-500">Not enough realised transactions to plot a trend yet.</p>
                </div>
              ) : (
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gradIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradExpense" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 12, fontWeight: 700, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fontWeight: 600, fill: '#94a3b8' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(v >= 100000 ? 0 : 1)}k` : v}`}
                        width={52}
                      />
                      <Tooltip content={<TrendTooltip />} />
                      <Legend
                        iconType="circle"
                        iconSize={8}
                        formatter={(value) => <span className="text-xs font-bold text-slate-600 capitalize">{value}</span>}
                      />
                      <Area
                        type="monotone"
                        dataKey="income"
                        name="Income"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        fill="url(#gradIncome)"
                        dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="expense"
                        name="Expense"
                        stroke="#f43f5e"
                        strokeWidth={2.5}
                        fill="url(#gradExpense)"
                        dot={{ r: 3, fill: '#f43f5e', strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CashFlowTrendChart;