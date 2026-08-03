import { useState, useEffect, useMemo, useCallback } from 'react';
import { getAdminVisitorPasses, validateVisitorPass, subscribeToVisitorPasses, unsubscribeFromVisitorPasses } from './visitorPassService';
import { mapPassesWithExpiration, filterVisitorPasses, paginate } from './visitorPassesUtils';
import { VIEW_MODES, VISITOR_PASSES_PER_PAGE, CACHE_TTL_MS, REFRESH_INTERVAL_MS, UI_STORAGE_KEY, DEFAULT_UI_STATE } from './visitorPassesConstants';
import { qrService } from '@/services/qrService';
import { leaveService } from '@/services/leaveService';
import { useAdminAuth } from '../../../context/AdminAuthContext';

/**
 * Module-scoped data cache (keyed per hostel + view mode).
 * Survives route changes inside the SPA, so returning to the visitor pass
 * page renders instantly with the last known data (stale-while-revalidate)
 * instead of showing a full reload spinner.
 */
const passesCache = new Map();

const getCacheKey = (hostelId, viewMode) => `${hostelId || 'all'}::${viewMode}`;

const loadUiPrefs = () => {
    try {
        const raw = sessionStorage.getItem(UI_STORAGE_KEY);
        if (!raw) return { ...DEFAULT_UI_STATE };
        const parsed = JSON.parse(raw);
        return {
            viewMode: parsed.viewMode === VIEW_MODES.HISTORY ? VIEW_MODES.HISTORY : VIEW_MODES.ACTIVE,
            statusFilter: parsed.statusFilter || DEFAULT_UI_STATE.statusFilter,
            searchQuery: parsed.searchQuery || '',
            layoutView: parsed.layoutView === 'list' ? 'list' : 'card',
            currentPage: Number.isInteger(parsed.currentPage) && parsed.currentPage > 0 ? parsed.currentPage : 1
        };
    } catch {
        return { ...DEFAULT_UI_STATE };
    }
};

const isHostelOwned = (hostelId, contextHostels) =>
    (contextHostels || []).some(h => (h.id || h.hostel_id) === hostelId);

