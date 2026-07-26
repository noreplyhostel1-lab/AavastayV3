/**
 * Filters enquiries list by search term (name / mobile) and status filter
 */
export function filterEnquiriesList(enquiries = [], searchTerm = '', statusFilter = 'All') {
    const query = searchTerm.trim().toLowerCase();
    return enquiries.filter(enq => {
        const matchesSearch = !query || 
            (enq.name && enq.name.toLowerCase().includes(query)) || 
            (enq.mobile && enq.mobile.includes(query));
        const matchesStatus = statusFilter === 'All' || enq.status === statusFilter;
        return matchesSearch && matchesStatus;
    });
}

/**
 * Calculates pagination slice and total page count
 */
export function getPaginatedEnquiries(filteredList = [], currentPage = 1, itemsPerPage = 9) {
    const totalPages = Math.ceil(filteredList.length / itemsPerPage) || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedItems = filteredList.slice(startIndex, startIndex + itemsPerPage);

    return {
        paginatedItems,
        totalPages
    };
}

/**
 * Derives badge styling based on enquiry status
 */
export function getEnquiryStatusBadgeStyle(status) {
    switch (status) {
        case 'Pending':
            return 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/50';
        case 'Follow-up':
            return 'bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/50';
        case 'Converted':
            return 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50';
        default:
            return 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-700';
    }
}
