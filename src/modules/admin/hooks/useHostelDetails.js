import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import { hostelService } from '@/services/hostelService';

const INITIAL_FLOOR_COUNT = 2;
const FLOORS_PER_BATCH = 2;

export function useHostelDetails(id, hostels) {
    const navigate = useNavigate();
    const [hostel, setHostel] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isFetching, setIsFetching] = useState(false);
    const [subscriptionExpired, setSubscriptionExpired] = useState(false);

    // Infinite Scroll State for Floors
    const [visibleFloorCount, setVisibleFloorCount] = useState(INITIAL_FLOOR_COUNT);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const observerTargetRef = useRef(null);

    useEffect(() => {
        const fetchHostelData = async () => {
            try {
                setIsFetching(true);
                setSubscriptionExpired(false);
                if (id) {
                    // Per-hostel subscription gate: a hostel whose coverage has
                    // lapsed shows the renewal modal instead of loading details.
                    const { data: active, error: activeError } = await supabase.rpc('hostel_subscription_active', { p_hostel_id: id });
                    if (!activeError && active === false) {
                        setSubscriptionExpired(true);
                        setHostel(null);
                        return;
                    }

                    const data = await hostelService.getHostelDetails(id);
                    if (data) {
                        const sortedFloors = (data.floors || [])
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map(floor => {
                                const sortedRooms = (floor.rooms || []).sort((a, b) => {
                                    const numA = parseInt(a.room_number.replace(/\D/g, ''), 10) || 0;
                                    const numB = parseInt(b.room_number.replace(/\D/g, ''), 10) || 0;
                                    return numA - numB;
                                });
                                return { ...floor, rooms: sortedRooms };
                            });
                        data.floors = sortedFloors;
                        setHostel(data);
                    }
                } else {
                    setHostel(null);
                }
            } catch (err) {
                console.error("Error fetching hostel:", id ? err : null);
                // Server-side guard fired (rpc_get_hostel_details raises when
                // coverage lapsed) - surface the renewal modal.
                if (err?.message && (err.message.includes('Subscription Expired') || err.message.includes('SUBSCRIPTION_EXPIRED'))) {
                    setSubscriptionExpired(true);
                    setHostel(null);
                }
            } finally {
                setLoading(false);
                setIsFetching(false);
                setVisibleFloorCount(INITIAL_FLOOR_COUNT);
            }
        };
        fetchHostelData();
    }, [id]);

    const totalFloorsCount = hostel?.floors?.length || 0;
    const hasMoreFloors = visibleFloorCount < totalFloorsCount;

    const loadMoreFloors = useCallback(() => {
        if (!hasMoreFloors || isLoadingMore) return;
        setIsLoadingMore(true);
        setTimeout(() => {
            setVisibleFloorCount(prev => Math.min(prev + FLOORS_PER_BATCH, totalFloorsCount));
            setIsLoadingMore(false);
        }, 300);
    }, [hasMoreFloors, isLoadingMore, totalFloorsCount]);

    // IntersectionObserver for Infinite Scroll
    useEffect(() => {
        const target = observerTargetRef.current;
        if (!target || !hasMoreFloors) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMoreFloors && !isLoadingMore) {
                    loadMoreFloors();
                }
            },
            { threshold: 0.1, rootMargin: '100px' }
        );

        observer.observe(target);
        return () => {
            if (target) observer.unobserve(target);
        };
    }, [hasMoreFloors, isLoadingMore, loadMoreFloors]);

    const handleHostelChange = (e) => {
        const selectedId = e.target.value;
        if (selectedId) {
            navigate(`/admin/hostel/${selectedId}`);
        } else {
            navigate('/admin/hostels');
        }
    };

    const stats = useMemo(() => {
        let totalCapacity = 0;
        let totalPrebooked = 0;
        let totalOccupied = 0;
        let totalAvailable = 0;

        hostel?.floors?.forEach(f => {
            f.rooms?.forEach(r => {
                totalCapacity += r.capacity || 0;
                totalPrebooked += r.pre_booked_seats || 0;
                totalOccupied += r.active_occupied_seats || 0;
                totalAvailable += r.available_seats || 0;
            });
        });

        return { totalCapacity, totalPrebooked, totalOccupied, totalAvailable };
    }, [hostel]);

    const visibleFloors = useMemo(() => {
        return hostel?.floors?.slice(0, visibleFloorCount) || [];
    }, [hostel, visibleFloorCount]);

    return {
        hostel,
        loading,
        isFetching,
        subscriptionExpired,
        handleHostelChange,
        stats,
        visibleFloors,
        totalFloorsCount,
        hasMoreFloors,
        isLoadingMore,
        observerTargetRef,
        loadMoreFloors
    };
}
