import React from 'react';
import { Users, Briefcase, Calendar, Phone, IndianRupee, Eye, Loader2, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function StaffLoadingState() {
    return (
        <div className="flex flex-col items-center justify-center p-20 opacity-50">
            <Loader2 className="animate-spin text-orange-500 mb-4" size={40} />
            <p className="font-bold text-slate-500">Loading directory...</p>
        </div>
    );
}

export function StaffEmptyState({ activeTab }) {
    return (
        <div className="bg-white rounded-3xl p-16 text-center border border-slate-100 shadow-sm">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users size={32} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">No {activeTab} Staff Found</h3>
            <p className="text-slate-500 font-medium">Try adjusting your filters or search query.</p>
        </div>
    );
}

export function StaffCard({ staff, activeTab }) {
    const navigate = useNavigate();
    
    return (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-100 shadow-sm hover:shadow-lg transition-all group relative overflow-hidden flex flex-col">
            {/* ID Badge */}
            <div className="absolute top-0 right-0 bg-orange-100 text-orange-800 text-[10px] sm:text-xs font-black px-3 py-1.5 rounded-bl-lg sm:rounded-bl-xl uppercase tracking-wider shadow-sm z-10">
                {staff.local_staff_id || 'PENDING'}
            </div>

            <div className="flex items-start gap-4 mb-4 sm:mb-6">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-100 overflow-hidden shrink-0 shadow-sm border border-slate-200 flex items-center justify-center">
                    {staff.staff_documents?.[0]?.profile_photo_url ? (
                        <img src={staff.staff_documents[0].profile_photo_url} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                        <User className="w-6 h-6 sm:w-auto sm:h-auto sm:p-4 text-slate-300" />
                    )}
                </div>
                <div className="pt-1 pr-16 sm:pr-0">
                    <h3 className="font-[1000] text-slate-900 text-base sm:text-lg leading-tight group-hover:text-orange-600 transition-colors line-clamp-1">{staff.full_name}</h3>
                    <p className="text-xs sm:text-sm font-bold text-slate-500 mt-1 flex items-center gap-1">
                        <Briefcase size={14} /> {staff.staff_role}
                    </p>
                </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3 sm:p-4 space-y-2 sm:space-y-3 mb-4 sm:mb-6 flex-1 border border-slate-100">
                <div className="flex items-center text-xs sm:text-sm font-semibold text-slate-600 gap-3">
                    <Phone size={14} className="text-slate-400 shrink-0" /> {staff.mobile}
                </div>
                <div className="flex items-center text-xs sm:text-sm font-semibold text-slate-600 gap-3">
                    <Calendar size={14} className="text-slate-400 shrink-0" /> {activeTab === 'Active' ? `Joined: ${staff.date_of_joining}` : `Left: ${staff.date_of_leaving}`}
                </div>
                <div className="flex items-center text-xs sm:text-sm font-semibold text-slate-600 gap-3">
                    <IndianRupee size={14} className="text-slate-400 shrink-0" /> ₹{staff.monthly_salary || 0} / month
                </div>
            </div>

            <div className="mt-auto">
                <button
                    onClick={() => navigate(`/admin/staff/${staff.id}`)}
                    className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                >
                    <Eye size={16} /> View Details
                </button>
            </div>
        </div>
    );
}
