import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Scale, X, User, CheckCircle2, Clock, Calendar, FileText, FileSignature } from 'lucide-react';
import { supabase } from '@/services/supabase';

// Helper component to load student signature from private Supabase storage
function StudentSignatureImage({ signatureUrl }) {
    const [imgSrc, setImgSrc] = useState(null);

    useEffect(() => {
        if (!signatureUrl) return;
        // If it's already a full URL (public), use directly
        if (signatureUrl.startsWith('http')) {
            setImgSrc(signatureUrl);
            return;
        }
        // Otherwise, create a signed URL from private bucket
        const fetchSignedUrl = async () => {
            try {
                const { data, error } = await supabase.storage
                    .from('student_signatures')
                    .createSignedUrl(signatureUrl, 3600); // 1 hour expiry
                if (!error && data?.signedUrl) {
                    setImgSrc(data.signedUrl);
                }
            } catch (err) {
                console.error('Error fetching student signature:', err);
            }
        };
        fetchSignedUrl();
    }, [signatureUrl]);

    if (!imgSrc) return null;
    return (
        <img 
            src={imgSrc} 
            alt="Student Signature" 
            className="max-h-[150%] max-w-[90%] object-contain object-left mix-blend-multiply transform scale-110 sm:scale-125 origin-left"
        />
    );
}

