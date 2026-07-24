import React from 'react';
import { motion } from 'framer-motion';
import { FileSignature, Loader2, ShieldCheck, ShieldOff, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function RentAgreementCard({
    hostels,
    agreementSettings,
    loadingAgreements,
    savingAgreement,
    handleAgreementToggle
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden mt-8"
        >
            <div className="p-6 md:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-6">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Rent Agreement System</h3>
                    <Link
                        to="/admin/rent-agreement"
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-600 font-bold text-xs transition-colors"
                    >
                        <span>Manage Clauses & Points</span>
                        <ArrowRight size={14} />
                    </Link>
                </div>

                <div className="space-y-4">
                    <p className="text-sm text-slate-500 max-w-3xl leading-relaxed mb-6">
                        Enable or disable the digital rent agreement system for each of your properties. When enabled, tenants will be required to sign a digital rent agreement before their stay is activated.
                    </p>

                    {loadingAgreements ? (
                        <div className="flex items-center justify-center p-8 bg-slate-50 rounded-2xl">
                            <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
                        </div>
                    ) : !hostels || hostels.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-slate-500 font-medium">No properties found. Add a property to configure rent agreement settings.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {hostels.map(hostel => {
                                const isEnabled = agreementSettings[hostel.id] || false;
                                const isSaving = savingAgreement === hostel.id;

                                return (
                                    <div
                                        key={hostel.id}
                                        className={`relative p-5 rounded-2xl border-2 transition-all ${isEnabled ? 'border-violet-200 bg-violet-50/50' : 'border-slate-200 bg-slate-50'} shadow-sm flex flex-col justify-between overflow-hidden group`}
                                    >
                                        {isEnabled && (
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/5 rounded-bl-full pointer-events-none" />
                                        )}

                                        <div>
                                            <div className="flex items-center justify-between mb-4">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${isEnabled ? 'bg-violet-500 text-white' : 'bg-white text-slate-400 border border-slate-200'}`}>
                                                    <FileSignature size={18} />
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-md ${isEnabled ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                                                        {isEnabled ? 'Active' : 'Disabled'}
                                                    </span>
                                                </div>
                                            </div>
                                            <h4 className="font-bold text-slate-900 text-lg">{hostel.name}</h4>
                                            <p className="text-xs text-slate-400 mt-1 font-medium">
                                                {isEnabled ? 'Tenants must sign a digital agreement' : 'No agreement required for tenants'}
                                            </p>
                                        </div>

                                        <button
                                            onClick={() => handleAgreementToggle(hostel.id, isEnabled)}
                                            disabled={isSaving}
                                            className={`w-full py-3 mt-4 rounded-xl font-bold text-sm transition-all focus:outline-none flex justify-center items-center gap-2 ${isSaving ? 'opacity-50 cursor-not-allowed bg-slate-200 text-slate-500' :
                                                isEnabled
                                                    ? 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 hover:text-red-600'
                                                    : 'bg-slate-900 text-white hover:bg-slate-800 shadow-md'
                                                }`}
                                        >
                                            {isSaving ? (
                                                <Loader2 size={16} className="animate-spin" />
                                            ) : isEnabled ? (
                                                <>
                                                    <ShieldOff size={15} />
                                                    Disable Agreement
                                                </>
                                            ) : (
                                                <>
                                                    <ShieldCheck size={15} />
                                                    Enable Agreement
                                                </>
                                            )}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
