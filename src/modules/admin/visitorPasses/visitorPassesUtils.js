/**
 * Pure helpers for the Admin Visitor Pass module.
 * Kept side-effect free so they are trivially testable and reusable.
 */

/**
 * Convert passes to an 'Expired' status once their planned checkout time
 * has passed (applies to Pending/Approved passes only).
 * @param {Array} passesList
 * @returns {Array} mapped list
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

/**
 * Filter passes by search term (pass uid, visitor name, tenant, room) and status.
 * @param {Array} passesList
 * @param {string} searchQuery
 * @param {string} statusFilter - 'All' or a specific status
 * @returns {Array}
 */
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

/**
 * Slice a filtered list into a single page.
 * @param {Array} list
 * @param {number} page - 1-indexed page number
 * @param {number} pageSize
 * @returns {Array}
 */
export const paginate = (list = [], page = 1, pageSize = 10) => {
    const safePage = Math.max(1, page);
    const startIndex = (safePage - 1) * pageSize;
    return list.slice(startIndex, startIndex + pageSize);
};
