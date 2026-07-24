import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { supabase } from '@/services/supabase';

// Helper to fetch hostel name and address
export const getHostelDetails = async (selectedHostel, hostels) => {
    const hostelName = hostels?.find(h => h.id === selectedHostel)?.name || 'Aavastay Hostel';
    let hostelAddress = 'Address not provided';
    try {
        const { data } = await supabase.from('hostels').select('address').eq('id', selectedHostel).single();
        if (data?.address) hostelAddress = data.address;
    } catch(e) {
        console.error('Error fetching hostel address', e);
    }
    return { hostelName, hostelAddress };
};

// CSV Export Utility
export const exportQRLogsCSV = async ({ activeTab, filteredLogs, missingStudents, historicalMissing, selectedHostel, hostels }) => {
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

    const { hostelName, hostelAddress } = await getHostelDetails(selectedHostel, hostels);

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

// PDF Export Utility
export const exportQRLogsPDF = async ({ activeTab, filteredLogs, missingStudents, historicalMissing, selectedHostel, hostels, selectedDate }) => {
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

    const { hostelName, hostelAddress } = await getHostelDetails(selectedHostel, hostels);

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
