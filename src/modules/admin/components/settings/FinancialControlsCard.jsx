import React from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Loader2 } from 'lucide-react';

export default function FinancialControlsCard({
    paymentSettings,
    loadingPayments,
    savingPayment,
    handlePaymentClick
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden mt-8"
        >
            <div className="p-6 md:p-8">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-100 pb-2 mb-6">Financial Controls</h3>

                <div className="space-y-4">
                    <p className="text-sm text-slate-500 max-w-3xl leading-relaxed mb-6">
                        Manage online payment capabilities for your properties.
                    </p>

                    {loadingPayments ? (
                        <div className="flex items-center justify-center p-8 bg-slate-50 rounded-2xl">
                            <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
                        </div>
                    ) : paymentSettings.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-slate-500 font-medium">No properties found. Add a property to configure payment settings.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {paymentSettings.map(setting => (
                                <div key={setting.hostel_id} className={`relative p-5 rounded-2xl border-2 transition-all ${setting.online_payments_enabled ? 'border-orange-200 bg-orange-50/50' : 'border-slate-200 bg-slate-50'} shadow-sm flex flex-col justify-between overflow-hidden group`}>

                                    {setting.online_payments_enabled && (
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-bl-full pointer-events-none" />
                                    )}

                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${setting.online_payments_enabled ? 'bg-orange-500 text-white' : 'bg-white text-slate-400 border border-slate-200'}`}>
                                                <CreditCard size={18} />
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-md ${setting.online_payments_enabled ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                                                    {setting.online_payments_enabled ? 'Active' : 'Disabled'}
                                                </span>
                                            </div>
                                        </div>
                                        <h4 className="font-bold text-slate-900 text-lg">{setting.hostel_name}</h4>
                                    </div>

                                    <button
                                        onClick={() => handlePaymentClick(setting.hostel_id, setting.online_payments_enabled)}
                                        disabled={savingPayment === setting.hostel_id}
                                        className={`w-full py-3 rounded-xl font-bold text-sm transition-all focus:outline-none flex justify-center items-center gap-2 ${savingPayment === setting.hostel_id ? 'opacity-50 cursor-not-allowed bg-slate-200 text-slate-500' :
                                            setting.online_payments_enabled
                                                ? 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 hover:text-red-600'
                                                : 'bg-slate-900 text-white hover:bg-slate-800 shadow-md'
                                            }`}
                                    >
                                        {savingPayment === setting.hostel_id ? (
                                            <Loader2 size={16} className="animate-spin" />
                                        ) : setting.online_payments_enabled ? (
                                            'Disable Online Gateway'
                                        ) : (
                                            'Enable Online Gateway'
                                        )}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
