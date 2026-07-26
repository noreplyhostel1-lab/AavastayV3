import { useState, useEffect, useCallback } from 'react';
import { securityService } from '../services/securityService';

export function useSecurityParcels(securityData = null) {
    const [hostelsList, setHostelsList] = useState([]);
    const [selectedHostel, setSelectedHostel] = useState('');
    const [parcels, setParcels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState('PENDING'); // 'PENDING' | 'COLLECTED'

    // Modal States
    const [addModalOpen, setAddModalOpen] = useState(false);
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

    // Fetch Parcels when selectedHostel changes
    const fetchParcels = useCallback(async () => {
        if (!selectedHostel) return;
        setLoading(true);
        const res = await securityService.getParcels(selectedHostel, 'ALL');
        if (res.ok) {
            setParcels(res.data);
        }
        setLoading(false);
    }, [selectedHostel]);

    useEffect(() => {
        fetchParcels();
    }, [fetchParcels]);

    // Handle Log New Parcel Submit
    const handleSaveParcel = async (formData) => {
        if (!selectedHostel) return { ok: false, error: 'No hostel selected' };

        const res = await securityService.addParcel({
            hostelId: selectedHostel,
            ...formData
        });

        if (res.ok) {
            setAddModalOpen(false);
            fetchParcels();
        }
        return res;
    };

    // Handle Deliver / Handover Parcel Submit
    const handleDeliverParcel = async (parcelId, collectorName, collectorMobile) => {
        const res = await securityService.handoverParcel(parcelId, collectorName, collectorMobile, selectedHostel);
        if (res.ok) {
            setHandoverModalOpen(false);
            setSelectedParcelForHandover(null);
            fetchParcels();
        }
        return res;
    };

    // Filter parcels by search query
    const filteredParcels = parcels.filter(p => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            (p.student_name && p.student_name.toLowerCase().includes(q)) ||
            (p.room_number && p.room_number.toLowerCase().includes(q)) ||
            (p.courier_company && p.courier_company.toLowerCase().includes(q)) ||
            (p.tracking_number && p.tracking_number.toLowerCase().includes(q))
        );
    });

    return {
        hostelsList,
        selectedHostel,
        setSelectedHostel,
        parcels,
        allParcelsCount: parcels.length,
        loading,
        searchQuery,
        setSearchQuery,
        activeTab,
        setActiveTab,
        addModalOpen,
        setAddModalOpen,
        handoverModalOpen,
        setHandoverModalOpen,
        selectedParcelForHandover,
        setSelectedParcelForHandover,
        fetchParcels,
        handleSaveParcel,
        handleDeliverParcel
    };
}
