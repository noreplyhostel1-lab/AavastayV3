export const getPenaltyStatusStyle = (status) => {
    switch (status) {
        case 'proposed':
            return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400';
        case 'approved':
            return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400';
        case 'paid':
            return 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400';
        default:
            return 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
    }
};
