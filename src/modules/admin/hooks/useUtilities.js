import { useState, useEffect } from 'react';
import { supabase } from '@/services/supabase';
import { getWifiSettings, checkWifiTableExists, deleteWifiSettings, upsertWifiSettings } from '@/services/utilitiesService';
import { useAdminAuth } from '../../../context/AdminAuthContext';

export function useUtilities() {
    const { hostels } = useAdminAuth();

    // Global loading state
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [wifiLoading, setWifiLoading] = useState(false);

    // Per-hostel subscription coverage (per-hostel expiry enforcement)
    const [subscriptionExpired, setSubscriptionExpired] = useState(false);

    // Toast State
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // Data State
    const [selectedHostel, setSelectedHostel] = useState('');
    const [wifiConnections, setWifiConnections] = useState([]);
    const [deletedWifiIds, setDeletedWifiIds] = useState([]);
    const [showPasswords, setShowPasswords] = useState({});

    const MAX_WIFI_PER_HOSTEL = 20;

    const checkSubscription = async (hostelId) => {
        if (!hostelId) {
            setSubscriptionExpired(false);
            return true;
        }
        try {
            const { data, error } = await supabase.rpc('hostel_subscription_active', { p_hostel_id: hostelId });
            const active = !error && data === true;
            setSubscriptionExpired(!active);
            return active;
        } catch (err) {
            setSubscriptionExpired(true);
            return false;
        }
    };

    // Fetch Wi-Fi settings when Hostel Changes
    useEffect(() => {
        if (!selectedHostel) {
            setWifiConnections([]);
            setShowPasswords({});
            setSubscriptionExpired(false);
            return;
        }

        const fetchWifi = async () => {
            // Per-hostel subscription gate: blocked hostels show the expired
            // banner + no editable wifi config.
            const ok = await checkSubscription(selectedHostel);
            if (!ok) {
                setWifiConnections([]);
                setWifiLoading(false);
                return;
            }

            setWifiLoading(true);
            try {
                const data = await getWifiSettings(selectedHostel);

                if (data && data.length > 0) {
                    setWifiConnections(data);
                } else {
                    // Default Empty Card
                    setWifiConnections([{
                        id: null,
                        hostel_id: selectedHostel,
                        wifi_name: '',
                        wifi_password: '',
                        display_order: 0,
                        isNew: true
                    }]);
                }
            } catch (err) {
                console.log("Using local mock due to no table", err);
                setWifiConnections([{
                    id: null,
                    hostel_id: selectedHostel,
                    wifi_name: '',
                    wifi_password: '',
                    display_order: 0,
                    isNew: true
                }]);
            } finally {
                setWifiLoading(false);
            }
        };

        fetchWifi();
    }, [selectedHostel]);

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
    };

    const handleAddWifi = () => {
        if (!selectedHostel) {
            showToast('Please select a hostel first', 'error');
            return;
        }

        if (wifiConnections.length >= MAX_WIFI_PER_HOSTEL) {
            showToast(`Maximum ${MAX_WIFI_PER_HOSTEL} WiFi connections allowed`, 'error');
            return;
        }

        setWifiConnections([
            ...wifiConnections,
            {
                id: null,
                hostel_id: selectedHostel,
                wifi_name: '',
                wifi_password: '',
                display_order: wifiConnections.length,
                isNew: true
            }
        ]);
    };

    const handleRemoveWifi = (index) => {
        const wifiToRemove = wifiConnections[index];
        if (wifiToRemove.id) {
            setDeletedWifiIds(prev => [...prev, wifiToRemove.id]);
        }
        const updated = wifiConnections.filter((_, i) => i !== index);
        setWifiConnections(updated.map((wifi, i) => ({ ...wifi, display_order: i })));
        setShowPasswords({});
        showToast('WiFi removed locally. Click Save to apply.', 'info');
    };

    const handleWifiChange = (index, field, value) => {
        const updated = [...wifiConnections];
        updated[index][field] = value;
        setWifiConnections(updated);
    };

    const togglePasswordVisibility = (index) => {
        setShowPasswords(prev => ({
            ...prev,
            [index]: !prev[index]
        }));
    };

    const handleSaveAll = async () => {
        if (!selectedHostel) {
            showToast('Please select a hostel first', 'error');
            return;
        }

        if (subscriptionExpired) {
            showToast('This property\'s subscription has expired. Renew the subscription to manage WiFi.', 'error');
            return;
        }

        if (wifiConnections.length === 0) {
            showToast('At least one WiFi network is required.', 'error');
            return;
        }

        for (const w of wifiConnections) {
            if (!w.wifi_name.trim() || !w.wifi_password.trim()) {
                showToast('All WiFi names and passwords are required.', 'error');
                return;
            }
            if (w.wifi_password.trim().length < 8) {
                showToast('WiFi password must be at least 8 characters long.', 'error');
                return;
            }
        }

        setSaving(true);
        try {
            // Check if wifi_settings table exists
            const tableExists = await checkWifiTableExists();
            if (!tableExists) {
                // Simulate delay for missing table
                await new Promise(r => setTimeout(r, 600));
                showToast('UI Saved Successfully (Backend Table Missing)', 'success');
                return;
            }

            // 1. Process Deletions First
            if (deletedWifiIds.length > 0) {
                await deleteWifiSettings(deletedWifiIds);
                setDeletedWifiIds([]);
            }

            // 2. Normal Upsert Logic
            const updates = wifiConnections.map((w, index) => {
                const payload = {
                    hostel_id: selectedHostel,
                    wifi_name: w.wifi_name.trim(),
                    wifi_password: w.wifi_password.trim(),
                    display_order: index,
                };
                if (w.id) {
                    payload.id = w.id;
                }
                return payload;
            });

            if (updates.length > 0) {
                await upsertWifiSettings(updates);
            }

            // 3. Refresh Data to fetch assigned UUIDs
            const data = await getWifiSettings(selectedHostel);
            setWifiConnections(data || []);

            showToast('All WiFi settings saved successfully', 'success');
        } catch (err) {
            console.error('Error saving WiFi settings:', err);
            showToast(err.message || 'Failed to save WiFi settings', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => {
        if (!selectedHostel) return;
        // Trigger a fake re-load
        const s = selectedHostel;
        setSelectedHostel('');
        setTimeout(() => setSelectedHostel(s), 50);
        showToast('Form reset', 'info');
    };

    return {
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
    };
}
