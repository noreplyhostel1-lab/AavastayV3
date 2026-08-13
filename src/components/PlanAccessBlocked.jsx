import React from 'react';
import { Lock, LogOut } from 'lucide-react';

// Full-screen "access blocked" state shown when the student/staff/security
// login bootstrap returns allowed:false (hostel plan gate or no active
// assignment). Rendered by the auth providers instead of the app.
export default function PlanAccessBlocked({ role = 'staff', reason = 'plan', onLogout }) {
    const isStudent = role === 'student';
    const title = isStudent ? 'Student App Access Unavailable' : 'Staff App Access Unavailable';
    const message = reason === 'no_active_stay'
        ? 'You do not have an active stay right now. Contact your hostel to activate your stay.'
        : reason === 'no_staff_profile'
            ? 'No staff profile is linked to this account. Contact your property manager.'
            : isStudent
                ? 'Your hostel has not activated the Student App plan yet. Please ask your property manager to upgrade the hostel plan.'
                : 'Your hostel has not activated the Staff App plan yet. Please ask your property manager to upgrade the hostel plan.';

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
            <div className="w-full max-w-md text-center">
                <div className="relative mx-auto mb-6 w-fit">
                    <div className="absolute inset-0 bg-orange-200 rounded-full animate-ping opacity-40"></div>
                    <div className="relative flex items-center justify-center w-16 h-16 bg-orange-100 text-orange-600 rounded-full shadow-inner ring-8 ring-orange-50">
                        <Lock strokeWidth={2.5} className="w-8 h-8" />
                    </div>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight mb-2">
                    {title}
                </h2>
                <p className="text-sm text-slate-500 leading-relaxed mb-6">
                    {message}
                </p>
                <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/25 transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                    <LogOut size={15} />
                    Sign Out
                </button>
            </div>
        </div>
    );
}