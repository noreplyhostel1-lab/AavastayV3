import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { CalendarX2, ArrowRight, X } from 'lucide-react';

// Centralized "subscription expired for this property" modal shown to admins
// when they try to open a hostel (details / utilities) whose subscription has
// lapsed. "Renew Now" takes the admin to the subscription page; "Go Back"
// closes the modal (caller decides where to navigate).
export default function RenewSubscriptionModal({ isOpen, hostelName = '', onClose }) {
    const navigate = useNavigate();

    if (!isOpen) return null;

    const handleRenew = () => {
        navigate('/admin/profile');
    };

    return createPortal(
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] overflow-hidden text-center border border-slate-100 relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                    aria-label="Close"
                >
                    <X size={18} />
                </button>
                <div className="px-8 pt-10 pb-6">
                    <div className="w-20 h-20 mx-auto rounded-full bg-orange-50 text-orange-500 flex items-center justify-center mb-6 ring-8 ring-orange-50/50">
                        <CalendarX2 size={36} strokeWidth={2.5} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                        Subscription Expired
                    </h2>
                    <p className="mt-4 text-sm text-slate-500 leading-relaxed font-medium">
                        {hostelName ? (
                            <>
                                The subscription for{' '}
                                <span className="font-black text-slate-700">"{hostelName}"</span>{' '}
                                has expired. Tenants and staff cannot access this property, and its
                                management is locked until it is renewed.
                            </>
                        ) : (
                            <>
                                This property's subscription has expired. Tenants and staff cannot
                                access it, and its management is locked until it is renewed.
                            </>
                        )}
                    </p>
                </div>
                <div className="px-8 pb-10 space-y-3">
                    <button
                        onClick={handleRenew}
                        className="w-full bg-orange-600 hover:bg-orange-500 text-white font-semibold py-4 px-4 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg shadow-orange-600/30"
                    >
                        Renew Subscription Now
                        <ArrowRight size={18} strokeWidth={2.5} />
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3.5 px-4 rounded-xl transition-all active:scale-[0.98]"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
