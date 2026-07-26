import { useState, useEffect, useCallback } from 'react';
import { securityService } from '../services/securityService';

export function useSecurityVisitors(securityData = null, viewMode = 'active') {
    const [hostelsList, setHostelsList] = useState([]);
    const [selectedHostel, setSelectedHostel] = useState('');
    const [visitorPasses, setVisitorPasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Fetch assigned hostels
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

    // Fetch Visitor Passes
    const fetchVisitors = useCallback(async () => {
        setLoading(true);
        const res = await securityService.getVisitorPasses(selectedHostel, viewMode);
        if (res.ok) {
            setVisitorPasses(res.data);
        }
        setLoading(false);
    }, [selectedHostel, viewMode]);

    useEffect(() => {
        fetchVisitors();
    }, [fetchVisitors]);

    // Filter visitor passes
    const filteredVisitors = visitorPasses.filter(v => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            (v.visitor_name && v.visitor_name.toLowerCase().includes(q)) ||
            (v.student_name && v.student_name.toLowerCase().includes(q)) ||
            (v.visitor_mobile && v.visitor_mobile.toLowerCase().includes(q)) ||
            (v.pass_code && v.pass_code.toLowerCase().includes(q))
        );
    });

    return {
        hostelsList,
        selectedHostel,
        setSelectedHostel,
        visitorPasses: filteredVisitors,
        allVisitorCount: visitorPasses.length,
        loading,
        searchQuery,
        setSearchQuery,
        fetchVisitors
    };
}
