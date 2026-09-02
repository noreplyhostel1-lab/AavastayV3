import { supabase } from '@/services/supabase';
import { leaveService } from '@/services/leaveService';
import { complaintsService } from '@/services/complaintsService';
import { getWardenPenalties } from '@/services/financeService';
import { deriveAttendancePieData, deriveComplaintsTrendData } from '../utils/wardenDashboardUtils';

/**
 * Fetches all Warden Dashboard RPC metrics concurrently and processes metrics
 */
export async function fetchWardenDashboardMetrics(assignedHostels = []) {
    if (!assignedHostels || assignedHostels.length === 0) {
        return {
            dashData: {
                totalStudents: 0,
                pendingLeaves: 0,
                activeLeaves: 0,
                pendingVisitors: 0,
                todayVisitors: 0,
                activeComplaints: 0,
                overdueStudentCount: 0,
                totalOverdueDue: 0,
                activePrebookings: 0,
                arrivingToday: 0,
                arrivingThisWeek: 0,
                pendingEnquiries: 0,
                totalAllocated: 0,
                totalSpent: 0,
                attendanceData: [],
                complaintsTrend: [],
                todayFollowups: [],
            },
            todayFollowups: [],
            badges: {
                leaves: 0,
                visitors: 0,
                enquiries: 0,
                parcels: 0,
                complaints: 0,
                overdue: 0,
            }
        };
    }

    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const todayStr = now.toISOString().split('T')[0];

    const [
        badgeResult,
        studentsResult,
        overdueResult,
        leavesResult,
        visitorResult,
        prebookingResult,
        complaintsResult,
        allocResult,
        expenseResult,
        todayFollowupResult,
    ] = await Promise.allSettled([
        supabase.rpc('rpc_get_staff_unread_badge_counts'),
        supabase.rpc('rpc_warden_get_active_students'),
        supabase.rpc('rpc_warden_get_live_overdue_records'),
        supabase.rpc('rpc_warden_get_leave_requests', { p_view_mode: 'active' }),
        supabase.rpc('rpc_warden_get_visitor_passes', { p_view_mode: 'active' }),
        supabase.rpc('rpc_warden_get_pre_bookings'),
        complaintsService.getWardenComplaints({ viewMode: 'active' }),
        supabase.rpc('warden_get_petty_cash_allocations', { p_month_year: currentMonthStr }),
        supabase.rpc('warden_get_petty_cash_expenses', { p_month_year: currentMonthStr }),
        supabase.rpc('rpc_warden_get_today_followups', {}),
    ]);

    const badges = badgeResult.status === 'fulfilled' && !badgeResult.value.error
        ? (badgeResult.value.data || {}) : {};

    const studentsData = studentsResult.status === 'fulfilled' && !studentsResult.value.error
        ? studentsResult.value.data : null;
    const totalStudents = studentsData?.success
        ? (Array.isArray(studentsData.students) ? studentsData.students.length : 0)
        : 0;

    const overdueArr = overdueResult.status === 'fulfilled' && !overdueResult.value.error
        ? (overdueResult.value.data || []) : [];
    const overdueStudentCount = Array.isArray(overdueArr) ? overdueArr.length : 0;
    const totalOverdueDue = Array.isArray(overdueArr)
        ? overdueArr.reduce((acc, r) => acc + Number(r.totalDue || r.total_due || 0), 0)
        : 0;

    const leavesArr = leavesResult.status === 'fulfilled' && !leavesResult.value.error
        ? (leavesResult.value.data || []) : [];
    const pendingLeaves = leavesArr.filter(l => l.status === 'Pending').length;
    const activeLeaves = leavesArr.filter(l => l.status === 'Approved').length;

    const visitorsArr = visitorResult.status === 'fulfilled' && !visitorResult.value.error
        ? (visitorResult.value.data || []) : [];
    const pendingVisitors = visitorsArr.filter(v => v.status === 'Pending').length;
    const todayVisitors = visitorsArr.filter(v => {
        const vDate = v.visit_date;
        return vDate === todayStr || (vDate && vDate.startsWith && vDate.startsWith(todayStr));
    }).length;

    const prebookingData = prebookingResult.status === 'fulfilled' && !prebookingResult.value.error
        ? prebookingResult.value.data : null;
    const prebookingsArr = prebookingData?.success
        ? (Array.isArray(prebookingData.data) ? prebookingData.data : [])
        : [];
    const activePrebookings = prebookingsArr.filter(pb => pb.status === 'Prebooked');

    const sevenDaysFromNow = new Date(now);
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    const sevenDayStr = sevenDaysFromNow.toISOString().split('T')[0];

    const arrivingToday = activePrebookings.filter(pb => pb.shift_date === todayStr).length;
    const arrivingThisWeek = activePrebookings.filter(pb => pb.shift_date >= todayStr && pb.shift_date <= sevenDayStr).length;

    const complaintsData = complaintsResult.status === 'fulfilled' ? complaintsResult.value : null;
    const complaintsArr = Array.isArray(complaintsData?.complaints) 
        ? complaintsData.complaints 
        : (Array.isArray(complaintsData) ? complaintsData : []);
    const activeComplaints = complaintsData?.totalItems ?? complaintsArr.length;

    const allocationsArr = allocResult.status === 'fulfilled' && !allocResult.value.error
        ? (allocResult.value.data || []) : [];
    const assignedIds = new Set(assignedHostels.map(h => h.id));
    const filteredAllocations = allocationsArr.filter(a => assignedIds.has(a.hostel_id));
    const totalAllocated = filteredAllocations.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

    const expensesArr = expenseResult.status === 'fulfilled' && !expenseResult.value.error
        ? (expenseResult.value.data || []) : [];
    const filteredExpenses = expensesArr.filter(e => assignedIds.has(e.hostel_id) && e.status !== 'rejected');
    const totalSpent = filteredExpenses.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

    const followupsData = todayFollowupResult.status === 'fulfilled' && !todayFollowupResult.value.error
        ? todayFollowupResult.value.data : null;
    const todayFollowups = followupsData?.success
        ? (Array.isArray(followupsData.data) ? followupsData.data : [])
        : [];

    const attendanceData = deriveAttendancePieData(totalStudents, activeLeaves, overdueStudentCount);
    const complaintsTrend = deriveComplaintsTrendData(complaintsArr, now);

    return {
        dashData: {
            pendingLeaves,
            activeLeaves,
            pendingVisitors,
            todayVisitors,
            activeComplaints,
            overdueStudentCount,
            totalOverdueDue,
            activePrebookings: activePrebookings.length,
            arrivingToday,
            arrivingThisWeek,
            pendingEnquiries: Number(badges.enquiries_pending || 0),
            totalStudents,
            totalAllocated,
            totalSpent,
            attendanceData,
            complaintsTrend,
            todayFollowups: todayFollowups || [],
        },
        todayFollowups: todayFollowups || [],
        badges: {
            leaves: Number(badges.leaves_pending || pendingLeaves || 0),
            visitors: Number(badges.visitors_pending || pendingVisitors || 0),
            enquiries: Number(badges.enquiries_pending || 0),
            parcels: Number(badges.parcels_pending || 0),
            complaints: Number(badges.complaints_active || activeComplaints || 0),
            overdue: Number(badges.overdue_active || overdueStudentCount || 0),
        }
    };
}

