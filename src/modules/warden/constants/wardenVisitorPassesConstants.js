export const STATUS_TYPES = {
    PENDING: 'Pending',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    USED: 'Used',
    EXPIRED: 'Expired'
};

export const VIEW_MODES = {
    ACTIVE: 'active',
    HISTORY: 'history'
};

export const VISITOR_PASSES_PER_PAGE = 10;

/**
 * How long cached pass data stays valid before a silent background refresh.
 */
export const CACHE_TTL_MS = 60_000;

/**
 * Silent background refresh interval (fallback polling). Keeps data live
 * even if realtime events are missed; invisible to the user (no spinner).
 */
export const REFRESH_INTERVAL_MS = 30_000;

/**
 * sessionStorage key used to preserve page UI state across tab switches
 * and in-app navigation (no full reload / no lost filters).
 */
export const UI_STORAGE_KEY = 'aavastay:wardenVisitorPasses:ui';

export const DEFAULT_UI_STATE = {
    viewMode: VIEW_MODES.ACTIVE,
    statusFilter: 'All',
    searchQuery: '',
    layoutView: 'card',
    currentPage: 1
};
