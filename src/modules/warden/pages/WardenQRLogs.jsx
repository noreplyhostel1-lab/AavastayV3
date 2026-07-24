import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Search, Filter, Download, UserCheck, AlertCircle, ScanFace, X, FileText, CheckCircle2 } from 'lucide-react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export default function WardenQRLogs() {
    const { user, wardenData } = useWardenAuth();
    
    // In Warden Auth, active hostels are usually in wardenData?.hostels
    const hostels = wardenData?.hostels || [];
    const [selectedHostel, setSelectedHostel] = useState('');
    const [logs, setLogs] = useState([]);
    const [missingStudents, setMissingStudents] = useState([]);
    const [historicalMissing, setHistoricalMissing] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDate, setSelectedDate] = useState(''); // Empty string means 'today'/all recent by default
    const [activeTab, setActiveTab] = useState('live_logs'); // 'live_logs', 'current_missing', 'historical_missing'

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
            setSelectedHostel(hostels[0].hostel_id || hostels[0].id); // Support both structures
        }
    }, [hostels, selectedHostel]);

    // Fetch Data
    const fetchData = async (silent = false) => {
        if (!selectedHostel) return;
        if (!silent) setLoading(true);
        try {
            // 1. Fetch Logs (pass selectedDate if set)
            const dateParam = selectedDate ? selectedDate : null;
            const { data: logsData, error: logsError } = await supabase.rpc('rpc_warden_get_qr_logs', { p_hostel_id: selectedHostel, p_limit: 1000, p_date: dateParam });
            if (logsError) throw logsError;
            setLogs(logsData || []);

            // 2. Fetch Current Missing
            const { data: missingData, error: missingError } = await supabase.rpc('rpc_warden_get_current_missing', { p_hostel_id: selectedHostel });
            if (missingError) throw missingError;
            setMissingStudents(missingData || []);

            // 3. Fetch Historical Missing
            const { data: histData, error: histError } = await supabase.rpc('rpc_warden_get_historical_missing', { p_hostel_id: selectedHostel, p_limit: 500 });
            if (histError) throw histError;
            setHistoricalMissing(histData || []);
        } catch (err) {
            console.error('Error fetching QR reports:', err);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => {
        fetchData(logs.length > 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedHostel, selectedDate, wardenData]);

    // Realtime Subscription
    useEffect(() => {
        if (!selectedHostel) return;
        
        // ALWAYS use unique channel ID to avoid mobile conflicts
        const channelId = `warden_qr_logs_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'student_checkin_logs', filter: `hostel_id=eq.${selectedHostel}` },
                (payload) => {
                    // Prepend new log instantly for immediate feedback
                    setLogs((current) => [payload.new, ...current].slice(0, 500));
                    // Re-fetch everything silently
                    fetchData(true);
                }
            )
            .subscribe();

        // Mobile visibility fix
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedHostel, wardenData]);


    // Actions
    const handleManualCheckIn = async (tenantId) => {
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
    };

    const getHostelDetails = async () => {
        const h = hostels?.find(h => h.hostel_id === selectedHostel);
        const hostelName = h?.hostel_name || h?.name || 'Aavastay Hostel';
        let hostelAddress = 'Address not provided';
        try {
            const { data } = await supabase.from('hostels').select('address').eq('id', selectedHostel).single();
            if (data?.address) hostelAddress = data.address;
        } catch(e) {
            console.error('Error fetching hostel address', e);
        }
        return { hostelName, hostelAddress };
    };

    const downloadCSV = async () => {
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

        if (!data || data.length === 0) return alert('No data to export');

        const { hostelName, hostelAddress } = await getHostelDetails();

        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(obj => Object.values(obj).map(val => `"${val}"`).join(',')).join('\n');
        const csvContent = "data:text/csv;charset=utf-8," + 
            `"${hostelName}"\n"${hostelAddress}"\n\n` + 
            headers + "\n" + rows;
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const downloadPDF = async () => {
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

        if (dataToExport.length === 0) return alert('No data to export');

        const { hostelName, hostelAddress } = await getHostelDetails();

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 14;
        const maxTextWidth = pageWidth - margin * 2;
        let currentY = 15;
        
        // Hostel Name (Brand Color)
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(249, 115, 22);
        doc.text(hostelName, margin, currentY);
        currentY += 8;
        
        // Hostel Address (Wrapped to prevent overflow)
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        const splitAddress = doc.splitTextToSize(hostelAddress, maxTextWidth);
        doc.text(splitAddress, margin, currentY);
        currentY += (splitAddress.length * 5) + 3;

        // Divider Line
        doc.setDrawColor(226, 232, 240);
        doc.line(margin, currentY, pageWidth - margin, currentY);
        currentY += 10;

        // Document Title
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(title, margin, currentY);
        currentY += 7;

        // Metadata Subtitle
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        const metadata = [
            `Generated On: ${new Date().toLocaleString()}`,
            `Total Records: ${dataToExport.length}`,
            activeTab === 'live_logs' && selectedDate ? `Date: ${selectedDate}` : ''
        ].filter(Boolean).join('   |   ');
        
        doc.text(metadata, margin, currentY);
        currentY += 10;
        
        let head = [];
        if (activeTab === 'live_logs') head = [['Name', 'Room', 'Out Time', 'In Time', 'Status']];
        if (activeTab === 'current_missing') head = [['Name', 'Room', 'Mobile', 'Last Seen']];
        if (activeTab === 'historical_missing') head = [['Name', 'Room', 'Auto-Logged Time', 'Details']];

        doc.autoTable({
            startY: currentY,
            head: head,
            body: dataToExport,
            theme: 'grid',
            headStyles: { fillColor: [249, 115, 22], textColor: 255, fontStyle: 'bold' },
            styles: { fontSize: 9, cellPadding: 4, textColor: [51, 65, 85] },
            alternateRowStyles: { fillColor: [248, 250, 252] }
        });
        
        doc.save(title.replace(/\s+/g, '_').toLowerCase() + '.pdf');
    };

    // Derived Data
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

    // Pagination logic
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


    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            {/* Header Control Strip */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm mb-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-xl lg:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                                <ScanFace className="text-orange-600" /> QR Logs & Reports
                            </h1>
                            <p className="text-sm font-medium text-slate-500 hidden sm:block">Monitor student check-ins and late entries</p>
                        </div>

                        <div className="flex items-center gap-3">
                            {activeTab === 'live_logs' && (
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none cursor-pointer"
                                />
                            )}
                            <select
                                value={selectedHostel}
                                onChange={(e) => setSelectedHostel(e.target.value)}
                                className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none cursor-pointer"
                            >
                                {hostels?.map(h => (
                                    <option key={h.hostel_id || h.id} value={h.hostel_id || h.id}>{h.hostel_name || h.name}</option>
                                ))}
                            </select>
                        </div>
                        </div>
                    </div>

                    <div className="w-full space-y-6">
                        
                        {/* Tabs and Controls */}
                        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                            <div className="flex bg-slate-200/50 p-1 rounded-xl w-full sm:w-auto overflow-x-auto">
                                <button 
                                    type="button"
                                    onClick={() => setActiveTab('live_logs')}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'live_logs' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Live Logs
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => setActiveTab('current_missing')}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'current_missing' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Missing Now ({missingStudents.length})
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => setActiveTab('historical_missing')}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'historical_missing' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Historical Missing
                                </button>
                            </div>

                            <div className="flex items-center gap-3 w-full sm:w-auto">
                                {activeTab === 'live_logs' && (
                                    <div className="relative flex-1 sm:w-64">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <input 
                                            type="text" 
                                            placeholder="Search name or room..." 
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none"
                                        />
                                    </div>
                                )}
                                <button type="button" onClick={downloadCSV} className="p-2 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 hover:text-orange-600 transition-colors" title="Export CSV">
                                    <Download size={18} />
                                </button>
                                <button type="button" onClick={downloadPDF} className="p-2 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 hover:text-orange-600 transition-colors" title="Export PDF">
                                    <FileText size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Content Area */}
                        {loading ? (
                            <div className="flex items-center justify-center py-20">
                                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                        ) : (
                            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        
                                        {activeTab === 'live_logs' && (
                                            <>
                                                <thead className="bg-slate-50 border-b border-slate-200">
                                                    <tr>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Student</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Room</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Out Time</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">In Time</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {paginatedLogs.length === 0 ? (
                                                        <tr><td colSpan="5" className="py-8 text-center text-slate-400 font-medium">No logs found</td></tr>
                                                    ) : paginatedLogs.map(log => (
                                                        <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="py-4 px-6 font-bold text-slate-700">{log.student_name}</td>
                                                            <td className="py-4 px-6 font-semibold text-slate-500">{log.room_number}</td>
                                                            <td className="py-4 px-6 text-sm font-semibold text-slate-500">
                                                                {log.out_time ? new Date(log.out_time).toLocaleString() : '-'}
                                                            </td>
                                                            <td className="py-4 px-6 text-sm font-semibold text-slate-500">
                                                                {log.in_time ? new Date(log.in_time).toLocaleString() : '-'}
                                                            </td>
                                                            <td className="py-4 px-6">
                                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${log.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                                                    {log.status === 'Completed' ? 'IN' : 'OUT'}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </>
                                        )}

                                        {activeTab === 'current_missing' && (
                                            <>
                                                <thead className="bg-slate-50 border-b border-slate-200">
                                                    <tr>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Student</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Room</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Mobile</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Last Seen (Out)</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {missingStudents.length === 0 ? (
                                                        <tr>
                                                            <td colSpan="5" className="py-16 text-center">
                                                                <div className="flex flex-col items-center gap-3">
                                                                    <div className="w-16 h-16 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center">
                                                                        <CheckCircle2 size={32} />
                                                                    </div>
                                                                    <p className="text-slate-500 font-bold text-lg">All students are checked in!</p>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ) : paginatedMissing.map(student => (
                                                        <tr key={student.tenant_id} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="py-4 px-6 font-bold text-slate-700">{student.full_name}</td>
                                                            <td className="py-4 px-6 font-semibold text-slate-500">{student.room_number}</td>
                                                            <td className="py-4 px-6 font-semibold text-slate-500">{student.mobile || 'N/A'}</td>
                                                            <td className="py-4 px-6 text-sm font-semibold text-rose-600">
                                                                {new Date(student.last_scan_time).toLocaleString()}
                                                            </td>
                                                            <td className="py-4 px-6 text-right">
                                                                <button 
                                                                    onClick={() => handleManualCheckIn(student.tenant_id)}
                                                                    className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-slate-800 transition-colors"
                                                                >
                                                                    Mark In
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </>
                                        )}

                                        {activeTab === 'historical_missing' && (
                                            <>
                                                <thead className="bg-slate-50 border-b border-slate-200">
                                                    <tr>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Student</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Room</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Auto-Logged Time</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Details</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {paginatedHistorical.length === 0 ? (
                                                        <tr><td colSpan="4" className="py-8 text-center text-slate-400 font-medium">No historical missing records found</td></tr>
                                                    ) : paginatedHistorical.map((log, idx) => (
                                                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="py-4 px-6 font-bold text-slate-700">{log.student_name}</td>
                                                            <td className="py-4 px-6 font-semibold text-slate-500">{log.room_number}</td>
                                                            <td className="py-4 px-6 text-sm font-semibold text-rose-600">
                                                                {new Date(log.scan_time).toLocaleString()}
                                                            </td>
                                                            <td className="py-4 px-6 text-sm font-medium text-slate-500">
                                                                {log.device_info}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </>
                                        )}
                                        
                                    </table>
                                </div>
                                
                                {/* Pagination Controls */}
                                <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                                    <span className="text-sm text-slate-500 font-medium">
                                        Showing <span className="font-bold text-slate-700">{((currentPage - 1) * itemsPerPage) + 1}</span> to <span className="font-bold text-slate-700">{Math.min(currentPage * itemsPerPage, activeTab === 'live_logs' ? filteredLogs.length : activeTab === 'current_missing' ? missingStudents.length : historicalMissing.length)}</span> of <span className="font-bold text-slate-700">{activeTab === 'live_logs' ? filteredLogs.length : activeTab === 'current_missing' ? missingStudents.length : historicalMissing.length}</span> entries
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <button 
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                            disabled={currentPage === 1}
                                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-sm font-bold hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            Previous
                                        </button>
                                        <span className="px-4 py-1.5 text-sm font-bold text-slate-700">
                                            Page {currentPage} of {totalPages}
                                        </span>
                                        <button 
                                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                            disabled={currentPage === totalPages}
                                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-sm font-bold hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
            </div>
        </div>
    );
}