/**
 * Fetches recent penalties for warden's assigned hostels
 */
export async function fetchWardenRecentPenalties(assignedHostels = []) {
    if (!assignedHostels || assignedHostels.length === 0) return [];

    try {
        const list = await getWardenPenalties(null);
        if (!Array.isArray(list)) return [];

        const sorted = [...list].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        return sorted.slice(0, 10);
    } catch (err) {
        console.error('Error fetching recent penalties for warden dashboard:', err);
        return [];
    }
}

/**
 * Verifies a scanned QR pass token for the warden
 */
export async function verifyWardenQRToken(token) {
    const { data, error } = await supabase.rpc('rpc_verify_qr_pass', { p_token: token });
    if (error) throw error;
    if (!data?.success) throw new Error(data?.message || 'Invalid or expired QR code');
    return data;
}

/**
 * Undoes a proposed penalty within the undo window
 */
export async function undoWardenPenalty(penaltyId) {
    try {
        const { data, error } = await supabase.rpc('rpc_undo_penalty', { p_penalty_id: penaltyId });
        if (error) throw error;
        return data;
    } catch (err) {
        // Fallback: Delete proposed penalty directly
        const { error: delErr } = await supabase
            .from('tenant_penalties')
            .delete()
            .eq('id', penaltyId)
            .eq('status', 'proposed');
        if (delErr) throw delErr;
        return { success: true };
    }
}
