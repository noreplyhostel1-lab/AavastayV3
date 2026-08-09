import React, { useState } from 'react';
import { LogOut, ShieldAlert, User, Menu } from 'lucide-react';
import { supabase } from '@/services/supabase';
import { useNavigate } from 'react-router-dom';

export default function MasterAdminNav({ onToggle, isOpen }) {
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        await supabase.auth.signOut();
        navigate('/master-admin', { replace: true });
    };

    return (
        <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
            <div className="flex items-center gap-4">
                <button 
                    onClick={onToggle}
                    className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-500 hover:text-slate-800 focus:outline-none"
                    title={isOpen ? "Collapse sidebar" : "Expand sidebar"}
                >
                    <Menu size={24} />
                </button>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shadow-sm">
                        <ShieldAlert size={22} />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-800 leading-tight">Master Control</h1>
                        <p className="text-xs text-slate-500 font-medium">Localhost Environment</p>
                    </div>
                </div>
            </div>
            
            <div className="flex items-center gap-4">
                <div className="hidden sm:flex flex-col items-end mr-2">
                    <span className="text-sm font-bold text-slate-700">Siddharth Sahu</span>
                    <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full">Super Admin</span>
                </div>
                
                <div className="w-10 h-10 bg-slate-100 rounded-full border-2 border-white shadow-md flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors cursor-pointer">
                    <User size={20} />
                </div>

                <div className="h-6 w-px bg-slate-200 mx-1"></div>

                <button 
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-xl text-sm font-bold transition-all border border-red-100 hover:border-red-200 active:scale-95 disabled:opacity-50"
                >
                    <LogOut size={16} />
                    <span>{isLoggingOut ? 'Exiting...' : 'Logout'}</span>
                </button>
            </div>
        </nav>
    );
}
