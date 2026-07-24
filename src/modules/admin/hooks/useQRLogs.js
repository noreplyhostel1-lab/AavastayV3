import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/services/supabase';

export function useQRLogs(hostels) {
    const [selectedHostel, setSelectedHostel] = useState('');
    const [logs, setLogs] = useState([]);
    const [missingStudents, setMissingStudents] = useState([]);
    const [historicalMissing, setHistoricalMissing] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDate, setSelectedDate] = useState('');
    const [activeTab, setActiveTab] = useState('live_logs');

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 25;

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchTerm, selectedHostel, selectedDate]);

    // Set default hostel
    useEffect(() => {
        if (hostels && hostels.length > 0 && !selectedHostel) {
            setSelectedHostel(hostels[0].id);
        }
    }, [hostels, selectedHostel]);

    // Fetch Data
    const fetchData = useCallback(async (silent = false) => {
        if (!selectedHostel) return;
        if (!silent) setLoading(true);
        try {
            const dateParam = selectedDate ? selectedDate : null;
            const { data: logsData, error: logsError } = await supabase.rpc('rpc_admin_get_qr_logs', { p_hostel_id: selectedHostel, p_limit: 1000, p_date: dateParam });
            if (logsError) throw logsError;
            setLogs(logsData || []);

            const { data: missingData, error: missingError } = await supabase.rpc('rpc_admin_get_current_missing', { p_hostel_id: selectedHostel });
            if (missingError) throw missingError;
            setMissingStudents(missingData || []);

            const { data: histData, error: histError } = await supabase.rpc('rpc_admin_get_historical_missing', { p_hostel_id: selectedHostel, p_limit: 500 });
            if (histError) throw histError;
            setHistoricalMissing(histData || []);
        } catch (err) {
            console.error('Error fetching QR reports:', err);
        } finally {
            if (!silent) setLoading(false);
        }
    }, [selectedHostel, selectedDate]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Realtime Subscription
    useEffect(() => {
        if (!selectedHostel) return;
        
        let timeoutId;
        const channel = supabase.channel('public:student_checkin_logs')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'student_checkin_logs', filter: `hostel_id=eq.${selectedHostel}` },
                (payload) => {
                    setLogs((current) => [payload.new, ...current].slice(0, 1000));
                    clearTimeout(timeoutId);
                    timeoutId = setTimeout(() => {
                        fetchData(true);
                    }, 2000);
                }
            )
            .subscribe();

        return () => {
            clearTimeout(timeoutId);
            supabase.removeChannel(channel);
        };
    }, [selectedHostel, fetchData]);

    // Manual Check-in
    const handleManualCheckIn = async (tenantId) => {
        if (!window.confirm("Are you sure you want to manually check-in this student?")) return;
        
        try {
            const { data, error } = await supabase.rpc('rpc_admin_manual_checkin', {
                p_hostel_id: selectedHostel,
                p_tenant_id: tenantId,
                p_reason: 'Admin Override'
            });
            if (error) throw error;
            if (data && data.success) {
                alert("Student checked in successfully.");
                fetchData();
            } else {
                alert("Failed: " + (data?.error || "Unknown error"));
            }
        } catch (err) {
            console.error('Error manually checking in:', err);
            alert("Error processing manual check-in.");
        }
    };

    // Derived Data: Paired Logs
    const pairedLogs = useMemo(() => {
        const trips = [];
        const reversedLogs = [...logs].reverse();
        const activeTrips = {}; 
        
        reversedLogs.forEach(log => {
            if (!activeTrips[log.tenant_id]) {
                activeTrips[log.tenant_id] = {
                    id: log.id,
                    tenant_id: log.tenant_id,
                    student_name: log.student_name,
                    room_number: log.room_number,
                    out_time: null,
                    in_time: null,
                    status: 'Completed'
                };
            }
            const trip = activeTrips[log.tenant_id];
            
            if (log.scan_type === 'out') {
                if (trip.out_time) {
                    trips.push({...trip});
                    activeTrips[log.tenant_id] = {
                        id: log.id,
                        tenant_id: log.tenant_id,
                        student_name: log.student_name,
                        room_number: log.room_number,
                        out_time: log.scan_time,
                        in_time: null,
                        status: 'Out'
                    };
                } else {
                    trip.out_time = log.scan_time;
                    trip.status = 'Out';
                }
            } else if (log.scan_type === 'in') {
                if (trip.out_time) {
                    trip.in_time = log.scan_time;
                    trip.status = 'Completed';
                    trips.push({...trip});
                    activeTrips[log.tenant_id] = null; 
                } else {
                    trips.push({
                        id: log.id,
                        tenant_id: log.tenant_id,
                        student_name: log.student_name,
                        room_number: log.room_number,
                        out_time: null,
                        in_time: log.scan_time,
                        status: 'Completed'
                    });
                }
            }
        });
        
        Object.values(activeTrips).forEach(trip => {
            if (trip) trips.push(trip);
        });
        
        return trips.sort((a, b) => {
            const timeA = new Date(a.in_time || a.out_time).getTime();
            const timeB = new Date(b.in_time || b.out_time).getTime();
            return timeB - timeA;
        });
    }, [logs]);

    const filteredLogs = useMemo(() => {
        if (!searchTerm) return pairedLogs;
        const lower = searchTerm.toLowerCase();
        return pairedLogs.filter(l => l.student_name?.toLowerCase().includes(lower) || l.room_number?.toLowerCase().includes(lower));
    }, [pairedLogs, searchTerm]);

    const paginatedLogs = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredLogs.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredLogs, currentPage]);

    const paginatedMissing = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return missingStudents.slice(startIndex, startIndex + itemsPerPage);
    }, [missingStudents, currentPage]);

    const paginatedHistorical = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return historicalMissing.slice(startIndex, startIndex + itemsPerPage);
    }, [historicalMissing, currentPage]);

    const totalPages = Math.ceil(
        (activeTab === 'live_logs' ? filteredLogs.length : 
         activeTab === 'current_missing' ? missingStudents.length : 
         historicalMissing.length) / itemsPerPage
    ) || 1;

    return {
        selectedHostel, setSelectedHostel,
        logs, setLogs,
        missingStudents,
        historicalMissing,
        loading,
        searchTerm, setSearchTerm,
        selectedDate, setSelectedDate,
        activeTab, setActiveTab,
        currentPage, setCurrentPage,
        itemsPerPage,
        pairedLogs,
        filteredLogs,
        paginatedLogs,
        paginatedMissing,
        paginatedHistorical,
        totalPages,
        handleManualCheckIn,
        fetchData
    };
}
