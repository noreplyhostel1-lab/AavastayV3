import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminSettings } from '../hooks/useAdminSettings';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, IndianRupee, Loader2, Save, QrCode, ShieldAlert, Key, RefreshCcw, Power, Zap } from 'lucide-react';
import Toast from '../components/Toast';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useSubscription } from '../../../context/SubscriptionContext';
import { supabase } from '../../../services/supabase';

import BrandingSettingsCard from '../components/settings/BrandingSettingsCard';
import SignatureUploadCard from '../components/settings/SignatureUploadCard';
import FinancialControlsCard from '../components/settings/FinancialControlsCard';
import WardenPaymentAccessCard from '../components/settings/WardenPaymentAccessCard';
import AutomatedLateFeesCard from '../components/settings/AutomatedLateFeesCard';
import AdvancedSystemControlsCard from '../components/settings/AdvancedSystemControlsCard';
import RentAgreementCard from '../components/settings/RentAgreementCard';

export default function AdminSettings() {
    const navigate = useNavigate();

    const adminAuthContext = useAdminAuth();
    const { userName, logout, hostels } = adminAuthContext;
    const { paidHostelIds } = useSubscription();

    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    // QR Check-in System UI state
    const [selectedQrHostelId, setSelectedQrHostelId] = useState('');
    const [qrConfig, setQrConfig] = useState(null);
    const [qrInterval, setQrInterval] = useState('5');
    const [qrClosingTime, setQrClosingTime] = useState('21:30');
    const [qrGenerating, setQrGenerating] = useState(false);
    const [qrRotating, setQrRotating] = useState(false);
    const [qrSaving, setQrSaving] = useState(false);
    const [qrReactivating, setQrReactivating] = useState(false);
    const [bonrixMac, setBonrixMac] = useState('');
    const [savingMac, setSavingMac] = useState(false);

    React.useEffect(() => {
        if (!selectedQrHostelId) {
            setQrConfig(null);
            return;
        }
        const fetchQrConfig = async () => {
            const { data, error } = await supabase
                .from('qr_checkin_config')
                .select('*')
                .eq('hostel_id', selectedQrHostelId)
                .single();

            if (error && error.code !== 'PGRST116') {
                console.error("Error fetching QR config:", error);
                setToastConfig({ message: 'Failed to load QR settings', type: 'error' });
                return;
            }
            if (data) {
                setQrConfig(data);
                setQrInterval(data.interval_seconds.toString());
                setQrClosingTime(data.closing_time.substring(0, 5));
                setBonrixMac(data.bonrix_device_mac || '');
            } else {
                setQrConfig(null);
                setQrInterval('5');
                setQrClosingTime('21:30');
                setBonrixMac('');
            }
        };
        fetchQrConfig();
    }, [selectedQrHostelId]);

    const handleGenerateQrActivate = async () => {
        if (!selectedQrHostelId) return;
        setQrGenerating(true);
        const { data, error } = await supabase.rpc('qr_checkin_activate', { p_hostel_id: selectedQrHostelId });
        setQrGenerating(false);

        if (error || !data?.ok) {
            setToastConfig({ message: error?.message || data?.error || 'Failed to activate QR system', type: 'error' });
        } else {
            setToastConfig({ message: 'QR System Activated Successfully!', type: 'success' });
            setQrConfig({ hostel_id: selectedQrHostelId, is_active: true, access_code: data.access_code, interval_seconds: parseInt(qrInterval), closing_time: qrClosingTime + ':00' });
        }
    };

    const handleTerminateQr = async () => {
        if (!selectedQrHostelId || !qrConfig) return;
        const { data, error } = await supabase.rpc('qr_checkin_terminate', { p_hostel_id: selectedQrHostelId });
        if (error || !data?.ok) {
            setToastConfig({ message: error?.message || data?.error || 'Failed to terminate QR system', type: 'error' });
        } else {
            setToastConfig({ message: 'QR System Terminated', type: 'success' });
            setQrConfig({ ...qrConfig, is_active: false });
        }
    };

    const handleRotateCode = async () => {
        if (!selectedQrHostelId || !qrConfig) return;
        setQrRotating(true);
        const { data, error } = await supabase.rpc('qr_checkin_activate', { p_hostel_id: selectedQrHostelId });
        setQrRotating(false);
        if (error || !data?.ok) {
            setToastConfig({ message: error?.message || data?.error || 'Failed to rotate code', type: 'error' });
        } else {
            setToastConfig({ message: 'Code Rotated Successfully', type: 'success' });
            setQrConfig({ ...qrConfig, access_code: data.access_code, is_active: true });
        }
    };

    const handleRestoreQr = async () => {
        if (!selectedQrHostelId || !qrConfig) return;
        setQrReactivating(true);
        const { error } = await supabase.from('qr_checkin_config').update({ is_active: true }).eq('hostel_id', selectedQrHostelId);
        setQrReactivating(false);
        if (error) {
            setToastConfig({ message: error.message, type: 'error' });
        } else {
            setToastConfig({ message: 'QR System Restored', type: 'success' });
            setQrConfig({ ...qrConfig, is_active: true });
        }
    };

    const handleSaveQrSettings = async () => {
        if (!selectedQrHostelId) return;
        const interval = parseInt(qrInterval);
        if (interval < 5) {
            setToastConfig({ message: 'Refresh interval must be at least 5 seconds', type: 'error' });
            return;
        }
        setQrSaving(true);
        const { data, error } = await supabase.rpc('qr_checkin_update_settings', { p_hostel_id: selectedQrHostelId, p_interval_seconds: interval, p_closing_time: qrClosingTime + ':00' });
        setQrSaving(false);
        if (error || !data?.ok) {
            setToastConfig({ message: error?.message || data?.error || 'Failed to save settings', type: 'error' });
        } else {
            setToastConfig({ message: 'Settings Saved Successfully!', type: 'success' });
            if (qrConfig) {
                setQrConfig({ ...qrConfig, interval_seconds: interval, closing_time: qrClosingTime + ':00' });
            }
        }
    };

    const handleSaveBonrixMac = async () => {
        if (!selectedQrHostelId) return;
        setSavingMac(true);
        const { data, error } = await supabase.rpc('qr_checkin_update_mac', {
            p_hostel_id: selectedQrHostelId,
            p_mac_address: bonrixMac.trim()
        });
        setSavingMac(false);
        if (error || !data?.ok) {
            setToastConfig({ message: error?.message || data?.error || 'Failed to save MAC address', type: 'error' });
        } else {
            setToastConfig({ message: data.message, type: 'success' });
            if (qrConfig) {
                setQrConfig({ ...qrConfig, bonrix_device_mac: data.bonrix_device_mac });
                setBonrixMac(data.bonrix_device_mac || '');
            }
        }
    };

    const handleUnlinkBonrix = async () => {
        if (!selectedQrHostelId) return;
        setSavingMac(true);
        const { data, error } = await supabase.rpc('qr_checkin_update_mac', {
            p_hostel_id: selectedQrHostelId,
            p_mac_address: ''
        });
        setSavingMac(false);
        if (error || !data?.ok) {
            setToastConfig({ message: error?.message || data?.error || 'Failed to unlink device', type: 'error' });
        } else {
            setToastConfig({ message: 'Device unlinked successfully', type: 'success' });
            if (qrConfig) {
                setQrConfig({ ...qrConfig, bonrix_device_mac: null });
                setBonrixMac('');
            }
        }
    };

    const {
        toastConfig, setToastConfig,
        selectedHostel, setSelectedHostel,
        previewImage, existingLogoUrl, uploadFile,
        handleImageChange, handleSaveLogo, handleDeleteLogo,
        isSaving, isDeleting,
        isDeleteModalOpen, setIsDeleteModalOpen,

        paymentSettings, loadingPayments, savingPayment,
        isPaymentModalOpen, setIsPaymentModalOpen,
        pendingPaymentAction, setPendingPaymentAction,
        handlePaymentClick, executePaymentToggle,

        wardenSetups, loadingWardens, savingWarden,
        isWardenModalOpen, setIsWardenModalOpen,
        pendingWardenAction, setPendingWardenAction,
        handleWardenClick, executeWardenToggle,

        isGlobalLateFeeEnabled, setIsGlobalLateFeeEnabled,
        lateFeeAmount, setLateFeeAmount,
        gracePeriodDays, setGracePeriodDays,
        isSavingLateFee, saveGlobalLateFeePolicy,
        customLateFeeModal, setCustomLateFeeModal,
        isSavingCustomLateFee, saveCustomLateFeePolicy,

        isDemoOnboardingEnabled, isTogglingMode, toggleDemoMode,

        agreementSettings, loadingAgreements, savingAgreement, handleAgreementToggle,

        selectedSignatureHostel, setSelectedSignatureHostel,
        signaturePreview, existingSignatureUrl, signatureUploadFile,
        isSavingSignature, isDeletingSignature,
        isDeleteSignatureModalOpen, setIsDeleteSignatureModalOpen,
        handleSignatureFileChange, handleSaveSignature, handleDeleteSignature
    } = useAdminSettings(adminAuthContext);

    const handleLogout = () => {
        logout();
    };

    // Filter logic: Only show VISTAAR plan (paid) hostels for advanced settings
    const vistaarHostels = hostels?.filter(h => paidHostelIds.includes(h.id)) || [];
    const vistaarPaymentSettings = paymentSettings?.filter(p => paidHostelIds.includes(p.hostel_id)) || [];
    const vistaarWardenSetups = wardenSetups?.filter(w => paidHostelIds.includes(w.hostel_id)) || [];

    return (
        <div className="min-h-screen bg-slate-50 flex font-body">
            <AdminSidebar
                onLogout={handleLogout}
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
            />

            <div className="flex-1 flex flex-col min-h-screen transition-all duration-300 lg:ml-[211px]">
                <AdminNavbar
                    userName={userName || 'Admin'}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 p-4 md:p-8 overflow-y-auto">
                    <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">

                        <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
                            <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-200 flex items-center justify-center shrink-0">
                                <Settings className="text-orange-600" size={24} />
                            </div>
                            <div>
                                <h1 className="text-2xl font-[1000] text-slate-900 tracking-tight">Admin Settings</h1>
                                <p className="text-sm font-medium text-slate-500 mt-1 flex items-center gap-2">
                                    Manage your multi-tenant workspace & preferences
                                </p>
                            </div>
                        </div>

                        <BrandingSettingsCard 
                            hostels={hostels}
                            selectedHostel={selectedHostel}
                            setSelectedHostel={setSelectedHostel}
                            existingLogoUrl={existingLogoUrl}
                            setIsDeleteModalOpen={setIsDeleteModalOpen}
                            isDeleting={isDeleting}
                            isSaving={isSaving}
                            handleImageChange={handleImageChange}
                            previewImage={previewImage}
                            uploadFile={uploadFile}
                            handleSaveLogo={handleSaveLogo}
                        />

                        {vistaarHostels.length > 0 && (
                            <SignatureUploadCard
                                hostels={vistaarHostels}
                                selectedSignatureHostel={selectedSignatureHostel}
                                setSelectedSignatureHostel={setSelectedSignatureHostel}
                                existingSignatureUrl={existingSignatureUrl}
                                setIsDeleteSignatureModalOpen={setIsDeleteSignatureModalOpen}
                                isDeletingSignature={isDeletingSignature}
                                isSavingSignature={isSavingSignature}
                                handleSignatureFileChange={handleSignatureFileChange}
                                signaturePreview={signaturePreview}
                                signatureUploadFile={signatureUploadFile}
                                handleSaveSignature={handleSaveSignature}
                            />
                        )}

                        {vistaarPaymentSettings.length > 0 && (
                            <FinancialControlsCard 
                                paymentSettings={vistaarPaymentSettings}
                                loadingPayments={loadingPayments}
                                savingPayment={savingPayment}
                                handlePaymentClick={handlePaymentClick}
                            />
                        )}

                        {vistaarHostels.length > 0 && (
                            <RentAgreementCard
                                hostels={vistaarHostels}
                                agreementSettings={agreementSettings}
                                loadingAgreements={loadingAgreements}
                                savingAgreement={savingAgreement}
                                handleAgreementToggle={handleAgreementToggle}
                            />
                        )}

                        {vistaarWardenSetups.length > 0 && (
                            <WardenPaymentAccessCard 
                                wardenSetups={vistaarWardenSetups}
                                loadingWardens={loadingWardens}
                                savingWarden={savingWarden}
                                handleWardenClick={handleWardenClick}
                            />
                        )}

                        {vistaarPaymentSettings.length > 0 && (
                            <AutomatedLateFeesCard 
                                isGlobalLateFeeEnabled={isGlobalLateFeeEnabled}
                                setIsGlobalLateFeeEnabled={setIsGlobalLateFeeEnabled}
                                lateFeeAmount={lateFeeAmount}
                                setLateFeeAmount={setLateFeeAmount}
                                gracePeriodDays={gracePeriodDays}
                                setGracePeriodDays={setGracePeriodDays}
                                isSavingLateFee={isSavingLateFee}
                                saveGlobalLateFeePolicy={saveGlobalLateFeePolicy}
                                paymentSettings={vistaarPaymentSettings}
                                setCustomLateFeeModal={setCustomLateFeeModal}
                            />
                        )}

                        {/* QR Check-In Settings Card */}
                        {vistaarHostels.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden mt-8"
                            >
                                <div className="p-6 md:p-8">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-6">
                                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
                                            <QrCode size={18} className="text-orange-600" />
                                            QR Check-In Settings
                                        </h3>
                                    </div>
                                    
                                    <div className="space-y-6">
                                        <p className="text-sm text-slate-500 max-w-3xl leading-relaxed">
                                            Configure QR-based student check-in/check-out for each property. Enable automated tracking to improve security.
                                        </p>

                                        <div className="max-w-md">
                                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Select Property</label>
                                            <select
                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 transition-all"
                                                value={selectedQrHostelId}
                                                onChange={(e) => setSelectedQrHostelId(e.target.value)}
                                            >
                                                <option value="" disabled>Select a hostel...</option>
                                                {vistaarHostels.map((h) => (
                                                    <option key={h.id} value={h.id}>{h.name}</option>
                                                ))}
                                            </select>
                                        </div>

                                        {qrConfig ? (
                                            <div className="space-y-6 max-w-3xl">
                                                {/* Status + Access Code */}
                                                <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col gap-4">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2">
                                                            <span className={`h-2.5 w-2.5 rounded-full ${qrConfig.is_active ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                                            <span className="text-sm font-bold text-slate-900">{qrConfig.is_active ? 'System Active' : 'System Terminated'}</span>
                                                        </div>
                                                    </div>

                                                    {/* Access Code Display */}
                                                    <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200">
                                                        <div>
                                                            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Access Code</p>
                                                            <span className="font-mono text-xl font-bold tracking-[0.3em] text-slate-900">
                                                                {qrConfig.access_code}
                                                            </span>
                                                        </div>
                                                        <button
                                                            onClick={handleRotateCode}
                                                            disabled={qrRotating}
                                                            className="flex items-center gap-2 bg-orange-50 hover:bg-orange-100 text-orange-600 px-4 py-2 rounded-xl text-sm font-bold transition-all"
                                                            title="Permanently retire this code and generate a new one"
                                                        >
                                                            <RefreshCcw size={16} className={qrRotating ? 'animate-spin' : ''} />
                                                            {qrRotating ? 'Rotating...' : 'Rotate Code'}
                                                        </button>
                                                    </div>
                                                    <p className="text-xs text-slate-500 font-medium">
                                                        Rotating generates a new code server-side. The old code is permanently retired.
                                                    </p>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    {/* Interval */}
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                                                            Refresh Interval (seconds)
                                                        </label>
                                                        <input
                                                            type="number"
                                                            min="5"
                                                            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 transition-all"
                                                            value={qrInterval}
                                                            onChange={(e) => setQrInterval(e.target.value)}
                                                        />
                                                        <p className="text-xs text-slate-500 mt-2 font-medium">How often the QR code refreshes. Minimum 5s.</p>
                                                    </div>

                                                    {/* Closing Time */}
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                                                            Hostel Closing Time
                                                        </label>
                                                        <input
                                                            type="time"
                                                            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 transition-all"
                                                            value={qrClosingTime}
                                                            onChange={(e) => setQrClosingTime(e.target.value)}
                                                        />
                                                        <p className="text-xs text-slate-500 mt-2 font-medium">Students not checked in by this time are marked absent.</p>
                                                    </div>
                                                </div>

                                                {/* Hardware Device (Bonrix) Section */}
                                                <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-4">
                                                    <div>
                                                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-1">Hardware Display (Bonrix)</h4>
                                                        <p className="text-xs text-slate-500 font-medium">Link a physical Bonrix QR display by entering its 12-character MAC address.</p>
                                                    </div>

                                                    {qrConfig?.bonrix_device_mac ? (
                                                        <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                                                            <div>
                                                                <p className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider">Linked Device</p>
                                                                <p className="font-mono text-lg font-bold text-emerald-800 tracking-[0.15em]">{qrConfig.bonrix_device_mac}</p>
                                                            </div>
                                                            <button
                                                                onClick={handleUnlinkBonrix}
                                                                disabled={savingMac}
                                                                className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-4 py-2 rounded-xl transition-colors border border-red-200"
                                                            >
                                                                {savingMac ? 'Unlinking...' : 'Unlink Device'}
                                                            </button>
                                                        </div>
                                                    ) : null}

                                                    <div className="flex gap-3">
                                                        <input
                                                            type="text"
                                                            maxLength={17}
                                                            value={bonrixMac}
                                                            onChange={(e) => setBonrixMac(e.target.value.toUpperCase().replace(/[^A-F0-9]/g, ''))}
                                                            placeholder="e.g. 744DBD460F24"
                                                            className="flex-1 bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 font-mono font-bold tracking-wider focus:outline-none focus:border-orange-500 transition-all uppercase placeholder:text-slate-300 placeholder:tracking-normal placeholder:font-sans"
                                                        />
                                                        <button
                                                            onClick={handleSaveBonrixMac}
                                                            disabled={savingMac || !bonrixMac.trim()}
                                                            className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
                                                        >
                                                            {savingMac ? <Loader2 size={16} className="animate-spin" /> : null}
                                                            {savingMac ? 'Saving...' : 'Link Device'}
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3 pt-2">
                                                    <button
                                                        onClick={handleSaveQrSettings}
                                                        disabled={qrSaving}
                                                        className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center gap-2"
                                                    >
                                                        {qrSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                                        Save Settings
                                                    </button>
                                                    {qrConfig.is_active && (
                                                        <button
                                                            onClick={handleTerminateQr}
                                                            className="bg-red-50 hover:bg-red-100 text-red-600 px-6 py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center gap-2"
                                                        >
                                                            <Power size={16} />
                                                            Terminate System
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Re-activate banner when terminated */}
                                                {!qrConfig.is_active && (
                                                    <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                                                        <div className="flex items-center justify-between gap-4 flex-wrap">
                                                            <div className="flex items-center gap-3">
                                                                <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-amber-100 text-amber-700">
                                                                    <ShieldAlert size={20} />
                                                                </div>
                                                                <div>
                                                                    <h4 className="text-sm font-bold text-amber-900">
                                                                        QR System is Terminated
                                                                    </h4>
                                                                    <p className="text-xs text-amber-700 mt-1 font-medium">
                                                                        <Key size={12} className="inline mr-1" />
                                                                        Your existing code <span className="font-mono font-bold bg-amber-100 px-1 rounded">{qrConfig.access_code}</span> will be restored automatically.
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={handleRestoreQr}
                                                                disabled={qrReactivating}
                                                                className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2"
                                                            >
                                                                {qrReactivating ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
                                                                Restore System
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="py-4">
                                                <div className="text-center p-8 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 max-w-xl mx-auto">
                                                    <div className="h-16 w-16 mx-auto mb-4 rounded-full bg-orange-100 flex items-center justify-center">
                                                        <QrCode className="text-orange-500" size={28} />
                                                    </div>
                                                    <h4 className="text-lg font-bold text-slate-900 mb-2">
                                                        QR System Not Configured
                                                    </h4>
                                                    <p className="text-sm text-slate-500 mb-6 font-medium leading-relaxed">
                                                        The QR check-in system hasn't been set up for this property yet. Click below to generate a secure access code and activate the system.
                                                    </p>
                                                    <button
                                                        onClick={handleGenerateQrActivate}
                                                        disabled={qrGenerating}
                                                        className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-3 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2"
                                                    >
                                                        {qrGenerating ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />}
                                                        {qrGenerating ? 'Generating...' : 'Generate Code & Activate'}
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        <AdvancedSystemControlsCard 
                            isDemoOnboardingEnabled={isDemoOnboardingEnabled}
                            isTogglingMode={isTogglingMode}
                            toggleDemoMode={toggleDemoMode}
                        />

                    </div>
                </main>
            </div>

            <Toast
                message={toastConfig.message}
                type={toastConfig.type}
                onClose={() => setToastConfig({ message: '', type: 'success' })}
            />

            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteLogo}
                title="Remove Hostel Logo?"
                message="Are you sure you want to remove the logo for this property? You can always assign a new one later."
                confirmText="Remove Logo"
                cancelText="Cancel"
                isLoading={isDeleting}
                isDestructive={true}
            />

            <ConfirmationModal
                isOpen={isDeleteSignatureModalOpen}
                onClose={() => setIsDeleteSignatureModalOpen(false)}
                onConfirm={handleDeleteSignature}
                title="Remove Digital Signature?"
                message="Are you sure you want to remove the digital signature for this property? Unsigned agreement templates will require re-uploading."
                confirmText="Remove Signature"
                cancelText="Cancel"
                isLoading={isDeletingSignature}
                isDestructive={true}
            />

            <ConfirmationModal
                isOpen={isPaymentModalOpen}
                onClose={() => { setIsPaymentModalOpen(false); setPendingPaymentAction(null); }}
                onConfirm={executePaymentToggle}
                title={pendingPaymentAction?.currentStatus ? "Disable Online Gateway?" : "Enable Online Gateway?"}
                message={pendingPaymentAction?.currentStatus
                    ? "Are you sure you want to disable online payments? Students will be forced to pay mostly via cash or direct transfer manually."
                    : "Are you sure you want to enable the online payment gateway for this property?"}
                confirmText={pendingPaymentAction?.currentStatus ? "Yes, Disable" : "Yes, Enable"}
                cancelText="Cancel"
                isLoading={!!savingPayment}
                isDestructive={pendingPaymentAction?.currentStatus}
            />

            <ConfirmationModal
                isOpen={isWardenModalOpen}
                onClose={() => { setIsWardenModalOpen(false); setPendingWardenAction(null); }}
                onConfirm={executeWardenToggle}
                title={pendingWardenAction?.currentStatus ? "Revoke Warden Authorization?" : "Grant Warden Authorization?"}
                message={pendingWardenAction?.currentStatus
                    ? "Are you sure you want to completely revoke this warden's authorization to collect cash payments?"
                    : "Are you sure you want to grant this warden the official authorization to collect cash payments on behalf of the administration?"}
                confirmText={pendingWardenAction?.currentStatus ? "Revoke Access" : "Grant Authorization"}
                cancelText="Cancel"
                isLoading={!!savingWarden}
                isDestructive={pendingWardenAction?.currentStatus}
            />

            {/* Custom Late Fee Modal */}
            <AnimatePresence>
                {customLateFeeModal.isOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                            onClick={() => !isSavingCustomLateFee && setCustomLateFeeModal(prev => ({ ...prev, isOpen: false }))}
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 overflow-hidden border border-slate-100"
                        >
                            <div className="p-6 border-b border-slate-100">
                                <h2 className="text-xl font-bold text-slate-900">Custom Rule: {customLateFeeModal.hostelName}</h2>
                                <p className="text-sm text-slate-500 mt-1">Override the global late fee policy for this property.</p>
                            </div>

                            <div className="p-6 space-y-6">
                                <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-100">
                                    <div>
                                        <h4 className="font-bold text-slate-900 text-sm">Enable Custom Rule</h4>
                                        <p className="text-xs text-slate-500 font-medium">Bypass global settings for this hostel.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setCustomLateFeeModal(prev => ({ ...prev, use_custom: !prev.use_custom }))}
                                        className={`relative inline-flex h-[28px] w-[50px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 ease-in-out focus:outline-none ${customLateFeeModal.use_custom ? 'bg-orange-500' : 'bg-slate-300'}`}
                                    >
                                        <span className={`pointer-events-none inline-block h-[24px] w-[24px] transform rounded-full bg-white shadow-md ring-0 transition duration-300 ease-in-out ${customLateFeeModal.use_custom ? 'translate-x-[22px]' : 'translate-x-0'}`} />
                                    </button>
                                </div>

                                {customLateFeeModal.use_custom && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4">
                                        <div className="space-y-2">
                                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">Custom Late Fee Amount</label>
                                            <div className="relative">
                                                <IndianRupee size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                                <input 
                                                    type="number" 
                                                    value={customLateFeeModal.amount}
                                                    onChange={(e) => setCustomLateFeeModal(prev => ({ ...prev, amount: e.target.value }))}
                                                    placeholder="e.g., 500" 
                                                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 transition-all" 
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">Custom Grace Period (Days)</label>
                                            <input 
                                                type="number" 
                                                value={customLateFeeModal.grace}
                                                onChange={(e) => setCustomLateFeeModal(prev => ({ ...prev, grace: e.target.value }))}
                                                placeholder="e.g., 2" 
                                                className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 transition-all" 
                                            />
                                        </div>
                                    </motion.div>
                                )}
                            </div>

                            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                                <button
                                    onClick={() => setCustomLateFeeModal(prev => ({ ...prev, isOpen: false }))}
                                    disabled={isSavingCustomLateFee}
                                    className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={saveCustomLateFeePolicy}
                                    disabled={isSavingCustomLateFee}
                                    className="px-6 py-2.5 text-sm font-bold bg-slate-900 text-white rounded-xl shadow-md hover:bg-slate-800 transition-colors flex items-center gap-2 disabled:opacity-50"
                                >
                                    {isSavingCustomLateFee ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                    Save Rule
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
