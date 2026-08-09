import React, { useState, useEffect } from 'react';
import { Settings, Save, Percent, IndianRupee, History, Receipt, Tag, Loader2, Wrench, Lock, Layers, Plus } from 'lucide-react';
import MasterAdminLayout from '../components/MasterAdminLayout';
import MasterToast from '../components/MasterToast';
import ConfirmationModal from '@/components/ConfirmationModal';
import { supabase } from '@/services/supabase';

export default function MasterSubscriptionSettings() {
    const [toastMessage, setToastMessage] = useState('');
    const [saving, setSaving] = useState(false);

    // State
    const [basePrice, setBasePrice] = useState('');
    const [gstRate, setGstRate] = useState('');
    const [annualDiscount, setAnnualDiscount] = useState('');
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    // Maintenance Mode State (global system-wide switch)
    const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
    const [maintenanceLoading, setMaintenanceLoading] = useState(true);
    const [maintenancePending, setMaintenancePending] = useState(null); // null | true | false
    const [maintenanceConfirming, setMaintenanceConfirming] = useState(false);

    // Plan Catalog State (durations admins can purchase per property)
    const [plans, setPlans] = useState([]);
    const [plansLoading, setPlansLoading] = useState(true);
    const [newPlanName, setNewPlanName] = useState('');
    const [newPlanMonths, setNewPlanMonths] = useState('');
    const [savingPlan, setSavingPlan] = useState(false);

    useEffect(() => {
        fetchSettings();
        fetchMaintenanceMode();
        fetchPlans();

        // Realtime: reflect maintenance mode changes instantly (backend-validated)
        const channel = supabase
            .channel('master_maintenance_mode')
            .on(
                'postgres_changes',
                { event: 'UPDATE', schema: 'public', table: 'system_settings', filter: 'key=eq.maintenance_mode' },
                (payload) => {
                    if (payload.new) setMaintenanceEnabled(payload.new.value?.enabled === true);
                }
            )
            .subscribe();

        // Realtime: plan catalog changes broadcast to every admin instantly
        const plansChannel = supabase
            .channel('master_subscription_plans')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'subscription_plans' },
                () => fetchPlans()
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
            supabase.removeChannel(plansChannel);
        };
    }, []);

    const fetchPlans = async () => {
        try {
            const { data, error } = await supabase
                .from('subscription_plans')
                .select('*')
                .order('sort_order', { ascending: true })
                .order('months', { ascending: true });
            if (!error && data) setPlans(data);
        } catch (err) {
            console.error('Error fetching plans:', err);
        } finally {
            setPlansLoading(false);
        }
    };

    const togglePlan = async (plan) => {
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_upsert_subscription_plan', {
                p_plan_id: plan.id,
                p_is_active: !plan.is_active,
                p_sort_order: plan.sort_order
            });
            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error);
            showToast(plan.is_active ? `Plan "${plan.name}" disabled - admins can no longer buy it` : `Plan "${plan.name}" enabled`);
            await fetchPlans();
        } catch (err) {
            console.error('Error toggling plan:', err);
            showToast(err.message || 'Failed to update plan.');
        }
    };

    const handleAddPlan = async (e) => {
        e.preventDefault();
        const months = parseInt(newPlanMonths, 10);
        if (!newPlanName.trim() || isNaN(months) || months <= 0) {
            showToast('Enter a plan name and a positive month count.');
            return;
        }
        setSavingPlan(true);
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_upsert_subscription_plan', {
                p_plan_id: null,
                p_name: newPlanName.trim(),
                p_months: months,
                p_is_active: true,
                p_sort_order: plans.length + 1
            });
            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error);
            showToast(`Plan "${newPlanName.trim()}" added`);
            setNewPlanName('');
            setNewPlanMonths('');
            await fetchPlans();
        } catch (err) {
            console.error('Error adding plan:', err);
            showToast(err.message || 'Failed to add plan.');
        } finally {
            setSavingPlan(false);
        }
    };

    const fetchMaintenanceMode = async () => {
        try {
            const { data, error } = await supabase.rpc('rpc_get_maintenance_mode');
            if (!error && data) setMaintenanceEnabled(data.enabled === true);
        } catch (err) {
            console.error('Error fetching maintenance mode:', err);
        } finally {
            setMaintenanceLoading(false);
        }
    };

    const confirmMaintenanceToggle = async () => {
        setMaintenanceConfirming(true);
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_set_maintenance_mode', {
                p_enabled: maintenancePending
            });
            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error || 'Failed to update maintenance mode.');

            setMaintenanceEnabled(maintenancePending);
            showToast(maintenancePending ? 'Maintenance mode ENABLED - admins are now seeing the overlay' : 'Maintenance mode disabled');
        } catch (err) {
            console.error('Error toggling maintenance mode:', err);
            showToast(err.message || 'Failed to update maintenance mode.');
        } finally {
            setMaintenanceConfirming(false);
            setMaintenancePending(null);
        }
    };

    const fetchSettings = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('master_subscription_settings')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (data && data.length > 0) {
                // Top row is active
                const active = data[0];
                setBasePrice(active.base_price_monthly);
                setGstRate(active.gst_rate);
                setAnnualDiscount(active.yearly_discount_percentage);
                setHistory(data);
            }
        } catch (error) {
            console.error('Error fetching settings:', error);
            showToast('Failed to load subscription settings');
        } finally {
            setLoading(false);
        }
    };

    const showToast = (message) => {
        setToastMessage(message);
        setTimeout(() => setToastMessage(''), 3000);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_update_subscription_settings', {
                p_base_price_monthly: Number(basePrice),
                p_yearly_discount_percentage: Number(annualDiscount),
                p_gst_rate: Number(gstRate)
            });

            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error);

            showToast('Subscription pricing updated successfully');
            await fetchSettings(); // Refresh history and current values
        } catch (error) {
            console.error('Error saving settings:', error);
            showToast(error.message || 'Failed to update settings');
        } finally {
            setSaving(false);
        }
    };

    return (
        <MasterAdminLayout>
            <main className="flex-1 overflow-y-auto p-4 sm:p-8">
                <div className="w-[95%] md:w-[90%] mx-auto max-w-5xl">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
                            <div>
                                <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">Subscription Setup</h2>
                                <p className="text-sm font-semibold text-slate-500 mt-1">Manage global pricing and GST configurations for all admins.</p>
                            </div>
                        </div>

                        {/* Maintenance Mode (global system switch) */}
                        <div className={`mb-8 rounded-3xl border-2 shadow-sm overflow-hidden transition-all duration-300 ${maintenanceEnabled ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'}`}>
                            <div className="p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between">
                                <div className="flex items-start gap-4">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${maintenanceEnabled ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'}`}>
                                        <Wrench size={24} />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="font-bold text-lg text-slate-800">Maintenance Mode</h3>
                                            {maintenanceEnabled ? (
                                                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-wide">Active</span>
                                            ) : (
                                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-wide">Inactive</span>
                                            )}
                                        </div>
                                        <p className="text-sm font-medium text-slate-500 mt-1 max-w-xl">
                                            {maintenanceEnabled
                                                ? 'All admins are now seeing the maintenance overlay in their Subscription tab. Toggle off to restore access instantly.'
                                                : 'Enabling this instantly shows a maintenance overlay to every admin in their Subscription tab (realtime, backend-validated).'}
                                        </p>
                                        <p className="text-[11px] font-bold text-slate-400 mt-2 flex items-center gap-1">
                                            <Lock size={12} /> Master admin only - verified server-side, cannot be bypassed from the browser.
                                        </p>
                                    </div>
                                </div>

                                <button
                                    onClick={() => setMaintenancePending(!maintenanceEnabled)}
                                    disabled={maintenanceLoading || maintenanceConfirming}
                                    title={maintenanceEnabled ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode'}
                                    className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 shrink-0 disabled:opacity-50 ${maintenanceEnabled ? 'bg-amber-500' : 'bg-slate-300'}`}
                                >
                                    <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition duration-200 ease-in-out shadow-sm flex items-center justify-center ${maintenanceEnabled ? 'translate-x-7' : 'translate-x-1'}`}>
                                        {(maintenanceLoading || maintenanceConfirming) && <Loader2 size={12} className="animate-spin text-amber-500" />}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Plan Catalog (durations admins can purchase per property) */}
                        <div className="mb-8 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
                                        <Layers size={20} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-800">Plan Catalog</h3>
                                        <p className="text-xs font-semibold text-slate-500">Durations admins can buy per property · disabling a plan blocks new purchases instantly (realtime)</p>
                                    </div>
                                </div>
                                <span className="text-[10px] font-black bg-slate-900 text-white px-3 py-1.5 rounded-lg shrink-0">
                                    {plans.filter(p => p.is_active).length} Active / {plans.length} Total
                                </span>
                            </div>

                            <div className="p-6">
                                {plansLoading ? (
                                    <div className="flex justify-center p-8">
                                        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                                    </div>
                                ) : plans.length === 0 ? (
                                    <div className="text-center p-6 text-slate-500 font-medium">
                                        No plans yet - add the first one below.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {plans.map((plan) => {
                                            const gross = (Number(basePrice) || 0) * plan.months;
                                            const disc = plan.months >= 12 ? (gross * (Number(annualDiscount) || 0)) / 100 : 0;
                                            return (
                                                <div key={plan.id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${plan.is_active ? 'border-slate-200 bg-white' : 'border-dashed border-slate-200 bg-slate-50 opacity-70'}`}>
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${plan.is_active ? 'bg-violet-100 text-violet-600' : 'bg-slate-100 text-slate-400'}`}>
                                                            <Tag size={18} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span className="font-extrabold text-slate-900">{plan.name}</span>
                                                                {!plan.is_active && (
                                                                    <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-500 text-[9px] font-black uppercase tracking-wide">Disabled</span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs font-semibold text-slate-500 mt-0.5">
                                                                ₹{gross.toFixed(2)} for {plan.months} month{plan.months === 1 ? '' : 's'}
                                                                {disc > 0 && <span className="text-emerald-600 font-bold"> · ₹{(gross - disc).toFixed(2)} after {annualDiscount}% yearly discount</span>}
                                                                {plan.months >= 12 && <span className="text-emerald-600 font-bold"> · Save {annualDiscount}%</span>}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => togglePlan(plan)}
                                                        title={plan.is_active ? 'Disable plan - admins can no longer buy it' : 'Enable plan'}
                                                        className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 shrink-0 cursor-pointer ${plan.is_active ? 'bg-violet-500' : 'bg-slate-300'}`}
                                                    >
                                                        <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition duration-200 ease-in-out shadow-sm ${plan.is_active ? 'translate-x-7' : 'translate-x-1'}`} />
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                <form onSubmit={handleAddPlan} className="mt-6 pt-6 border-t border-slate-100">
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                        <Plus size={14} className="text-violet-500" /> Add a New Duration Plan
                                    </p>
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <input
                                            type="text"
                                            required
                                            value={newPlanName}
                                            onChange={(e) => setNewPlanName(e.target.value)}
                                            className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-all font-semibold text-slate-700"
                                            placeholder="Plan name (e.g. 9 Months)"
                                        />
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            value={newPlanMonths}
                                            onChange={(e) => setNewPlanMonths(e.target.value)}
                                            className="w-full sm:w-44 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-all font-semibold text-slate-700"
                                            placeholder="Months"
                                        />
                                        <button
                                            type="submit"
                                            disabled={savingPlan}
                                            className="px-6 py-3 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md"
                                        >
                                            {savingPlan ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                                            {savingPlan ? 'Adding...' : 'Add Plan'}
                                        </button>
                                    </div>
                                    <p className="text-[11px] font-semibold text-slate-400 mt-3 flex items-center gap-1">
                                        <Lock size={12} /> Only the master admin can modify the catalog - verified server-side. Yearly discount applies automatically to 12+ month plans.
                                    </p>
                                </form>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {/* Left Column: Pricing Form */}
                            <div className="lg:col-span-2">
                                <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                                    <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
                                        <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                                            <Settings size={20} />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-800">Pricing Configuration</h3>
                                            <p className="text-xs font-semibold text-slate-500">Update the base cost and tax rates</p>
                                        </div>
                                    </div>

                                    <form onSubmit={handleSave} className="p-6 space-y-6">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-700">Monthly Base Price</label>
                                                <div className="relative">
                                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                                        <IndianRupee size={18} />
                                                    </div>
                                                    <input
                                                        type="number"
                                                        required
                                                        value={basePrice}
                                                        onChange={(e) => setBasePrice(e.target.value)}
                                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700"
                                                        placeholder="999"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-700">Yearly Discount (%)</label>
                                                <div className="relative">
                                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                                        <Tag size={18} />
                                                    </div>
                                                    <input
                                                        type="number"
                                                        required
                                                        value={annualDiscount}
                                                        onChange={(e) => setAnnualDiscount(e.target.value)}
                                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700"
                                                        placeholder="10"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-700">GST Rate (%)</label>
                                                <div className="relative">
                                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                                        <Percent size={18} />
                                                    </div>
                                                    <input
                                                        type="number"
                                                        required
                                                        value={gstRate}
                                                        onChange={(e) => setGstRate(e.target.value)}
                                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700"
                                                        placeholder="18"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-5 bg-indigo-50 border border-indigo-100 rounded-2xl flex flex-col sm:flex-row gap-6">
                                            <div className="flex items-start gap-3 flex-1">
                                                <Receipt className="text-indigo-600 mt-1 shrink-0" size={24} />
                                                <div>
                                                    <p className="text-sm font-bold text-indigo-900 uppercase tracking-widest mb-2">Monthly Plan</p>
                                                    <p className="text-xs font-semibold text-indigo-700">
                                                        ₹{basePrice} + {gstRate}% GST = <span className="font-black text-lg ml-1">₹{(Number(basePrice) + (Number(basePrice) * Number(gstRate) / 100)).toFixed(2)}</span>
                                                    </p>
                                                    <p className="text-[10px] text-indigo-500 font-bold mt-1">PER HOSTEL / MONTH</p>
                                                </div>
                                            </div>
                                            
                                            <div className="hidden sm:block w-px bg-indigo-200"></div>
                                            
                                            <div className="flex items-start gap-3 flex-1">
                                                <Receipt className="text-indigo-600 mt-1 shrink-0" size={24} />
                                                <div>
                                                    <p className="text-sm font-bold text-indigo-900 uppercase tracking-widest mb-2">Yearly Plan</p>
                                                    <p className="text-xs font-semibold text-indigo-700">
                                                        ₹{(Number(basePrice) * 12).toFixed(0)} - {annualDiscount}% + {gstRate}% GST = <span className="font-black text-lg ml-1">₹{(((Number(basePrice) * 12) * (1 - Number(annualDiscount) / 100)) * (1 + Number(gstRate) / 100)).toFixed(2)}</span>
                                                    </p>
                                                    <p className="text-[10px] text-indigo-500 font-bold mt-1">PER HOSTEL / YEAR</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pt-4 border-t border-slate-100 flex justify-end">
                                            <button
                                                type="submit"
                                                disabled={saving}
                                                className="px-6 py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold rounded-xl flex items-center gap-2 transition-all active:scale-[0.98] shadow-md"
                                            >
                                                <Save size={18} />
                                                {saving ? 'Saving...' : 'Save Settings'}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </div>

                            {/* Right Column: Information/Stats */}
                            <div className="space-y-6">
                                <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 max-h-[600px] overflow-y-auto">
                                    <h3 className="font-black text-slate-800 tracking-tight flex items-center gap-2 mb-4 sticky top-0 bg-white pb-2">
                                        <History className="text-slate-400" size={20} />
                                        Recent Adjustments
                                    </h3>
                                    
                                    {loading ? (
                                        <div className="flex justify-center p-8">
                                            <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                                        </div>
                                    ) : history.length === 0 ? (
                                        <div className="text-center p-6 text-slate-500 font-medium">
                                            No history found.
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {history.map((record, index) => (
                                                <div key={record.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0 relative">
                                                    {index === 0 && (
                                                        <span className="absolute top-0 right-0 bg-emerald-100 text-emerald-700 text-[10px] font-black px-2 py-0.5 rounded-md uppercase">
                                                            Active
                                                        </span>
                                                    )}
                                                    <p className="text-xs text-slate-400 font-semibold mb-1">
                                                        {new Date(record.created_at).toLocaleString('en-IN', {
                                                            dateStyle: 'medium',
                                                            timeStyle: 'short'
                                                        })}
                                                    </p>
                                                    <div className="grid grid-cols-3 gap-2">
                                                        <div className="bg-slate-50 p-2 rounded-lg text-center">
                                                            <p className="text-[10px] font-bold text-slate-500 uppercase">Base</p>
                                                            <p className="text-sm font-bold text-slate-800">₹{Number(record.base_price_monthly).toFixed(2)}</p>
                                                        </div>
                                                        <div className="bg-slate-50 p-2 rounded-lg text-center">
                                                            <p className="text-[10px] font-bold text-slate-500 uppercase">Disc.</p>
                                                            <p className="text-sm font-bold text-slate-800">{record.yearly_discount_percentage}%</p>
                                                        </div>
                                                        <div className="bg-slate-50 p-2 rounded-lg text-center">
                                                            <p className="text-[10px] font-bold text-slate-500 uppercase">GST</p>
                                                            <p className="text-sm font-bold text-slate-800">{record.gst_rate}%</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </main>

            <MasterToast message={toastMessage} />

            {/* Maintenance Mode Confirmation */}
            <ConfirmationModal
                isOpen={maintenancePending !== null}
                onClose={() => { if (!maintenanceConfirming) setMaintenancePending(null); }}
                onConfirm={confirmMaintenanceToggle}
                title={maintenancePending ? "Enable Maintenance Mode?" : "Disable Maintenance Mode?"}
                message={maintenancePending
                    ? "This will instantly show a maintenance overlay to every admin in their Subscription tab. Subscription details will be temporarily hidden until you disable it."
                    : "This will instantly remove the maintenance overlay from every admin's Subscription tab and restore full access."}
                confirmText={maintenancePending ? "Yes, Enable" : "Yes, Disable"}
                cancelText="Cancel"
                isLoading={maintenanceConfirming}
                isDestructive={!!maintenancePending}
            />
        </MasterAdminLayout>
    );
}
