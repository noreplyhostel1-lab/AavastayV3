/**
 * Utility functions for Warden Leave Requests
 */

export const filterLeaveRequests = (leavesList = [], searchQuery = '') => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return leavesList;

    return leavesList.filter(l => {
        return (
            (l.tenant_name && l.tenant_name.toLowerCase().includes(term)) ||
            (l.hostel_name && l.hostel_name.toLowerCase().includes(term)) ||
            (l.room_number && String(l.room_number).toLowerCase().includes(term))
        );
    });
};

export const formatLeaveDate = (dateString, options = { day: '2-digit', month: 'short' }) => {
    if (!dateString) return '-';
    try {
        return new Date(dateString).toLocaleDateString('en-GB', options);
    } catch (e) {
        return dateString;
    }
};
