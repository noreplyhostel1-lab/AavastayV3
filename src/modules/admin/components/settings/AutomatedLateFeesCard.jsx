import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, IndianRupee, Loader2, Save } from 'lucide-react';

export default function AutomatedLateFeesCard({
    isGlobalLateFeeEnabled,
    setIsGlobalLateFeeEnabled,
    lateFeeAmount,
    setLateFeeAmount,
    gracePeriodDays,
    setGracePeriodDays,
    isSavingLateFee,
    saveGlobalLateFeePolicy,
    paymentSettings,
    setCustomLateFeeModal
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden mt-8"
        >
            <div className="p-6 md:p-8">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-100 pb-2 mb-6 flex items-center gap-2">
                    <AlertTriangle size={16} className="text-orange-600" />
                    Automated Late Fees
                </h3>

                <div className="space-y-8">
                    <p className="text-sm text-slate-500 max-w-3xl leading-relaxed">
                        Configure automated penalties for overdue rent.
                    </p>

                    <div className={`rounded-2xl p-6 border-2 transition-all duration-300 ${isGlobalLateFeeEnabled ? 'bg-orange-50/30 border-orange-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                            <div>
                                <h4 className="font-bold text-slate-900 text-lg">Global Late Fee Policy</h4>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className={`text-sm font-bold ${isGlobalLateFeeEnabled ? 'text-orange-600' : 'text-slate-500'}`}>
                                    {isGlobalLateFeeEnabled ? 'Enabled Globally' : 'Currently Disabled'}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setIsGlobalLateFeeEnabled(!isGlobalLateFeeEnabled)}
                                    className={`relative inline-flex h-[28px] w-[50px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 ease-in-out focus:outline-none ${isGlobalLateFeeEnabled ? 'bg-orange-500' : 'bg-slate-300'}`}
                                >
                                    <span className={`pointer-events-none inline-block h-[24px] w-[24px] transform rounded-full bg-white shadow-md ring-0 transition duration-300 ease-in-out ${isGlobalLateFeeEnabled ? 'translate-x-[22px]' : 'translate-x-0'}`} />
                                </button>
                            </div>
                        </div>

                        {isGlobalLateFeeEnabled && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Late Fee Amount</label>
                                        <div className="relative">
                                            <IndianRupee size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                            <input 
                                                type="number" 
                                                value={lateFeeAmount}
                                                onChange={(e) => setLateFeeAmount(e.target.value)}
                                                className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all" 
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Grace Period (Days)</label>
                                        <input 
                                            type="number" 
                                            value={gracePeriodDays}
                                            onChange={(e) => setGracePeriodDays(e.target.value)}
                                            className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all" 
                                        />
                                    </div>
                                </div>
                                <div className="pt-2 flex justify-end">
                                    <button 
                                        disabled={isSavingLateFee}
                                        onClick={saveGlobalLateFeePolicy}
                                        className="bg-slate-900 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors flex items-center gap-2 shadow-md disabled:opacity-50"
                                    >
                                        {isSavingLateFee ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                        Save Global Policy
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </div>

                    {isGlobalLateFeeEnabled && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pt-4 border-t border-slate-100">
                            <h4 className="font-bold text-slate-900 text-lg mb-4">Property Overrides</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {paymentSettings.map(setting => (
                                    <div key={setting.hostel_id} className={`p-5 rounded-2xl border-2 ${setting.use_custom_late_fee ? 'border-orange-200 bg-orange-50/20' : 'border-slate-200 bg-white'} shadow-sm flex flex-col justify-between group transition-colors`}>
                                        <div>
                                            <h4 className="font-bold text-slate-900 text-base">{setting.hostel_name}</h4>
                                        </div>
                                        <button 
                                            onClick={() => setCustomLateFeeModal({
                                                isOpen: true,
                                                hostelId: setting.hostel_id,
                                                hostelName: setting.hostel_name,
                                                use_custom: setting.use_custom_late_fee,
                                                amount: setting.custom_late_fee_amount?.toString() || lateFeeAmount,
                                                grace: setting.custom_grace_period_days?.toString() || gracePeriodDays
                                            })}
                                            className="mt-5 w-full py-2.5 rounded-xl font-bold text-xs border border-slate-200 text-slate-700 hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 transition-colors"
                                        >
                                            Set Custom Rule
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
