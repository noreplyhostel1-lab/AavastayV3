import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    ShieldTick,
    Clock,
    CloseCircle,
    User,
    Call,
    Location,
    Calendar,
    Building,
    Judge,
    TickCircle,
    Printer,
    Wallet2,
    House,
    SecuritySafe,
    Tag,
    Verify,
    Send2
} from 'iconsax-react';
import { X } from 'lucide-react';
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
            className="max-h-[140%] max-w-[85%] object-contain object-left mix-blend-multiply origin-left"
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
    onProceedESign,
    onSendAgreement
}) {
    // ESC key listener to dismiss preview
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const handlePrint = () => {
        window.print();
    };

    if (!isOpen) return null;

    // Determine status badge config
    const getStatusBadge = (status) => {
        switch (status) {
            case 'Signed & Verified':
            case 'Approved':
                return {
                    label: 'Approved & Verified',
                    className: 'bg-emerald-600 text-white'
                };
            case 'Signed':
                return {
                    label: 'Signed by Student',
                    className: 'bg-blue-600 text-white'
                };
            case 'Pending Verification':
                return {
                    label: 'Pending Verification',
                    className: 'bg-amber-500 text-white'
                };
            case 'Rejected':
                return {
                    label: 'Rejected',
                    className: 'bg-rose-600 text-white'
                };
            default:
                return {
                    label: 'Signature Pending',
                    className: 'bg-amber-500 text-white'
                };
        }
    };

    const statusConfig = selectedPreviewAgreement 
        ? getStatusBadge(selectedPreviewAgreement.status)
        : {
            label: 'Template Preview',
            className: 'bg-slate-700 text-white'
        };

    const activePreviewClauses = currentClauses?.filter(c => c.isActive !== false) || [];

    const startDateStr = selectedPreviewAgreement?.start_date || selectedPreviewAgreement?.assigned_at || 'Check-in Date';
    const endDateStr = selectedPreviewAgreement?.valid_until || (currentConfig?.validity_months ? `${currentConfig.validity_months} from Start` : 'End Date');

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 xs:p-3 sm:p-5 md:p-6 overflow-y-auto">
                {/* Solid Dim Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs cursor-pointer"
                />

                {/* Main Modal Container */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 16 }}
                    transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                    className="relative w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[90dvh] sm:max-h-[92vh] my-auto"
                >
                    {/* 1. Header (Clean & Uncluttered: Bold "Tenant Rent Agreement" Title + Status Badge) */}
                    <div className="bg-[#0f172a] text-white px-5 py-4 sm:px-8 sm:py-6 shrink-0 border-b border-slate-800">
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                                <span className="text-[10px] sm:text-xs font-bold text-[#ea580c] uppercase tracking-widest block mb-0.5">
                                    {currentHostel?.name || 'Aavastay Property'}
                                </span>
                                <h3 className="font-extrabold text-lg sm:text-2xl text-white tracking-tight leading-tight">
                                    Tenant Rent Agreement
                                </h3>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                                {/* Solid Status Badge Pill */}
                                <div className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold shadow-xs ${statusConfig.className}`}>
                                    <span>{statusConfig.label}</span>
                                </div>

                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                    title="Close Preview"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* 2. Scrollable Body Content */}
                    <div className="p-3.5 xs:p-4 sm:p-7 md:p-8 overflow-y-auto space-y-4 sm:space-y-6 flex-1 bg-[#f8fafc]">
                        
                        {/* 2.1 Tenant Details Card */}
                        {selectedPreviewAgreement && (
                            <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
                                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {selectedPreviewAgreement.profile_photo_url ? (
                                            <img
                                                src={selectedPreviewAgreement.profile_photo_url}
                                                alt={selectedPreviewAgreement.full_name || 'Tenant'}
                                                className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl object-cover border border-slate-200 shadow-xs shrink-0 bg-slate-100"
                                                onError={(e) => {
                                                    e.target.style.display = 'none';
                                                    if (e.target.nextElementSibling) {
                                                        e.target.nextElementSibling.style.display = 'flex';
                                                    }
                                                }}
                                            />
                                        ) : null}
                                        <div 
                                            style={{ display: selectedPreviewAgreement.profile_photo_url ? 'none' : 'flex' }}
                                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-slate-900 text-white items-center justify-center font-black text-sm sm:text-lg shrink-0 shadow-xs"
                                        >
                                            <User size={20} variant="Bold" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h4 className="font-extrabold text-sm sm:text-lg text-slate-900 leading-tight truncate">
                                                    {selectedPreviewAgreement.full_name || 'Tenant Name'}
                                                </h4>
                                                {selectedPreviewAgreement.aava_id && (
                                                    <span className="px-2.5 py-0.5 rounded-full bg-[#3b0764] text-purple-100 font-mono font-bold text-[10px] sm:text-xs border border-purple-900/60 shadow-2xs">
                                                        {selectedPreviewAgreement.aava_id}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] sm:text-xs font-semibold text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                                                <Call size={12} className="text-[#ea580c] shrink-0" />
                                                <span>{selectedPreviewAgreement.phone || selectedPreviewAgreement.mobile || 'N/A'}</span>
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Responsive Grid: 1 col on mobile, 2 cols on tablet/desktop */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5 text-xs">
                                    <div className="bg-[#f8fafc] p-3 sm:p-4 rounded-xl border border-slate-100 flex flex-col justify-center">
                                        <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 tracking-wider block mb-1">
                                            Father / Guardian Name
                                        </span>
                                        <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                                            {selectedPreviewAgreement.father_name || 'Not Provided'}
                                        </span>
                                    </div>

                                    <div className="bg-[#f8fafc] p-3 sm:p-4 rounded-xl border border-slate-100 flex flex-col justify-center">
                                        <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 tracking-wider block mb-1">
                                            Guardian Mobile Contact
                                        </span>
                                        <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                                            {selectedPreviewAgreement.father_mobile || 'Not Provided'}
                                        </span>
                                    </div>

                                    <div className="bg-[#f8fafc] p-3 sm:p-4 rounded-xl border border-slate-100 col-span-1 sm:col-span-2">
                                        <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 tracking-wider block mb-1 flex items-center gap-1">
                                            <Location size={12} className="text-slate-400 shrink-0" />
                                            Permanent Residential Address
                                        </span>
                                        <span className="font-medium text-slate-800 text-xs sm:text-sm leading-relaxed block">
                                            {selectedPreviewAgreement.permanent_address || 'Address not recorded'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 2.2 Agreement Details Block (Stacked Vertical on Mobile, 2-Column Grid on Tablet/Desktop) */}
                        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
                            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                <h4 className="font-extrabold text-slate-900 text-xs sm:text-base flex items-center gap-2">
                                    <Building size={18} variant="Bold" className="text-[#ea580c]" />
                                    <span>Agreement Details & Stay Allocation</span>
                                </h4>
                            </div>

                            {/* Coverage Timeline Progress Bar / Tenure Chip */}
                            <div className="bg-[#0f172a] text-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-800 space-y-2">
                                <div className="flex items-center justify-between text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
                                    <span className="flex items-center gap-1.5 text-slate-300">
                                        <Calendar size={13} className="text-[#ea580c]" /> Start Date: {startDateStr}
                                    </span>
                                    <span className="flex items-center gap-1.5 text-slate-300">
                                        <ShieldTick size={13} className="text-emerald-400" /> End Date: {endDateStr}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3 text-xs sm:text-sm font-extrabold text-white">
                                    <span className="truncate">{startDateStr}</span>
                                    <div className="flex-1 max-w-[220px] h-1.5 bg-slate-800 rounded-full mx-2 overflow-hidden flex items-center">
                                        <div className="w-full h-full bg-[#ea580c] rounded-full" />
                                    </div>
                                    <span className="truncate text-right text-emerald-400">{endDateStr}</span>
                                </div>
                            </div>

                            {/* Agreement Variables: Stacked on Mobile, 2-Column Grid on Tablet/Desktop */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5 text-xs">
                                {/* Property & Room Assignment */}
                                <div className="p-3.5 sm:p-4 bg-[#f8fafc] rounded-xl border border-slate-100 col-span-1 md:col-span-2">
                                    <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px] sm:text-[11px] mb-1 flex items-center gap-1">
                                        <House size={12} className="text-slate-400" /> Property & Room Assignment
                                    </span>
                                    <strong className="text-slate-900 font-extrabold text-xs sm:text-sm block">
                                        {currentHostel?.name || 'Assigned Property'} — Room {selectedPreviewAgreement ? selectedPreviewAgreement.room_number : 'Assigned Room'}
                                    </strong>
                                </div>

                                {/* Start Date */}
                                <div className="p-3.5 sm:p-4 bg-[#f8fafc] rounded-xl border border-slate-100">
                                    <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px] sm:text-[11px] mb-1 flex items-center gap-1">
                                        <Calendar size={12} className="text-slate-400" /> Agreement Start Date
                                    </span>
                                    <strong className="text-slate-900 font-extrabold text-xs sm:text-sm block">
                                        {startDateStr}
                                    </strong>
                                </div>

                                {/* Valid Until */}
                                <div className="p-3.5 sm:p-4 bg-[#f8fafc] rounded-xl border border-slate-100">
                                    <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px] sm:text-[11px] mb-1 flex items-center gap-1">
                                        <Calendar size={12} className="text-emerald-600" /> Valid Until (End Date)
                                    </span>
                                    <strong className="text-emerald-700 font-extrabold text-xs sm:text-sm block">
                                        {endDateStr}
                                    </strong>
                                </div>

                                {/* Agreed Monthly Rent */}
                                <div className="p-3.5 sm:p-4 bg-orange-50 rounded-xl border border-orange-200">
                                    <span className="text-orange-800 font-bold block uppercase tracking-wider text-[10px] sm:text-[11px] mb-1 flex items-center gap-1">
                                        <Wallet2 size={12} className="text-[#ea580c]" /> Agreed Monthly Rent
                                    </span>
                                    <strong className="text-[#ea580c] font-black text-xs sm:text-sm block">
                                        {selectedPreviewAgreement 
                                            ? (selectedPreviewAgreement.rent_amount && selectedPreviewAgreement.rent_amount !== 'N/A' 
                                                ? `${selectedPreviewAgreement.rent_amount}/mo` 
                                                : (selectedPreviewAgreement.monthly_rent ? `₹${Number(selectedPreviewAgreement.monthly_rent).toLocaleString()}/mo` : 'N/A'))
                                            : (currentConfig?.monthly_rent ? `₹${Number(currentConfig.monthly_rent).toLocaleString()}/mo` : 'Configured Rate')}
                                    </strong>
                                </div>

                                {/* Lock-In Validity / Tenure */}
                                <div className="p-3.5 sm:p-4 bg-[#f8fafc] rounded-xl border border-slate-100">
                                    <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px] sm:text-[11px] mb-1 flex items-center gap-1">
                                        <SecuritySafe size={12} className="text-slate-400" /> Lock-In Validity & Tenure
                                    </span>
                                    <strong className="text-slate-900 font-extrabold text-xs sm:text-sm block">
                                        {selectedPreviewAgreement ? selectedPreviewAgreement.validity_months : (currentConfig?.validity_months || '6 Months')}
                                    </strong>
                                </div>

                                {/* Jurisdiction */}
                                <div className="p-3.5 sm:p-4 bg-[#f8fafc] rounded-xl border border-slate-100 col-span-1 md:col-span-2">
                                    <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px] sm:text-[11px] mb-1 flex items-center gap-1">
                                        <Judge size={12} className="text-slate-400" /> Legal Jurisdiction City
                                    </span>
                                    <strong className="text-slate-900 font-extrabold text-xs sm:text-sm block truncate">
                                        {currentConfig?.jurisdiction_city || 'State Jurisdiction'}
                                    </strong>
                                </div>
                            </div>
                        </div>

                        {/* 2.3 Terms & Rules Numbered Cards */}
                        <div className="space-y-3 sm:space-y-4">
                            <div className="flex items-center justify-between px-1">
                                <h4 className="font-extrabold text-slate-900 text-xs sm:text-base">
                                    Terms, Conditions & House Rules
                                </h4>
                                <span className="bg-slate-900 text-white font-bold text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full shadow-2xs">
                                    {activePreviewClauses.length} Points
                                </span>
                            </div>

                            <div className="space-y-2.5 sm:space-y-3">
                                {activePreviewClauses.map((clause, idx) => {
                                    let displayContent = clause.content;
                                    
                                    if (selectedPreviewAgreement && clause.autoLink === 'validity_months' && currentConfig?.validity_months) {
                                        displayContent = displayContent.replace(
                                            new RegExp(currentConfig.validity_months, 'gi'), 
                                            selectedPreviewAgreement.validity_months
                                        );
                                    }

                                    const pointNumber = (idx + 1).toString().padStart(2, '0');

                                    return (
                                        <div 
                                            key={clause.id || idx} 
                                            className="bg-white p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-xs transition-colors hover:border-slate-300"
                                        >
                                            <div className="flex items-start gap-3">
                                                <span className="px-2 py-1 rounded-lg bg-slate-900 text-white font-black text-[10px] sm:text-xs shrink-0 tracking-tight">
                                                    {pointNumber}
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <h5 className="font-bold text-xs sm:text-sm text-slate-900 mb-1">
                                                        {clause.title}
                                                    </h5>
                                                    <p className="text-[11px] sm:text-xs md:text-sm font-normal text-slate-700 leading-relaxed whitespace-pre-line">
                                                        {displayContent}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}

                                {activePreviewClauses.length === 0 && (
                                    <div className="p-6 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs font-semibold">
                                        No active terms configured for this agreement template.
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 2.4 Digital Acceptance & Signatory Cards */}
                        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
                            {/* Management Signatory Card */}
                            <div className="p-4 rounded-xl sm:rounded-2xl bg-[#f8fafc] border border-slate-200/80 flex flex-col justify-between min-h-[120px] sm:min-h-[150px]">
                                <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                                    Management Authorization
                                </span>
                                
                                {/* Admin Signature Image */}
                                {(selectedPreviewAgreement?.custom_snapshot?.config?.signature_url || currentConfig?.signature_url) ? (
                                    <div className="h-12 sm:h-16 my-1 flex items-center justify-start">
                                        <img 
                                            src={selectedPreviewAgreement?.custom_snapshot?.config?.signature_url || currentConfig?.signature_url} 
                                            alt="Management Signature" 
                                            className="max-h-[140%] max-w-[85%] object-contain object-left mix-blend-multiply origin-left"
                                        />
                                    </div>
                                ) : (
                                    <div className="py-2 text-[11px] text-slate-400 font-semibold italic">
                                        Authorized Digital Stamp
                                    </div>
                                )}

                                <div className="pt-2 border-t border-slate-200/60 mt-auto">
                                    <strong className="font-extrabold text-slate-900 text-xs sm:text-sm block truncate">
                                        {selectedPreviewAgreement?.custom_snapshot?.config?.signatory_name || currentConfig?.signatory_name || `${currentHostel?.name || 'Property'} Management`}
                                    </strong>
                                </div>
                            </div>

                            {/* Student Digital Acceptance Card */}
                            <div className="p-4 rounded-xl sm:rounded-2xl bg-[#f8fafc] border border-slate-200/80 flex flex-col justify-between min-h-[120px] sm:min-h-[150px]">
                                <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                                    Tenant Digital Acceptance
                                </span>

                                {(selectedPreviewAgreement?.status === 'Signed' || selectedPreviewAgreement?.status === 'Signed & Verified') ? (
                                    <>
                                        {/* Student Signature Image */}
                                        {selectedPreviewAgreement?.signature_url && (
                                            <div className="h-12 sm:h-16 my-1 flex items-center justify-start">
                                                <StudentSignatureImage signatureUrl={selectedPreviewAgreement.signature_url} />
                                            </div>
                                        )}
                                        <div className="pt-2 border-t border-slate-200/60 mt-auto">
                                            <strong className="font-extrabold text-emerald-700 text-xs sm:text-sm flex items-center gap-1.5 mb-0.5">
                                                <TickCircle size={14} variant="Bold" className="text-emerald-600" />
                                                <span>Accepted & Digitally Signed</span>
                                            </strong>
                                            <span className="text-[11px] text-slate-500 font-semibold block truncate">
                                                By {selectedPreviewAgreement.full_name}
                                            </span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="pt-2 border-t border-slate-200/60 mt-auto">
                                        <strong className="font-extrabold text-amber-700 text-xs sm:text-sm flex items-center gap-1.5 mb-0.5">
                                            <Clock size={14} variant="Bold" className="text-amber-600" />
                                            <span>Signature Pending</span>
                                        </strong>
                                        <span className="text-[11px] text-slate-500 font-semibold block">
                                            Awaiting digital acceptance
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 3. Footer Section (Centered Buttons with Ample Spacing: “Close Preview” muted grey pill & “Send Agreement” solid orange pill) */}
                    <div className="p-3.5 sm:p-5 bg-white border-t border-slate-200/90 shrink-0">
                        <div className="flex items-center justify-center gap-3 sm:gap-4 flex-wrap">
                            {/* Close Preview (Muted Grey Pill) */}
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-6 py-2.5 sm:px-7 sm:py-3 rounded-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 font-bold text-xs sm:text-sm transition-all cursor-pointer shadow-2xs text-center"
                            >
                                <span>Close Preview</span>
                            </button>

                            {/* Optional Print Action */}
                            <button
                                type="button"
                                onClick={handlePrint}
                                className="px-5 py-2.5 sm:py-3 rounded-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                            >
                                <Printer size={15} variant="Bold" />
                                <span>Print</span>
                            </button>

                            {/* Send Agreement / Continue to e-Sign (Solid Orange Pill) */}
                            {isStudentMode && onProceedESign ? (
                                <button
                                    type="button"
                                    onClick={onProceedESign}
                                    className="px-7 py-2.5 sm:px-8 sm:py-3 rounded-full bg-[#ea580c] hover:bg-[#c2410c] active:bg-[#9a3412] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center gap-2"
                                >
                                    <Verify size={16} variant="Bold" />
                                    <span>Continue to e-Sign</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (onSendAgreement) {
                                            onSendAgreement();
                                        } else {
                                            onClose();
                                        }
                                    }}
                                    className="px-7 py-2.5 sm:px-8 sm:py-3 rounded-full bg-[#ea580c] hover:bg-[#c2410c] active:bg-[#9a3412] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center gap-2"
                                >
                                    <Send2 size={16} variant="Bold" />
                                    <span>Send Agreement</span>
                                </button>
                            )}
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
