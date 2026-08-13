import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, CreditCard, Clock } from 'lucide-react';

export default function SubscriptionTab({ detailedHostels }) {
    // Sub-section navigation state ('upgrade' or 'purchases')
    const [activeSubTab, setActiveSubTab] = useState('upgrade');

    return (
        <div className="space-y-6">
            {/* Sub-section Navigation */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-px">
                <button
                    onClick={() => setActiveSubTab('upgrade')}
                    className={`px-6 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                        activeSubTab === 'upgrade'
                            ? 'border-orange-500 text-orange-600'
                            : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                >
                    <Zap size={16} /> Upgrade Plan
                </button>
                <button
                    onClick={() => setActiveSubTab('purchases')}
                    className={`px-6 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                        activeSubTab === 'purchases'
                            ? 'border-orange-500 text-orange-600'
                            : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                >
                    <CreditCard size={16} /> My Purchases
                </button>
            </div>

            <AnimatePresence mode="wait">
                {/* Upgrade Plan Section */}
                {activeSubTab === 'upgrade' && (
                    <motion.div 
                        key="upgrade"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                    >
                        {/* Coming Soon - Vistaar Plan */}
                        <div className="bg-white border border-slate-200 rounded-3xl p-10 sm:p-16 shadow-sm text-center">
                            <div className="w-16 h-16 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mx-auto mb-6 shadow-sm">
                                <Clock size={30} />
                            </div>
                            <h2 className="text-2xl font-black text-slate-900">Vistaar Plan — Coming Soon</h2>
                            <p className="text-slate-500 font-medium mt-3 max-w-md mx-auto leading-relaxed">
                                The Vistaar upgrade is under construction. We'll let you know as soon as it's available for your properties.
                            </p>
                            <span className="inline-flex items-center gap-2 px-4 py-2 mt-6 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-black uppercase tracking-wider">
                                <Clock size={14} /> Not Available Yet
                            </span>
                        </div>
                    </motion.div>
                )}

                {/* My Purchases Section */}
                {activeSubTab === 'purchases' && (
                    <motion.div 
                        key="purchases"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm"
                    >
                        <div className="flex items-center gap-4 pb-5 border-b border-slate-100 mb-6">
                            <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0 shadow-sm">
                                <CreditCard size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">Purchase History</h2>
                                <p className="text-sm text-slate-500 font-medium mt-0.5">View your past transactions and invoices.</p>
                            </div>
                        </div>

                        {/* Dummy Transaction Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-400">
                                        <th className="py-3 font-bold">Date</th>
                                        <th className="py-3 font-bold">Plan</th>
                                        <th className="py-3 font-bold">Amount</th>
                                        <th className="py-3 font-bold">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td colSpan={4} className="py-12 text-center">
                                            <div className="flex flex-col items-center gap-2">
                                                <CreditCard className="text-slate-300" size={28} />
                                                <p className="text-sm font-bold text-slate-600">No purchases yet</p>
                                                <p className="text-xs text-slate-400 font-medium">Your purchases will appear here once paid plans are available.</p>
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
