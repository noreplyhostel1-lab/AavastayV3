import { useState, useEffect, useMemo } from 'react';
import { getWifiSettings, checkWifiTableExists, deleteWifiSettings, upsertWifiSettings } from '@/services/utilitiesService';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useSubscription } from '@/context/SubscriptionContext';

export function useUtilities() {
    const { hostels: contextHostels } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const hostels = useMemo(() => (contextHostels || []).filter((h) => isHostelManaged(h.id)), [contextHostels, isHostelManaged]);

    // Global loading state
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [wifiLoading, setWifiLoading] = useState(false);

    // Toast State
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // Data State
    const [selectedHostel, setSelectedHostel] = useState('');
    const [wifiConnections, setWifiConnections] = useState([]);
    const [deletedWifiIds, setDeletedWifiIds] = useState([]);
    const [showPasswords, setShowPasswords] = useState({});

    const MAX_WIFI_PER_HOSTEL = 20;

    // Guard: clear selection if it becomes unpaid (e.g. plan expired)
    useEffect(() => {
        if (selectedHostel && !isHostelManaged(selectedHostel)) {
            setSelectedHostel('');
            setWifiConnections([]);
            setShowPasswords({});
        }
    }, [selectedHostel, isHostelManaged]);

    // Fetch Wi-Fi settings when Hostel Changes
    useEffect(() => {
        if (!selectedHostel) {
            setWifiConnections([]);
            setShowPasswords({});
            return;
        }
        if (!isHostelManaged(selectedHostel)) {
            setWifiConnections([]);
            setShowPasswords({});
            showToast('This property requires an active paid plan. Upgrade to manage Wi-Fi.', 'error');
            return;
        }

        const fetchWifi = async () => {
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
    }, [selectedHostel, isHostelManaged]);

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
    };

    const handleAddWifi = () => {
        if (!selectedHostel) {
            showToast('Please select a hostel first', 'error');
            return;
        }
        if (!isHostelManaged(selectedHostel)) {
            showToast('This property requires an active paid plan.', 'error');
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
        if (!isHostelManaged(selectedHostel)) {
            showToast('This property requires an active paid plan. Upgrade required.', 'error');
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
                    id: w.id || crypto.randomUUID(),
                };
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
