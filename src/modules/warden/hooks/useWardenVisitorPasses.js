import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { mapPassesWithExpiration, filterVisitorPasses } from '../utils/wardenVisitorPassesUtils';
import { VIEW_MODES, VISITOR_PASSES_PER_PAGE, CACHE_TTL_MS, REFRESH_INTERVAL_MS, UI_STORAGE_KEY, DEFAULT_UI_STATE } from '../constants/wardenVisitorPassesConstants';

/**
 * Module-scoped data cache (keyed per user + view mode).
 * Survives route changes inside the SPA, so returning to the visitor pass
 * page renders instantly with the last known data (stale-while-revalidate)
 * instead of showing a full reload spinner.
 */
const passesCache = new Map();

const getCacheKey = (userId, viewMode) => `${userId || 'anon'}::${viewMode}`;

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

export function useWardenVisitorPasses() {
    const { user, wardenData } = useWardenAuth();

    // UI state restored from sessionStorage (survives tab/app switches)
    const [ui, setUi] = useState(loadUiPrefs);

    const [passes, setPasses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // Modal State
    const [selectedPass, setSelectedPass] = useState(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // Persist UI prefs on every change so returning to the page restores them
    useEffect(() => {
        try {
            sessionStorage.setItem(UI_STORAGE_KEY, JSON.stringify(ui));
        } catch {
            // sessionStorage unavailable — degrade gracefully
        }
    }, [ui]);

    const cacheKey = useMemo(() => getCacheKey(user?.id, ui.viewMode), [user?.id, ui.viewMode]);

    // ── Data fetching (silent = no spinner, used for background refreshes) ──
    const fetchPasses = useCallback(async (silent = false) => {
        if (silent !== true) setIsLoading(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_get_visitor_passes', {
                p_view_mode: ui.viewMode
            });
            if (error) throw error;

            const mappedData = mapPassesWithExpiration(data || []);
            setPasses(mappedData);
            passesCache.set(cacheKey, { data: mappedData, fetchedAt: Date.now() });
        } catch (error) {
            console.error("Fetch passes error:", error);
            if (silent !== true) {
                setToast({ show: true, message: error.message || "Failed to fetch visitor passes.", type: "error" });
            }
        } finally {
            if (silent !== true) setIsLoading(false);
        }
    }, [ui.viewMode, cacheKey]);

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

        const channelId = `warden_passes_realtime_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'visitor_passes'
            }, () => {
                fetchPasses(true);
            }).subscribe();

        return () => {
            supabase.removeChannel(channel);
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
    const filteredPasses = useMemo(() => {
        return filterVisitorPasses(passes, ui.searchQuery, ui.statusFilter);
    }, [passes, ui.searchQuery, ui.statusFilter]);

    const totalPages = useMemo(() => {
        return Math.ceil(filteredPasses.length / VISITOR_PASSES_PER_PAGE) || 1;
    }, [filteredPasses.length]);

    // Clamp the current page so filter changes never land on an empty page
    const safeCurrentPage = Math.min(ui.currentPage, totalPages);

    const paginatedPasses = useMemo(() => {
        const startIndex = (safeCurrentPage - 1) * VISITOR_PASSES_PER_PAGE;
        return filteredPasses.slice(startIndex, startIndex + VISITOR_PASSES_PER_PAGE);
    }, [filteredPasses, safeCurrentPage]);

    // ── Actions ─────────────────────────────────────────────────────────────
    const handleUpdateStatus = useCallback(async (status) => {
        if (!selectedPass) return;
        setIsUpdating(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_update_visitor_pass', {
                p_pass_id: selectedPass.id,
                p_status: status,
                p_admin_remarks: adminRemarks.trim() || null
            });

            if (error) throw error;
            if (data && !data.success) throw new Error(data.error);

            // Status change moves the pass between views — drop cached data
            // so both tabs refresh from the server.
            passesCache.clear();

            setToast({ show: true, message: "Status updated successfully!", type: 'success' });
            setSelectedPass(null);
            setAdminRemarks('');
            fetchPasses(true);
        } catch (err) {
            console.error("Update error:", err);
            setToast({ show: true, message: err.message || "Failed to update status", type: 'error' });
        } finally {
            setIsUpdating(false);
        }
    }, [selectedPass, adminRemarks, fetchPasses]);

    const handleScan = useCallback(async (scannedToken) => {
        setIsScannerOpen(false);
        if (!scannedToken) return;

        setToast({ show: true, message: "Verifying scanner pass...", type: 'success' });
        try {
            let finalToken = scannedToken;
            try {
                const parsed = JSON.parse(scannedToken);
                if (parsed.verify_token) {
                    finalToken = parsed.verify_token;
                }
            } catch (e) {
                console.log("Raw QR format detected.");
            }

            const { data, error } = await supabase.rpc('rpc_warden_scan_qr_pass', {
                p_token: finalToken
            });
            if (error) throw error;

            if (!data.success) {
                setToast({ show: true, message: data.error || "Failed to verify scan.", type: 'error' });
                return;
            }

            passesCache.clear();
            setToast({ show: true, message: data.message || `Entry granted for ${data.visitor_name}`, type: 'success' });
            fetchPasses(true);
        } catch (error) {
            console.error("Scan error:", error);
            setToast({ show: true, message: error.message || "Something went wrong while verifying QR.", type: 'error' });
        }
    }, [fetchPasses]);

    return {
        viewMode: ui.viewMode,
        setViewMode,
        statusFilter: ui.statusFilter,
        setStatusFilter,
        searchQuery: ui.searchQuery,
        setSearchQuery,
        layoutView: ui.layoutView,
        setLayoutView,
        currentPage: safeCurrentPage,
        setCurrentPage,
        totalPages,
        toast,
        setToast,
        selectedPass,
        setSelectedPass,
        isScannerOpen,
        setIsScannerOpen,
        adminRemarks,
        setAdminRemarks,
        isUpdating,
        isLoading,
        filteredPasses,
        paginatedPasses,
        fetchPasses,
        handleUpdateStatus,
        handleScan
    };
}