export function useVisitorPasses() {
    const { hostels: contextHostels } = useAdminAuth();

    // UI state restored from sessionStorage (survives tab/app switches)
    const [ui, setUi] = useState(loadUiPrefs);
    const [selectedHostelId, setSelectedHostelId] = useState('');

    const [passes, setPasses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // Modal State
    const [selectedPass, setSelectedPass] = useState(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);
    const [toast, setToast] = useState({ message: '', type: 'success' });

    // Persist UI prefs on every change so returning to the page restores them
    useEffect(() => {
        try {
            sessionStorage.setItem(UI_STORAGE_KEY, JSON.stringify(ui));
        } catch {
            // sessionStorage unavailable — degrade gracefully
        }
    }, [ui]);

    // ── Multitenancy safety (defense in depth) ────────────────────────────
    // Never send a hostel id the admin does not own to the backend.
    const effectiveHostelId = useMemo(() => {
        if (!selectedHostelId) return '';
        return isHostelOwned(selectedHostelId, contextHostels) ? selectedHostelId : '';
    }, [selectedHostelId, contextHostels]);

    const cacheKey = useMemo(() => getCacheKey(effectiveHostelId, ui.viewMode), [effectiveHostelId, ui.viewMode]);

    // ── Data fetching (silent = no spinner, used for background refreshes) ──
    const fetchPasses = useCallback(async (silent = false) => {
        if (silent !== true) setIsLoading(true);
        try {
            const data = await getAdminVisitorPasses(effectiveHostelId, ui.viewMode);
            const mappedData = mapPassesWithExpiration(data || []);
            setPasses(mappedData);
            passesCache.set(cacheKey, { data: mappedData, fetchedAt: Date.now() });
        } catch (error) {
            console.error('Fetch passes error:', error);
            if (silent !== true) {
                setToast({ message: 'Failed to load visitor passes.', type: 'error' });
            }
        } finally {
            if (silent !== true) setIsLoading(false);
        }
    }, [effectiveHostelId, ui.viewMode, cacheKey]);

    // ── Initial load + realtime + stale-while-revalidate ──────────────────
    useEffect(() => {
        const cached = passesCache.get(cacheKey);
        if (cached && Array.isArray(cached.data) && (Date.now() - cached.fetchedAt) < CACHE_TTL_MS) {
            // Render instantly from cache, refresh silently in the background.
            setPasses(cached.data);
            setIsLoading(false);
            fetchPasses(true);
        } else {
            fetchPasses();
        }

        const channel = subscribeToVisitorPasses(() => fetchPasses(true));

        return () => {
            unsubscribeFromVisitorPasses(channel);
        };
    }, [cacheKey, fetchPasses]);

    // ── Tab-switch fix + realtime fallback: silently refresh when the tab
    //    regains focus, and poll quietly in the background so data stays
    //    live even if a realtime event is ever missed. ──────────────────────
    useEffect(() => {
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchPasses(true);
        };
        const handleFocus = () => fetchPasses(true);
        const pollId = setInterval(() => {
            if (document.visibilityState === 'visible') fetchPasses(true);
        }, REFRESH_INTERVAL_MS);

        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleFocus);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleFocus);
            clearInterval(pollId);
        };
    }, [fetchPasses]);

    // ── UI setters (kept minimal so state can never drift out of shape) ──
    const setViewMode = useCallback((mode) => {
        setUi(prev => ({
            ...prev,
            viewMode: mode,
            statusFilter: DEFAULT_UI_STATE.statusFilter,
            currentPage: 1
        }));
    }, []);

    const setStatusFilter = useCallback((statusFilter) => {
        setUi(prev => ({ ...prev, statusFilter, currentPage: 1 }));
    }, []);

    const setSearchQuery = useCallback((searchQuery) => {
        setUi(prev => ({ ...prev, searchQuery, currentPage: 1 }));
    }, []);

    const setLayoutView = useCallback((layoutView) => {
        setUi(prev => ({ ...prev, layoutView }));
    }, []);

    const setCurrentPage = useCallback((currentPage) => {
        setUi(prev => ({ ...prev, currentPage }));
    }, []);

    // ── Derived data ────────────────────────────────────────────────────────
    const filteredPasses = useMemo(
        () => filterVisitorPasses(passes, ui.searchQuery, ui.statusFilter),
        [passes, ui.searchQuery, ui.statusFilter]
    );

    const totalPages = useMemo(
        () => Math.max(1, Math.ceil(filteredPasses.length / VISITOR_PASSES_PER_PAGE)),
        [filteredPasses.length]
    );

    // Clamp the current page so filter changes never land on an empty page
    const safeCurrentPage = Math.min(ui.currentPage, totalPages);

    const paginatedPasses = useMemo(
        () => paginate(filteredPasses, safeCurrentPage, VISITOR_PASSES_PER_PAGE),
        [filteredPasses, safeCurrentPage]
    );

    // ── Actions ─────────────────────────────────────────────────────────────
    const handleUpdateStatus = async (status) => {
        if (!selectedPass) return;
        setIsUpdating(true);
        try {
            await validateVisitorPass(selectedPass.id, status, adminRemarks.trim());

            // Status change moves the pass between views — drop cached data
            // so both tabs refresh from the server.
            passesCache.clear();

            setToast({ message: `Pass ${status} successfully`, type: 'success' });
            setSelectedPass(null);
            setAdminRemarks('');
            fetchPasses(true);
        } catch (err) {
            console.error('Update error:', err);
            setToast({ message: 'Failed to update status', type: 'error' });
        } finally {
            setIsUpdating(false);
        }
    };

    const handleScan = async (data) => {
        setIsScannerOpen(false);
        try {
            const payload = JSON.parse(data);

            // ── VISITOR PASS QR ──
            if (payload.pass_id && payload.verify_token) {
                const result = await qrService.verifyVisitorPassQr(payload.pass_id, payload.verify_token);
                if (result && !result.success) {
                    setToast({ message: result.error, type: 'error' });
                } else {
                    setToast({ message: result?.message || 'Visitor pass verified!', type: 'success' });
                    passesCache.clear();
                    fetchPasses(true);
                }
                return;
            }

            // ── LEAVE PASS QR ──
            if (payload.leave_id) {
                const result = await leaveService.verifyLeaveQr(payload.leave_id);
                if (result && !result.success) {
                    setToast({ message: result.error, type: 'error' });
                } else {
                    setToast({ message: result?.message || 'Leave verified!', type: 'success' });
                }
                return;
            }

            setToast({ message: 'Unrecognized QR code format.', type: 'error' });
        } catch (error) {
            setToast({ message: error.message || 'Error reading QR Code.', type: 'error' });
            console.error('Scan error:', error);
        }
    };

    return {
        contextHostels,
        selectedHostelId, setSelectedHostelId,
        isLoading,
        viewMode: ui.viewMode, setViewMode,
        statusFilter: ui.statusFilter, setStatusFilter,
        searchQuery: ui.searchQuery, setSearchQuery,
        layoutView: ui.layoutView, setLayoutView,
        currentPage: safeCurrentPage, setCurrentPage,
        totalPages,
        filteredCount: filteredPasses.length,
        toast, setToast,
        selectedPass, setSelectedPass,
        isScannerOpen, setIsScannerOpen,
        adminRemarks, setAdminRemarks,
        isUpdating,
        handleUpdateStatus,
        handleScan,
        filteredPasses,
        paginatedPasses
    };
}
