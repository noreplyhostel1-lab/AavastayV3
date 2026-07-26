import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { pairQRLogs, filterQRLogs, exportToCSV, exportToPDF } from '../utils/wardenQRLogsUtils';
import { QR_LOGS_PER_PAGE } from '../constants/wardenQRLogsConstants';

export function useWardenQRLogs() {
    const { wardenData } = useWardenAuth();
    const hostels = wardenData?.hostels || [];

    const [selectedHostel, setSelectedHostel] = useState('');
    const [logs, setLogs] = useState([]);
    const [missingStudents, setMissingStudents] = useState([]);
    const [historicalMissing, setHistoricalMissing] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDate, setSelectedDate] = useState('');
    const [activeTab, setActiveTab] = useState('live_logs');
    const [currentPage, setCurrentPage] = useState(1);

    // Reset pagination when active tab, search, hostel, or date changes
    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchTerm, selectedHostel, selectedDate]);

    // Set default hostel
    useEffect(() => {
        if (hostels && hostels.length > 0 && !selectedHostel) {
            setSelectedHostel(hostels[0].hostel_id || hostels[0].id);
        }
    }, [hostels, selectedHostel]);

    // Fetch Data
    const fetchData = useCallback(async (silent = false) => {
        if (!selectedHostel) return;
        if (!silent) setLoading(true);
        try {
            const dateParam = selectedDate ? selectedDate : null;
            const { data: logsData, error: logsError } = await supabase.rpc('rpc_warden_get_qr_logs', { p_hostel_id: selectedHostel, p_limit: 1000, p_date: dateParam });
            if (logsError) throw logsError;
            setLogs(logsData || []);

            const { data: missingData, error: missingError } = await supabase.rpc('rpc_warden_get_current_missing', { p_hostel_id: selectedHostel });
            if (missingError) throw missingError;
            setMissingStudents(missingData || []);

            const { data: histData, error: histError } = await supabase.rpc('rpc_warden_get_historical_missing', { p_hostel_id: selectedHostel, p_limit: 500 });
            if (histError) throw histError;
            setHistoricalMissing(histData || []);
        } catch (err) {
            console.error('Error fetching QR reports:', err);
        } finally {
            if (!silent) setLoading(false);
        }
    }, [selectedHostel, selectedDate]);

    useEffect(() => {
        fetchData(logs.length > 0);
    }, [fetchData, wardenData]);

    // Realtime Subscription
    useEffect(() => {
        if (!selectedHostel) return;

        const channelId = `warden_qr_logs_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'student_checkin_logs', filter: `hostel_id=eq.${selectedHostel}` },
                (payload) => {
                    setLogs((current) => [payload.new, ...current].slice(0, 500));
                    fetchData(true);
                }
            )
            .subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchData(true);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        const handleFocus = () => fetchData(true);
        window.addEventListener('focus', handleFocus);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleFocus);
        };
    }, [selectedHostel, wardenData, fetchData]);

    // Actions
    const handleManualCheckIn = useCallback(async (tenantId) => {
        if (!window.confirm("Are you sure you want to manually check-in this student?")) return;

        try {
            const { data, error } = await supabase.rpc('rpc_warden_manual_checkin', {
                p_hostel_id: selectedHostel,
                p_tenant_id: tenantId,
                p_reason: 'Warden Override'
            });
            if (error) throw error;
            if (data && data.success) {
                alert("Student checked in successfully.");
                fetchData(true);
            } else {
                alert("Failed: " + (data?.error || "Unknown error"));
            }
        } catch (err) {
            console.error('Error manually checking in:', err);
            alert("Error processing manual check-in.");
        }
    }, [selectedHostel, fetchData]);

    const getHostelDetails = useCallback(async () => {
        const h = hostels?.find(h => (h.hostel_id || h.id) === selectedHostel);
        const hostelName = h?.hostel_name || h?.name || 'Aavastay Hostel';
        let hostelAddress = 'Address not provided';
        try {
            const { data } = await supabase.from('hostels').select('address').eq('id', selectedHostel).single();
            if (data?.address) hostelAddress = data.address;
        } catch (e) {
            console.error('Error fetching hostel address', e);
        }
        return { hostelName, hostelAddress };
    }, [hostels, selectedHostel]);

    // Memoized computations for maximum speed
    const pairedLogs = useMemo(() => {
        return pairQRLogs(logs);
    }, [logs]);

    const filteredLogs = useMemo(() => {
        return filterQRLogs(pairedLogs, searchTerm);
    }, [pairedLogs, searchTerm]);

    const paginatedLogs = useMemo(() => {
        const startIndex = (currentPage - 1) * QR_LOGS_PER_PAGE;
        return filteredLogs.slice(startIndex, startIndex + QR_LOGS_PER_PAGE);
    }, [filteredLogs, currentPage]);

    const paginatedMissing = useMemo(() => {
        const startIndex = (currentPage - 1) * QR_LOGS_PER_PAGE;
        return missingStudents.slice(startIndex, startIndex + QR_LOGS_PER_PAGE);
    }, [missingStudents, currentPage]);

    const paginatedHistorical = useMemo(() => {
        const startIndex = (currentPage - 1) * QR_LOGS_PER_PAGE;
        return historicalMissing.slice(startIndex, startIndex + QR_LOGS_PER_PAGE);
    }, [historicalMissing, currentPage]);

    const totalCount = useMemo(() => {
        if (activeTab === 'live_logs') return filteredLogs.length;
        if (activeTab === 'current_missing') return missingStudents.length;
        return historicalMissing.length;
    }, [activeTab, filteredLogs.length, missingStudents.length, historicalMissing.length]);

    const totalPages = useMemo(() => {
        return Math.ceil(totalCount / QR_LOGS_PER_PAGE) || 1;
    }, [totalCount]);

    const handleExportCSV = useCallback(async () => {
        let data = [];
        let filename = '';
        if (activeTab === 'live_logs') {
            data = filteredLogs;
            filename = 'qr_logs.csv';
        } else if (activeTab === 'current_missing') {
            data = missingStudents;
            filename = 'missing_students.csv';
        } else {
            data = historicalMissing;
            filename = 'historical_missing.csv';
        }
        const { hostelName, hostelAddress } = await getHostelDetails();
        exportToCSV(data, filename, hostelName, hostelAddress);
    }, [activeTab, filteredLogs, missingStudents, historicalMissing, getHostelDetails]);

    const handleExportPDF = useCallback(async () => {
        let dataToExport = [];
        let title = '';
        if (activeTab === 'live_logs') {
            dataToExport = filteredLogs.map(l => [
                l.student_name,
                l.room_number,
                l.out_time ? new Date(l.out_time).toLocaleString() : '-',
                l.in_time ? new Date(l.in_time).toLocaleString() : '-',
                l.status
            ]);
            title = 'QR Check-in Logs';
        } else if (activeTab === 'current_missing') {
            dataToExport = missingStudents.map(s => [s.full_name, s.room_number, s.mobile || 'N/A', new Date(s.last_scan_time).toLocaleString()]);
            title = 'Missing Students (Live)';
        } else {
            dataToExport = historicalMissing.map(s => [s.student_name, s.room_number, new Date(s.scan_time).toLocaleString(), s.device_info]);
            title = 'Historical Missing Students';
        }

        const { hostelName, hostelAddress } = await getHostelDetails();
        exportToPDF(dataToExport, title, activeTab, selectedDate, hostelName, hostelAddress);
    }, [activeTab, filteredLogs, missingStudents, historicalMissing, selectedDate, getHostelDetails]);

    return {
        hostels,
        selectedHostel,
        setSelectedHostel,
        loading,
        searchTerm,
        setSearchTerm,
        selectedDate,
        setSelectedDate,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        missingStudents,
        historicalMissing,
        paginatedLogs,
        paginatedMissing,
        paginatedHistorical,
        totalCount,
        totalPages,
        handleManualCheckIn,
        handleExportCSV,
        handleExportPDF
    };
}
