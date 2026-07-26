import { useState, useEffect, useCallback } from 'react';
import { securityService } from '../services/securityService';

export function useSecurityQRLogs(securityData = null, selectedDate = null) {
    const [hostelsList, setHostelsList] = useState([]);
    const [selectedHostel, setSelectedHostel] = useState('');
    const [qrLogs, setQrLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Fetch assigned hostels
    useEffect(() => {
        const fetchHostels = async () => {
            if (securityData?.hostels && securityData.hostels.length > 0) {
                setHostelsList(securityData.hostels);
                const firstId = securityData.hostels[0].hostel_id || securityData.hostels[0].id;
                setSelectedHostel(firstId);
                return;
            }

            setLoading(true);
            const res = await securityService.getMyHostels();
            if (res.ok && res.data.length > 0) {
                setHostelsList(res.data);
                const firstId = res.data[0].hostel_id || res.data[0].id;
                setSelectedHostel(firstId);
            } else {
                setLoading(false);
            }
        };
        fetchHostels();
    }, [securityData]);

    // Fetch QR check-in logs
    const fetchQRLogs = useCallback(async () => {
        if (!selectedHostel) return;
        setLoading(true);
        const res = await securityService.getQRLogs(selectedHostel, selectedDate);
        if (res.ok) {
            setQrLogs(res.data || []);
        } else {
            setQrLogs([]);
        }
        setLoading(false);
    }, [selectedHostel, selectedDate]);

    useEffect(() => {
        fetchQRLogs();
    }, [fetchQRLogs]);

    // Filter QR logs
    const filteredLogs = (qrLogs || []).filter(log => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            (log.student_name && log.student_name.toLowerCase().includes(q)) ||
            (log.full_name && log.full_name.toLowerCase().includes(q)) ||
            (log.room_number && log.room_number.toLowerCase().includes(q)) ||
            (log.scan_type && log.scan_type.toLowerCase().includes(q)) ||
            (log.local_tenant_id && log.local_tenant_id.toLowerCase().includes(q))
        );
    });

    return {
        hostelsList,
        selectedHostel,
        setSelectedHostel,
        qrLogs: filteredLogs,
        totalScanCount: qrLogs.length,
        loading,
        searchQuery,
        setSearchQuery,
        fetchQRLogs
    };
}
