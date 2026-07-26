export function filterPenalties(penalties = [], searchQuery = '', statusFilter = 'all') {
    if (!Array.isArray(penalties)) return [];
    
    const query = searchQuery.trim().toLowerCase();
    
    return penalties.filter(item => {
        const matchesSearch = !query || 
            (item.local_tenant_id || '').toLowerCase().includes(query) ||
            (item.room_number || '').toString().toLowerCase().includes(query) ||
            (item.reason || '').toLowerCase().includes(query) ||
            (item.hostel_name || '').toLowerCase().includes(query);
        
        const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
        return matchesSearch && matchesStatus;
    });
}

export function calculatePenaltyStats(penalties = []) {
    if (!Array.isArray(penalties)) {
        return { totalPenaltiesCount: 0, totalAmount: 0, pendingCount: 0 };
    }
    
    const totalPenaltiesCount = penalties.length;
    const totalAmount = penalties.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const pendingCount = penalties.filter(p => p.status === 'proposed').length;

    return {
        totalPenaltiesCount,
        totalAmount,
        pendingCount
    };
}
