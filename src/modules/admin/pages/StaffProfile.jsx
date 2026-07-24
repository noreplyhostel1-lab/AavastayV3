import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Briefcase, MapPin, ShieldCheck, IndianRupee, Phone, Calendar, Mail, FileText, ChevronLeft, Loader2, User, UserX, UserCheck, X, Edit
} from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import Toast from '../components/Toast';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { useStaffProfile } from '../hooks/useStaffProfile';
import { InfoRow, DocumentCard } from '../utils/staffProfileComponents';

export default function StaffProfile() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { userName, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        toastConfig, setToastConfig,
        staff, loading,
        isProcessing,
        reactivateModalOpen, setReactivateModalOpen,
        editEmploymentModalOpen, setEditEmploymentModalOpen,
        isLeaveModalOpen, setIsLeaveModalOpen,
        rehireData, setRehireData,
        editData, setEditData,
        handleMarkAsLeft, handleReactivate, handleUpdateEmployment
    } = useStaffProfile(id);

    if (loading) {
        return (
            <div className="flex h-screen bg-[#F8FAFC] items-center justify-center">
                <div className="flex flex-col items-center opacity-50">
                    <Loader2 className="animate-spin text-orange-500 mb-4" size={40} />
                    <p className="font-bold text-slate-500">Loading profile...</p>
                </div>
            </div>
        );
    }

    if (!staff) {
        return (
            <div className="flex h-screen bg-[#F8FAFC] font-body selection:bg-orange-100 selection:text-orange-600">
                <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />
                <div className="flex-1 flex flex-col min-w-0 md:ml-56 transition-all duration-300">
                    <AdminNavbar userName={userName || 'Admin'} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />
                    <main className="flex-1 overflow-y-auto p-4 sm:p-8 flex items-center justify-center">
                        <div className="text-center bg-white p-12 rounded-3xl border border-slate-200">
                            <h2 className="text-xl font-bold text-slate-800">Staff Member Not Found</h2>
                            <button onClick={() => navigate('/admin/staff')} className="mt-4 px-6 py-2 bg-orange-600 text-white font-bold rounded-xl hover:bg-orange-700 transition">Go Back</button>
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-[#F8FAFC] font-body selection:bg-orange-100 selection:text-orange-600 overflow-hidden">
            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            <div className="flex-1 flex flex-col min-w-0 md:ml-56 transition-all duration-300">
                <AdminNavbar userName={userName || 'Admin'} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />

                <main className="flex-1 overflow-y-auto p-4 sm:p-8 relative" id="staff-profile-content">
                    <div className="max-w-7xl mx-auto space-y-8">

                        {/* Header */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={() => navigate('/admin/staff')}
                                    className="w-10 h-10 shrink-0 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                                <div>
                                    <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 tracking-tight leading-none">Staff Profile</h1>
                                    <p className="text-slate-500 text-xs sm:text-sm mt-1 font-medium leading-tight">Comprehensive view of employee records and KYC.</p>
                                </div>
                            </div>
                        </div>

                        {/* Status Warning if Left */}
                        {staff.status !== 'Active' && (
                            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-6 py-4 rounded-2xl flex items-center shadow-sm font-bold gap-3">
                                <UserX size={20} /> This staff member is marked as Left and no longer has active status.
                            </div>
                        )}

                        {/* Grid Start */}
                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

                            {/* LEFT COLUMN: IDENTIFICATION */}
                            <div className="xl:col-span-1 space-y-6">
                                {/* Core Profile Card */}
                                <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-200 text-center relative overflow-hidden">
                                    {/* Background shape */}
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-full blur-2xl -z-10 translate-x-1/2 -translate-y-1/2" />

                                    {/* Photo */}
                                    <div className="w-32 h-32 sm:w-40 sm:h-40 mx-auto rounded-3xl bg-slate-100 overflow-hidden shadow-inner border-2 border-white relative z-10 mb-6 flex items-center justify-center">
                                        {staff.staff_documents?.[0]?.profile_photo_url ? (
                                            <img src={staff.staff_documents[0].profile_photo_url} alt="Profile" className="w-full h-full object-cover" />
                                        ) : (
                                            <User size={48} className="text-slate-300" />
                                        )}
                                    </div>

                                    {/* User Info */}
                                    <h2 className="text-2xl font-[1000] text-slate-900 tracking-tight leading-none mb-2">{staff.full_name}</h2>
                                    <p className="text-sm font-bold text-slate-500 flex items-center justify-center gap-1.5 mb-5">
                                        <Briefcase size={14} className="text-orange-500" /> {staff.staff_role}
                                    </p>

                                    {/* Badges */}
                                    <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
                                        <span className="px-3 py-1.5 bg-slate-100 text-slate-700 font-bold text-xs rounded-lg uppercase tracking-wider">{staff.local_staff_id}</span>
                                        <span className={`px-3 py-1.5 font-bold text-xs rounded-lg uppercase tracking-wider ${staff.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>{staff.status}</span>
                                    </div>

                                    {/* Monthly Cost */}
                                    <div className="px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl flex justify-between items-center text-left hover:border-orange-200 transition-colors">
                                        <div>
                                            <p className="text-[10px] sm:text-xs font-bold text-slate-400 tracking-widest uppercase mb-0.5">Monthly Cost</p>
                                            <div className="flex items-center gap-1">
                                                <IndianRupee size={16} className="text-orange-500" />
                                                <span className="text-2xl font-[1000] text-slate-800">{staff.monthly_salary || 0}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Contact Box */}
                                <div className="bg-[#ea580c] text-white rounded-[2rem] p-6 shadow-md border border-orange-500 overflow-hidden">
                                    <h3 className="text-sm font-bold tracking-widest uppercase text-white/80 mb-5">Primary Contact</h3>
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white shadow-inner shrink-0">
                                                <Phone size={18} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] sm:text-xs font-bold text-orange-100 uppercase tracking-widest mb-0.5">Mobile Number</p>
                                                <p className="font-semibold text-white tracking-wide">{staff.mobile}</p>
                                            </div>
                                        </div>
                                        {staff.email && (
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white shadow-inner shrink-0">
                                                    <Mail size={18} />
                                                </div>
                                                <div className="truncate pr-4">
                                                    <p className="text-[10px] sm:text-xs font-bold text-orange-100 uppercase tracking-widest mb-0.5">Email Address</p>
                                                    <p className="font-semibold text-white truncate">{staff.email}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* ACTIONS BAR - Moved to Left Column for Desktop */}
                                <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-6 shadow-md flex flex-col gap-6 overflow-hidden relative">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl -z-10 translate-x-1/3 -translate-y-1/3" />
                                    <div className="text-center xl:text-left z-10 w-full">
                                        <div className="inline-flex items-center justify-center xl:justify-start gap-2 px-3 py-1.5 bg-white/10 rounded-full text-white text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-3">
                                            <ShieldCheck size={14} /> Actions
                                        </div>
                                        <h3 className="text-xl font-[1000] text-white tracking-tight leading-none mb-2">Manage Record</h3>
                                        <p className="text-slate-400 text-xs font-semibold mx-auto xl:mx-0">Execute operations instantly.</p>
                                    </div>
                                    <div className="w-full flex flex-col items-stretch gap-3 z-10 shrink-0">
                                        {staff.status === 'Active' ? (
                                            <>
                                                <button
                                                    onClick={() => {
                                                        setEditData({ staff_role: staff.staff_role, monthly_salary: staff.monthly_salary });
                                                        setEditEmploymentModalOpen(true);
                                                    }}
                                                    disabled={isProcessing}
                                                    className="flex items-center justify-center gap-2 w-full py-3 bg-blue-500 hover:bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg transition-all disabled:opacity-50"
                                                >
                                                    <Edit size={18} /> Edit Role & Salary
                                                </button>
                                                <button
                                                    onClick={() => setIsLeaveModalOpen(true)}
                                                    disabled={isProcessing}
                                                    className="flex items-center justify-center gap-2 w-full py-3 bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold rounded-xl shadow-lg transition-all disabled:opacity-50"
                                                >
                                                    <UserX size={18} /> Mark as Left
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                onClick={() => {
                                                    setRehireData({ staff_role: staff.staff_role, monthly_salary: staff.monthly_salary });
                                                    setReactivateModalOpen(true);
                                                }}
                                                className="flex items-center justify-center gap-2 w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold rounded-xl shadow-lg transition-all disabled:opacity-50"
                                            >
                                                <UserCheck size={18} /> Reactivate Staff
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* MIDDLE & RIGHT COL: DETAILS */}
                            <div className="xl:col-span-2 space-y-6">

                                {/* Grid for blocks */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Employment Records */}
                                    <div className="bg-white border border-slate-200 rounded-[2rem] p-6">
                                        <div className="flex items-center gap-2 mb-6 text-slate-900">
                                            <Briefcase className="text-blue-500" size={20} />
                                            <h3 className="font-bold">Employment Details</h3>
                                        </div>
                                        <div className="space-y-4">
                                            <InfoRow label="Designation" value={staff.staff_role} />
                                            <InfoRow label="Employment Type" value={staff.employment_type} />
                                            <InfoRow label="Date of Joining" value={staff.date_of_joining ? new Date(staff.date_of_joining).toLocaleDateString() : 'N/A'} />
                                            {staff.date_of_leaving && <InfoRow label="Date of Leaving" value={new Date(staff.date_of_leaving).toLocaleDateString()} />}
                                            <InfoRow label="Assigned Branch" value={staff.hostels?.name || staff.hostel_id || 'Primary Branch'} />
                                        </div>
                                    </div>

                                    {/* Personal Details */}
                                    <div className="bg-white border border-slate-200 rounded-[2rem] p-6">
                                        <div className="flex items-center gap-2 mb-6 text-slate-900">
                                            <MapPin className="text-indigo-500" size={20} />
                                            <h3 className="font-bold">Personal & Address</h3>
                                        </div>
                                        <div className="space-y-4">
                                            <InfoRow label="Father Name" value={staff.father_name} />
                                            <InfoRow label="Date of Birth" value={staff.date_of_birth ? new Date(staff.date_of_birth).toLocaleDateString() : null} />
                                            <InfoRow label="Gender" value={staff.gender} />
                                            <InfoRow label="Blood Group" value={staff.blood_group} />
                                            <div className="border-t border-slate-100 my-2 pt-2"></div>
                                            <InfoRow label="Current Address" value={staff.address} />
                                            <InfoRow label="Emg. Contact" value={`${staff.emergency_contact_name} - ${staff.emergency_contact_number}`} />
                                        </div>
                                    </div>
                                </div>

                                {/* Identity & Banking */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Banking */}
                                    <div className="bg-white border border-slate-200 rounded-[2rem] p-6">
                                        <div className="flex items-center gap-2 mb-6 text-slate-900">
                                            <IndianRupee className="text-emerald-500" size={20} />
                                            <h3 className="font-bold">Banking Setup</h3>
                                        </div>
                                        <div className="space-y-4">
                                            <InfoRow label="Bank Name" value={staff.bank_name} />
                                            <InfoRow label="A/C Number" value={staff.account_number} />
                                            <InfoRow label="IFSC Code" value={staff.ifsc_code} />
                                            <InfoRow label="UPI ID" value={staff.upi_id} />
                                        </div>
                                    </div>

                                    {/* Alerts / Simple KYC status */}
                                    <div className="space-y-6">
                                        <div className="bg-white border border-slate-200 rounded-[2rem] p-6">
                                            <div className="flex items-center gap-2 mb-6 text-slate-900">
                                                <ShieldCheck className="text-orange-500" size={20} />
                                                <h3 className="font-bold">KYC Validation</h3>
                                            </div>
                                            <div className="space-y-4">
                                                <InfoRow label="Aadhaar ID" value={staff.staff_documents?.[0]?.aadhar_number || 'N/A'} isBold />
                                                <InfoRow label="PAN Number" value={staff.staff_documents?.[0]?.pan_number || 'N/A'} isBold />
                                            </div>
                                        </div>

                                        {staff.medical_conditions && (
                                            <div className="bg-red-50 border border-red-200 rounded-[2rem] p-6">
                                                <h3 className="text-xs font-black uppercase tracking-widest text-red-600 mb-2">Medical Alert</h3>
                                                <p className="text-sm font-bold text-red-900">{staff.medical_conditions}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Document List Full Width */}
                                <div className="bg-slate-50 border border-slate-200 rounded-[2rem] p-6 sm:p-8 shadow-sm">
                                    <div className="flex items-center justify-between mb-6">
                                        <div className="flex items-center gap-3">
                                            <FileText className="text-slate-400" size={24} />
                                            <h2 className="text-xl font-bold text-slate-900">Document Previews</h2>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <DocumentCard label="Aadhaar Card (Front)" url={staff.staff_documents?.[0]?.aadhar_front_url} />
                                        <DocumentCard label="Aadhaar Card (Back)" url={staff.staff_documents?.[0]?.aadhar_back_url} />
                                        <DocumentCard label="PAN Card" url={staff.staff_documents?.[0]?.pan_url} />
                                        <DocumentCard label="Police Verification File" url={staff.staff_documents?.[0]?.police_verification_url} />
                                    </div>
                                </div>

                            </div>
                        </div>

                    </div>
                </main>
            </div>

            {/* Reactivate / Edit Role Modal */}
            < AnimatePresence >
                {reactivateModalOpen && staff && (
                    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 10 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 10 }}
                            transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
                            className="w-full max-w-sm bg-white rounded-3xl p-8 shadow-2xl relative"
                        >
                            <button type="button" onClick={() => setReactivateModalOpen(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition-colors">
                                <X size={20} />
                            </button>

                            <h2 className="text-2xl font-[1000] text-slate-900 mb-2 mt-2">Re-hire Staff</h2>
                            <p className="text-sm font-semibold text-slate-500 mb-6 leading-relaxed">Updating records for <b className="text-slate-700">{staff.full_name}</b>.</p>

                            <form onSubmit={handleReactivate} className="space-y-5">
                                <div className="space-y-2">
                                    <label className="text-[11px] font-[900] text-slate-500 uppercase tracking-widest pl-1">New Assignment Role</label>
                                    <select
                                        value={rehireData.staff_role}
                                        onChange={e => setRehireData({ ...rehireData, staff_role: e.target.value })}
                                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-green-500 outline-none transition-colors appearance-none cursor-pointer"
                                        required
                                    >
                                        <option value="" disabled>Select Role</option>
                                        <option value="Warden">Warden</option>
                                        <option value="Security">Security</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[11px] font-[900] text-slate-500 uppercase tracking-widest pl-1">New Monthly Salary (₹)</label>
                                    <input
                                        type="number"
                                        value={rehireData.monthly_salary}
                                        onChange={e => setRehireData({ ...rehireData, monthly_salary: e.target.value })}
                                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-green-500 outline-none transition-colors"
                                        required
                                    />
                                </div>

                                <button type="submit" disabled={isProcessing} className="w-full py-3.5 bg-green-500 hover:bg-green-600 text-white font-black rounded-xl shadow-md transition-all active:scale-95 flex justify-center items-center gap-2 mt-4">
                                    {isProcessing ? <Loader2 size={20} className="animate-spin" /> : 'Confirm Reactivation'}
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )
                }
            </AnimatePresence >

            {/* Edit Employment Modal */}
            < AnimatePresence >
                {editEmploymentModalOpen && staff && (
                    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 10 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 10 }}
                            transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
                            className="w-full max-w-sm bg-white rounded-3xl p-8 shadow-2xl relative"
                        >
                            <button type="button" onClick={() => setEditEmploymentModalOpen(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition-colors">
                                <X size={20} />
                            </button>

                            <h2 className="text-2xl font-[1000] text-slate-900 mb-2 mt-2">Update Employment</h2>
                            <p className="text-sm font-semibold text-slate-500 mb-6 leading-relaxed">Updating role & salary for <b className="text-slate-700">{staff.full_name}</b>.</p>

                            <form onSubmit={handleUpdateEmployment} className="space-y-5">
                                <div className="space-y-2">
                                    <label className="text-[11px] font-[900] text-slate-500 uppercase tracking-widest pl-1">Assignment Role</label>
                                    <select
                                        value={editData.staff_role}
                                        onChange={e => setEditData({ ...editData, staff_role: e.target.value })}
                                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-blue-500 outline-none transition-colors appearance-none cursor-pointer"
                                        required
                                    >
                                        <option value="" disabled>Select Role</option>
                                        <option value="Warden">Warden</option>
                                        <option value="Security">Security</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[11px] font-[900] text-slate-500 uppercase tracking-widest pl-1">Monthly Salary (₹)</label>
                                    <input
                                        type="number"
                                        value={editData.monthly_salary}
                                        onChange={e => setEditData({ ...editData, monthly_salary: e.target.value })}
                                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-3.5 text-slate-900 font-bold focus:border-blue-500 outline-none transition-colors"
                                        required
                                    />
                                </div>

                                <button type="submit" disabled={isProcessing} className="w-full py-3.5 bg-blue-500 hover:bg-blue-600 text-white font-black rounded-xl shadow-md transition-all active:scale-95 flex justify-center items-center gap-2 mt-4">
                                    {isProcessing ? <Loader2 size={20} className="animate-spin" /> : 'Confirm Update'}
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )
                }
            </AnimatePresence >

            <ConfirmationModal
                isOpen={isLeaveModalOpen}
                onClose={() => setIsLeaveModalOpen(false)}
                onConfirm={handleMarkAsLeft}
                title="Mark Staff as Left?"
                message={`Are you sure you want to mark ${staff?.full_name} as Left? They will lose dashboard access immediately.`}
                confirmText="Yes, Mark as Left"
                isLoading={isProcessing}
            />

            {toastConfig && <Toast message={toastConfig.message} type={toastConfig.type} onClose={() => setToastConfig(null)} />}
        </div >
    );
}
