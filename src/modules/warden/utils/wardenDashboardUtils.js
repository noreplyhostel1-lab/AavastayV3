import { DAY_NAMES } from '../constants/wardenDashboardConstants';

/**
 * Derives the Attendance Pie Chart Data array for Warden Dashboard
 */
export function deriveAttendancePieData(totalStudents, activeLeaves, overdueStudentCount) {
    const accounted = Math.max(0, totalStudents - activeLeaves - overdueStudentCount);
    return [
        { name: 'Accounted', value: accounted, color: '#f97316' },
        { name: 'On Leave', value: activeLeaves, color: '#e2e8f0' },
        { name: 'Overdue/Attention', value: overdueStudentCount, color: '#f43f5e' }
    ].filter(d => d.value > 0);
}

/**
 * Derives Weekly Complaints Trend Data for the past 7 days
 */
export function deriveComplaintsTrendData(complaintsArr, now = new Date()) {
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        last7.push({ dateStr: d.toISOString().split('T')[0], day: DAY_NAMES[d.getDay()] });
    }
    return last7.map(({ dateStr, day }) => {
        const newCount = complaintsArr.filter(c => c.created_at && c.created_at.startsWith(dateStr)).length;
        return { day, new: newCount, resolved: 0 };
    });
}

/**
 * Formats WhatsApp URL for Enquiry Followup Leads
 */
export function generateEnquiryWhatsAppUrl(lead, wardenName) {
    const warden = wardenName || 'Warden';
    const hostelName = lead?.hostel_name && lead.hostel_name !== 'General Inquiry' ? lead.hostel_name : 'our hostel';
    const studentName = lead?.name && lead.name !== 'Unknown Lead' ? lead.name : 'there';
    const cleanMobile = lead?.mobile ? lead.mobile.replace(/\D/g, '') : '';
    const formattedMobile = cleanMobile.length === 10 ? `91${cleanMobile}` : cleanMobile;

    const messageText = `Hi ${studentName}, I am ${warden}, Warden at ${hostelName}. Following up regarding your enquiry for our hostel! Please let me know if you have any questions or when you would like to visit.`;
    return `https://wa.me/${formattedMobile}?text=${encodeURIComponent(messageText)}`;
}

/**
 * Parses scanned QR Token safely from string or JSON payload
 */
export function parseScannedQRToken(scannedData) {
    if (!scannedData) return '';
    try {
        const parsed = JSON.parse(scannedData);
        if (parsed.verify_token || parsed.token || parsed.id) {
            return parsed.verify_token || parsed.token || parsed.id;
        } else if (typeof parsed === 'string') {
            return parsed;
        }
    } catch (e) {
        return scannedData;
    }
    return scannedData;
}
