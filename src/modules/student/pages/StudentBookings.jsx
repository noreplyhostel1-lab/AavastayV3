import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarDays, MapPin, BedDouble, AlertCircle, ArrowUpRight, CheckCircle2, ChevronRight, ReceiptText, ArrowRightLeft, FileSignature, Eye, ShieldCheck, Clock, Scale } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import Toast from '../../../components/Toast';
import PrebookingBill from '../../../components/PrebookingBill';
import AgreementPreviewModal from '../../admin/components/rent-agreement/AgreementPreviewModal';
import ESignModal from '../components/rent-agreement/ESignModal';

export default function StudentBookings() {
    const { tenantData } = useOutletContext();
    const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' });
    const [bookings, setBookings] = useState([]);
    const [pendingAgreement, setPendingAgreement] = useState(null);
    const [signedAgreements, setSignedAgreements] = useState([]);
    const [loading, setLoading] = useState(true);

    // Modal states
    const [selectedBillData, setSelectedBillData] = useState(null);
    const [isBillModalOpen, setIsBillModalOpen] = useState(false);
    
    // Agreement Modal states
    const [isAgreementModalOpen, setIsAgreementModalOpen] = useState(false);
    const [isESignModalOpen, setIsESignModalOpen] = useState(false);
    const [isSavingSignature, setIsSavingSignature] = useState(false);
    const [viewingSignedAgreement, setViewingSignedAgreement] = useState(null);

    const handleViewBill = (booking) => {
        // Remap to match expectation of PrebookingBill component
        const mappedData = {
            ...booking,
            hostels: { name: booking.hostel_name, logo_url: booking.logo_url },
            floors: { name: booking.floor_name || 'N/A' },
            rooms: { room_number: booking.room_number, room_type: booking.room_type },
            // Remap for PrebookingBill component specifically
            amount: booking.numeric_value,
            shift_date: booking.planned_date ? new Date(booking.planned_date).toLocaleDateString('en-GB') : 'N/A',
            visit_date: booking.created_at ? new Date(booking.created_at).toLocaleDateString('en-GB') : 'N/A',
            tenant_name: booking.tenant_name || tenantData?.full_name || 'N/A',
            tenant_mobile: booking.tenant_mobile || tenantData?.mobile || 'N/A',
            tenant_email: booking.tenant_email || tenantData?.email || 'N/A',
            prebooker_name: booking.prebooker_name || '-',
            prebooker_mobile: booking.prebooker_mobile || '-'
        };
        setSelectedBillData(mappedData);
        setIsBillModalOpen(true);
    };

    const closeBillModal = () => {
        setIsBillModalOpen(false);
    };

    const fetchBookings = async () => {
        if (!tenantData) return;
        try {
            const [bookingsResponse, agreementResponse, signedResponse] = await Promise.all([
                supabase.rpc('get_my_all_bookings_and_stays'),
                supabase.rpc('get_student_pending_agreement'),
                supabase.rpc('rpc_get_my_rent_agreement')
            ]);

            if (bookingsResponse.error) throw bookingsResponse.error;
            if (agreementResponse.error) throw agreementResponse.error;

            setBookings(bookingsResponse.data || []);
            setPendingAgreement(agreementResponse.data);
            
            // Filter only signed agreements (not pending)
            if (signedResponse.data?.success && signedResponse.data?.agreements) {
                const signed = signedResponse.data.agreements.filter(
                    a => a.status === 'Signed' || a.status === 'Signed & Verified'
                );
                setSignedAgreements(signed);
            }
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBookings();
    }, [tenantData]);

    const handleSaveSignature = async (signatureDataUrl) => {
        try {
            if (!pendingAgreement) return;
            setIsSavingSignature(true);

            // 1. Convert base64 dataUrl to Blob
            const base64Data = signatureDataUrl.split(',')[1];
            const byteCharacters = atob(base64Data);
            const byteArrays = [];
            for (let offset = 0; offset < byteCharacters.length; offset += 512) {
                const slice = byteCharacters.slice(offset, offset + 512);
                const byteNumbers = new Array(slice.length);
                for (let i = 0; i < slice.length; i++) {
                    byteNumbers[i] = slice.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                byteArrays.push(byteArray);
            }
            const blob = new Blob(byteArrays, { type: 'image/png' });
            const file = new File([blob], 'signature.png', { type: 'image/png' });

            // 2. Generate unique path
            const fileName = `${tenantData.id}/${pendingAgreement.id}_${Date.now()}.png`;

            // 3. Upload to Supabase Storage bucket 'student_signatures'
            const { data: uploadData, error: uploadError } = await supabase
                .storage
                .from('student_signatures')
                .upload(fileName, file, { cacheControl: '3600', upsert: false });

            if (uploadError) throw uploadError;

            // 4. Update Database
            const { data: rpcData, error: rpcError } = await supabase.rpc('rpc_save_student_signature', {
                p_agreement_id: pendingAgreement.id,
                p_signature_url: fileName
            });

            if (rpcError) throw rpcError;
            if (!rpcData?.success) throw new Error(rpcData?.error || "Failed to save signature");

            setToast({ isOpen: true, message: 'Agreement signed successfully!', type: 'success' });
            setIsESignModalOpen(false);
            
            // Refresh data
            fetchBookings();
            
        } catch (error) {
            console.error("Error saving signature:", error);
            setToast({ isOpen: true, message: error.message || 'Failed to save signature', type: 'error' });
        } finally {
            setIsSavingSignature(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-20">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-12">

            {/* Header Content */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-4 sm:px-0">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight">Timeline & Bookings</h1>
                    <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1 font-medium">View your pre-bookings, active enrollments, and past stay history.</p>
                </div>
            </div>

            {/* Pending Agreement Banner */}
            {pendingAgreement && (
                <div className="px-4 sm:px-0">
                    <motion.div 
                        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                        className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800/50 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6"
                    >
                        <div className="flex-1 w-full">
                            <h3 className="font-[1000] text-base sm:text-lg text-slate-900 dark:text-white mb-1.5 sm:mb-2 flex items-center gap-2.5 sm:gap-3 leading-tight">
                                <div className="w-8 h-8 sm:w-12 sm:h-12 shrink-0 rounded-lg sm:rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-md">
                                    <FileSignature className="w-4 h-4 sm:w-6 sm:h-6" />
                                </div>
                                <span>Action Required:<br className="sm:hidden" /> Digital Agreement</span>
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                                Your digital stay agreement for <strong className="text-slate-900 dark:text-white">{pendingAgreement.hostel_name}</strong> is generated and pending your acceptance. Please review and accept it.
                            </p>
                        </div>
                        <button 
                            onClick={() => setIsAgreementModalOpen(true)}
                            className="shrink-0 w-full sm:w-auto px-4 py-3 sm:px-6 sm:py-3.5 bg-slate-900 hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white rounded-xl font-bold text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                        >
                            View & Accept <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                    </motion.div>
                </div>
            )}

            {bookings.length === 0 ? (
                /* EMPTY STATE */
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 border-dashed p-12 text-center"
                >
                    <div className="w-20 h-20 bg-orange-50 dark:bg-orange-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CalendarDays className="text-orange-600 dark:text-orange-500" size={32} />
                    </div>
                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">No History</h3>
                    <p className="text-slate-500 dark:text-slate-400 font-medium max-w-md mx-auto mb-8">
                        You don't have any bookings or stay history linked to your profile right now.
                    </p>
                    <button className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-8 rounded-2xl shadow-lg shadow-orange-600/30 transition-all active:scale-[0.98]">
                        Explore Hostels
                    </button>
                </motion.div>
            ) : (
                /* BOOKINGS LIST */
                <div className="space-y-4 sm:space-y-6 px-4 sm:px-0">
                    <AnimatePresence>
                        {bookings.map((item, i) => {
                            const isStay = item.item_type === 'stay';

                            // Colors based on Status
                            let statusColor = 'bg-blue-600 text-white border-blue-700 shadow-sm';
                            let statusDot = 'bg-white';

                            if (item.status === 'Shifted' || item.status === 'Active') {
                                statusColor = 'bg-emerald-600 text-white border-emerald-700 shadow-sm';
                                statusDot = 'bg-white';
                            } else if (item.status === 'Left') {
                                statusColor = 'bg-slate-600 text-white border-slate-700 shadow-sm';
                                statusDot = 'bg-white';
                            } else if (item.status === 'Cancelled' || item.status === 'Evicted') {
                                statusColor = 'bg-rose-600 text-white border-rose-700 shadow-sm';
                                statusDot = 'bg-white';
                            }

                            return (
                                <motion.div
                                    key={`${item.item_type}-${item.id}`}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                    className="bg-white dark:bg-slate-900 rounded-[1.5rem] sm:rounded-[2rem] border border-slate-100 dark:border-slate-800 p-5 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group hover:border-orange-200 dark:hover:border-orange-900/50 transition-colors"
                                >
                                    {/* Background Accent */}
                                    {item.status === 'Active' || item.status === 'Prebooked' || item.status === 'Shifted' ? (
                                        <div className="absolute top-0 right-0 w-32 h-32 sm:w-64 sm:h-64 bg-gradient-to-br from-orange-50 to-orange-100/50 dark:from-orange-500/10 dark:to-orange-500/0 rounded-bl-full -z-10 opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
                                    ) : (
                                        <div className="absolute top-0 right-0 w-32 h-32 sm:w-64 sm:h-64 bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-slate-800 dark:to-slate-800/0 rounded-bl-full -z-10 opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
                                    )}


                                    <div className="flex flex-col md:flex-row md:items-start gap-4 sm:gap-6 md:gap-8 relative z-10">

                                        {/* Left Status Area */}
                                        <div className="flex-1 space-y-3 sm:space-y-4">
                                            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                                <span className={`px-2.5 sm:px-3 py-1 font-bold text-[9px] sm:text-[10px] uppercase tracking-widest rounded-full border flex items-center gap-1.5 ${statusColor}`}>
                                                    <div className={`w-1.5 h-1.5 rounded-full ${item.status === 'Active' ? 'animate-pulse' : ''} ${statusDot}`} />
                                                    {item.status}
                                                </span>
                                                <span className="text-slate-400 font-semibold text-[10px] sm:text-xs tracking-wide">
                                                    Ref: {item.reference_id}
                                                </span>
                                                {isStay && <span className="bg-slate-800 text-white font-bold text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-md shadow-sm border border-slate-900">Enrollment</span>}
                                                {item.is_transferred_in && (
                                                    <span className="bg-orange-600 text-white font-bold text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-md flex items-center gap-1 border border-orange-700 shadow-sm">
                                                        <ArrowRightLeft size={10} /> Room Changed
                                                    </span>
                                                )}
                                                {item.is_transferred_out && (
                                                    <span className="bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-md flex items-center gap-1">
                                                        <ArrowRightLeft size={10} /> Transferred Out
                                                    </span>
                                                )}
                                            </div>

                                            <div>
                                                <h2 className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-white leading-tight mb-2">
                                                    {item.hostel_name}
                                                </h2>
                                                <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                                                    <div className="flex items-center gap-1.5">
                                                        <BedDouble size={16} className={`${item.status === 'Left' ? 'text-slate-400' : 'text-orange-500'} shrink-0`} />
                                                        <span className="truncate">{item.room_number ? `${item.room_type} (Room ${item.room_number})` : 'Room to be assigned'}</span>
                                                    </div>
                                                    <div className="hidden sm:block w-1 h-1 bg-slate-300 rounded-full" />

                                                    {!isStay ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <CalendarDays size={16} className={`${item.status === 'Left' ? 'text-slate-400' : 'text-orange-500'} shrink-0`} />
                                                            {item.status === 'Shifted' ? (
                                                                <>Shifted on {item.actual_shifted_date ? new Date(item.actual_shifted_date).toLocaleDateString('en-GB') : new Date(item.planned_date).toLocaleDateString('en-GB')}</>
                                                            ) : (
                                                                <>Shifting on {new Date(item.planned_date).toLocaleDateString('en-GB')}</>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-1.5">
                                                            <CalendarDays size={16} className={`${item.status === 'Left' ? 'text-slate-400' : 'text-orange-500'} shrink-0`} />
                                                            Joined on {new Date(item.actual_shifted_date).toLocaleDateString('en-GB')}
                                                            {item.status === 'Left' && item.end_date && ` - Left on ${new Date(item.end_date).toLocaleDateString('en-GB')}`}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Right Financial & Action Area */}
                                        <div className="w-full md:w-auto p-4 sm:p-5 bg-slate-50/80 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-4 md:gap-0 mt-1 md:mt-0">
                                            <div className="flex flex-col md:items-end text-left md:text-right">
                                                <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5 sm:mb-1 shadow-sm">
                                                    {isStay ? 'Monthly Rent' : 'Amount Paid'}
                                                </p>
                                                <div className="flex items-end gap-1 md:mb-4">
                                                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-none">
                                                        ₹{item.numeric_value ? item.numeric_value.toLocaleString('en-IN') : '-'}
                                                    </h3>
                                                    {!isStay && <span className="text-green-600 dark:text-green-400 mb-0.5 sm:mb-0"><CheckCircle2 size={16} className="sm:w-[18px] sm:h-[18px]" /></span>}
                                                </div>
                                            </div>

                                            {!isStay && (
                                                <button
                                                    onClick={() => handleViewBill(item)}
                                                    className="shrink-0 w-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-orange-500 dark:hover:border-orange-500 hover:text-orange-600 dark:hover:text-orange-400 text-slate-700 dark:text-slate-300 font-bold py-2 sm:py-2.5 px-4 sm:px-5 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 text-xs sm:text-sm active:scale-95"
                                                >
                                                    <ReceiptText size={16} />
                                                    View Bill
                                                </button>
                                            )}
                                        </div>

                                    </div>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </div>
            )}

            {/* Signed Agreements Section */}
            {signedAgreements.length > 0 && (
                <div className="px-4 sm:px-0 space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                            <ShieldCheck className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div>
                            <h2 className="text-lg sm:text-xl font-[1000] text-slate-900 dark:text-white">My Agreements</h2>
                            <p className="text-xs text-slate-500 font-medium">Your signed digital stay agreements</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        {signedAgreements.map((agreement, i) => (
                            <motion.div
                                key={agreement.id}
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.08 }}
                                className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm hover:border-emerald-300 dark:hover:border-emerald-800 transition-colors group relative overflow-hidden"
                            >
                                {/* Subtle green accent */}
                                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-50 to-transparent dark:from-emerald-500/5 rounded-bl-full -z-0 opacity-60 group-hover:opacity-100 transition-opacity" />

                                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    {/* Left Info */}
                                    <div className="flex-1 space-y-2.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="px-2.5 py-1 font-bold text-[9px] sm:text-[10px] uppercase tracking-widest rounded-full border bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50 flex items-center gap-1.5">
                                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                {agreement.status}
                                            </span>
                                            <span className="text-[10px] sm:text-xs font-bold text-slate-400">
                                                {agreement.validity_months} Tenure
                                            </span>
                                        </div>

                                        <h3 className="text-base sm:text-lg font-[1000] text-slate-900 dark:text-white leading-tight">
                                            {agreement.hostel_name}
                                        </h3>

                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                            <div className="flex items-center gap-1.5">
                                                <BedDouble size={14} className="text-emerald-500 shrink-0" />
                                                <span>Room {agreement.room_number || 'N/A'}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <CalendarDays size={14} className="text-emerald-500 shrink-0" />
                                                <span>
                                                    {agreement.assigned_at ? new Date(agreement.assigned_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                                                    {agreement.valid_until && (
                                                        <> — {new Date(agreement.valid_until).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</>
                                                    )}
                                                </span>
                                            </div>
                                            {agreement.monthly_rent > 0 && (
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-emerald-600 font-[1000]">₹{Number(agreement.monthly_rent).toLocaleString('en-IN')}/mo</span>
                                                </div>
                                            )}
                                        </div>

                                        {agreement.signed_at && (
                                            <p className="text-[10px] sm:text-[11px] font-bold text-emerald-600/80 flex items-center gap-1">
                                                <CheckCircle2 size={12} />
                                                Signed on {new Date(agreement.signed_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        )}
                                    </div>

                                    {/* Right Action */}
                                    <button
                                        onClick={() => setViewingSignedAgreement(agreement)}
                                        className="shrink-0 w-full sm:w-auto px-4 py-3 sm:px-5 sm:py-3 bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                                    >
                                        <Eye size={16} />
                                        View Agreement
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            )}

            <PrebookingBill
                isOpen={isBillModalOpen}
                onClose={closeBillModal}
                data={selectedBillData}
            />

            {/* Agreement Preview Modal */}
            <AgreementPreviewModal 
                isOpen={isAgreementModalOpen}
                onClose={() => setIsAgreementModalOpen(false)}
                selectedPreviewAgreement={pendingAgreement}
                currentHostel={{ name: pendingAgreement?.hostel_name }}
                currentConfig={pendingAgreement?.custom_snapshot?.config}
                currentClauses={pendingAgreement?.custom_snapshot?.clauses}
                isStudentMode={true}
                onProceedESign={() => {
                    setIsAgreementModalOpen(false);
                    setIsESignModalOpen(true);
                }}
            />

            {/* E-Sign Modal */}
            <ESignModal 
                isOpen={isESignModalOpen}
                onClose={() => setIsESignModalOpen(false)}
                onSave={handleSaveSignature}
                isSaving={isSavingSignature}
            />

            {/* Signed Agreement Read-Only View Modal */}
            {viewingSignedAgreement && (
                <AgreementPreviewModal 
                    isOpen={!!viewingSignedAgreement}
                    onClose={() => setViewingSignedAgreement(null)}
                    selectedPreviewAgreement={viewingSignedAgreement}
                    currentHostel={{ name: viewingSignedAgreement.hostel_name }}
                    currentConfig={viewingSignedAgreement.custom_snapshot?.config}
                    currentClauses={viewingSignedAgreement.custom_snapshot?.clauses}
                    isStudentMode={true}
                />
            )}

            {/* Toast Notification */}
            <Toast
                isOpen={toast.isOpen}
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ isOpen: false, message: '', type: 'success' })}
            />
        </div>
    );
}
