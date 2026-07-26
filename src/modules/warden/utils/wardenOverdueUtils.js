/**
 * Safely deduplicates raw records by stay_id
 */
export function dedupeOverdueRecords(data = []) {
    const seen = new Set();
    return data.filter(record => {
        if (!record.stay_id || seen.has(record.stay_id)) return false;
        seen.add(record.stay_id);
        return true;
    });
}

/**
 * Filters overdue records based on selected property and search query
 */
export function filterOverdueRecords(overdueRecords = [], selectedProperty = '', searchQuery = '') {
    const query = searchQuery.trim().toLowerCase();
    return overdueRecords.filter(record => {
        const matchesProperty = selectedProperty === '' || selectedProperty === 'all' || record.hostel === selectedProperty;
        const matchesSearch = !query ||
            (record.name && record.name.toLowerCase().includes(query)) ||
            (record.student_id && record.student_id.toLowerCase().includes(query)) ||
            (record.mobile && record.mobile.includes(query));
        return matchesProperty && matchesSearch;
    });
}

/**
 * Calculates aggregate target deficit across filtered records
 */
export function calculateTotalTargetDeficit(filteredRecords = []) {
    return filteredRecords.reduce((acc, curr) => acc + (Number(curr.totalDue) || 0), 0);
}
