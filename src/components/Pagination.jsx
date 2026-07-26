import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Reusable Pagination Component
 * @param {number} currentPage - Current active page (1-indexed)
 * @param {number} totalPages - Total number of pages
 * @param {function} onPageChange - Callback when page changes
 * @param {number} itemsPerPage - Items shown per page
 * @param {number} totalItems - Total number of items
 */
export default function Pagination({
    currentPage,
    totalPages,
    onPageChange,
    itemsPerPage = 20,
    totalItems = 0
}) {
    if (totalItems === 0) return null;

    const getPageNumbers = () => {
        const pages = [];
        const maxVisible = 5;

        if (totalPages <= maxVisible) {
            // Show all pages if total is small
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            // Show smart pagination
            if (currentPage <= 3) {
                // Near start
                pages.push(1, 2, 3, 4, '...', totalPages);
            } else if (currentPage >= totalPages - 2) {
                // Near end
                pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
            } else {
                // Middle
                pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
            }
        }

        return pages;
    };

    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 bg-transparent rounded-b-xl">
            {/* Items info */}
            <div className="text-sm font-semibold text-slate-500 dark:text-zinc-400">
                Showing <span className="font-bold text-slate-900 dark:text-zinc-100">{startItem}</span> to{' '}
                <span className="font-bold text-slate-900 dark:text-zinc-100">{endItem}</span> of{' '}
                <span className="font-bold text-slate-900 dark:text-zinc-100">{totalItems}</span> results
            </div>

            {/* Pagination buttons */}
            <div className="flex items-center gap-2">
                {/* Previous button */}
                <button
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="px-3 py-2 rounded-xl text-sm font-bold text-slate-700 dark:text-zinc-300 bg-white dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] hover:bg-slate-50 dark:hover:bg-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center cursor-pointer"
                    aria-label="Previous page"
                >
                    <ChevronLeft size={16} strokeWidth={3} />
                </button>

                {/* Page numbers */}
                <div className="hidden sm:flex items-center gap-1">
                    {getPageNumbers().map((page, index) => (
                        page === '...' ? (
                            <span key={`ellipsis-${index}`} className="px-3 py-2 text-slate-400 dark:text-zinc-500 font-black">
                                ...
                            </span>
                        ) : (
                            <button
                                key={page}
                                onClick={() => onPageChange(page)}
                                className={`px-4 py-2 rounded-xl text-sm font-black transition-all border-2 cursor-pointer ${currentPage === page
                                    ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/30'
                                    : 'text-slate-700 dark:text-zinc-300 bg-white dark:bg-[#18181b] border-slate-200 dark:border-[#27272a] hover:bg-slate-50 dark:hover:bg-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                                    }`}
                            >
                                {page}
                            </button>
                        )
                    ))}
                </div>

                {/* Mobile: Just show current page */}
                <div className="sm:hidden px-3 py-2 text-sm font-bold text-slate-700 dark:text-zinc-300">
                    Page <span className="font-extrabold text-slate-900 dark:text-zinc-100">{currentPage}</span> of <span className="font-extrabold text-slate-900 dark:text-zinc-100">{totalPages}</span>
                </div>

                {/* Next button */}
                <button
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="px-3 py-2 rounded-xl text-sm font-bold text-slate-700 dark:text-zinc-300 bg-white dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] hover:bg-slate-50 dark:hover:bg-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center cursor-pointer"
                    aria-label="Next page"
                >
                    <ChevronRight size={16} strokeWidth={3} />
                </button>
            </div>
        </div>
    );
}
