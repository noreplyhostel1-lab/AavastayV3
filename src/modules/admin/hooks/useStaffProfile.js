import { useState, useEffect } from 'react';
import { supabase } from '@/services/supabase';

export function useStaffProfile(id) {
    const [toastConfig, setToastConfig] = useState(null);
    const [staff, setStaff] = useState(null);
    const [loading, setLoading] = useState(true);

    const [isProcessing, setIsProcessing] = useState(false);
    const [reactivateModalOpen, setReactivateModalOpen] = useState(false);
    const [editEmploymentModalOpen, setEditEmploymentModalOpen] = useState(false);
    const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
    const [rehireData, setRehireData] = useState({ staff_role: '', monthly_salary: '' });
    const [editData, setEditData] = useState({ staff_role: '', monthly_salary: '' });

    useEffect(() => {
        if (id) fetchStaffDetails();
    }, [id]);

    const fetchStaffDetails = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase.rpc('rpc_get_staff_profile', {
                p_staff_id: id
            });

            if (error) throw error;
            if (!data.success) {
                setToastConfig({ message: data.error, type: 'error' });
                return;
            }

            setStaff(data.data);
        } catch (err) {
            console.error("Error fetching staff details:", err);
            setToastConfig({ message: "Failed to load staff details.", type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsLeft = async () => {
        setIsProcessing(true);
        try {
            const { data, error } = await supabase.rpc('rpc_update_staff_status', {
                p_staff_id: staff.id,
                p_status: 'Left'
            });

            if (error) throw error;
            if (!data.success) {
                setToastConfig({ message: data.error, type: 'error' });
                return;
            }

            setToastConfig({ message: "Staff marked as Left successfully.", type: 'success' });
            setIsLeaveModalOpen(false);
            fetchStaffDetails();
        } catch (err) {
            setToastConfig({ message: err.message, type: 'error' });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleReactivate = async (e) => {
        e.preventDefault();
        setIsProcessing(true);
        try {
            const { data, error } = await supabase.rpc('rpc_update_staff_status', {
                p_staff_id: staff.id,
                p_status: 'Active',
                p_role: rehireData.staff_role,
                p_salary: rehireData.monthly_salary ? parseFloat(rehireData.monthly_salary) : null
            });

            if (error) throw error;
            if (!data.success) {
                setToastConfig({ message: data.error, type: 'error' });
                return;
            }

            setToastConfig({ message: "Staff member reactivated successfully!", type: 'success' });
            setReactivateModalOpen(false);
            fetchStaffDetails();
        } catch (err) {
            setToastConfig({ message: err.message, type: 'error' });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleUpdateEmployment = async (e) => {
        e.preventDefault();
        setIsProcessing(true);
        try {
            const { data, error } = await supabase.rpc('rpc_update_staff_employment', {
                p_staff_id: staff.id,
                p_role: editData.staff_role,
                p_salary: editData.monthly_salary ? parseFloat(editData.monthly_salary) : null
            });

            if (error) throw error;
            if (!data.success) {
                setToastConfig({ message: data.error, type: 'error' });
                return;
            }

            setToastConfig({ message: "Employment details updated successfully!", type: 'success' });
            setEditEmploymentModalOpen(false);
            fetchStaffDetails();
        } catch (err) {
            setToastConfig({ message: err.message, type: 'error' });
        } finally {
            setIsProcessing(false);
        }
    };

    return {
        toastConfig, setToastConfig,
        staff, loading,
        isProcessing,
        reactivateModalOpen, setReactivateModalOpen,
        editEmploymentModalOpen, setEditEmploymentModalOpen,
        isLeaveModalOpen, setIsLeaveModalOpen,
        rehireData, setRehireData,
        editData, setEditData,
        handleMarkAsLeft, handleReactivate, handleUpdateEmployment
    };
}
