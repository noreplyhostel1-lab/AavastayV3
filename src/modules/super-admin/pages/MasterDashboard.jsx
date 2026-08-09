import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import MasterAdminLayout from '../components/MasterAdminLayout';
import { Loader2 } from 'lucide-react';

export default function MasterDashboard() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Pre-flight check for localhost
        if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) {
            navigate('/404', { replace: true });
            return;
        }

        const verifyMasterAdmin = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session || session.user?.email !== 'hostelhub312@gmail.com') {
                await supabase.auth.signOut();
                navigate('/master-admin', { replace: true });
            } else {
                setLoading(false);
            }
        };

        verifyMasterAdmin();
    }, [navigate]);

    if (loading) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-[#F8FAFC]">
                <Loader2 className="animate-spin text-emerald-600" size={40} />
            </div>
        );
    }

    return (
        <MasterAdminLayout>
            <main className="flex-1 overflow-y-auto p-6">
                <h2 className="text-2xl font-bold text-slate-800 mb-6">Master Dashboard</h2>
                <div className="bg-white rounded-xl shadow-sm border p-6">
                    <p className="text-slate-500">Welcome to the Super Admin panel, Siddharth Sahu.</p>
                </div>
            </main>
        </MasterAdminLayout>
    );
}
