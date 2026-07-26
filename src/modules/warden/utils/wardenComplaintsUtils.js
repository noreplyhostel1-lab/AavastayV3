export const filterComplaints = (complaints = [], activeTab = 'All', searchQuery = '') => {
    const query = searchQuery.trim().toLowerCase();
    return complaints.filter(c => {
        const matchesTab = activeTab === 'All' || c.status === activeTab;
        const matchesSearch = !query || (
            (c.title && c.title.toLowerCase().includes(query)) ||
            (c.tenant_name && c.tenant_name.toLowerCase().includes(query)) ||
            (c.room_number && c.room_number.toLowerCase().includes(query)) ||
            (c.complaint_uid && c.complaint_uid.toLowerCase().includes(query)) ||
            (c.hostel_name && c.hostel_name.toLowerCase().includes(query))
        );
        return matchesTab && matchesSearch;
    });
};

export const calculateComplaintStats = (complaints = []) => {
    return {
        total: complaints.length,
        open: complaints.filter(c => c.status === 'Open').length,
        inProgress: complaints.filter(c => c.status === 'In Progress').length,
        resolved: complaints.filter(c => c.status === 'Resolved').length,
        cancelled: complaints.filter(c => c.status === 'Cancelled').length,
    };
};
