import React from 'react';
import { motion } from 'framer-motion';
import { Shield, User, Loader2 } from 'lucide-react';

export default function WardenPaymentAccessCard({
    wardenSetups,
    loadingWardens,
    savingWarden,
    handleWardenClick
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden mt-8"
        >
            <div className="p-6 md:p-8">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-100 pb-2 mb-6 flex items-center gap-2">
                    <Shield size={16} className="text-orange-600" />
                    Warden Payment Access Controls
                </h3>

                <div className="space-y-4">
                    <p className="text-sm text-slate-500 max-w-3xl leading-relaxed mb-6">
                        Determine which wardens have strict authorization to collect Cash payments.
                    </p>

                    {loadingWardens ? (
                        <div className="flex items-center justify-center p-8 bg-slate-50 rounded-2xl">
                            <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
                        </div>
                    ) : wardenSetups.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-slate-500 font-medium">No active wardens assigned to your hostels yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {wardenSetups.map(w => (
                                <div key={w.assignment_id} className={`relative p-5 rounded-2xl border-2 transition-all ${w.can_collect_payments ? 'border-orange-200 bg-orange-50/50' : 'border-slate-200 bg-slate-50'} shadow-sm flex flex-col justify-between overflow-hidden group`}>

                                    {w.can_collect_payments && (
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-bl-full pointer-events-none" />
                                    )}

                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${w.can_collect_payments ? 'bg-orange-500 text-white' : 'bg-white text-slate-400 border border-slate-200'}`}>
                                                <User size={18} />
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-md ${w.can_collect_payments ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                                                    {w.can_collect_payments ? 'Authorized' : 'Restricted'}
                                                </span>
                                            </div>
                                        </div>
                                        <h4 className="font-bold text-slate-900 text-lg">{w.warden_name}</h4>
                                        <p className="text-xs text-slate-500 font-medium mt-1 mb-6">
                                            <span className="text-slate-700 font-bold">Hostel:</span> {w.hostel_name}
                                        </p>
                                    </div>

                                    <button
                                        onClick={() => handleWardenClick(w.assignment_id, w.can_collect_payments)}
                                        disabled={savingWarden === w.assignment_id}
                                        className={`w-full py-3 rounded-xl font-bold text-sm transition-all focus:outline-none flex justify-center items-center gap-2 ${savingWarden === w.assignment_id ? 'opacity-50 cursor-not-allowed bg-slate-200 text-slate-500' :
                                            w.can_collect_payments
                                                ? 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 hover:text-red-600'
                                                : 'bg-slate-900 text-white hover:bg-slate-800 shadow-md'
                                            }`}
                                    >
                                        {savingWarden === w.assignment_id ? (
                                            <Loader2 size={16} className="animate-spin" />
                                        ) : w.can_collect_payments ? (
                                            'Revoke Authorization'
                                        ) : (
                                            'Grant Cash Authorization'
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
