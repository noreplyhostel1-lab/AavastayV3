import React from 'react';
import { Users, Crown, Gift, Activity } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export default function MasterAdminSidebar({ isOpen, onClose }) {
    const location = useLocation();
    
    // Default to /master-admins as active if it's the dashboard as well since we only have one link
    const isActive = location.pathname.includes('/master-admins') || location.pathname === '/master-dashboard';

    return (
        <>
            {/* Backdrop overlay for closing the sidebar when clicking outside */}
            {isOpen && (
                <div 
                    className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[55]" 
                    onClick={onClose}
                />
            )}
            
            <aside 
                className={`fixed inset-y-0 left-0 z-[60] bg-slate-900 h-screen w-64 text-white flex flex-col border-r border-slate-800 transition-transform duration-300 shadow-2xl ${
                    isOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="p-6 border-b border-slate-800/50 flex-shrink-0">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                        <span className="text-emerald-400 font-black text-lg">M</span>
                    </div>
                    <div>
                        <h2 className="font-bold text-lg leading-tight tracking-wide text-white">Aavastay</h2>
                        <p className="text-[10px] uppercase tracking-widest text-emerald-500 font-bold">Master Console</p>
                    </div>
                </div>
            </div>
            
            <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
                <div className="space-y-2">
                    <p className="px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Platform Controls</p>
                    <Link
                        to="/master-admins"
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all ${
                            location.pathname.includes('/master-admins') || location.pathname === '/master-dashboard'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                        }`}
                    >
                        <Users size={20} className={location.pathname.includes('/master-admins') || location.pathname === '/master-dashboard' ? 'text-emerald-400' : 'text-slate-400'} />
                        Admin List
                    </Link>
                </div>

                <div className="space-y-2">
                    <p className="px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Billing & Limits</p>
                    <Link
                        to="/master-subscription-manager"
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all ${
                            location.pathname.includes('/master-subscription-manager')
                                ? 'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                        }`}
                    >
                        <Gift size={20} className={location.pathname.includes('/master-subscription-manager') ? 'text-violet-400' : 'text-slate-400'} />
                        Subscription Manager
                    </Link>
                    <Link
                        to="/master-admin-subscriptions"
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all ${
                            location.pathname.includes('/master-admin-subscriptions')
                                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                        }`}
                    >
                        <Activity size={20} className={location.pathname.includes('/master-admin-subscriptions') ? 'text-cyan-400' : 'text-slate-400'} />
                        Admin Sub Statuses
                    </Link>
                    <Link
                        to="/master-subscription-settings"
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all ${
                            location.pathname.includes('/master-subscription-settings')
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                        }`}
                    >
                        <Crown size={20} className={location.pathname.includes('/master-subscription-settings') ? 'text-amber-400' : 'text-slate-400'} />
                        Pricing & GST Rate
                    </Link>
                </div>
            </nav>
            
            <div className="p-4 border-t border-slate-800/50">
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 text-center">
                    <p className="text-xs text-slate-400 font-medium">System Status</p>
                    <div className="flex items-center justify-center gap-2 mt-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span className="text-sm font-bold text-emerald-400">Online Local</span>
                    </div>
                </div>
            </div>
        </aside>
        </>
    );
}
