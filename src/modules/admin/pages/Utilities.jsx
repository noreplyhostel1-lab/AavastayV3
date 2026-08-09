import React, { useState } from 'react';
import { Wifi, Eye, EyeOff, Save, RefreshCw, Building2, Lock, Network, Plus, Trash2, GripVertical, Loader2 } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useUtilities } from '../hooks/useUtilities';
import RenewSubscriptionModal from '../../../components/RenewSubscriptionModal';

export default function Utilities() {
    const { userName, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        hostels,
        loading,
        saving,
        wifiLoading,
        subscriptionExpired,
        toast, setToast,
        selectedHostel, setSelectedHostel,
        wifiConnections,
        showPasswords,
        handleAddWifi,
        handleRemoveWifi,
        handleWifiChange,
        togglePasswordVisibility,
        handleSaveAll,
        handleReset
    } = useUtilities();

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-50 min-h-screen">
                <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden">
            <AdminSidebar
                onLogout={logout}
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
            />

            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
                <AdminNavbar
                    userName={userName || 'Admin'}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 p-4 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden">
                    {/* Header Structure */}
                    <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 relative overflow-hidden bg-white p-6 sm:p-8 rounded-[1.5rem] sm:rounded-3xl border border-slate-100 shadow-sm">
                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-2">
                                <Wifi className="w-5 h-5 text-orange-500" />
                                <span className="text-orange-600 font-bold tracking-wider uppercase text-xs">Utilities</span>
                            </div>
                            <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 tracking-tight">
                                WiFi Configuration
                            </h1>
                            <p className="text-slate-500 mt-2 font-medium text-sm sm:text-base">
                                Setup and manage secure network access credentials for your residents across hostels.
                            </p>
                        </div>

                        {/* Decorative blur */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-orange-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none opacity-60" />
                    </div>

                    {/* Main Configuration Interface */}
                    <div className="bg-white rounded-[2rem] border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 sm:p-10 relative relative mb-20 fade-in">
                        <div className="space-y-8">

                            {/* Info Banner */}
                            <div className="bg-orange-50/50 border border-orange-100 rounded-2xl p-5">
                                <div className="flex items-start gap-3">
                                    <Network className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                                    <div>
                                        <h3 className="font-bold text-orange-900 text-sm sm:text-base">Multiple WiFi Support</h3>
                                        <p className="text-xs sm:text-sm text-orange-800/80 mt-1.5 font-medium">
                                            Add multiple 5G/2.4G WiFi connections per hostel. Students can seamlessly access them from their portal securely.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Hostel Selection */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                    <Building2 className="w-4 h-4 inline mr-2 align-text-bottom text-slate-400" />
                                    Select Hostel
                                </label>
                                <div className="relative">
                                    <select
                                        value={selectedHostel}
                                        onChange={(e) => setSelectedHostel(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 outline-none focus:border-orange-500 focus:bg-white transition-all font-medium appearance-none cursor-pointer"
                                    >
                                        <option value="">-- Choose a hostel --</option>
                                        {hostels.map((hostel) => (
                                            <option key={hostel.id} value={hostel.id}>
                                                {hostel.name}
                                            </option>
                                        ))}
                                    </select>
                                    <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none">
                                        <div className="w-2.5 h-2.5 border-r-2 border-b-2 border-slate-400 rotate-45 transform origin-center"></div>
                                    </div>
                                </div>
                                <p className="text-xs font-bold text-slate-400 mt-3 pl-1 uppercase tracking-wider">
                                    {hostels.length === 0 ? 'No hostels available' : `${hostels.length} hostels registered`}
                                </p>
                            </div>

                            {selectedHostel && (
                                <div className="fade-in space-y-6 pt-4 border-t border-slate-100">
                                    {/* Action Header */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <h3 className="text-lg font-[900] text-slate-900 flex items-center gap-2">
                                            <div className="w-2 h-6 bg-orange-500 rounded-full" />
                                            Active Networks <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-lg text-sm">{wifiConnections.length}</span>
                                        </h3>
                                        <button
                                            onClick={handleAddWifi}
                                            disabled={saving || wifiLoading || subscriptionExpired}
                                            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-[0_4px_20px_rgb(0,0,0,0.1)] transition-all active:scale-95 disabled:opacity-50"
                                        >
                                            <Plus className="w-4 h-4" />
                                            Add Network
                                        </button>
                                    </div>

                                    {wifiLoading && (
                                        <div className="flex items-center justify-center py-8">
                                            <Loader2 className="w-6 h-6 text-orange-500 animate-spin" />
                                        </div>
                                    )}

                                    {/* Draggable Network Cards */}
                                    <div className="space-y-4">
                                        {wifiConnections.map((wifi, index) => (
                                            <div
                                                key={wifi.id || `new-${index}`}
                                                className="bg-white border-2 border-slate-100 rounded-2xl p-5 sm:p-6 hover:border-orange-200 transition-colors group"
                                            >
                                                <div className="flex items-center justify-between mb-5">
                                                    <div className="flex items-center gap-3">
                                                        <div className="cursor-grab active:cursor-grabbing p-1.5 text-slate-300 hover:text-slate-500 hover:bg-slate-100 rounded-lg transition-colors">
                                                            <GripVertical className="w-5 h-5" />
                                                        </div>
                                                        <span className="font-bold text-slate-800 bg-slate-50 px-3 py-1 rounded-lg">
                                                            Network {index + 1}
                                                        </span>
                                                    </div>
                                                    <button
                                                        onClick={() => handleRemoveWifi(index)}
                                                        disabled={saving || wifiLoading}
                                                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors active:scale-95"
                                                        title="Delete WiFi"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    {/* SSID */}
                                                    <div className="space-y-2">
                                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                                            <Wifi className="w-3.5 h-3.5 inline mr-1.5 align-text-bottom" />
                                                            Network Name (SSID)
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={wifi.wifi_name}
                                                            onChange={(e) => handleWifiChange(index, 'wifi_name', e.target.value)}
                                                            placeholder="e.g., Aavastay_Block_A_5G"
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-orange-500 focus:bg-white transition-all font-medium h-12"
                                                        />
                                                    </div>

                                                    {/* Password */}
                                                    <div className="space-y-2">
                                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                                            <Lock className="w-3.5 h-3.5 inline mr-1.5 align-text-bottom" />
                                                            Secure Password
                                                        </label>
                                                        <div className="relative">
                                                            <input
                                                                type={showPasswords[index] ? 'text' : 'password'}
                                                                value={wifi.wifi_password}
                                                                onChange={(e) => handleWifiChange(index, 'wifi_password', e.target.value)}
                                                                placeholder="Enter WiFi password"
                                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-orange-500 focus:bg-white transition-all font-medium h-12 pr-12"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => togglePasswordVisibility(index)}
                                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-orange-600 transition-colors p-1.5 hover:bg-orange-50 rounded-lg"
                                                            >
                                                                {showPasswords[index] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Footer Actions */}
                                    <div className="flex flex-col sm:flex-row gap-3 pt-6 mt-6 border-t border-slate-100">
                                        <button
                                            onClick={handleSaveAll}
                                            disabled={saving || wifiLoading}
                                            className="flex-1 min-w-[200px] px-6 py-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl shadow-xl shadow-orange-600/30 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
                                        >
                                            {saving ? (
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                            ) : (
                                                <Save className="w-5 h-5" />
                                            )}
                                            <span>{saving ? 'Saving Configurations...' : 'Save All Settings'}</span>
                                        </button>
                                        <button
                                            onClick={handleReset}
                                            disabled={saving || wifiLoading}
                                            className="px-6 py-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-2xl transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 shadow-sm"
                                        >
                                            <RefreshCw className="w-5 h-5 text-slate-400" />
                                            <span>Reset</span>
                                        </button>
                                    </div>
                                </div>
                            )}

                            {!selectedHostel && (
                                <div className="text-center py-16 px-4 bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-200">
                                    <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto mb-4 border border-slate-100">
                                        <Building2 className="w-7 h-7 text-slate-300" />
                                    </div>
                                    <h3 className="text-lg font-black text-slate-700 mb-1">No Hostel Selected</h3>
                                    <p className="text-slate-500 font-medium">
                                        Please choose a hostel from the dropdown above to manage its WiFi configurations.
                                    </p>
                                </div>
                            )}

                        </div>
                    </div>
                </main>
            </div>

            <Toast
                message={toast.show ? toast.message : ''}
                type={toast.type}
                onClose={() => setToast({ show: false, message: '', type: 'success' })}
            />

            <RenewSubscriptionModal
                isOpen={subscriptionExpired}
                hostelName={hostels.find(h => String(h.id) === String(selectedHostel))?.name || ''}
                onClose={() => setSelectedHostel('')}
            />
        </div>
    );
}
