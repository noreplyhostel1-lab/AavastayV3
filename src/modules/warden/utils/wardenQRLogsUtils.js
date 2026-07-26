import jsPDF from 'jspdf';
import 'jspdf-autotable';

/**
 * Pair raw QR checkin logs into student trip objects (out_time -> in_time)
 */
export const pairQRLogs = (logs = []) => {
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
                trips.push({ ...trip });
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
                trips.push({ ...trip });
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
};

export const filterQRLogs = (pairedLogs = [], searchTerm = '') => {
    if (!searchTerm.trim()) return pairedLogs;
    const lower = searchTerm.trim().toLowerCase();
    return pairedLogs.filter(l =>
        l.student_name?.toLowerCase().includes(lower) ||
        l.room_number?.toLowerCase().includes(lower)
    );
};

export const exportToCSV = (data, filename, hostelName, hostelAddress) => {
    if (!data || data.length === 0) return alert('No data to export');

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

export const exportToPDF = (dataToExport, title, activeTab, selectedDate, hostelName, hostelAddress) => {
    if (!dataToExport || dataToExport.length === 0) return alert('No data to export');

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    const maxTextWidth = pageWidth - margin * 2;
    let currentY = 15;

    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(249, 115, 22);
    doc.text(hostelName, margin, currentY);
    currentY += 8;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    const splitAddress = doc.splitTextToSize(hostelAddress, maxTextWidth);
    doc.text(splitAddress, margin, currentY);
    currentY += (splitAddress.length * 5) + 3;

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, currentY, pageWidth - margin, currentY);
    currentY += 10;

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(title, margin, currentY);
    currentY += 7;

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
