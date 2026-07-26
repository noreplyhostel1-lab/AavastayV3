export const OVERDUE_VIEW_MODES = {
    CARD: 'card',
    LIST: 'list'
};

/**
 * Builds encoded WhatsApp reminder URL for tenant
 */
export function buildWhatsAppReminderUrl(name, hostel, roomNumber, totalDue, mobile) {
    const text = `Dear ${name},\n\nThis is a friendly reminder from the Warden of ${hostel} regarding your pending dues of ₹${totalDue.toLocaleString()} for Room ${roomNumber}.\n\nPlease clear your outstanding dues as soon as possible using the link below:\n👉 https://aavastay.com/student/payment \n\nThank you!`;
    return `https://wa.me/91${mobile}?text=${encodeURIComponent(text)}`;
}
