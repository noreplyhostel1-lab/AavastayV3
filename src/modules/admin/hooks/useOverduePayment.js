import { useState, useEffect, useMemo, useCallback } from 'react';
import { getOverdueStudents, sendWardenOverdueReports } from '@/services/financeService';

export function useOverduePayment(user, hostels) {
    // UI Local States
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedHostel, setSelectedHostel] = useState('all');
    const [viewMode, setViewMode] = useState('card');

    // Data States
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    // Warden Report Section States
    const [reportSelectedHostels, setReportSelectedHostels] = useState([]);
    const [isSendingReport, setIsSendingReport] = useState(false);
    const [reportSuccess, setReportSuccess] = useState(false);

    // Toast State
    const [toastMessage, setToastMessage] = useState(null);

    const showToast = useCallback((message, type = 'success') => {
        setToastMessage({ type, message });
        setTimeout(() => setToastMessage(null), 3000);
    }, []);

    // Fetch Overdue Students from Custom Backend RPC
    useEffect(() => {
        if (!user?.id) return;

        const fetchOverdueStudents = async () => {
            try {
                setLoading(true);
                const data = await getOverdueStudents(user.id);
                setStudents(data || []);
            } catch (error) {
                console.error("Error fetching overdue students:", error);
                showToast('Failed to load overdue records', 'error');
            } finally {
                setLoading(false);
            }
        };

        fetchOverdueStudents();
    }, [user?.id, showToast]);

    const filteredStudents = useMemo(() => {
        return students.filter(s => {
            if (selectedHostel !== 'all' && s.hostel !== selectedHostel) return false;
            if (searchQuery && !s.name.toLowerCase().includes(searchQuery.toLowerCase()) && !s.id.toLowerCase().includes(searchQuery.toLowerCase())) return false;
            return true;
        });
    }, [students, selectedHostel, searchQuery]);

    const totalDeficit = useMemo(() => {
        return filteredStudents.reduce((acc, curr) => acc + curr.totalDue, 0);
    }, [filteredStudents]);

    // Warden Report Helpers
    const handleHostelReportToggle = (hostelName) => {
        setReportSelectedHostels(prev =>
            prev.includes(hostelName) ? prev.filter(h => h !== hostelName) : [...prev, hostelName]
        );
    };

    const handleSelectAllHostels = () => {
        if (reportSelectedHostels.length === hostels?.length) {
            setReportSelectedHostels([]); // Deselect all
        } else {
            setReportSelectedHostels(hostels?.map(h => h.name) || []); // Select all
        }
    };

    const reportStudents = useMemo(() => students.filter(s => reportSelectedHostels.includes(s.hostel)), [students, reportSelectedHostels]);
    const reportTotalAmount = useMemo(() => reportStudents.reduce((acc, curr) => acc + curr.totalDue, 0), [reportStudents]);

    const handleSendReport = async () => {
        if (reportSelectedHostels.length === 0) return;
        setIsSendingReport(true);
        try {
            const payloadData = reportSelectedHostels.map(hName => {
                const hStudents = students.filter(s => s.hostel === hName);
                const hostelObj = hostels.find(h => h.name === hName);
                return {
                    hostel_id: hostelObj?.id,
                    hostel_name: hName,
                    total_students: hStudents.length,
                    total_amount: hStudents.reduce((a, c) => a + c.totalDue, 0),
                    report_data: hStudents
                };
            }).filter(h => h.total_students > 0); 

            if (payloadData.length === 0) {
                showToast("No overdue students in the selected properties.", 'info');
                return;
            }

            await sendWardenOverdueReports(payloadData);

            setReportSuccess(true);
            showToast("Warden(s) successfully delegated with real-time reports!", 'success');
            setTimeout(() => setReportSuccess(false), 3000);
            setReportSelectedHostels([]);
        } catch (e) {
            console.error("Error sending report:", e);
            showToast("Failed to dispatch reports. Please try again.", 'error');
        } finally {
            setIsSendingReport(false);
        }
    };

    return {
        searchQuery, setSearchQuery,
        selectedHostel, setSelectedHostel,
        viewMode, setViewMode,
        loading,
        filteredStudents,
        totalDeficit,
        reportSelectedHostels,
        isSendingReport,
        reportSuccess,
        reportStudents,
        reportTotalAmount,
        toastMessage, setToastMessage,
        handleHostelReportToggle,
        handleSelectAllHostels,
        handleSendReport
    };
}
