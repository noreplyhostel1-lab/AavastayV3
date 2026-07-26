/**
 * Utility functions for Warden Visitor Passes
 */

export const mapPassesWithExpiration = (passesList = []) => {
    const now = new Date();
    return passesList.map(p => {
        let currentStatus = p.status;
        if (currentStatus === 'Pending' || currentStatus === 'Approved') {
            if (p.visit_date && p.check_out_time) {
                const endDateTime = new Date(`${p.visit_date}T${p.check_out_time}`);
                if (endDateTime < now) {
                    currentStatus = 'Expired';
                }
            }
        }
        return { ...p, status: currentStatus };
    });
};

export const filterVisitorPasses = (passesList = [], searchQuery = '', statusFilter = 'All') => {
    const term = searchQuery.trim().toLowerCase();
    
    return passesList.filter(p => {
        let matchesSearch = true;
        let matchesStatus = true;

        if (term !== '') {
            matchesSearch = (
                (p.pass_uid || '').toLowerCase().includes(term) ||
                (p.visitor_name || '').toLowerCase().includes(term) ||
                (p.tenant_name || '').toLowerCase().includes(term) ||
                (p.room_number || '').toLowerCase().includes(term)
            );
        }

        if (statusFilter !== 'All') {
            matchesStatus = p.status === statusFilter;
        }

        return matchesSearch && matchesStatus;
    });
};

export const formatPassDate = (dateString, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
    if (!dateString) return '-';
    try {
        return new Date(dateString).toLocaleDateString('en-GB', options);
    } catch (e) {
        return dateString;
    }
};

export const formatTimeRange = (startTime, endTime) => {
    const start = startTime ? startTime.substring(0, 5) : '-';
    const end = endTime ? endTime.substring(0, 5) : '-';
    return `${start} - ${end}`;
};