export default function AgreementPreviewModal({
    isOpen,
    onClose,
    selectedPreviewAgreement,
    currentHostel,
    currentConfig,
    currentClauses,
    isStudentMode = false,
    onProceedESign
}) {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/75 backdrop-blur-md"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[85dvh] sm:max-h-[90vh] my-4 sm:my-8"
                    >
                        {/* Header */}
                        <div className="p-3 sm:p-6 md:p-8 bg-slate-900 text-white flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-2.5 sm:gap-4">
                                <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-2xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
                                    <Scale className="w-4 h-4 sm:w-6 sm:h-6" />
                                </div>
                                <div>
                                    <span className="text-[8px] sm:text-[10px] font-[1000] text-orange-400 uppercase tracking-wider block mb-0.5 sm:mb-1">
                                        {isStudentMode ? 'Student Digital Stay Agreement' : 'Tenant Digital Stay Agreement'}
                                    </span>
                                    <h3 className="font-[1000] text-xs sm:text-2xl tracking-tight leading-snug sm:leading-none text-white">
                                        {currentHostel?.name} <span className="hidden sm:inline">—</span><br className="sm:hidden" /> Tenant Agreement
                                    </h3>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                            >
                                <X className="w-4 h-4 sm:w-6 sm:h-6" />
                            </button>
                        </div>

                        <div className="p-2.5 sm:p-6 md:p-8 overflow-y-auto space-y-2.5 sm:space-y-6 flex-1 bg-slate-50/70">
                            {/* Student & Guardian Profile Details Header Card (When viewing specific student copy) */}
                            {selectedPreviewAgreement && (
                                <div className="bg-white p-3 sm:p-6 rounded-xl sm:rounded-3xl border border-orange-200/80 shadow-xs space-y-2.5 sm:space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 border-b border-slate-100 pb-2 sm:pb-4">
                                        <div className="flex items-center gap-2.5 sm:gap-3.5">
                                            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-2xl bg-orange-500 text-white flex items-center justify-center font-[1000] text-xs sm:text-lg shadow-md shrink-0">
                                                <User className="w-4 h-4 sm:w-[22px] sm:h-[22px]" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-1.5 sm:gap-2">
                                                    <h4 className="font-[1000] text-xs sm:text-base text-slate-900">{selectedPreviewAgreement.full_name}</h4>
                                                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-[1000] text-[8px] sm:text-[10px] uppercase">
                                                        {selectedPreviewAgreement.aava_id}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] sm:text-xs font-bold text-slate-500 mt-0.5">
                                                    Mobile: {selectedPreviewAgreement.phone || 'N/A'}
                                                </p>
                                            </div>
                                        </div>
                                        {selectedPreviewAgreement.status === 'Signed & Verified' ? (
                                            <span className="px-2 py-0.5 sm:px-3 sm:py-1 rounded-full bg-emerald-100 text-emerald-800 font-[1000] text-[9px] sm:text-xs self-start sm:self-center border border-emerald-300 flex items-center gap-1 shadow-2xs">
                                                <CheckCircle2 size={13} className="text-emerald-600 sm:w-[15px]" /> Signed & Verified
                                            </span>
                                        ) : selectedPreviewAgreement.status === 'Pending Verification' ? (
                                            <span className="px-2 py-0.5 sm:px-3 sm:py-1 rounded-full bg-amber-100 text-amber-800 font-[1000] text-[9px] sm:text-xs self-start sm:self-center border border-amber-300 flex items-center gap-1 shadow-2xs">
                                                <Clock size={13} className="text-amber-600 sm:w-[15px]" /> Pending Verification
                                            </span>
                                        ) : selectedPreviewAgreement.status === 'Rejected' ? (
                                            <span className="px-2 py-0.5 sm:px-3 sm:py-1 rounded-full bg-rose-100 text-rose-800 font-[1000] text-[9px] sm:text-xs self-start sm:self-center border border-rose-300 flex items-center gap-1 shadow-2xs">
                                                <X size={13} className="text-rose-600 sm:w-[15px]" /> Rejected
                                            </span>
                                        ) : (
                                            <span className="px-2 py-0.5 sm:px-3 sm:py-1 rounded-full bg-amber-100 text-amber-800 font-[1000] text-[9px] sm:text-xs self-start sm:self-center border border-amber-300 flex items-center gap-1 shadow-2xs">
                                                <Clock size={13} className="text-amber-600 sm:w-[15px]" /> Signature Pending
                                            </span>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-2 gap-2 sm:gap-3 text-[10px] sm:text-xs">
                                        <div className="bg-slate-50 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-slate-100">
                                            <span className="text-[8px] sm:text-[10px] font-[1000] uppercase text-slate-400 tracking-wider block mb-0.5">Father / Guardian</span>
                                            <span className="font-[1000] text-slate-900 truncate block">{selectedPreviewAgreement.father_name || 'N/A'}</span>
                                        </div>
                                        <div className="bg-slate-50 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-slate-100">
                                            <span className="text-[8px] sm:text-[10px] font-[1000] uppercase text-slate-400 tracking-wider block mb-0.5">Guardian Mobile</span>
                                            <span className="font-bold text-slate-800 truncate block">{selectedPreviewAgreement.father_mobile || 'N/A'}</span>
                                        </div>
                                        <div className="bg-slate-50 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-slate-100 col-span-2">
                                            <span className="text-[8px] sm:text-[10px] font-[1000] uppercase text-slate-400 tracking-wider block mb-0.5">Permanent Address</span>
                                            <span className="font-medium text-slate-800 leading-snug block line-clamp-2">{selectedPreviewAgreement.permanent_address || 'N/A'}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Core Stay & Dues Breakdown Box */}
                            <div className="bg-white p-3 sm:p-6 rounded-xl sm:rounded-3xl border border-slate-200/80 shadow-xs">
                                <h4 className="font-[1000] text-slate-900 text-xs sm:text-base mb-2.5 sm:mb-4 border-b border-slate-100 pb-2 sm:pb-3 flex items-center gap-1.5 sm:gap-2">
                                    <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-500 shrink-0" />
                                    {selectedPreviewAgreement ? 'Stay Allocation & Dues Breakdown' : 'Agreement Core Variables'}
                                </h4>
                                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3.5 text-[10px] sm:text-xs font-medium">
                                    <div className="p-2 sm:p-3.5 bg-slate-50 rounded-lg sm:rounded-2xl border border-slate-100 col-span-2 sm:col-span-2 lg:col-span-3">
                                        <span className="text-slate-400 font-bold block uppercase tracking-wider text-[8px] sm:text-[10px] mb-0.5 sm:mb-1">Property & Room</span>
                                        <strong className="text-slate-900 font-[1000] text-xs sm:text-sm block">
                                            {currentHostel?.name} (Room {selectedPreviewAgreement ? selectedPreviewAgreement.room_number : 'Assigned'})
                                        </strong>
                                    </div>

                                    {(selectedPreviewAgreement?.booking_source === 'Prebooking' || selectedPreviewAgreement?.prebooking_id) && (
                                        <div className="p-2 sm:p-3.5 bg-amber-500/10 rounded-lg sm:rounded-2xl border border-amber-300/80">
                                            <span className="text-amber-800 font-bold block uppercase tracking-wider text-[8px] sm:text-[10px] mb-0.5 sm:mb-1">Prebooking Advance</span>
                                            <strong className="text-emerald-700 font-[1000] text-xs sm:text-sm block">
                                                ₹{Number(selectedPreviewAgreement?.prebooking_amount || 500).toLocaleString()}
                                            </strong>
                                        </div>
                                    )}

                                    <div className="p-2 sm:p-3.5 bg-orange-500/10 rounded-lg sm:rounded-2xl border border-orange-300/80">
                                        <span className="text-orange-800 font-bold block uppercase tracking-wider text-[8px] sm:text-[10px] mb-0.5 sm:mb-1">Agreed Monthly Rent</span>
                                        <strong className="text-orange-700 font-[1000] text-xs sm:text-sm block">
                                            {selectedPreviewAgreement 
                                                ? (selectedPreviewAgreement.rent_amount && selectedPreviewAgreement.rent_amount !== 'N/A' 
                                                    ? `${selectedPreviewAgreement.rent_amount}/mo` 
                                                    : (selectedPreviewAgreement.monthly_rent ? `₹${Number(selectedPreviewAgreement.monthly_rent).toLocaleString()}/mo` : 'N/A'))
                                                : 'Configured Rate'}
                                        </strong>
                                    </div>

                                    <div className="p-2 sm:p-3.5 bg-slate-50 rounded-lg sm:rounded-2xl border border-slate-100">
                                        <span className="text-slate-400 font-bold block uppercase tracking-wider text-[8px] sm:text-[10px] mb-0.5 sm:mb-1">Lock-In Validity</span>
                                        <strong className="text-slate-900 font-[1000] text-xs sm:text-sm block">
                                            {selectedPreviewAgreement ? selectedPreviewAgreement.validity_months : currentConfig?.validity_months}
                                        </strong>
                                    </div>

                                    <div className="p-2 sm:p-3.5 bg-slate-50 rounded-lg sm:rounded-2xl border border-slate-100">
                                        <span className="text-slate-400 font-bold block uppercase tracking-wider text-[8px] sm:text-[10px] mb-0.5 sm:mb-1">Effective Start</span>
                                        <strong className="text-slate-900 font-[1000] text-xs sm:text-sm block truncate">
                                            {selectedPreviewAgreement 
                                                ? (selectedPreviewAgreement.start_date || selectedPreviewAgreement.assigned_at)
                                                : 'Check-in Date'}
                                        </strong>
                                    </div>

                                    <div className="p-2 sm:p-3.5 bg-slate-50 rounded-lg sm:rounded-2xl border border-slate-100 col-span-2 sm:col-span-2 lg:col-span-3">
                                        <span className="text-slate-400 font-bold block uppercase tracking-wider text-[8px] sm:text-[10px] mb-0.5 sm:mb-1">Agreement Tenure</span>
                                        <strong className="text-slate-900 font-[1000] text-xs sm:text-sm block">
                                            {selectedPreviewAgreement 
                                                ? `${selectedPreviewAgreement.start_date || selectedPreviewAgreement.assigned_at} to ${selectedPreviewAgreement.valid_until}`
                                                : `${currentConfig?.notice_period_days}`}
                                        </strong>
                                    </div>

                                    <div className="p-2 sm:p-3.5 bg-slate-50 rounded-lg sm:rounded-2xl border border-slate-100">
                                        <span className="text-slate-400 font-bold block uppercase tracking-wider text-[8px] sm:text-[10px] mb-0.5 sm:mb-1">Issued Date</span>
                                        <strong className="text-slate-700 font-[1000] text-xs sm:text-sm block">
                                            {selectedPreviewAgreement ? selectedPreviewAgreement.assigned_at : 'Today'}
                                        </strong>
                                    </div>

                                    <div className="p-2 sm:p-3.5 bg-slate-50 rounded-lg sm:rounded-2xl border border-slate-100">
                                        <span className="text-slate-400 font-bold block uppercase tracking-wider text-[8px] sm:text-[10px] mb-0.5 sm:mb-1">Jurisdiction</span>
                                        <strong className="text-slate-900 font-[1000] text-xs sm:text-sm block truncate">{currentConfig?.jurisdiction_city}</strong>
                                    </div>
                                </div>
                            </div>

                            {/* Numbered Terms & Conditions */}
                            <div className="space-y-2.5 sm:space-y-3.5">
                                {(() => {
                                    const activePreviewClauses = currentClauses?.filter(c => c.isActive !== false) || [];
                                    return (
                                        <>
                                            <h4 className="font-[1000] text-slate-900 text-xs sm:text-base px-1 flex items-center gap-1.5 sm:gap-2">
                                                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-500 shrink-0" />
                                                Numbered Terms & Rules ({activePreviewClauses.length} Active Points)
                                            </h4>
                                            {activePreviewClauses.map((clause, idx) => {
                                                let displayContent = clause.content;
                                                
                                                if (selectedPreviewAgreement && clause.autoLink === 'validity_months' && currentConfig?.validity_months) {
                                                    displayContent = displayContent.replace(
                                                        new RegExp(currentConfig.validity_months, 'gi'), 
                                                        selectedPreviewAgreement.validity_months
                                                    );
                                                }

                                                return (
                                                    <div key={clause.id} className="bg-white p-3 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-xs">
                                                        <h5 className="font-[1000] text-xs sm:text-sm text-slate-900 mb-1 sm:mb-1.5 flex items-center gap-1.5 sm:gap-2">
                                                            <span className="px-1.5 py-0.5 rounded-md bg-orange-100 text-orange-700 font-[1000] text-[9px] sm:text-xs">#{idx + 1}</span>
                                                            {clause.title}
                                                        </h5>
                                                        <p className="text-[11px] sm:text-sm font-medium text-slate-600 leading-relaxed pl-1 sm:pl-8 whitespace-pre-line">
                                                            {displayContent}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </>
                                    );
                                })()}
                            </div>

                            {/* Digital Acceptance & Signatory Footer */}
                            <div className="bg-white p-2.5 sm:p-5 rounded-xl sm:rounded-3xl border border-slate-200/80 shadow-xs grid grid-cols-2 sm:grid-cols-2 gap-2 sm:gap-4 text-[10px] sm:text-xs">
                                <div className="p-2.5 sm:p-4 rounded-lg sm:rounded-2xl bg-slate-50 border border-slate-200/60 flex flex-col justify-end min-h-[90px] sm:min-h-[140px] relative">
                                    <span className="absolute top-2.5 sm:top-4 left-2.5 sm:left-4 text-[8px] sm:text-[10px] font-[1000] text-slate-400 uppercase tracking-wider">Management</span>
                                    
                                    {/* Admin Signature Image */}
                                    {(selectedPreviewAgreement?.custom_snapshot?.config?.signature_url || currentConfig?.signature_url) && (
                                        <div className="h-10 sm:h-20 mt-3 mb-1 flex items-center justify-start">
                                            <img 
                                                src={selectedPreviewAgreement?.custom_snapshot?.config?.signature_url || currentConfig?.signature_url} 
                                                alt="Signature" 
                                                className="max-h-[150%] max-w-[90%] object-contain object-left mix-blend-multiply transform scale-110 sm:scale-125 origin-left"
                                            />
                                        </div>
                                    )}

                                    <div className="mt-auto">
                                        <strong className="font-[1000] text-slate-900 text-[10px] sm:text-sm block truncate">
                                            {selectedPreviewAgreement?.custom_snapshot?.config?.signatory_name || currentConfig?.signatory_name || `${currentHostel?.name} Manager`}
                                        </strong>
                                    </div>
                                </div>

                                <div className="p-2.5 sm:p-4 rounded-lg sm:rounded-2xl bg-slate-50 border border-slate-200/60 flex flex-col justify-between min-h-[90px] sm:min-h-[140px] relative">
                                    <span className="text-[8px] sm:text-[10px] font-[1000] text-slate-400 uppercase tracking-wider block mb-1">Student Digital Acceptance</span>
                                    {(selectedPreviewAgreement?.status === 'Signed' || selectedPreviewAgreement?.status === 'Signed & Verified') ? (
                                        <>
                                            {/* Student Signature Image */}
                                            {selectedPreviewAgreement?.signature_url && (
                                                <div className="h-10 sm:h-20 mt-1 mb-1 flex items-center justify-start">
                                                    <StudentSignatureImage signatureUrl={selectedPreviewAgreement.signature_url} />
                                                </div>
                                            )}
                                            <div className="mt-auto">
                                                <strong className="font-[1000] text-emerald-700 text-[10px] sm:text-sm flex items-center gap-1 mb-0.5">
                                                    <CheckCircle2 className="w-3.5 h-3.5 sm:w-[16px] sm:h-[16px]" /> Accepted & Signed
                                                </strong>
                                                <span className="text-[9px] sm:text-[11px] text-slate-500 font-bold block truncate">
                                                    By {selectedPreviewAgreement.full_name}
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="mt-auto">
                                            <strong className="font-[1000] text-amber-700 text-[10px] sm:text-sm flex items-center gap-1 mb-0.5">
                                                <Clock className="w-3.5 h-3.5 sm:w-[16px] sm:h-[16px]" /> Pending
                                            </strong>
                                            <span className="text-[9px] sm:text-[11px] text-slate-500 font-bold block leading-tight">
                                                Awaiting acceptance
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-3 sm:p-5 bg-white border-t border-slate-200/80 flex items-center justify-between shrink-0">
                            {isStudentMode ? (
                                <>
                                    <button
                                        onClick={onClose}
                                        className="px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl sm:rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer"
                                    >
                                        {onProceedESign ? 'Cancel' : 'Close'}
                                    </button>
                                    {onProceedESign && (
                                        <button
                                            onClick={onProceedESign}
                                            className="px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2"
                                        >
                                            <FileSignature className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                            Continue
                                        </button>
                                    )}
                                </>
                            ) : (
                                <button
                                    onClick={onClose}
                                    className="px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-all cursor-pointer ml-auto"
                                >
                                    Close Preview
                                </button>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
