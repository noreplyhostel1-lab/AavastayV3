import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { fetchHostelDetails } from '../services/wardenHostelDetailsService';
import { calculateHostelStats } from '../utils/wardenHostelDetailsUtils';

const HOSTEL_CACHE_PREFIX = 'aavastay_hostel_details_cache_';

export function useWardenHostelDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const { wardenData } = useWardenAuth();
    const hostels = useMemo(() => wardenData?.hostels || [], [wardenData]);

    // Check instant cache from sessionStorage
    const cachedHostel = useMemo(() => {
        if (!id) return null;
        try {
            const raw = sessionStorage.getItem(HOSTEL_CACHE_PREFIX + id);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return null;
    }, [id]);

    const [hostel, setHostel] = useState(() => cachedHostel);
    const [loading, setLoading] = useState(() => !cachedHostel);
    const [isFetching, setIsFetching] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const loadHostel = async () => {
            if (!id) {
                if (isMounted) {
                    setHostel(null);
                    setLoading(false);
                    setIsFetching(false);
                }
                return;
            }

            // If we already have cached data, don't show full page spinner
            const hasCache = !!sessionStorage.getItem(HOSTEL_CACHE_PREFIX + id);
            if (!hasCache && isMounted) {
                setLoading(true);
            }

            if (isMounted) setIsFetching(true);

            try {
                const data = await fetchHostelDetails(id);
                if (isMounted && data) {
                    setHostel(data);
                    // Persist to session cache
                    try {
                        sessionStorage.setItem(HOSTEL_CACHE_PREFIX + id, JSON.stringify(data));
                    } catch (e) {}
                }
            } catch (err) {
                console.error("Error fetching hostel:", id ? err : null);
                if (isMounted && !hasCache) setHostel(null);
            } finally {
                if (isMounted) {
                    setLoading(false);
                    setIsFetching(false);
                }
            }
        };

        loadHostel();
        return () => { isMounted = false; };
    }, [id]);

    const handleHostelChange = useCallback((e) => {
        const selectedId = e.target.value;
        if (selectedId) {
            navigate(`/warden/hostel/${selectedId}`);
        } else {
            navigate('/warden/hostels');
        }
    }, [navigate]);

    const stats = useMemo(() => calculateHostelStats(hostel), [hostel]);

    return {
        id,
        hostels,
        hostel,
        loading,
        isFetching,
        handleHostelChange,
        ...stats,
    };
}

