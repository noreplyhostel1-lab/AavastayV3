import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { hostelService } from '@/services/hostelService';

export function useHostelDetails(id, hostels) {
    const navigate = useNavigate();
    const [hostel, setHostel] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isFetching, setIsFetching] = useState(false);

    useEffect(() => {
        const fetchHostelData = async () => {
            try {
                setIsFetching(true);
                if (id) {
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
            } finally {
                setLoading(false);
                setIsFetching(false);
            }
        };
        fetchHostelData();
    }, [id]);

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

    return {
        hostel,
        loading,
        isFetching,
        handleHostelChange,
        stats
    };
}
