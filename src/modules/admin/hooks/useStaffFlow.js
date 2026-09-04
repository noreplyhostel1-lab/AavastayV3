import { useState, useCallback, useEffect } from 'react';
import { applyNodeChanges } from '@xyflow/react';
import { supabase } from '@/services/supabase';
import { useSubscription } from '@/context/SubscriptionContext';

export function useStaffFlow() {
    const { isHostelManaged } = useSubscription();
    const [viewMode, setViewMode] = useState('list'); // 'list' | 'visual'

    // Core Data States
    const [wardens, setWardens] = useState([]);
    const [hostels, setHostels] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch Hostels for this Admin — defensive filter to paid only
            const { data: hData, error: hError } = await supabase.rpc('rpc_get_flow_hostels');
            if (hError) throw hError;
            if (hData?.success && hData.data) {
                const filtered = (hData.data || []).filter((h) => isHostelManaged(h.id));
                setHostels(filtered);
            }

            // Fetch Staff for this Admin
            const { data: sData, error: sError } = await supabase.rpc('rpc_get_flow_staff');
            if (sError) throw sError;
            if (sData?.success && sData.data) {
                const staffMap = sData.data.map(st => ({
                    ...st,
                    initials: st.name ? st.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'ST'
                }));
                setWardens(staffMap);

                // Build initial assignment edges from assigned_properties array
                const dbAssignments = [];
                staffMap.forEach(staff => {
                    if (staff.assigned_properties && staff.assigned_properties.length > 0) {
                        staff.assigned_properties.forEach(prop => {
                            if (!isHostelManaged(prop.hostel_id)) return;
                            dbAssignments.push({
                                id: `edge-${staff.id}-${prop.hostel_id}`,
                                source: staff.id,
                                target: prop.hostel_id,
                                past_access: prop.grant_past_access || false,
                                is_temporary: prop.valid_until !== null,
                                valid_until: prop.valid_until
                            });
                        });
                    }
                });
                setAssignments(dbAssignments);
            }
        } catch (error) {
            console.error("Error fetching flow data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Matrix View State (Allows Dragging)
    const [flowNodes, setFlowNodes] = useState([]);

    // Sync Matrix nodes when data changes
    useEffect(() => {
        setFlowNodes([
            ...wardens.map((w, index) => ({
                id: w.id,
                type: 'warden',
                position: { x: 50, y: 100 + index * 200 },
                data: w
            })),
            ...hostels.map((h, index) => {
                const assignedCount = assignments.filter(a => a.target === h.id).length;
                return {
                    id: h.id,
                    type: 'hostel',
                    position: { x: 700, y: 50 + index * 200 },
                    data: { ...h, assignedCount }
                };
            })
        ]);
    }, [wardens, hostels, assignments]);

    const onNodesChange = useCallback(
        (changes) => setFlowNodes((nds) => applyNodeChanges(changes, nds)),
        []
    );

    // =======================================
    // 1. NORMAL MANAGEMENT VIEW (List Mode)
    // =======================================
    const [addingToWarden, setAddingToWarden] = useState(null);
    const [formHostelId, setFormHostelId] = useState('');
    const [formPastAccess, setFormPastAccess] = useState(false);
    const [isTemporary, setIsTemporary] = useState(false);
    const [tempEndDate, setTempEndDate] = useState('');

    // UI states
    const [isSaving, setIsSaving] = useState(false);
    const [toastState, setToastState] = useState({ show: false, message: '', type: 'success' });

    const handleConfirmAssign = async (wardenId) => {
        if (!formHostelId) {
            alert("Please select a property first!");
            return;
        }
        if (!isHostelManaged(formHostelId)) {
            alert("This property requires an active paid plan.");
            return;
        }

        setIsSaving(true);
        try {
            const { data, error } = await supabase.rpc('rpc_allocate_staff_to_hostel', {
                p_staff_id: wardenId,
                p_hostel_id: formHostelId,
                p_grant_past_access: formPastAccess,
                p_is_temporary: isTemporary,
                p_valid_until: isTemporary && tempEndDate ? new Date(tempEndDate + 'T23:59:59Z').toISOString() : null
            });

            if (error) throw error;
            if (!data.success) throw new Error(data.error);

            // Re-fetch everything to sync state cleanly
            await fetchData();

            const staffName = wardens.find(w => w.id === wardenId)?.name || 'Staff';
            const hostelName = hostels.find(h => h.id === formHostelId)?.name || 'Property';

            setToastState({
                show: true,
                message: `${hostelName} allocated to ${staffName}`,
                type: 'success'
            });

            setAddingToWarden(null); // Close form
            setFormHostelId('');
            setFormPastAccess(false);
            setIsTemporary(false);
            setTempEndDate('');
        } catch (error) {
            console.error("Assignment Error:", error);
            setToastState({
                show: true,
                message: "Failed to allocate property",
                type: 'error'
            });
        } finally {
            setIsSaving(false);
        }
    };

    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [staffToRemove, setStaffToRemove] = useState(null);
    const [hostelToRemove, setHostelToRemove] = useState(null);
    const [isRemoving, setIsRemoving] = useState(false);

    const handleRemoveClick = (wardenId, hostelId) => {
        setStaffToRemove(wardenId);
        setHostelToRemove(hostelId);
        setIsConfirmModalOpen(true);
    };

    const confirmRemoveAssignment = async () => {
        if (!staffToRemove || !hostelToRemove) return;
        setIsRemoving(true);
        try {
            const { data, error } = await supabase.rpc('rpc_unassign_staff_from_hostel', {
                p_staff_id: staffToRemove,
                p_hostel_id: hostelToRemove
            });
            if (error) throw error;
            if (!data.success) throw new Error(data.error);

            await fetchData();
        } catch (error) {
            console.error("Assignment Removal Error:", error);
            alert("Failed to un-assign property.");
        } finally {
            setIsRemoving(false);
            setIsConfirmModalOpen(false);
            setStaffToRemove(null);
            setHostelToRemove(null);
        }
    };

    return {
        viewMode, setViewMode,
        wardens, hostels, assignments, loading,
        flowNodes, onNodesChange,
        addingToWarden, setAddingToWarden,
        formHostelId, setFormHostelId,
        formPastAccess, setFormPastAccess,
        isTemporary, setIsTemporary,
        tempEndDate, setTempEndDate,
        isSaving, toastState, setToastState, handleConfirmAssign,
        isConfirmModalOpen, setIsConfirmModalOpen,
        staffToRemove, setStaffToRemove,
        hostelToRemove, setHostelToRemove,
        isRemoving, handleRemoveClick, confirmRemoveAssignment
    };
}
