import { useState, useEffect } from 'react';
import { tenantService } from '@/services/tenantService';
import { hostelService } from '@/services/hostelService';
import { useAdminAuth } from '../../../context/AdminAuthContext';

export const useRoomChange = () => {
    const { user } = useAdminAuth();

    const [toastConfig, setToastConfig] = useState(null);

    // Search Mode
    const [localTenantId, setLocalTenantId] = useState('');
    const [isSearching, setIsSearching] = useState(false);

    // Context Data
    const [currentStay, setCurrentStay] = useState(null);
    const [currentRent, setCurrentRent] = useState(0);

    // New Selection
    const [selectedHostel, setSelectedHostel] = useState('');
    const [floors, setFloors] = useState([]);
    const [selectedFloor, setSelectedFloor] = useState('');
    const [rooms, setRooms] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState('');
    const [newRent, setNewRent] = useState(null);

    const [isTransferring, setIsTransferring] = useState(false);

    // History Modal
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [transferHistory, setTransferHistory] = useState([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    // Business Logic: Transfer Window (28th to 5th)
    const todayPhase = new Date().getDate();
    const isTransferAllowed = todayPhase >= 28 || todayPhase <= 5;

    // Search Action (RPC Call)
    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        if (!localTenantId.trim()) return;

        setIsSearching(true);
        setCurrentStay(null);
        setCurrentRent(0);
        setSelectedHostel('');
        setToastConfig(null);

        try {
            const data = await tenantService.getTenantStayForTransfer(localTenantId.trim().toUpperCase());

            if (!data.success) {
                setToastConfig({ message: data.error, type: 'error' });
                return;
            }

            setCurrentStay(data.stay);
            setCurrentRent(data.current_rent);

        } catch (err) {
            console.error(err);
            setToastConfig({ message: 'Failed to search student record securely.', type: 'error' });
        } finally {
            setIsSearching(false);
        }
    };

    // Fetch Floors
    useEffect(() => {
        setSelectedFloor('');
        setSelectedRoom('');
        setNewRent(null);
        if (selectedHostel) {
            const fetchFloors = async () => {
                const floorsData = await hostelService.getFloorsForHostel(selectedHostel);
                setFloors(floorsData || []);
            };
            fetchFloors();
        } else {
            setFloors([]);
        }
    }, [selectedHostel]);

    // Fetch Rooms
    useEffect(() => {
        setSelectedRoom('');
        setNewRent(null);
        if (selectedFloor) {
            const fetchAvailableRooms = async () => {
                try {
                    const data = await tenantService.getAvailableRoomsForTransfer(selectedFloor);
                    setRooms(data || []);
                } catch (e) {
                    setRooms([]);
                }
            };
            fetchAvailableRooms();
        } else {
            setRooms([]);
        }
    }, [selectedFloor]);

    // Fetch Potential Rent
    useEffect(() => {
        if (selectedRoom) {
            const getRentDetails = async () => {
                const roomSelected = rooms.find(r => r.id === selectedRoom);
                if (roomSelected) {
                    try {
                        const rStruct = await hostelService.getRentStructure(
                            selectedHostel,
                            roomSelected.room_type,
                            roomSelected.capacity
                        );
                        setNewRent(rStruct?.monthly_rent || 0);
                    } catch (e) {
                        setNewRent(0);
                    }
                }
            };
            getRentDetails();
        } else {
            setNewRent(null);
        }
    }, [selectedRoom, rooms, selectedHostel]);

    // Execute Transfer
    const handleTransfer = async () => {
        if (!selectedHostel || !selectedFloor || !selectedRoom) {
            setToastConfig({ message: 'Please select Hostel, Floor, and Room.', type: 'error' });
            return;
        }

        if (selectedRoom === currentStay.room_id) {
            setToastConfig({ message: 'Student is already in this room!', type: 'error' });
            return;
        }

        setIsTransferring(true);
        try {
            const data = await tenantService.executeRoomTransfer(
                currentStay.id,
                selectedHostel,
                selectedFloor,
                selectedRoom,
                user.id
            );

            if (!data.success) throw new Error(data.error || 'Server rejected transfer.');

            setToastConfig({ message: 'Room transferred successfully!', type: 'success' });

            setTimeout(() => {
                setLocalTenantId('');
                setCurrentStay(null);
            }, 2000);

        } catch (err) {
            console.error(err);
            setToastConfig({ message: err.message || 'An error occurred during transfer.', type: 'error' });
        } finally {
            setIsTransferring(false);
        }
    };

    // Fetch History
    const fetchHistory = async () => {
        setIsHistoryOpen(true);
        setIsLoadingHistory(true);
        try {
            const data = await tenantService.getRoomTransferHistory(20);
            setTransferHistory(data || []);
        } catch (err) {
            console.error('History error', err);
            setToastConfig({ message: 'Failed to load transfer history.', type: 'error' });
        } finally {
            setIsLoadingHistory(false);
        }
    };

    return {
        toastConfig, setToastConfig,
        localTenantId, setLocalTenantId,
        isSearching,
        currentStay,
        currentRent,
        selectedHostel, setSelectedHostel,
        floors,
        selectedFloor, setSelectedFloor,
        rooms,
        selectedRoom, setSelectedRoom,
        newRent,
        isTransferring,
        isHistoryOpen, setIsHistoryOpen,
        transferHistory,
        isLoadingHistory,
        isTransferAllowed,
        handleSearch,
        handleTransfer,
        fetchHistory
    };
};
