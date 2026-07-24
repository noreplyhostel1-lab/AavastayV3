import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, ChevronUp, ChevronDown } from 'lucide-react';
import { formatINR } from '../utils/pettyCashConstants.jsx';

const CategoryBreakdownChart = ({ expenses = [] }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const chartData = useMemo(() => {
    const map = new Map();
    let total = 0;
    for (const e of expenses) {
      if (String(e.status || '').toLowerCase() !== 'approved') continue;
      const cat = String(e.category || 'Uncategorized').trim() || 'Uncategorized';
      const amt = Number(e.amount || 0);
      if (amt <= 0) continue;
      total += amt;
      map.set(cat, (map.get(cat) || 0) + amt);
    }
    const colors = [
      '#ea580c', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899',
      '#f59e0b', '#06b6d4', '#6366f1', '#14b8a6', '#f43f5e'
    ];
    const list = Array.from(map.entries()).map(([category, amount], i) => ({
      category,
      amount,
      percentage: total > 0 ? ((amount / total) * 100).toFixed(1) : '0.0',
      color: colors[i % colors.length]
    }));
    list.sort((a, b) => b.amount - a.amount);
    return { list, total };
  }, [expenses]);

  if (chartData.list.length === 0) return null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm transition-all duration-300">
      <div 
        className="flex items-center justify-between gap-3 cursor-pointer select-none group"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-colors ${isExpanded ? 'bg-orange-500 text-white' : 'bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 group-hover:bg-orange-100 dark:group-hover:bg-orange-900/50'}`}>
            <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              Where Money is Being Spent
            </h3>
            <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate hidden sm:block">
              Category breakdown of your approved bills
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
          <div className="text-right">
            <div className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Total Spent</div>
            <div className="text-sm sm:text-lg font-black text-slate-900 dark:text-white leading-tight">{formatINR(chartData.total)}</div>
          </div>
          <div className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl transition-colors ${isExpanded ? 'bg-slate-100 dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-800/50 group-hover:bg-slate-100 dark:group-hover:bg-slate-800'}`}>
            {isExpanded ? <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600 dark:text-slate-400" /> : <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600 dark:text-slate-400" />}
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
            <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-col lg:flex-row gap-6 lg:items-center">
                
                {/* Donut Chart Section */}
                <div className="w-full lg:w-1/3 flex items-center justify-center min-h-[180px] sm:min-h-[220px] -my-2 sm:my-0">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={chartData.list}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={5}
                        dataKey="amount"
                        nameKey="category"
                        stroke="none"
                        cornerRadius={4}
                      >
                        {chartData.list.map((item, index) => (
                          <Cell key={`cell-${index}`} fill={item.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatINR(value)}
                        contentStyle={{ 
                          borderRadius: '16px', 
                          border: 'none', 
                          backgroundColor: 'rgba(255, 255, 255, 0.95)',
                          boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
                          fontWeight: 'bold',
                          color: '#1e293b'
                        }}
                        itemStyle={{ color: '#1e293b', fontWeight: '800' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Progress Bars Section */}
                <div className="w-full lg:w-2/3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                    {chartData.list.map((item) => (
                      <div key={item.category} className="space-y-2.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-3">
                            <span className="w-4 h-4 rounded-lg shrink-0 shadow-sm" style={{ backgroundColor: item.color }} />
                            {item.category}
                          </span>
                          <div className="flex items-center gap-3 font-semibold">
                            <span className="text-xs px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">{item.percentage}%</span>
                            <span className="text-slate-900 dark:text-white min-w-[75px] text-right">{formatINR(item.amount)}</span>
                          </div>
                        </div>
                        <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${item.percentage}%`, backgroundColor: item.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CategoryBreakdownChart;
