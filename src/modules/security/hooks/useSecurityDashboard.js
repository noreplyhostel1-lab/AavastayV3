import { useState, useEffect, useCallback } from 'react';
import { securityService } from '../services/securityService';

export function useSecurityDashboard(securityData = null) {
    const [hostelsList, setHostelsList] = useState([]);
    const [selectedHostel, setSelectedHostel] = useState('');
    const [loading, setLoading] = useState(true);

    // Dashboard Live Datasets
    const [pendingParcels, setPendingParcels] = useState([]);
    const [todayCollectedCount, setTodayCollectedCount] = useState(0);
    const [totalTodayCount, setTotalTodayCount] = useState(0);
    const [visitorPasses, setVisitorPasses] = useState([]);

    // Handover Modal State
    const [handoverModalOpen, setHandoverModalOpen] = useState(false);
    const [selectedParcelForHandover, setSelectedParcelForHandover] = useState(null);

    // Initial Fetch Assigned Hostels
    useEffect(() => {
        const fetchHostels = async () => {
            if (securityData?.hostels && securityData.hostels.length > 0) {
                setHostelsList(securityData.hostels);
                const firstId = securityData.hostels[0].hostel_id || securityData.hostels[0].id;
                setSelectedHostel(firstId);
                return;
            }

            setLoading(true);
            const res = await securityService.getMyHostels();
            if (res.ok && res.data.length > 0) {
                setHostelsList(res.data);
                const firstId = res.data[0].hostel_id || res.data[0].id;
                setSelectedHostel(firstId);
            } else {
                setLoading(false);
            }
        };
        fetchHostels();
    }, [securityData]);

    // Fetch Dashboard Data for selected hostel
    const fetchDashboardData = useCallback(async () => {
        if (!selectedHostel) return;
        setLoading(true);

        try {
            // Fetch All Gate Parcels
            const parcelsRes = await securityService.getParcels(selectedHostel, 'ALL');
            if (parcelsRes.ok) {
                const allParcels = parcelsRes.data || [];
                const pending = allParcels.filter(p => p.status === 'PENDING');
                setPendingParcels(pending);

                const todayStr = new Date().toISOString().split('T')[0];
                const todayCompleted = allParcels.filter(p => p.status === 'COLLECTED' && p.collected_at && p.collected_at.startsWith(todayStr));
                setTodayCollectedCount(todayCompleted.length);
                setTotalTodayCount(pending.length + todayCompleted.length);
            }

            // Fetch Visitor Passes
            const visitorsRes = await securityService.getVisitorPasses(selectedHostel);
            if (visitorsRes.ok) setVisitorPasses(visitorsRes.data);

        } catch (err) {
            console.error('[useSecurityDashboard] Fetch Error:', err);
        } finally {
            setLoading(false);
        }
    }, [selectedHostel]);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    // Deliver Parcel Action
    const handleDeliverParcel = async (parcelId, collectorName, collectorMobile) => {
        const res = await securityService.handoverParcel(parcelId, collectorName, collectorMobile, selectedHostel);
        if (res.ok) {
            setHandoverModalOpen(false);
            setSelectedParcelForHandover(null);
            fetchDashboardData();
        }
        return res;
    };

    return {
        hostelsList,
        selectedHostel,
        setSelectedHostel,
        loading,
        pendingParcels,
        todayCollectedCount,
        totalTodayCount,
        visitorPasses,
        handoverModalOpen,
        setHandoverModalOpen,
        selectedParcelForHandover,
        setSelectedParcelForHandover,
        fetchDashboardData,
        handleDeliverParcel
    };
}
