import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { 
    FileText, Plus, Trash2, Edit3, Check, X, Eye, Save, 
    RotateCcw, Building, Scale, AlertCircle, AlertTriangle, CheckCircle2, XCircle,
    ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Calendar, ShieldCheck, ShieldAlert, Clock, MapPin, UserCheck, DollarSign, Lock,
    User, Search, Send, Loader2, CalendarCheck, ArrowRight, History, DoorClosed, Layers, Maximize2, ZoomIn
} from 'lucide-react';
import { 
    SearchNormal1,
    Send2,
    Calendar as CalendarIcon,
    House,
    User as UserIcon,
    Call,
    Location,
    Building as BuildingIcon,
    Wallet2,
    ShieldTick,
    Clock as ClockIcon,
    TickCircle,
    CloseCircle,
    SecuritySafe,
    ShieldSecurity,
    Tag
} from 'iconsax-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import { hostelService } from '@/services/hostelService';
import { useSubscription } from '@/context/SubscriptionContext';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import ConfirmationModal from '@/components/ConfirmationModal';
import AgreementPreviewModal from '../components/rent-agreement/AgreementPreviewModal';
import { getAdminHostelSettings } from '@/services/settingsService';

import { DEFAULT_PREDEFINED_CONFIG, DEFAULT_CLAUSES } from '../constants/rentAgreementConstants';
import { isValidUUID, calculateAgreementEndDate, formatDateDisplay } from '../utils/rentAgreementUtils';


export default function AdminRentAgreement() {
    const { hostels, userName, logout } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const managedHostels = hostels?.filter(h => isHostelManaged(h.id)) || [];
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [selectedHostelId, setSelectedHostelId] = useState(null);

    // AI KYC Verification Audit Modal State
    const [selectedKycModal, setSelectedKycModal] = useState({ isOpen: false, item: null });
    const [updatingKycStatus, setUpdatingKycStatus] = useState(false);
    const [isKycImageLoading, setIsKycImageLoading] = useState(true);
    const [isFullScreenImageOpen, setIsFullScreenImageOpen] = useState(false);


    // UUID validator helper to prevent 400 Bad Request errors on mock/non-UUID hostel IDs
    const isValidUUID = (id) => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    
    // Confirmation Modal state
    const [confirmModalConfig, setConfirmModalConfig] = useState({
        isOpen: false,
        title: '',
        message: '',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        isDestructive: true,
        onConfirm: null
    });

    const triggerConfirm = ({ title, message, confirmText, cancelText, isDestructive, onConfirm }) => {
        setConfirmModalConfig({
            isOpen: true,
            title,
            message,
            confirmText: confirmText || 'Confirm',
            cancelText: cancelText || 'Cancel',
            isDestructive: isDestructive !== false,
            onConfirm: () => {
                setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
                if (onConfirm) onConfirm();
            }
        });
    };
    
    // Per-hostel data stores
    const [hostelConfigs, setHostelConfigs] = useState({});
    const [hostelAgreements, setHostelAgreements] = useState({});
    
    // UI & Mode states
    const [activeTab, setActiveTab] = useState('policies'); // 'policies' | 'assign'
    const [editingClauseId, setEditingClauseId] = useState(null);
    const [editForm, setEditForm] = useState({ title: '', content: '' });
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newClauseForm, setNewClauseForm] = useState({ title: '', content: '' });
    const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
    const [selectedPreviewAgreement, setSelectedPreviewAgreement] = useState(null);
    const [toast, setToast] = useState(null);
    const [isSaving, setIsSaving] = useState(false);

    // Student Aava ID Assign states & Date calculation states
    const [searchAavaId, setSearchAavaId] = useState('');
    const [isSearchingStudent, setIsSearchingStudent] = useState(false);
    const [foundStudent, setFoundStudent] = useState(null);
    const [assignedAgreements, setAssignedAgreements] = useState({});
    const [isAssigning, setIsAssigning] = useState(false);
    
    // Edge case overlap states
    const [sameHostelOverlap, setSameHostelOverlap] = useState(null);
    const [externalHostelOverlap, setExternalHostelOverlap] = useState(null);
    const [isSameHostelAck, setIsSameHostelAck] = useState(false);
    const [isExternalHostelAck, setIsExternalHostelAck] = useState(false);

    // Derived helpers
    const currentConfig = (selectedHostelId && hostelConfigs[selectedHostelId]) || DEFAULT_PREDEFINED_CONFIG;
    const currentClauses = (selectedHostelId && hostelAgreements[selectedHostelId]) || [];
    const currentAssigned = (selectedHostelId && assignedAgreements[selectedHostelId]) || [];
    const currentHostel = hostels?.find(h => h.id === selectedHostelId);

    // Pagination States for Linked Student Agreements (25 items per page)
    const [assignedPage, setAssignedPage] = useState(1);
    const ASSIGNED_PER_PAGE = 25;

    // Reset page to 1 whenever selected hostel property changes
    useEffect(() => {
        setAssignedPage(1);
    }, [selectedHostelId]);

    const totalAssignedPages = Math.ceil(currentAssigned.length / ASSIGNED_PER_PAGE) || 1;

    const paginatedAssigned = useMemo(() => {
        const startIndex = (assignedPage - 1) * ASSIGNED_PER_PAGE;
        return currentAssigned.slice(startIndex, startIndex + ASSIGNED_PER_PAGE);
    }, [currentAssigned, assignedPage]);

    // Agreement Date & Rent Capture States
    const [assignStartDate, setAssignStartDate] = useState('');
    const [assignEndDate, setAssignEndDate] = useState('');
    const [assignRentAmount, setAssignRentAmount] = useState('');

    // Room & Floor Allocation States for Student Contract
    const [allocHostelId, setAllocHostelId] = useState('');
    const [allocFloorId, setAllocFloorId] = useState('');
    const [allocRoomId, setAllocRoomId] = useState('');
    const [allocRoomNumber, setAllocRoomNumber] = useState('');
    const [allocFloors, setAllocFloors] = useState([]);
    const [allocRooms, setAllocRooms] = useState([]);
    const [isLoadingStructure, setIsLoadingStructure] = useState(false);

    useEffect(() => {
        if (foundStudent) {
            const todayStr = new Date().toISOString().split('T')[0];
            const initialValidity = currentConfig.validity_months || '11 Months';
            setAssignStartDate(todayStr);
            setAssignEndDate(calculateAgreementEndDate(todayStr, initialValidity));
            if (foundStudent.active_pre_booking?.hostel_id) {
                setAllocHostelId(foundStudent.active_pre_booking.hostel_id);
            } else if (selectedHostelId) {
                setAllocHostelId(selectedHostelId);
            }
            setAllocRoomNumber(foundStudent.room_number || '');
            
            const initialRent = foundStudent.rent_amount || foundStudent.active_pre_booking?.amount || foundStudent.monthly_rent || '';
            setAssignRentAmount(initialRent ? initialRent.toString() : '');
        }
    }, [foundStudent, currentConfig.validity_months, selectedHostelId, hostels]);

    useEffect(() => {
        if (allocHostelId) {
            const fetchStructure = async () => {
                setIsLoadingStructure(true);
                try {
                    const data = await hostelService.getHostelDetails(allocHostelId);
                    if (data && data.floors) {
                        const fls = data.floors.map(f => ({ id: f.id, name: f.name }));
                        setAllocFloors(fls);
                        // Per user request, do not auto-select any floor or room
                        setAllocFloorId('');

                        let rms = [];
                        data.floors.forEach(f => {
                            if (f.rooms) {
                                f.rooms.forEach(r => {
                                    rms.push({ ...r, floor_id: f.id });
                                });
                            }
                        });
                        setAllocRooms(rms);
                    }
                } catch (err) {
                    console.error("Error fetching hostel infrastructure via RPC:", err);
                } finally {
                    setIsLoadingStructure(false);
                }
            };
            fetchStructure();
        } else {
            setAllocFloors([]);
            setAllocRooms([]);
            setAllocFloorId('');
            setAllocRoomId('');
        }
    }, [allocHostelId]);

    // Auto-fetch & autofill agreed monthly rent whenever allocated room changes or structure loads
    useEffect(() => {
        const autoFetchRoomRent = async () => {
            if (!allocRoomId || !allocRooms || allocRooms.length === 0) return;
            const targetRoom = allocRooms.find(r => r.id === allocRoomId);
            if (targetRoom) {
                if (targetRoom.room_number) setAllocRoomNumber(targetRoom.room_number);
                try {
                    const rStruct = await hostelService.getRentStructure(
                        allocHostelId || selectedHostelId,
                        targetRoom.room_type,
                        targetRoom.capacity
                    );
                    if (rStruct?.monthly_rent) {
                        setAssignRentAmount(rStruct.monthly_rent.toString());
                    } else if (targetRoom.monthly_rent) {
                        setAssignRentAmount(targetRoom.monthly_rent.toString());
                    }
                } catch (err) {
                    console.error("Auto-fetch room rent error:", err);
                }
            }
        };
        autoFetchRoomRent();
    }, [allocRoomId, allocHostelId, allocRooms, selectedHostelId]);

    const handleRoomSelect = async (roomId) => {
        setAllocRoomId(roomId);
    };

    const handleStartDateChange = (newDate) => {
        setAssignStartDate(newDate);
        setAssignEndDate(calculateAgreementEndDate(newDate, currentConfig?.validity_months || '11 Months'));
    };

    // Rent Agreement settings status per hostel (from admin_hostel_settings via RPC)
    const [hostelSettingsMap, setHostelSettingsMap] = useState({});
    const [settingsLoaded, setSettingsLoaded] = useState(false);

    // Fetch admin hostel settings via RPC to follow rent agreement enabled/disabled status
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const data = await getAdminHostelSettings();
                if (data && Array.isArray(data)) {
                    const map = {};
                    data.forEach(item => {
                        map[item.hostel_id] = item.rent_agreement_enabled || false;
                    });
                    setHostelSettingsMap(map);
                }
            } catch (err) {
                console.error("Error fetching admin hostel settings:", err);
            } finally {
                setSettingsLoaded(true);
            }
        };
        fetchSettings();
    }, [hostels]);

    // Realtime listener for admin_hostel_settings updates
    useEffect(() => {
        const channel = supabase
            .channel('admin_hostel_settings_rent_agreement')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'admin_hostel_settings' },
                (payload) => {
                    if (payload.new && payload.new.hostel_id && typeof payload.new.rent_agreement_enabled === 'boolean') {
                        setHostelSettingsMap(prev => ({
                            ...prev,
                            [payload.new.hostel_id]: payload.new.rent_agreement_enabled
                        }));
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const enabledHostels = hostels?.filter(h => isHostelManaged(h.id) && hostelSettingsMap[h.id] === true) || [];

    // Do not auto-select hostel initially as requested by user
    // Require admin to manually select a hostel first before proceeding
    useEffect(() => {
        // We removed the auto-selection logic to enforce manual selection
    }, [hostels, hostelSettingsMap, settingsLoaded]);

    // Fetch hostel agreement data (RPC + clean fallbacks)
    const fetchHostelAgreementData = useCallback(async () => {
        if (!selectedHostelId) return;
        const selectedHostel = hostels?.find(h => h.id === selectedHostelId);
        const hostelName = selectedHostel?.name || 'Property';

        // Skip RPC for non-UUID mock hostels to prevent 400 Bad Request errors
        if (!isValidUUID(selectedHostelId)) return;

        try {
            // Call main RPC to get config, clauses, and linked students
            const { data, error } = await supabase.rpc('rpc_get_rent_agreement_settings', {
                p_hostel_id: selectedHostelId
            });

            if (!error && data && data.success) {
                // Set config from database
                if (data.config) {
                    setHostelConfigs(prev => ({
                        ...prev,
                        [selectedHostelId]: {
                            ...DEFAULT_PREDEFINED_CONFIG,
                            ...data.config,
                            signatory_name: data.config.signatory_name || `${hostelName} Manager`
                        }
                    }));
                }
                // Set clauses from database
                if (Array.isArray(data.clauses) && data.clauses.length > 0) {
                    setHostelAgreements(prev => ({
                        ...prev,
                        [selectedHostelId]: data.clauses.map(cl => ({
                            id: cl.id || `${selectedHostelId}-clause-${cl.display_order}`,
                            title: cl.title,
                            content: cl.content,
                            display_order: cl.display_order,
                            autoLink: cl.auto_link || null,
                            isActive: cl.is_active !== false
                        }))
                    }));
                } else {
                    const customizedClauses = DEFAULT_CLAUSES.map((c, idx) => ({
                        ...c,
                        id: `${selectedHostelId}-clause-${idx + 1}`
                    }));
                    setHostelAgreements(prev => ({
                        ...prev,
                        [selectedHostelId]: customizedClauses
                    }));
                }
                // Set assignments from database
                if (Array.isArray(data.assignments)) {
                    setAssignedAgreements(prev => ({
                        ...prev,
                        [selectedHostelId]: data.assignments.map(a => ({
                            id: a.id,
                            student_id: a.tenant_id,
                            aava_id: a.aava_id,
                            full_name: a.full_name,
                            room_number: a.room_number || 'Not Assigned',
                            phone: a.phone || '',
                            father_name: a.father_name || 'N/A',
                            father_mobile: a.father_mobile || 'N/A',
                            permanent_address: a.permanent_address || 'N/A',
                            prebooking_amount: a.prebooking_amount || 500,
                            monthly_rent: a.monthly_rent,
                            rent_amount: a.monthly_rent ? `₹${Number(a.monthly_rent).toLocaleString()}` : (a.rent_amount || 'N/A'),
                            assigned_at: a.assigned_at ? formatDateDisplay(a.assigned_at) : new Date().toLocaleDateString('en-GB'),
                            start_date: a.start_date ? formatDateDisplay(a.start_date) : (a.assigned_at ? formatDateDisplay(a.assigned_at) : new Date().toLocaleDateString('en-GB')),
                            valid_until: a.valid_until ? formatDateDisplay(a.valid_until) : '',
                            validity_months: a.validity_months || '11 Months',
                            status: a.status || 'Pending Signature',
                            booking_source: a.booking_source,
                            prebooking_id: a.prebooking_id,
                            signed_at: a.signed_at,
                            signature_url: a.signature_url,
                            id_proof_url: a.id_proof_url || null,
                            extracted_name: a.extracted_name || null,
                            extracted_dob: a.extracted_dob || null,
                            extracted_aadhaar_last4: a.extracted_aadhaar_last4 || null,
                            ai_verification_score: a.ai_verification_score || null,
                            ai_verification_status: a.ai_verification_status || null,
                            ai_discrepancy_notes: a.ai_discrepancy_notes || null,
                            early_checkout_reason: a.early_checkout_reason || null,
                            custom_snapshot: a.custom_snapshot
                        }))
                    }));
                }
                return;
            }
        } catch (rpcErr) {
            // Migration fallback
        }

        // Direct table queries if RPC is not available yet
        try {
            const { data: configRow } = await supabase.from('rent_agreement_configs').select('*').eq('hostel_id', selectedHostelId).maybeSingle();
            const { data: clausesRows } = await supabase.from('rent_agreement_clauses').select('*').eq('hostel_id', selectedHostelId).order('display_order', { ascending: true });
            const { data: assignRows } = await supabase.from('tenant_rent_agreements').select('*').eq('hostel_id', selectedHostelId).order('assigned_at', { ascending: false });

            if (configRow) {
                setHostelConfigs(prev => ({
                    ...prev,
                    [selectedHostelId]: { ...DEFAULT_PREDEFINED_CONFIG, ...configRow }
                }));
            } else if (!hostelConfigs[selectedHostelId]) {
                setHostelConfigs(prev => ({
                    ...prev,
                    [selectedHostelId]: { ...DEFAULT_PREDEFINED_CONFIG, signatory_name: `${hostelName} Manager` }
                }));
            }

            if (clausesRows && clausesRows.length > 0) {
                setHostelAgreements(prev => ({
                    ...prev,
                    [selectedHostelId]: clausesRows.map(cl => ({
                        id: cl.id,
                        title: cl.title,
                        content: cl.content,
                        display_order: cl.display_order,
                        autoLink: cl.auto_link || null,
                        isActive: cl.is_active !== false
                    }))
                }));
            } else if (!hostelAgreements[selectedHostelId]) {
                const customizedClauses = DEFAULT_CLAUSES.map((c, idx) => {
                    let content = c.content;
                    if (c.id === 'clause-1') {
                        content = `${hostelName} ka monthly room rent aur mess fee strictly har mahine ki 5 tarikh ya usse pehle pay karna compulsory hai. Payment late hone par property rules ke hisab se late fee lagai jayegi.`;
                    }
                    return { ...c, id: `${selectedHostelId}-clause-${idx + 1}` };
                });
                setHostelAgreements(prev => ({ ...prev, [selectedHostelId]: customizedClauses }));
            }

            if (assignRows) {
                setAssignedAgreements(prev => ({
                    ...prev,
                    [selectedHostelId]: assignRows.map(a => ({
                        id: a.id,
                        student_id: a.tenant_id,
                        aava_id: a.aava_id,
                        full_name: a.full_name,
                        room_number: a.room_number || 'Not Assigned',
                        phone: a.phone || '',
                        monthly_rent: a.monthly_rent,
                        rent_amount: a.monthly_rent ? `₹${Number(a.monthly_rent).toLocaleString()}` : (a.rent_amount || 'N/A'),
                        assigned_at: a.assigned_at || new Date().toLocaleDateString('en-GB'),
                        valid_until: a.valid_until || '',
                        validity_months: a.validity_months || '11 Months',
                        status: a.status || 'Pending Signature',
                        booking_source: a.booking_source,
                        prebooking_id: a.prebooking_id,
                        signed_at: a.signed_at,
                        signature_url: a.signature_url,
                        id_proof_url: a.id_proof_url,
                        extracted_name: a.extracted_name,
                        extracted_dob: a.extracted_dob,
                        extracted_aadhaar_last4: a.extracted_aadhaar_last4,
                        ai_verification_score: a.ai_verification_score,
                        ai_verification_status: a.ai_verification_status,
                        ai_discrepancy_notes: a.ai_discrepancy_notes,
                        custom_snapshot: a.custom_snapshot
                    }))
                }));
            } else if (!assignedAgreements[selectedHostelId]) {
                setAssignedAgreements(prev => ({ ...prev, [selectedHostelId]: [] }));
            }
            return;
        } catch (dbErr) {
            // Table query fallback
        }

        if (!hostelConfigs[selectedHostelId]) {
            setHostelConfigs(prev => ({
                ...prev,
                [selectedHostelId]: { ...DEFAULT_PREDEFINED_CONFIG, signatory_name: `${hostelName} Manager` }
            }));
        }
        if (!hostelAgreements[selectedHostelId]) {
            const customizedClauses = DEFAULT_CLAUSES.map((c, idx) => {
                let content = c.content;
                if (c.id === 'clause-1') {
                    content = `${hostelName} ka monthly room rent aur mess fee strictly har mahine ki 5 tarikh ya usse pehle pay karna compulsory hai. Payment late hone par property rules ke hisab se late fee lagai jayegi.`;
                }
                return { ...c, id: `${selectedHostelId}-clause-${idx + 1}` };
            });
            setHostelAgreements(prev => ({ ...prev, [selectedHostelId]: customizedClauses }));
        }
        if (!assignedAgreements[selectedHostelId]) {
            setAssignedAgreements(prev => ({ ...prev, [selectedHostelId]: [] }));
        }
    }, [selectedHostelId, hostels, hostelConfigs, hostelAgreements, assignedAgreements]);

    // Initialize data when a hostel is selected
    useEffect(() => {
        fetchHostelAgreementData();
    }, [selectedHostelId, hostels]);

    const showToast = useCallback((message, type = 'success') => {
        setToast({ message, type });
    }, []);

    const handleCloseToast = useCallback(() => {
        setToast(null);
    }, []);

    // Student Search by AAVA ID / Name / Prebooking handler
    const handleSearchStudent = async (e) => {
        if (e) e.preventDefault();
        const searchInput = searchAavaId.trim();
        if (!selectedHostelId) {
            showToast('Please select a property (hostel) first before searching for a student.', 'warning');
            return;
        }

        if (!searchInput) {
            showToast('Please enter a valid Student Aava ID, Name, Mobile or Prebooking Reference', 'warning');
            return;
        }
        setIsSearchingStudent(true);
        setFoundStudent(null);
        setSameHostelOverlap(null);
        setExternalHostelOverlap(null);
        setIsSameHostelAck(false);
        setIsExternalHostelAck(false);
        setAllocFloorId('');
        setAllocRoomId('');
        setAllocRoomNumber('');

        const queryTerm = searchInput.toUpperCase();
        // Restrict search to only the manually selected hostel
        const adminHostelIds = selectedHostelId ? [selectedHostelId] : [];

        try {
            let studentObj = null;
            let activePreBooking = null;

            // Helper to resolve profile photo URL from supabase storage
            const resolveStudentPhotoUrl = async (rawPath) => {
                if (!rawPath || typeof rawPath !== 'string') return null;
                if (rawPath.startsWith('http://') || rawPath.startsWith('https://') || rawPath.startsWith('data:image')) {
                    return rawPath;
                }
                const cleanPath = rawPath.replace(/^\/?tenant_public\//, '');
                try {
                    const { data: sData, error: sErr } = await supabase.storage
                        .from('tenant_public')
                        .createSignedUrl(cleanPath, 3600 * 24);
                    if (!sErr && sData?.signedUrl) {
                        return sData.signedUrl;
                    }
                    const { data: pData } = supabase.storage
                        .from('tenant_public')
                        .getPublicUrl(cleanPath);
                    return pData?.publicUrl || null;
                } catch (err) {
                    console.warn('Could not resolve photo URL:', cleanPath, err);
                    return null;
                }
            };

            // 1. Try search in tenants table by AAVA ID, Name, or Mobile
            const { data: tenantRows } = await supabase
                .from('tenants')
                .select('*')
                .or(`aava_id.ilike.%${queryTerm}%,full_name.ilike.%${searchInput}%,mobile.ilike.%${searchInput}%`)
                .limit(1);

            if (tenantRows && tenantRows.length > 0) {
                const row = tenantRows[0];

                // Resolve profile photo from tenants table, stays table, or storage
                let rawPhoto = row.profile_photo_url || row.photo_url || row.avatar_url || row.student_photo_url || null;
                if (!rawPhoto && row.id) {
                    try {
                        const { data: stayRows } = await supabase
                            .from('stays')
                            .select('profile_photo_url')
                            .eq('tenant_id', row.id)
                            .not('profile_photo_url', 'is', null)
                            .order('created_at', { ascending: false })
                            .limit(1);
                        if (stayRows && stayRows.length > 0 && stayRows[0].profile_photo_url) {
                            rawPhoto = stayRows[0].profile_photo_url;
                        }
                    } catch (e) {
                        // ignore
                    }
                }
                if (!rawPhoto && row.aava_id) {
                    try {
                        const { data: stayRows } = await supabase
                            .from('stays')
                            .select('profile_photo_url')
                            .eq('local_tenant_id', row.aava_id)
                            .not('profile_photo_url', 'is', null)
                            .order('created_at', { ascending: false })
                            .limit(1);
                        if (stayRows && stayRows.length > 0 && stayRows[0].profile_photo_url) {
                            rawPhoto = stayRows[0].profile_photo_url;
                        }
                    } catch (e) {
                        // ignore
                    }
                }
                if (!rawPhoto && (row.aava_id || row.id)) {
                    try {
                        const folder = row.aava_id || row.id;
                        const { data: fileList } = await supabase.storage.from('tenant_public').list(folder);
                        if (fileList && fileList.length > 0) {
                            const photoFile = fileList.find(f => f.name && !f.name.startsWith('.'));
                            if (photoFile) {
                                rawPhoto = `${folder}/${photoFile.name}`;
                            }
                        }
                    } catch (e) {
                        // ignore
                    }
                }

                const resolvedPhotoUrl = await resolveStudentPhotoUrl(rawPhoto);

                studentObj = {
                    id: row.id,
                    aava_id: row.aava_id || queryTerm,
                    full_name: row.full_name || 'Student Name',
                    room_number: row.room_number || 'Not Assigned',
                    phone: row.phone || row.mobile || '',
                    father_name: row.father_name || row.guardian_1_name || 'N/A',
                    father_mobile: row.father_mobile || row.guardian_1_mobile || 'N/A',
                    permanent_address: row.permanent_address || row.address || 'N/A',
                    profile_photo_url: resolvedPhotoUrl
                };

                // Check if this tenant has an active prebooking in any of admin's hostels
                if (adminHostelIds.length > 0) {
                    const emailCond = row.email ? `tenant_email.eq.${row.email}` : null;
                    const mobileVal = row.phone || row.mobile;
                    const mobileCond = mobileVal ? `tenant_mobile.eq.${mobileVal}` : null;
                    const pbOrFilter = [emailCond, mobileCond].filter(Boolean).join(',');

                    if (pbOrFilter) {
                        const { data: pbRows } = await supabase
                            .from('pre_bookings')
                            .select('*, hostels(name), rooms(room_number), floors(name)')
                            .eq('status', 'Prebooked')
                            .or(pbOrFilter)
                            .in('hostel_id', adminHostelIds)
                            .limit(1);

                        if (pbRows && pbRows.length > 0) {
                            const pb = pbRows[0];
                            activePreBooking = {
                                id: pb.id,
                                reference_id: pb.reference_id,
                                hostel_id: pb.hostel_id,
                                hostel_name: pb.hostels?.name || 'Property',
                                floor_id: pb.floor_id,
                                room_id: pb.room_id,
                                room_number: pb.rooms?.room_number || 'Assigned Room',
                                amount: pb.amount,
                                status: pb.status || 'Prebooked',
                                shift_date: pb.shift_date
                            };
                        }
                    }
                }
            }

            // 2. If not found in tenants, search directly in pre_bookings table by Name, Mobile, Email, or Reference ID
            if (!studentObj && adminHostelIds.length > 0) {
                const { data: pbOnlyRows } = await supabase
                    .from('pre_bookings')
                    .select('*, hostels(name), rooms(room_number), floors(name)')
                    .eq('status', 'Prebooked')
                    .in('hostel_id', adminHostelIds)
                    .or(`reference_id.ilike.%${queryTerm}%,tenant_name.ilike.%${searchInput}%,tenant_mobile.ilike.%${searchInput}%,tenant_email.ilike.%${searchInput}%`)
                    .limit(1);

                if (pbOnlyRows && pbOnlyRows.length > 0) {
                    const pb = pbOnlyRows[0];
                    activePreBooking = {
                        id: pb.id,
                        reference_id: pb.reference_id,
                        hostel_id: pb.hostel_id,
                        hostel_name: pb.hostels?.name || 'Property',
                        floor_id: pb.floor_id,
                        room_id: pb.room_id,
                        room_number: pb.rooms?.room_number || 'Assigned Room',
                        amount: pb.amount,
                        status: pb.status || 'Prebooked',
                        shift_date: pb.shift_date
                    };

                    let rawPbPhoto = pb.profile_photo_url || pb.photo_url || pb.tenant_photo_url || null;
                    const resolvedPbPhotoUrl = await resolveStudentPhotoUrl(rawPbPhoto);

                    studentObj = {
                        id: pb.id,
                        aava_id: pb.reference_id || 'PREBOOKED',
                        full_name: pb.tenant_name,
                        room_number: pb.rooms?.room_number || 'Prebooked Room',
                        phone: pb.tenant_mobile,
                        father_name: pb.prebooker_name ? `${pb.prebooker_name} (Prebooker)` : 'N/A',
                        father_mobile: pb.prebooker_mobile || 'N/A',
                        permanent_address: 'N/A (Prebooked Tenant)',
                        rent_amount: pb.amount || '',
                        profile_photo_url: resolvedPbPhotoUrl
                    };
                }
            }

            if (studentObj) {
                if (activePreBooking) {
                    studentObj.active_pre_booking = activePreBooking;
                    studentObj.room_number = activePreBooking.room_number || studentObj.room_number;
                    studentObj.rent_amount = activePreBooking.amount || studentObj.rent_amount || '';
                    if (activePreBooking.hostel_id) setAllocHostelId(activePreBooking.hostel_id);
                    if (activePreBooking.floor_id) setAllocFloorId(activePreBooking.floor_id);
                    if (activePreBooking.room_id) setAllocRoomId(activePreBooking.room_id);
                    if (activePreBooking.room_number) setAllocRoomNumber(activePreBooking.room_number);
                } else {
                    // Verified tenant without prebooking - default hostel selection to currently active hostel
                    if (selectedHostelId) setAllocHostelId(selectedHostelId);
                }
                if (selectedHostelId) {
                    // Check for same hostel overlap (Amendment Case)
                    const { data: sameData } = await supabase.rpc('rpc_check_same_hostel_active_agreement', {
                        p_aava_id: studentObj.aava_id,
                        p_hostel_id: selectedHostelId
                    });
                    if (sameData?.has_active) {
                        setSameHostelOverlap(sameData);
                    }

                    // Check for external hostel overlap (Inter-hostel transfer case)
                    const { data: extData } = await supabase.rpc('rpc_check_external_active_agreement', {
                        p_aava_id: studentObj.aava_id,
                        p_current_hostel_id: selectedHostelId
                    });
                    if (extData?.has_external) {
                        setExternalHostelOverlap(extData);
                    }
                }

                setFoundStudent(studentObj);
            } else {
                showToast('Student Not Found! No prebooked or registered student matches this search.', 'warning');
                setFoundStudent(null);
            }
        } catch (err) {
            console.error("Search student error:", err);
            showToast('Error searching student. Please check input and try again.', 'error');
            setFoundStudent(null);
        } finally {
            setIsSearchingStudent(false);
        }
    };

    // Assign / Link Agreement to Student via RPC
    const handleAssignAgreement = async () => {
        if (!foundStudent) return;

        // Validation for overlap acks
        if (sameHostelOverlap && !isSameHostelAck) {
            showToast('Please acknowledge the active rent agreement in this hostel to proceed with the amendment.', 'warning');
            return;
        }
        if (externalHostelOverlap && !isExternalHostelAck) {
            showToast('Please acknowledge that the student has an active agreement in another hostel before proceeding.', 'warning');
            return;
        }

        setIsAssigning(true);
        try {
            const finalStartDate = assignStartDate || new Date().toISOString().split('T')[0];
            const finalEndDate = assignEndDate || calculateAgreementEndDate(finalStartDate, currentConfig?.validity_months || '11 Months');
            const finalRoomNumber = allocRoomNumber || foundStudent.room_number || 'Unassigned';
            const finalHostelId = allocHostelId || selectedHostelId;

            const todayStr = new Date().toISOString().split('T')[0];
            const newAssignment = {
                id: `assign-${Date.now()}`,
                student_id: foundStudent.id,
                aava_id: foundStudent.aava_id,
                full_name: foundStudent.full_name,
                room_number: finalRoomNumber,
                phone: foundStudent.phone,
                father_name: foundStudent.father_name || 'N/A',
                father_mobile: foundStudent.father_mobile || 'N/A',
                permanent_address: foundStudent.permanent_address || 'N/A',
                prebooking_amount: foundStudent.active_pre_booking?.amount || 500,
                monthly_rent: assignRentAmount ? Number(assignRentAmount) : null,
                rent_amount: assignRentAmount ? `₹${Number(assignRentAmount).toLocaleString()}` : 'N/A',
                assigned_at: formatDateDisplay(todayStr),
                start_date: formatDateDisplay(finalStartDate),
                valid_until: formatDateDisplay(finalEndDate),
                validity_months: currentConfig?.validity_months || '11 Months',
                status: 'Pending Signature',
                booking_source: foundStudent.active_pre_booking ? 'Prebooking' : 'Direct Entry',
                hostel_id: finalHostelId
            };

            let rpcSuccess = false;
            // Call RPC rpc_assign_rent_agreement_to_student if hostelId is valid UUID
            if (isValidUUID(finalHostelId)) {
                try {
                    if (sameHostelOverlap) {
                        // Call amendment RPC
                        const { data, error } = await supabase.rpc('rpc_amend_rent_agreement', {
                            p_parent_agreement_id: sameHostelOverlap.id,
                            p_hostel_id: finalHostelId,
                            p_aava_id: foundStudent.aava_id,
                            p_new_room_number: finalRoomNumber,
                            p_new_monthly_rent: assignRentAmount ? Number(assignRentAmount) : null,
                            p_amendment_reason: 'Room Transfer'
                        });
                        
                        if (!error && data && data.success && data.amendment) {
                            newAssignment.id = data.amendment.id;
                            rpcSuccess = true;
                        } else {
                            console.error('Amendment failed:', error || data?.error);
                        }
                    } else {
                        const { data: assignRes, error: assignErr } = await supabase.rpc('rpc_assign_rent_agreement_to_student', {
                            p_hostel_id: finalHostelId,
                            p_tenant_id: isValidUUID(foundStudent.id) ? foundStudent.id : null,
                            p_aava_id: foundStudent.aava_id,
                            p_full_name: foundStudent.full_name,
                            p_room_number: finalRoomNumber,
                            p_phone: foundStudent.phone,
                            p_monthly_rent: assignRentAmount ? Number(assignRentAmount) : null,
                            p_validity_months: currentConfig?.validity_months || '11 Months',
                            p_start_date: finalStartDate,
                            p_valid_until: new Date(finalEndDate).toISOString(),
                            p_prebooking_id: foundStudent.active_pre_booking?.id || null
                        });

                        if (!assignErr && assignRes && assignRes.assignment) {
                            newAssignment.id = assignRes.assignment.id;
                            rpcSuccess = true;
                        }
                    }
                } catch (dbErr) {
                    // Table/RPC fallback
                }
            }

            setAssignedAgreements(prev => ({
                ...prev,
                [selectedHostelId]: [newAssignment, ...(prev[selectedHostelId] || [])]
            }));

            if (rpcSuccess) {
                showToast(`Rent agreement link generated and sent to ${foundStudent.full_name} (${foundStudent.aava_id})!`, 'success');
            } else {
                showToast(`Rent agreement link generated for ${foundStudent.full_name}!`, 'success');
            }
            setFoundStudent(null);
            setSearchAavaId('');
        } catch (err) {
            showToast('Failed to assign agreement', 'error');
        } finally {
            setIsAssigning(false);
        }
    };

    // Revoke agreement via custom ConfirmationModal
    const handleRevokeAssignment = (assignId) => {
        triggerConfirm({
            title: 'Revoke Rent Agreement?',
            message: 'Are you sure you want to revoke this digital agreement link? The student will no longer be able to accept or sign it.',
            confirmText: 'Yes, Revoke',
            isDestructive: true,
            onConfirm: async () => {
                if (isValidUUID(selectedHostelId)) {
                    try {
                        await supabase.rpc('rpc_revoke_student_agreement', {
                            p_assignment_id: assignId,
                            p_hostel_id: selectedHostelId
                        });
                    } catch (err) {
                        // Safe fallback
                    }
                }
                setAssignedAgreements(prev => ({
                    ...prev,
                    [selectedHostelId]: (prev[selectedHostelId] || []).filter(a => a.id !== assignId)
                }));
                showToast('Agreement link revoked successfully!', 'info');
            }
        });
    };

    // Config input handler with automatic sync into linked rule points
    const handleConfigChange = (field, value) => {
        // 1. Update config value
        setHostelConfigs(prev => ({
            ...prev,
            [selectedHostelId]: {
                ...prev[selectedHostelId],
                [field]: value
            }
        }));

        // 2. Automatically sync wording into corresponding rule points
        setHostelAgreements(prev => {
            const clauses = prev[selectedHostelId] || [];
            const updatedClauses = clauses.map(c => {
                if (c.autoLink === field) {
                    let updatedContent = c.content;
                    if (field === 'validity_months') {
                        updatedContent = `Ye stay agreement check-in ki tarikh se ${value} ke lock-in period ke liye valid aur binding rahega. Agar resident lock-in period pura hone se pehle room khali karta hai (early termination), toh security deposit wapas nahi milega (forfeiture ho jayega).`;
                    } else if (field === 'notice_period_days') {
                        updatedContent = `Room khali karne ya stay terminate karne se pehle resident ko kam se kam ${value} management ko dena mandatory hai. Agar bina proper notice period diye room khali kiya jata hai, toh security deposit se rent deduct kar liya jayega.`;
                    } else if (field === 'jurisdiction_city') {
                        updatedContent = `Is agreement se juda koi bhi legal dispute ya claim applicable laws ke under solve hoga, aur sabhi kanooni mamle ${value || 'Local City Court Jurisdiction'} ke courts ke exclusive jurisdiction me aayenge.`;
                    }
                    return { ...c, content: updatedContent };
                }
                return c;
            });
            return {
                ...prev,
                [selectedHostelId]: updatedClauses
            };
        });

        showToast('Variable updated and linked rule point auto-synced! Click "Save All Settings" to persist.', 'info');
    };

    // Handlers for clauses
    const handleStartEdit = (clause) => {
        setEditingClauseId(clause.id);
        setEditForm({
            title: clause.title,
            content: clause.content
        });
    };

    const handleCancelEdit = () => {
        setEditingClauseId(null);
        setEditForm({ title: '', content: '' });
    };

    const handleSaveEdit = async (clauseId) => {
        if (!editForm.title.trim() || !editForm.content.trim()) {
            showToast('Title and description cannot be empty.', 'error');
            return;
        }

        const targetClause = currentClauses.find(c => c.id === clauseId);
        const isDbId = clauseId && !clauseId.toString().includes('-clause-');

        let rpcSuccess = false;
        // Call RPC rpc_upsert_rent_agreement_clause
        try {
            const { error } = await supabase.rpc('rpc_upsert_rent_agreement_clause', {
                p_id: isDbId ? clauseId : null,
                p_hostel_id: selectedHostelId,
                p_title: editForm.title.trim(),
                p_content: editForm.content.trim(),
                p_display_order: targetClause ? targetClause.display_order : 1,
                p_auto_link: targetClause ? targetClause.autoLink : null
            });
            if (!error) rpcSuccess = true;
        } catch (err) {
            // Safe fallback
        }

        setHostelAgreements(prev => ({
            ...prev,
            [selectedHostelId]: prev[selectedHostelId].map(c => 
                c.id === clauseId 
                    ? { ...c, title: editForm.title.trim(), content: editForm.content.trim() } 
                    : c
            )
        }));
        setEditingClauseId(null);
        if (rpcSuccess) {
            showToast('Agreement rule updated successfully!', 'success');
        } else {
            showToast('Agreement rule updated!', 'success');
        }
    };

    const handleDeleteClause = (clauseId) => {
        triggerConfirm({
            title: 'Remove Agreement Rule?',
            message: 'Are you sure you want to remove this rule point from the agreement template?',
            confirmText: 'Delete Rule',
            isDestructive: true,
            onConfirm: async () => {
                const isDbId = clauseId && !clauseId.toString().includes('-clause-');
                if (isDbId && isValidUUID(selectedHostelId)) {
                    try {
                        await supabase.rpc('rpc_delete_rent_agreement_clause', {
                            p_clause_id: clauseId,
                            p_hostel_id: selectedHostelId
                        });
                    } catch (err) {
                        // Safe fallback
                    }
                }

                setHostelAgreements(prev => ({
                    ...prev,
                    [selectedHostelId]: (prev[selectedHostelId] || []).filter(c => c.id !== clauseId)
                }));
                showToast('Rule removed successfully.', 'info');
            }
        });
    };

    const handleAddClause = async (e) => {
        e.preventDefault();
        if (!newClauseForm.title.trim() || !newClauseForm.content.trim()) {
            showToast('Please enter both title and wording.', 'error');
            return;
        }

        const nextOrder = currentClauses.length + 1;
        const newClause = {
            id: `${selectedHostelId}-clause-${Date.now()}`,
            title: newClauseForm.title.trim(),
            content: newClauseForm.content.trim(),
            display_order: nextOrder,
            isActive: true
        };

        let rpcSuccess = false;
        try {
            const { data, error } = await supabase.rpc('rpc_upsert_rent_agreement_clause', {
                p_id: null,
                p_hostel_id: selectedHostelId,
                p_title: newClause.title,
                p_content: newClause.content,
                p_display_order: nextOrder,
                p_auto_link: null
            });
            if (!error && data && data.clause) {
                newClause.id = data.clause.id;
                rpcSuccess = true;
            }
        } catch (err) {
            // Safe fallback
        }

        setHostelAgreements(prev => ({
            ...prev,
            [selectedHostelId]: [...(prev[selectedHostelId] || []), newClause]
        }));
        setNewClauseForm({ title: '', content: '' });
        setIsAddModalOpen(false);
        if (rpcSuccess) {
            showToast('New point saved to database!', 'success');
        } else {
            showToast('Saved locally. (Run SQL script in Supabase to sync to DB)', 'error');
        }
    };

    const handleMoveClause = (index, direction) => {
        const clauses = [...currentClauses];
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= clauses.length) return;

        const [movedItem] = clauses.splice(index, 1);
        clauses.splice(targetIndex, 0, movedItem);

        // Update display_order values
        const reordered = clauses.map((cl, i) => ({
            ...cl,
            display_order: i + 1
        }));

        setHostelAgreements(prev => ({
            ...prev,
            [selectedHostelId]: reordered
        }));
    };

    const handleToggleClauseStatus = async (clauseId, currentIsActive) => {
        const nextStatus = !currentIsActive;
        const isDbId = clauseId && !clauseId.toString().includes('-clause-');
        let rpcSuccess = false;

        if (isDbId) {
            try {
                const { error } = await supabase.rpc('rpc_toggle_rent_agreement_clause', {
                    p_clause_id: clauseId,
                    p_hostel_id: selectedHostelId,
                    p_is_active: nextStatus
                });
                if (!error) rpcSuccess = true;
            } catch (err) {
                // ignore
            }
        }

        setHostelAgreements(prev => ({
            ...prev,
            [selectedHostelId]: (prev[selectedHostelId] || []).map(c => 
                c.id === clauseId ? { ...c, isActive: nextStatus } : c
            )
        }));

        if (rpcSuccess || !isDbId) {
            showToast(`Rule point ${nextStatus ? 'enabled' : 'disabled'} for this property.`);
        } else {
            showToast(`Rule status updated.`);
        }
    };

    const handleResetToDefault = () => {
        triggerConfirm({
            title: 'Reset to Standard Template?',
            message: `Are you sure you want to reset all agreement rules and variables for ${currentHostel?.name || 'this property'} back to standard template defaults?`,
            confirmText: 'Reset Template',
            isDestructive: true,
            onConfirm: async () => {
                if (isValidUUID(selectedHostelId)) {
                    try {
                        await supabase.rpc('rpc_reset_rent_agreement_template', {
                            p_hostel_id: selectedHostelId
                        });
                        // Re-fetch clean template from RPC
                        const { data } = await supabase.rpc('rpc_get_rent_agreement_settings', {
                            p_hostel_id: selectedHostelId
                        });
                        if (data && data.success) {
                            if (data.config) {
                                setHostelConfigs(prev => ({
                                    ...prev,
                                    [selectedHostelId]: { ...DEFAULT_PREDEFINED_CONFIG, ...data.config }
                                }));
                            }
                            if (data.clauses && data.clauses.length > 0) {
                                setHostelAgreements(prev => ({
                                    ...prev,
                                    [selectedHostelId]: data.clauses.map(cl => ({
                                        id: cl.id,
                                        title: cl.title,
                                        content: cl.content,
                                        display_order: cl.display_order,
                                        autoLink: cl.auto_link,
                                        isActive: cl.is_active !== false
                                    }))
                                }));
                                showToast('Agreement rules reset to standard property template.', 'success');
                                return;
                            }
                        }
                    } catch (err) {
                        // Safe fallback
                    }
                }

                const customizedClauses = DEFAULT_CLAUSES.map((c, idx) => ({
                    ...c,
                    id: `${selectedHostelId}-clause-${idx + 1}`
                }));
                setHostelAgreements(prev => ({
                    ...prev,
                    [selectedHostelId]: customizedClauses
                }));
                setHostelConfigs(prev => ({
                    ...prev,
                    [selectedHostelId]: {
                        ...DEFAULT_PREDEFINED_CONFIG,
                        signatory_name: `${currentHostel?.name || 'Property'} Manager`
                    }
                }));
                showToast('Reset to standard template.', 'success');
            }
        });
    };

    const handleSaveTemplate = async () => {
        setIsSaving(true);
        let isDbSaved = false;
        let dbErrorMessage = '';

        if (isValidUUID(selectedHostelId)) {
            try {
                // Call RPC rpc_save_rent_agreement_config
                const { data, error } = await supabase.rpc('rpc_save_rent_agreement_config', {
                    p_hostel_id: selectedHostelId,
                    p_validity_months: currentConfig.validity_months || '11 Months',
                    p_notice_period_days: currentConfig.notice_period_days || '30 Days prior written notice',
                    p_jurisdiction_city: currentConfig.jurisdiction_city || 'Local City Court Jurisdiction',
                    p_signatory_name: currentConfig.signatory_name || `${currentHostel?.name || 'Property'} Manager`,
                    p_early_checkout_penalty_amount: currentConfig.early_checkout_penalty_amount || 0
                });

                if (!error && data && data.success) {
                    isDbSaved = true;
                } else if (error) {
                    console.error("Database save error:", error);
                    dbErrorMessage = error.message || 'RPC function not found in database.';
                }
            } catch (err) {
                console.error("Database save exception:", err);
                dbErrorMessage = err?.message || 'Database connection error.';
            }
        }
        setIsSaving(false);
        if (isDbSaved) {
            showToast(`Rent Agreement configuration for ${currentHostel?.name || 'property'} saved to database!`, 'success');
        } else {
            showToast(`Saved locally. ${dbErrorMessage ? `(DB: ${dbErrorMessage})` : ''}`, 'info');
        }
    };

    // Admin 1-Click Override for AI KYC ID Verification
    const handleOverrideKycStatus = async (agreementId, newStatus) => {
        setUpdatingKycStatus(true);
        try {
            const { data, error } = await supabase.rpc('rpc_admin_override_id_verification', {
                p_agreement_id: agreementId,
                p_status: newStatus,
                p_notes: null
            });

            if (error || (data && !data.ok)) {
                throw new Error(error?.message || data?.error || 'Failed to update status');
            }

            showToast(`ID Verification status updated to ${newStatus}!`, 'success');
            setSelectedKycModal({ isOpen: false, item: null });
            if (fetchHostelAgreementData) fetchHostelAgreementData();
        } catch (err) {
            showToast(err.message || 'Failed to update verification status', 'error');
        } finally {
            setUpdatingKycStatus(false);
        }
    };

    const handleLogout = () => {

        if (logout) logout();
    };

    return (
        <div className="min-h-screen bg-slate-50 flex font-body">
            <AdminSidebar
                onLogout={handleLogout}
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
            />

            <div className="flex-1 flex flex-col min-h-screen transition-all duration-300 lg:ml-[211px] w-full max-w-[100vw]">
                <AdminNavbar
                    userName={userName || 'Admin'}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-[1400px] mx-auto overflow-x-hidden space-y-6 animate-in fade-in duration-500 pb-24">
                    {/* Admin Toast Notification Component */}
                    <Toast
                        message={toast?.message || ''}
                        type={toast?.type || 'success'}
                        onClose={handleCloseToast}
                    />

                    {/* Standardized Confirmation Modal Component */}
                    <ConfirmationModal
                        isOpen={confirmModalConfig.isOpen}
                        onClose={() => setConfirmModalConfig(prev => ({ ...prev, isOpen: false }))}
                        onConfirm={confirmModalConfig.onConfirm}
                        title={confirmModalConfig.title}
                        message={confirmModalConfig.message}
                        confirmText={confirmModalConfig.confirmText}
                        cancelText={confirmModalConfig.cancelText}
                        isDestructive={confirmModalConfig.isDestructive}
                    />

                    {/* HERO SECTION: Header Bar, Hero Actions & Property Selector */}
                    <div className="flex flex-col gap-4 sm:gap-6">
                        {/* 1. Header Bar */}
                        <div className="border-b border-slate-200 pb-4 sm:pb-5">
                            <div className="flex items-center gap-2 text-[10px] sm:text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">
                                <Link to="/admin/settings" className="hover:text-[#ea580c] transition-colors">Settings</Link>
                                <span>/</span>
                                <span className="text-slate-800">Rent Agreement System</span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-slate-900 leading-tight">
                                Rent Agreement System
                            </h1>
                            <p className="text-slate-500 font-medium text-xs sm:text-sm md:text-base mt-1 leading-relaxed">
                                Manage parameters, rules, and digital contracts
                            </p>
                        </div>

                        {/* 2. Hero Actions (Swappable Pill Container with Bouncy Spring Animation + Preview Action) */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3 w-full">
                            {/* Unified Swappable Segmented Container */}
                            <div className="relative flex items-center p-1 sm:p-1.5 bg-slate-100/90 rounded-full border border-slate-200/80 shadow-inner w-full md:w-auto overflow-hidden">
                                {/* Tab 1: Agreement Rules & Setup */}
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('policies')}
                                    className={`relative z-10 flex-1 md:flex-initial flex items-center justify-center gap-1.5 xs:gap-2 px-2 xs:px-3.5 sm:px-6 py-2 xs:py-2.5 rounded-full text-[11px] xs:text-xs sm:text-sm font-bold transition-colors cursor-pointer select-none whitespace-nowrap ${
                                        activeTab === 'policies' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {activeTab === 'policies' && (
                                        <motion.div
                                            layoutId="activeRentAgreementTabPill"
                                            transition={{ type: "spring", stiffness: 400, damping: 25, mass: 0.8 }}
                                            className="absolute inset-0 bg-[#ea580c] rounded-full shadow-sm"
                                        />
                                    )}
                                    <Scale className={`relative z-10 shrink-0 w-3.5 h-3.5 sm:w-4 sm:h-4 ${activeTab === 'policies' ? 'text-white' : 'text-slate-400'}`} />
                                    <span className="relative z-10">
                                        <span className="hidden sm:inline">Agreement </span>Rules & Setup
                                    </span>
                                </button>

                                {/* Tab 2: Link & Send to Student */}
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('assign')}
                                    className={`relative z-10 flex-1 md:flex-initial flex items-center justify-center gap-1.5 xs:gap-2 px-2 xs:px-3.5 sm:px-6 py-2 xs:py-2.5 rounded-full text-[11px] xs:text-xs sm:text-sm font-bold transition-colors cursor-pointer select-none whitespace-nowrap ${
                                        activeTab === 'assign' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {activeTab === 'assign' && (
                                        <motion.div
                                            layoutId="activeRentAgreementTabPill"
                                            transition={{ type: "spring", stiffness: 400, damping: 25, mass: 0.8 }}
                                            className="absolute inset-0 bg-[#ea580c] rounded-full shadow-sm"
                                        />
                                    )}
                                    <UserCheck className={`relative z-10 shrink-0 w-3.5 h-3.5 sm:w-4 sm:h-4 ${activeTab === 'assign' ? 'text-white' : 'text-slate-400'}`} />
                                    <span className="relative z-10">
                                        Link & Send<span className="hidden sm:inline"> to Student</span>
                                    </span>
                                    {currentAssigned.length > 0 && (
                                        <span className={`relative z-10 px-1.5 xs:px-2 py-0.2 xs:py-0.5 rounded-full text-[9px] xs:text-[10px] sm:text-[11px] font-black transition-colors shrink-0 ${
                                            activeTab === 'assign' ? 'bg-white text-[#ea580c]' : 'bg-orange-100 text-orange-800'
                                        }`}>
                                            {currentAssigned.length}
                                        </span>
                                    )}
                                </button>
                            </div>

                            {/* Secondary Action: Preview Agreement Copy */}
                            <button
                                type="button"
                                onClick={() => setIsPreviewModalOpen(true)}
                                className="flex items-center justify-center gap-2 px-4 py-2 xs:px-5 xs:py-2.5 sm:px-6 sm:py-2.5 rounded-full bg-white hover:bg-orange-50 active:bg-orange-100 text-slate-800 hover:text-[#ea580c] border border-slate-200 hover:border-[#ea580c]/50 font-bold text-xs sm:text-sm shadow-xs transition-all cursor-pointer text-center w-full md:w-auto"
                            >
                                <Eye size={16} className="text-slate-400 hover:text-[#ea580c] shrink-0" />
                                <span>Preview Agreement Copy</span>
                            </button>
                        </div>

                        {/* 3. Property Selector (Rounded edges, subtle shadow & highlighted orange accent border) */}
                        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-3.5 sm:p-5 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 sm:gap-4 w-full overflow-hidden">
                            <div className="flex items-center gap-3 sm:gap-4 w-full lg:w-auto flex-1 min-w-0">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-orange-50 text-[#ea580c] flex items-center justify-center shrink-0 border border-orange-200 shadow-2xs">
                                    <House size={20} variant="Bold" />
                                </div>
                                <div className="flex flex-col flex-1 min-w-0">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
                                        Active Property Selection
                                    </label>
                                    <div className="relative w-full">
                                        <select
                                            value={selectedHostelId || ''}
                                            onChange={(e) => {
                                                const newId = e.target.value;
                                                setSelectedHostelId(newId);
                                                setFoundStudent(null);
                                                setSearchAavaId('');
                                            }}
                                            className="w-full bg-white hover:bg-slate-50 border-2 border-[#ea580c] rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 font-extrabold text-slate-900 text-xs sm:text-sm cursor-pointer focus:outline-none ring-2 ring-[#ea580c]/10 transition-all truncate shadow-2xs"
                                        >
                                            <option value="" disabled className="font-bold text-slate-500 py-1">
                                                Select Property (Hostel)...
                                            </option>
                                            {settingsLoaded ? (
                                                enabledHostels.length > 0 ? (
                                                    enabledHostels.map((hostel) => (
                                                        <option key={hostel.id} value={hostel.id} className="font-bold text-slate-800 py-1">
                                                            {hostel.name}
                                                        </option>
                                                    ))
                                                ) : (
                                                    <option value="" disabled className="font-bold text-slate-500 py-1">
                                                        No properties enabled in Admin Settings
                                                    </option>
                                                )
                                            ) : (
                                                managedHostels?.map((hostel) => (
                                                    <option key={hostel.id} value={hostel.id} className="font-bold text-slate-800 py-1">
                                                        {hostel.name}
                                                    </option>
                                                ))
                                            )}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end border-t lg:border-t-0 pt-2 sm:pt-3 lg:pt-0 border-slate-100">
                                {activeTab === 'policies' && (
                                    <button
                                        type="button"
                                        onClick={handleResetToDefault}
                                        className="w-full sm:w-auto text-xs font-bold text-slate-600 hover:text-red-700 flex items-center justify-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-slate-100 hover:bg-red-50 active:bg-red-100 transition-colors border border-slate-200/80 hover:border-red-200 cursor-pointer text-center"
                                    >
                                        <RotateCcw size={14} />
                                        <span>Reset to Standard Template</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {settingsLoaded && enabledHostels.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-14 text-center shadow-sm">
                            <div className="w-16 h-16 rounded-3xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-4 border border-orange-200">
                                <Scale size={32} />
                            </div>
                            <h3 className="text-xl font-[1000] text-slate-900">No Properties Enabled for Digital Rent Agreement</h3>
                            <p className="text-sm font-bold text-slate-500 max-w-lg mx-auto mt-2 leading-relaxed">
                                You currently haven't turned on the Rent Agreement system for any property in Admin Settings. Only properties enabled via Admin Settings will appear here.
                            </p>
                            <Link
                                to="/admin/settings"
                                className="mt-6 inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-[1000] text-sm shadow-md transition-all"
                            >
                                <span>Go to Admin Settings</span>
                                <ArrowRight size={16} />
                            </Link>
                        </div>
                    ) : activeTab === 'policies' ? (
                        <div className="space-y-8">
                        {/* SECTION 1: Predefined Common Agreement Configuration Fields */}
                        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm">
                            <div className="border-b border-slate-100 pb-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h3 className="font-[1000] text-slate-900 text-lg flex items-center gap-2.5">
                                        <Calendar size={20} className="text-orange-500" />
                                        Predefined Agreement Variables (Common Parameters)
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-1">
                                        Core parameters saved per property and automatically applied to agreement rules below.
                                    </p>
                                </div>
                                <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200/60 rounded-full text-[11px] font-semibold flex items-center gap-1.5 shrink-0">
                                    <Building size={13} /> Property Specific
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                <div>
                                    <label className="block text-xs font-[1000] text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                        <Clock size={14} className="text-orange-500" /> Lock-In / Validity Period
                                    </label>
                                    <select
                                        value={currentConfig.validity_months}
                                        onChange={(e) => handleConfigChange('validity_months', e.target.value)}
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 font-bold text-sm text-slate-900 bg-slate-50/60 hover:bg-slate-50 focus:outline-none focus:border-orange-500 focus:bg-white transition-all cursor-pointer"
                                    >
                                        <option value="11 Months">11 Months Standard Lock-In</option>
                                        <option value="6 Months">6 Months Semester Lock-In</option>
                                        <option value="12 Months (1 Year)">12 Months (1 Year)</option>
                                        <option value="3 Months">3 Months Short-Term</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-[1000] text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                        <Clock size={14} className="text-orange-500" /> Notice Period for Vacating
                                    </label>
                                    <select
                                        value={currentConfig.notice_period_days}
                                        onChange={(e) => handleConfigChange('notice_period_days', e.target.value)}
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 font-bold text-sm text-slate-900 bg-slate-50/60 hover:bg-slate-50 focus:outline-none focus:border-orange-500 focus:bg-white transition-all cursor-pointer"
                                    >
                                        <option value="30 Days prior written notice">30 Days prior written notice</option>
                                        <option value="15 Days prior written notice">15 Days prior notice</option>
                                        <option value="60 Days prior written notice">60 Days prior notice</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-[1000] text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                        <Scale size={14} className="text-orange-500" /> Early Checkout Penalty (₹)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="e.g. 2500"
                                        value={currentConfig.early_checkout_penalty_amount || ''}
                                        onChange={(e) => handleConfigChange('early_checkout_penalty_amount', e.target.value)}
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 font-bold text-sm text-slate-900 bg-slate-50/60 hover:bg-slate-50 focus:outline-none focus:border-orange-500 focus:bg-white transition-all placeholder:text-slate-400 placeholder:font-medium"
                                    />
                                    <p className="text-[10px] text-slate-500 mt-1.5 leading-snug">Fixed amount deducted from security deposit if tenant leaves before agreement expiry.</p>
                                </div>

                                <div>
                                    <label className="block text-xs font-[1000] text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                        <MapPin size={14} className="text-orange-500" /> Court Jurisdiction City
                                    </label>
                                    <input
                                        type="text"
                                        value={currentConfig.jurisdiction_city}
                                        onChange={(e) => handleConfigChange('jurisdiction_city', e.target.value)}
                                        placeholder="e.g. Indore / New Delhi"
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 font-bold text-sm text-slate-900 bg-slate-50/60 focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-[1000] text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                        <User size={14} className="text-orange-500" /> Authorized Signatory Name
                                    </label>
                                    <input
                                        type="text"
                                        value={currentConfig.signatory_name}
                                        onChange={(e) => handleConfigChange('signatory_name', e.target.value)}
                                        placeholder="e.g. Property Manager Name"
                                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 font-bold text-sm text-slate-900 bg-slate-50/60 focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                                    />
                                </div>
                            </div>

                            {/* Section 1 Bottom Right Save Action Bar */}
                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end">
                                <button
                                    onClick={handleSaveTemplate}
                                    disabled={isSaving}
                                    className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm shadow-md transition-all disabled:opacity-60 cursor-pointer active:scale-98"
                                >
                                    <Save size={18} className="shrink-0" />
                                    <span>{isSaving ? 'Saving Changes...' : 'Save All Settings'}</span>
                                </button>
                            </div>
                        </div>

                        {/* SECTION 2: Numbered Rules & Clauses Manager */}
                        <div className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-6 md:p-8 shadow-sm">
                            <div className="border-b border-slate-100 pb-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div>
                                    <h3 className="font-[1000] text-slate-900 text-base sm:text-lg flex flex-wrap items-center gap-2">
                                        Numbered Rules & Conditions (<span className="text-orange-600">{currentClauses.filter(c => c.isActive !== false).length} Active / {currentClauses.length} Total</span>)
                                    </h3>
                                    <p className="text-xs text-slate-500 font-medium mt-1">
                                        Line by line terms and clauses. Toggle switches to enable/disable specific clauses per property, or click edit/re-order.
                                    </p>
                                </div>
                                <button
                                    onClick={() => setIsAddModalOpen(true)}
                                    className="flex items-center justify-center gap-2.5 px-5 py-2.5 sm:px-6 sm:py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-lg shadow-slate-900/15 transition-all shrink-0 cursor-pointer w-full sm:w-auto"
                                >
                                    <Plus size={18} />
                                    Add New Rule Point
                                </button>
                            </div>

                            {/* Clean, Clutter-free Clauses List */}
                            <div className="space-y-4">
                                {currentClauses.length === 0 ? (
                                    <div className="bg-slate-50/80 rounded-3xl border border-dashed border-slate-300 p-12 text-center">
                                        <FileText size={36} className="text-slate-300 mx-auto mb-3" />
                                        <h4 className="font-bold text-slate-800 text-base">No Rules Added Yet</h4>
                                        <p className="text-slate-500 text-xs mt-1 mb-5">Click below to load the standard Aavastay hostel rules.</p>
                                        <button
                                            onClick={handleResetToDefault}
                                            className="px-6 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                                        >
                                            Load Standard Rules
                                        </button>
                                    </div>
                                ) : (
                                    currentClauses.map((clause, index) => {
                                        const isEditing = editingClauseId === clause.id;

                                        return (
                                            <motion.div
                                                key={clause.id}
                                                layout
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                className={`bg-white rounded-2xl sm:rounded-3xl border transition-all ${
                                                    isEditing 
                                                        ? 'border-[#ea580c] shadow-lg ring-4 ring-[#ea580c]/10 p-4 sm:p-6' 
                                                        : clause.isActive !== false
                                                            ? 'border-slate-200/90 hover:border-slate-300 p-4 sm:p-6 shadow-xs hover:shadow-sm'
                                                            : 'border-slate-200/80 bg-slate-50/60 opacity-65 p-4 sm:p-6 border-dashed'
                                                }`}
                                            >
                                                {isEditing ? (
                                                    /* Clean Editor Card */
                                                    <div className="space-y-4">
                                                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                                            <span className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                                                                <span className="px-2.5 py-0.5 rounded-lg bg-orange-100 text-[#ea580c] text-xs font-black">#{index + 1}</span>
                                                                <span>Editing Rule Point</span>
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={handleCancelEdit}
                                                                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer transition-colors"
                                                            >
                                                                <X size={18} />
                                                            </button>
                                                        </div>

                                                        <div>
                                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Point Title</label>
                                                            <input
                                                                type="text"
                                                                value={editForm.title}
                                                                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                                                                placeholder="e.g. Rent Payment Due Date"
                                                                className="w-full px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl border border-slate-300 font-bold text-slate-900 text-xs sm:text-sm focus:outline-none focus:border-[#ea580c] transition-all"
                                                            />
                                                        </div>

                                                        <div>
                                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Exact Wording / Rule Description</label>
                                                            <textarea
                                                                rows={3}
                                                                value={editForm.content}
                                                                onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                                                                placeholder="Enter the rule description here..."
                                                                className="w-full px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl border border-slate-300 font-medium text-xs sm:text-sm text-slate-800 leading-relaxed focus:outline-none focus:border-[#ea580c] transition-all"
                                                            />
                                                        </div>

                                                        <div className="flex items-center justify-end gap-2.5 pt-2">
                                                            <button
                                                                type="button"
                                                                onClick={handleCancelEdit}
                                                                className="px-5 py-2 sm:py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                                                            >
                                                                Cancel
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleSaveEdit(clause.id)}
                                                                className="flex items-center gap-1.5 px-6 py-2 sm:py-2.5 rounded-full bg-[#ea580c] hover:bg-[#c2410c] text-white font-bold text-xs shadow-sm hover:shadow-md transition-all cursor-pointer"
                                                            >
                                                                <Check size={15} />
                                                                <span>Save Point</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    /* Simplified Display Card with Premium Hierarchy */
                                                    <div className="flex flex-col gap-2.5 sm:gap-3">
                                                        {/* MOBILE ONLY: Top Meta Row (Left: Compact Number without '#', Right: Stacked Up/Down Buttons & Auto-Synced Chip) */}
                                                        <div className="flex sm:hidden items-start justify-between gap-2">
                                                            {/* Bullet Point Number: smaller size, removed '#' */}
                                                            <span className={`w-5 h-5 xs:w-6 xs:h-6 rounded-md font-black text-[10px] xs:text-[11px] flex items-center justify-center shrink-0 border shadow-2xs mt-0.5 ${
                                                                clause.isActive !== false ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-200 text-slate-400 border-slate-300'
                                                            }`}>
                                                                {(index + 1).toString().padStart(2, '0')}
                                                            </span>

                                                            {/* Right Stack: Up/Down Buttons & Auto-Synced Variable chip stacked on top of each other */}
                                                            <div className="flex flex-col items-end gap-1 shrink-0">
                                                                {/* Compact Reorder Up/Down Arrows */}
                                                                <div className="flex items-center gap-0.5 bg-slate-100/90 p-0.5 rounded-lg border border-slate-200/60">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleMoveClause(index, -1)}
                                                                        disabled={index === 0}
                                                                        title="Move Up"
                                                                        className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                                                                    >
                                                                        <ChevronUp className="w-3.5 h-3.5" />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleMoveClause(index, 1)}
                                                                        disabled={index === currentClauses.length - 1}
                                                                        title="Move Down"
                                                                        className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                                                                    >
                                                                        <ChevronDown className="w-3.5 h-3.5" />
                                                                    </button>
                                                                </div>

                                                                {/* Auto-Synced Variable Badge */}
                                                                {clause.autoLink && (
                                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-[#ea580c] border border-orange-200 text-[10px] font-bold">
                                                                        <ShieldCheck size={10} />
                                                                        <span>Auto-Synced Variable</span>
                                                                    </span>
                                                                )}
                                                                {clause.isActive === false && (
                                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 text-[10px] font-bold">
                                                                        Disabled
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* MOBILE ONLY: Heading takes Full Width */}
                                                        <h4 className={`block sm:hidden w-full text-sm font-black tracking-tight leading-snug ${
                                                            clause.isActive !== false ? 'text-slate-900' : 'text-slate-400 line-through'
                                                        }`}>
                                                            {clause.title}
                                                        </h4>

                                                        {/* TABLET / DESKTOP ONLY: Standard Horizontal Layout */}
                                                        <div className="hidden sm:flex items-start justify-between gap-3">
                                                            <div className="flex items-start gap-3 min-w-0 flex-1">
                                                                <span className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 mt-0.5 border shadow-2xs ${
                                                                    clause.isActive !== false ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-200 text-slate-400 border-slate-300'
                                                                }`}>
                                                                    #{(index + 1).toString().padStart(2, '0')}
                                                                </span>

                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-center flex-wrap gap-2 mb-1">
                                                                        <h4 className={`text-base font-extrabold tracking-tight ${
                                                                            clause.isActive !== false ? 'text-slate-900' : 'text-slate-400 line-through'
                                                                        }`}>
                                                                            {clause.title}
                                                                        </h4>
                                                                        {clause.autoLink && (
                                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#ea580c] border border-orange-200 text-[10px] font-bold">
                                                                                <ShieldCheck size={11} />
                                                                                <span>Auto-Synced Variable</span>
                                                                            </span>
                                                                        )}
                                                                        {clause.isActive === false && (
                                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 text-[10px] font-bold">
                                                                                Disabled for this Property
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Compact Reorder Up/Down Arrows */}
                                                            <div className="flex items-center gap-0.5 bg-slate-100/90 p-0.5 rounded-lg border border-slate-200/60 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleMoveClause(index, -1)}
                                                                    disabled={index === 0}
                                                                    title="Move Up"
                                                                    className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                                                                >
                                                                    <ChevronUp className="w-4 h-4" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleMoveClause(index, 1)}
                                                                    disabled={index === currentClauses.length - 1}
                                                                    title="Move Down"
                                                                    className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                                                                >
                                                                    <ChevronDown className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {/* Middle: Rule Description Body */}
                                                        <div className="pl-0 sm:pl-11">
                                                            <p className={`text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-line ${
                                                                clause.isActive !== false ? 'text-slate-600' : 'text-slate-400'
                                                            }`}>
                                                                {clause.content}
                                                            </p>
                                                        </div>

                                                        {/* Bottom: Single-Line Action Bar (Left: Status Toggle, Right: Edit & Delete) */}
                                                        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 mt-1 pl-0 sm:pl-11">
                                                            {/* Status Toggle Button */}
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggleClauseStatus(clause.id, clause.isActive !== false)}
                                                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold text-xs transition-all cursor-pointer border shadow-2xs ${
                                                                    clause.isActive !== false
                                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                                                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                                                                }`}
                                                                title={clause.isActive !== false ? 'Click to disable rule for this property' : 'Click to enable rule for this property'}
                                                            >
                                                                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                                                    clause.isActive !== false ? 'bg-emerald-500' : 'bg-slate-400'
                                                                }`} />
                                                                <span className="text-[11px] sm:text-xs">{clause.isActive !== false ? 'Enabled' : 'Disabled'}</span>
                                                            </button>

                                                            {/* Right: Edit & Delete Controls */}
                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleStartEdit(clause)}
                                                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer shadow-2xs"
                                                                >
                                                                    <Edit3 size={13} />
                                                                    <span>Edit</span>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteClause(clause.id)}
                                                                    className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                                                    title="Remove Point"
                                                                >
                                                                    <Trash2 size={15} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </motion.div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                    ) : (
                        /* TAB 2: AAVA ID STUDENT SEARCH & LINK AGREEMENT WORKFLOW */
                        <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
                            {/* Search & Assign Main Card */}
                            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-4 sm:p-6 md:p-8 shadow-xs relative overflow-hidden w-full">
                                
                                <div className="border-b border-slate-100 pb-4 sm:pb-5 mb-4 sm:mb-6">
                                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#ea580c] block mb-1">
                                        Tenant Contract Allocation
                                    </span>
                                    <h3 className="font-extrabold text-lg sm:text-2xl text-slate-900 flex items-center gap-2 tracking-tight">
                                        Link & Send Agreement to Student
                                    </h3>
                                    <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1 leading-relaxed">
                                        Enter the student's unique AAVA ID, Name, or Mobile to fetch their room details and send them the customized digital stay agreement.
                                    </p>
                                </div>

                                {/* Search Bar Form (Rounded with subtle shadow & minimal icon on right) */}
                                <form onSubmit={handleSearchStudent} className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 w-full mb-4 sm:mb-6">
                                    <div className="relative flex-1 group">
                                        <input
                                            type="text"
                                            placeholder="Search by Aava ID, Name, or Mobile..."
                                            value={searchAavaId}
                                            onChange={(e) => setSearchAavaId(e.target.value.toUpperCase())}
                                            className="w-full pl-4 pr-11 py-3 sm:py-3.5 rounded-2xl sm:rounded-full border border-slate-200 font-bold text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#ea580c] focus:ring-2 focus:ring-[#ea580c]/10 uppercase placeholder:normal-case bg-white transition-all shadow-xs"
                                        />
                                        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-[#ea580c] transition-colors">
                                            <SearchNormal1 size={18} variant="Linear" />
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isSearchingStudent}
                                        className="w-full sm:w-auto px-7 py-3 sm:py-3.5 rounded-2xl sm:rounded-full bg-slate-900 hover:bg-slate-800 active:bg-black text-white font-bold text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-2 shrink-0 disabled:opacity-60 cursor-pointer"
                                    >
                                        {isSearchingStudent ? <Loader2 size={16} className="animate-spin" /> : <SearchNormal1 size={16} variant="Bold" />}
                                        <span>Search Student</span>
                                    </button>
                                </form>

                                {/* Found Student Preview & Link Setup Container */}
                                {foundStudent && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.25 }}
                                        className="w-full space-y-4 sm:space-y-6"
                                    >
                                        {/* 1. Student Info Card */}
                                        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
                                            {/* DESKTOP / TABLET HEADER ROW (hidden sm:flex) */}
                                            <div className="hidden sm:flex sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                                                <div className="flex items-center gap-3">
                                                    {/* Student Profile Photo with Fallback */}
                                                    {foundStudent.profile_photo_url ? (
                                                        <img
                                                            src={foundStudent.profile_photo_url}
                                                            alt={foundStudent.full_name || 'Student'}
                                                            className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl object-cover border border-slate-200 shadow-xs shrink-0 bg-slate-100"
                                                            onError={(e) => {
                                                                e.target.style.display = 'none';
                                                                if (e.target.nextElementSibling) {
                                                                    e.target.nextElementSibling.style.display = 'flex';
                                                                }
                                                            }}
                                                        />
                                                    ) : null}
                                                    <div 
                                                        style={{ display: foundStudent.profile_photo_url ? 'none' : 'flex' }}
                                                        className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-[#ea580c] text-white items-center justify-center font-black text-lg shadow-xs shrink-0"
                                                    >
                                                        <UserIcon size={22} variant="Bold" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <h4 className="font-extrabold text-lg text-slate-900 leading-tight">
                                                                {foundStudent.full_name}
                                                            </h4>
                                                            {/* ID badge with solid dark purple background */}
                                                            <span className="px-2.5 py-0.5 rounded-full bg-[#3b0764] text-purple-100 font-mono font-bold text-xs tracking-wide shadow-2xs border border-purple-900/60">
                                                                {foundStudent.aava_id}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs font-semibold text-slate-500 mt-0.5 flex items-center gap-1">
                                                            <Call size={12} className="text-[#ea580c] shrink-0" />
                                                            <span>{foundStudent.phone || 'N/A'}</span>
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Status Badge Pill */}
                                                <div className="shrink-0">
                                                    {foundStudent.active_pre_booking ? (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white font-bold text-xs shadow-xs">
                                                            <ClockIcon size={13} variant="Bold" className="shrink-0" />
                                                            <span>Prebooking Active ({foundStudent.active_pre_booking.status || 'Prebooked'})</span>
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white font-bold text-xs shadow-xs">
                                                            <TickCircle size={13} variant="Bold" className="shrink-0" />
                                                            <span>Verified</span>
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* MOBILE ONLY HEADER (Stacked Name & Mobile, 2-Column AAVA ID & Verified Badge) */}
                                            <div className="flex sm:hidden flex-col gap-2.5 pb-3 border-b border-slate-100">
                                                {/* Top: Avatar + Stacked Name & Mobile */}
                                                <div className="flex items-center gap-3">
                                                    {foundStudent.profile_photo_url ? (
                                                        <img
                                                            src={foundStudent.profile_photo_url}
                                                            alt={foundStudent.full_name || 'Student'}
                                                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-xs shrink-0 bg-slate-100"
                                                            onError={(e) => {
                                                                e.target.style.display = 'none';
                                                                if (e.target.nextElementSibling) {
                                                                    e.target.nextElementSibling.style.display = 'flex';
                                                                }
                                                            }}
                                                        />
                                                    ) : null}
                                                    <div 
                                                        style={{ display: foundStudent.profile_photo_url ? 'none' : 'flex' }}
                                                        className="w-12 h-12 rounded-xl bg-[#ea580c] text-white items-center justify-center font-black text-base shadow-xs shrink-0"
                                                    >
                                                        <UserIcon size={20} variant="Bold" />
                                                    </div>

                                                    {/* Name and Mobile Number stacked on top of each other */}
                                                    <div className="min-w-0 flex-1">
                                                        <h4 className="font-extrabold text-sm xs:text-base text-slate-900 leading-tight truncate">
                                                            {foundStudent.full_name}
                                                        </h4>
                                                        <p className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1">
                                                            <Call size={12} className="text-[#ea580c] shrink-0" />
                                                            <span className="font-mono">{foundStudent.phone || 'N/A'}</span>
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Bottom Row: 2-Column Layout for AAVA ID & Verified Badges */}
                                                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100/80">
                                                    {/* Col 1: AAVA ID Badge */}
                                                    <div className="px-2.5 py-1.5 rounded-xl bg-[#3b0764] text-purple-100 font-mono font-bold text-[11px] flex items-center justify-center gap-1 shadow-2xs border border-purple-900/60 truncate">
                                                        <span className="text-[9px] uppercase tracking-wider text-purple-300 font-sans">ID:</span>
                                                        <span className="truncate">{foundStudent.aava_id}</span>
                                                    </div>

                                                    {/* Col 2: Status Badge */}
                                                    {foundStudent.active_pre_booking ? (
                                                        <div className="px-2.5 py-1.5 rounded-xl bg-amber-500 text-white font-bold text-[10px] flex items-center justify-center gap-1 shadow-2xs truncate">
                                                            <ClockIcon size={12} variant="Bold" className="shrink-0" />
                                                            <span className="truncate">Prebooking Active</span>
                                                        </div>
                                                    ) : (
                                                        <div className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-[11px] flex items-center justify-center gap-1 shadow-2xs truncate">
                                                            <TickCircle size={12} variant="Bold" className="shrink-0" />
                                                            <span className="truncate">Verified</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Active Prebooking Summary Banner if present */}
                                            {foundStudent.active_pre_booking && (
                                                <div className="bg-amber-50 border border-amber-200 p-3 sm:p-4 rounded-xl sm:rounded-2xl flex items-start gap-2.5 sm:gap-3 text-amber-950">
                                                    <Tag size={18} variant="Bold" className="text-amber-600 mt-0.5 shrink-0" />
                                                    <div className="text-xs space-y-1">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className="font-bold text-amber-950 text-xs sm:text-sm">Active Pre-booking Details</span>
                                                            <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white font-bold text-[9px] uppercase">
                                                                {foundStudent.active_pre_booking.status || 'Prebooked'}
                                                            </span>
                                                        </div>
                                                        <p className="font-semibold text-amber-900 text-[11px] sm:text-xs">
                                                            Property: <strong>{foundStudent.active_pre_booking.hostel_name}</strong> | Room: <strong>{foundStudent.active_pre_booking.room_number || 'Assigned'}</strong>
                                                        </p>
                                                        <p className="font-semibold text-amber-900 text-[11px] sm:text-xs">
                                                            Advance Paid: <strong className="text-emerald-700 font-bold">₹{foundStudent.active_pre_booking.amount?.toLocaleString()}</strong>
                                                            {foundStudent.active_pre_booking.shift_date && (
                                                                <span> | Shift Date: <strong>{formatDateDisplay(foundStudent.active_pre_booking.shift_date)}</strong></span>
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Middle Rows: Room, Mobile, Guardian details, Address (Responsive Grid) */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5 text-xs">
                                                <div className="bg-[#f8fafc] p-3 sm:p-4 rounded-xl border border-slate-100">
                                                    <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 tracking-wider block mb-1">
                                                        Current / Assigned Room
                                                    </span>
                                                    <span className="font-bold text-slate-900 text-xs sm:text-sm">
                                                        {foundStudent.room_number ? `Room ${foundStudent.room_number}` : 'Unassigned'}
                                                    </span>
                                                </div>

                                                <div className="bg-[#f8fafc] p-3 sm:p-4 rounded-xl border border-slate-100">
                                                    <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 tracking-wider block mb-1">
                                                        Father / Guardian Name
                                                    </span>
                                                    <span className="font-bold text-slate-900 text-xs sm:text-sm truncate block">
                                                        {foundStudent.father_name || 'Not Provided'}
                                                    </span>
                                                </div>

                                                <div className="bg-[#f8fafc] p-3 sm:p-4 rounded-xl border border-slate-100">
                                                    <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 tracking-wider block mb-1">
                                                        Guardian Mobile Contact
                                                    </span>
                                                    <span className="font-bold text-slate-900 text-xs sm:text-sm truncate block">
                                                        {foundStudent.father_mobile || 'Not Provided'}
                                                    </span>
                                                </div>

                                                <div className="bg-[#f8fafc] p-3 sm:p-4 rounded-xl border border-slate-100 col-span-1 sm:col-span-2 lg:col-span-3">
                                                    <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 tracking-wider block mb-1 flex items-center gap-1">
                                                        <Location size={12} className="text-slate-400 shrink-0" />
                                                        Permanent Residential Address
                                                    </span>
                                                    <span className="font-medium text-slate-800 text-xs sm:text-sm leading-relaxed block break-words">
                                                        {foundStudent.permanent_address || 'Not Recorded'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* 2. Property, Floor & Room Allocation Selection Card */}
                                        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-1">
                                                <h5 className="font-extrabold text-slate-900 text-xs sm:text-base flex items-center gap-2">
                                                    <BuildingIcon size={18} variant="Bold" className="text-[#ea580c] shrink-0" />
                                                    <span>Property, Floor & Room Allocation</span>
                                                </h5>
                                                <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                                                    <DoorClosed size={13} className="text-[#ea580c] shrink-0" />
                                                    <span>{isLoadingStructure ? 'Loading rooms...' : 'Live Occupancy'}</span>
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 text-xs">
                                                <div>
                                                    <label className="block text-slate-500 font-bold mb-1 text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-1">
                                                        <span>Select Property:</span>
                                                        <span className="text-[10px] text-amber-700 font-bold flex items-center gap-1">
                                                            <Lock size={10} className="text-amber-600 shrink-0" /> Locked to Selection
                                                        </span>
                                                    </label>
                                                    <select
                                                        value={allocHostelId}
                                                        onChange={(e) => setAllocHostelId(e.target.value)}
                                                        disabled={true}
                                                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 text-xs focus:outline-none focus:border-[#ea580c] bg-white cursor-pointer shadow-2xs disabled:opacity-75 disabled:bg-slate-100 disabled:cursor-not-allowed transition-all truncate"
                                                    >
                                                        {hostels?.filter(h => (hostelSettingsMap[h.id] || h.id === allocHostelId) && isHostelManaged(h.id)).map((h) => (
                                                            <option key={h.id} value={h.id}>
                                                                {h.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="block text-slate-500 font-bold mb-1 text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-1">
                                                        <span>Select Floor:</span>
                                                        {foundStudent?.active_pre_booking && (
                                                            <span className="text-[10px] text-amber-700 font-bold flex items-center gap-1">
                                                                <Lock size={10} className="text-amber-600 shrink-0" /> Locked
                                                            </span>
                                                        )}
                                                    </label>
                                                    <select
                                                        value={allocFloorId}
                                                        onChange={(e) => {
                                                            setAllocFloorId(e.target.value);
                                                            setAllocRoomId('');
                                                        }}
                                                        disabled={!!foundStudent?.active_pre_booking || !allocHostelId || allocFloors.length === 0}
                                                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 text-xs focus:outline-none focus:border-[#ea580c] bg-white cursor-pointer disabled:opacity-75 disabled:bg-slate-100 disabled:cursor-not-allowed shadow-2xs transition-all truncate"
                                                    >
                                                        <option value="">Choose Floor...</option>
                                                        {allocFloors.map((f) => (
                                                            <option key={f.id} value={f.id}>
                                                                {f.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="block text-slate-500 font-bold mb-1 text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-1">
                                                        <span>Select Room:</span>
                                                        {foundStudent?.active_pre_booking && (
                                                            <span className="text-[10px] text-amber-700 font-bold flex items-center gap-1">
                                                                <Lock size={10} className="text-amber-600 shrink-0" /> Locked
                                                            </span>
                                                        )}
                                                    </label>
                                                    <select
                                                        value={allocRoomId}
                                                        onChange={(e) => handleRoomSelect(e.target.value)}
                                                        disabled={!!foundStudent?.active_pre_booking || !allocFloorId}
                                                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 text-xs focus:outline-none focus:border-[#ea580c] bg-white cursor-pointer disabled:opacity-75 disabled:bg-slate-100 disabled:cursor-not-allowed shadow-2xs transition-all truncate"
                                                    >
                                                        <option value="">Choose Room (Or Keep current: {foundStudent.room_number || 'Unassigned'})...</option>
                                                        {allocRooms
                                                            .filter((r) => r.floor_id === allocFloorId)
                                                            .map((r) => {
                                                                const typeStr = r.room_type === 'NON_AC' ? 'Non-AC' : r.room_type;
                                                                const vacant = r.available_seats !== undefined ? r.available_seats : (r.capacity - (r.occupied_seats || 0));
                                                                const occupied = r.capacity - vacant;
                                                                const isFull = vacant <= 0;
                                                                return (
                                                                    <option
                                                                        key={r.id}
                                                                        value={r.id}
                                                                        disabled={isFull}
                                                                        className={isFull ? 'text-red-500 italic' : 'text-slate-900 font-bold'}
                                                                    >
                                                                        Room {r.room_number} ({typeStr}, {r.capacity} Bed) - {isFull ? '[FULLY OCCUPIED]' : `${occupied}/${r.capacity} Filled (${vacant} Free)`}
                                                                    </option>
                                                                );
                                                            })}
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
                                                <span>Allocated Room: <strong className="text-[#ea580c] font-black text-xs sm:text-sm ml-1">{allocRoomNumber || foundStudent.room_number || 'Not Assigned'}</strong></span>
                                                <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 font-bold text-[10px] sm:text-[11px]">
                                                    Linked with Digital Rent Contract
                                                </span>
                                            </div>
                                        </div>

                                        {/* 3. Agreement Details Block (Luxury Mobile Redesign & Multi-Col Desktop) */}
                                        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
                                            {/* MOBILE ONLY LUXURY LAYOUT (sm:hidden) */}
                                            <div className="flex sm:hidden flex-col gap-3">
                                                {/* Clean Luxury Header */}
                                                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                                        <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#ea580c] flex items-center justify-center font-black border border-orange-200/80 shadow-2xs shrink-0">
                                                            <CalendarIcon size={16} variant="Bold" />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <h5 className="font-black text-slate-900 text-xs xs:text-sm tracking-tight leading-tight truncate">
                                                                Tenure & Rent Setup
                                                            </h5>
                                                            <p className="text-[10px] font-medium text-slate-400 truncate">Duration & monthly fees</p>
                                                        </div>
                                                    </div>
                                                    <span className="px-2.5 py-0.5 rounded-full bg-[#0f172a] text-amber-400 font-mono font-black text-[10px] shadow-2xs shrink-0 whitespace-nowrap">
                                                        {currentConfig?.validity_months || '11 Months'}
                                                    </span>
                                                </div>

                                                {/* Hero Timeline Display Card (Solid Deep Navy Luxury Slate) */}
                                                <div className="bg-[#0f172a] text-white p-3 rounded-2xl border border-slate-800 shadow-xs space-y-2">
                                                    <div className="grid grid-cols-2 gap-2 pb-2 border-b border-slate-800/80">
                                                        {/* Start Date */}
                                                        <div className="flex flex-col min-w-0">
                                                            <span className="text-[9px] uppercase tracking-wider text-slate-400 flex items-center gap-1 font-extrabold truncate">
                                                                <CalendarIcon size={10} className="text-[#ea580c] shrink-0" /> Start Date
                                                            </span>
                                                            <span className="text-xs font-black text-white mt-0.5 font-mono truncate">
                                                                {formatDateDisplay(assignStartDate)}
                                                            </span>
                                                        </div>

                                                        {/* End Date */}
                                                        <div className="flex flex-col items-end text-right min-w-0">
                                                            <span className="text-[9px] uppercase tracking-wider text-emerald-400 flex items-center gap-1 font-extrabold truncate">
                                                                <ShieldTick size={10} className="text-emerald-400 shrink-0" /> End Date
                                                            </span>
                                                            <span className="text-xs font-black text-emerald-300 mt-0.5 font-mono truncate">
                                                                {formatDateDisplay(assignEndDate)}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 pt-0.5">
                                                        <span>Agreement Validity:</span>
                                                        <span className="text-amber-400 font-mono font-black">{currentConfig?.validity_months || '11 Months'}</span>
                                                    </div>
                                                </div>

                                                {/* Luxury Input Grid - 1 Col on XS screens (<360px), 2 Cols on standard mobile (>=360px) */}
                                                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 xs:gap-2.5">
                                                    {/* Start Date Input */}
                                                    <div className="bg-[#f8fafc] p-2.5 rounded-xl border border-slate-200/80 shadow-2xs space-y-1">
                                                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                                                            Start Date:
                                                        </label>
                                                        <input
                                                            type="date"
                                                            value={assignStartDate}
                                                            onChange={(e) => handleStartDateChange(e.target.value)}
                                                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-900 text-xs bg-white focus:outline-none focus:border-[#ea580c] shadow-2xs transition-all"
                                                        />
                                                    </div>

                                                    {/* Calculated End Date (Auto-locked) */}
                                                    <div className="bg-[#f8fafc] p-2.5 rounded-xl border border-slate-200/80 shadow-2xs space-y-1">
                                                        <div className="flex items-center justify-between">
                                                            <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                                                                Calculated End:
                                                            </label>
                                                            <span className="text-[8px] bg-emerald-100 text-emerald-800 px-1 py-0.2 rounded font-black uppercase">
                                                                Auto
                                                            </span>
                                                        </div>
                                                        <div className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 font-black text-emerald-950 text-xs bg-emerald-50/90 shadow-2xs flex items-center justify-between">
                                                            <span className="truncate">{formatDateDisplay(assignEndDate)}</span>
                                                            <ShieldCheck size={12} className="text-emerald-600 shrink-0 ml-1" />
                                                        </div>
                                                    </div>

                                                    {/* Validity Policy Pill */}
                                                    <div className="bg-[#f8fafc] p-2.5 rounded-xl border border-slate-200/80 shadow-2xs space-y-1">
                                                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                                                            Tenure Policy:
                                                        </label>
                                                        <div className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-700 text-xs bg-slate-100/90 shadow-2xs flex items-center justify-between">
                                                            <span>{currentConfig?.validity_months || '11 Months'}</span>
                                                            <Lock size={11} className="text-slate-400 shrink-0" />
                                                        </div>
                                                    </div>

                                                    {/* Agreed Monthly Rent Input */}
                                                    <div className="bg-[#f8fafc] p-2.5 rounded-xl border border-orange-200 shadow-2xs space-y-1">
                                                        <div className="flex items-center justify-between">
                                                            <label className="text-[10px] font-black uppercase tracking-wider text-[#ea580c] block">
                                                                Monthly Rent:
                                                            </label>
                                                            {foundStudent?.active_pre_booking && (
                                                                <span className="text-[8px] bg-amber-100 text-amber-800 px-1 py-0.2 rounded font-black uppercase">
                                                                    Locked
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="relative">
                                                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#ea580c] font-black text-xs">₹</span>
                                                            <input
                                                                type="number"
                                                                placeholder="e.g. 7500"
                                                                value={assignRentAmount}
                                                                onChange={(e) => setAssignRentAmount(e.target.value)}
                                                                disabled={!!foundStudent?.active_pre_booking}
                                                                className="w-full pl-6 pr-2.5 py-1.5 rounded-lg border border-[#ea580c]/50 font-black text-slate-900 text-xs focus:outline-none focus:border-[#ea580c] focus:ring-1 focus:ring-[#ea580c]/20 bg-white shadow-2xs disabled:opacity-75 disabled:bg-slate-100"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Luxury Mobile Summary Pill */}
                                                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 text-white shadow-2xs">
                                                    <span className="text-[10px] font-bold text-slate-300">Agreed Rent:</span>
                                                    <span className="text-xs font-black text-amber-400 font-mono">
                                                        {assignRentAmount ? `₹${Number(assignRentAmount).toLocaleString()}/mo` : 'Not Specified'}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* DESKTOP / TABLET ONLY (hidden sm:block) */}
                                            <div className="hidden sm:block space-y-4">
                                                <div className="flex sm:items-center justify-between border-b border-slate-100 pb-3 gap-1">
                                                    <h5 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                                                        <CalendarIcon size={18} variant="Bold" className="text-[#ea580c] shrink-0" />
                                                        <span>Agreement Tenure & Monthly Rent Details</span>
                                                    </h5>
                                                    <span className="text-xs font-bold text-slate-400">Specify dates & rent before dispatching</span>
                                                </div>

                                                {/* Progress Bar Style Chip for Agreement Coverage (Start -> End) */}
                                                <div className="bg-[#0f172a] text-white p-4 rounded-2xl border border-slate-800 space-y-2">
                                                    <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                                                        <span className="flex items-center gap-1.5 text-slate-300">
                                                            <CalendarIcon size={13} className="text-[#ea580c]" /> Start Date: {formatDateDisplay(assignStartDate)}
                                                        </span>
                                                        <span className="flex items-center gap-1.5 text-slate-300">
                                                            <ShieldTick size={13} className="text-emerald-400" /> End Date: {formatDateDisplay(assignEndDate)}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-3 text-sm font-extrabold text-white">
                                                        <span className="truncate">{formatDateDisplay(assignStartDate)}</span>
                                                        <div className="flex-1 max-w-[240px] h-1.5 bg-slate-800 rounded-full mx-2 overflow-hidden flex items-center">
                                                            <div className="w-full h-full bg-[#ea580c] rounded-full" />
                                                        </div>
                                                        <span className="truncate text-right text-emerald-400">{formatDateDisplay(assignEndDate)}</span>
                                                    </div>
                                                </div>

                                                {/* 2 Cols on Tablet, 4 Cols on Desktop */}
                                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                                                    <div>
                                                        <label className="block text-slate-500 font-bold mb-1 text-xs">Agreement Start Date:</label>
                                                        <input
                                                            type="date"
                                                            value={assignStartDate}
                                                            onChange={(e) => handleStartDateChange(e.target.value)}
                                                            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 text-xs focus:outline-none focus:border-[#ea580c] bg-white shadow-2xs transition-all"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-slate-500 font-bold mb-1 text-xs">Validity (Global Rule):</label>
                                                        <input
                                                            type="text"
                                                            value={currentConfig?.validity_months || '11 Months'}
                                                            readOnly
                                                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-500 text-xs bg-slate-50/80 cursor-not-allowed shadow-2xs transition-all"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-emerald-600 font-bold mb-1 text-xs flex items-center justify-between">
                                                            <span>Calculated End Date:</span>
                                                            <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-black">Auto</span>
                                                        </label>
                                                        <input
                                                            type="date"
                                                            value={assignEndDate}
                                                            readOnly
                                                            className="w-full px-3 py-2.5 rounded-xl border border-emerald-300 font-black text-emerald-900 text-xs bg-emerald-50/90 cursor-not-allowed shadow-2xs"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-[#ea580c] font-bold mb-1 text-xs flex items-center justify-between">
                                                            <span className="flex items-center gap-1">
                                                                <Wallet2 size={13} className="text-[#ea580c]" />
                                                                <span>Agreed Monthly Rent:</span>
                                                            </span>
                                                            {foundStudent?.active_pre_booking && (
                                                                <span className="text-[10px] text-amber-700 font-bold flex items-center gap-1">
                                                                    <Lock size={10} className="text-amber-600 shrink-0" /> Locked
                                                                </span>
                                                            )}
                                                        </label>
                                                        <div className="relative">
                                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                                                            <input
                                                                type="number"
                                                                placeholder="e.g. 7500"
                                                                value={assignRentAmount}
                                                                onChange={(e) => setAssignRentAmount(e.target.value)}
                                                                disabled={!!foundStudent?.active_pre_booking}
                                                                className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-slate-300 font-black text-slate-900 text-xs focus:outline-none focus:border-[#ea580c] bg-white shadow-2xs disabled:opacity-75 disabled:bg-slate-100 disabled:cursor-not-allowed transition-all"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-100 text-xs font-bold text-slate-600">
                                                    <span>Tenure Coverage: <strong>{formatDateDisplay(assignStartDate)}</strong> to <strong className="text-emerald-700">{formatDateDisplay(assignEndDate)}</strong></span>
                                                    <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 font-black text-xs">
                                                        Agreed Rent: {assignRentAmount ? `₹${Number(assignRentAmount).toLocaleString()}/mo` : 'Not Specified'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* 4. Overlap Warnings & Acknowledgements */}
                                        {(sameHostelOverlap || externalHostelOverlap) && (
                                            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-red-200 shadow-xs space-y-3 sm:space-y-4">
                                                <h5 className="font-black text-red-600 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-red-100 pb-2">
                                                    <AlertTriangle size={15} className="shrink-0" />
                                                    <span>ACTION REQUIRED: ACTIVE AGREEMENT OVERLAP DETECTED</span>
                                                </h5>
                                                
                                                {/* Important Rule Banner */}
                                                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs font-bold space-y-1">
                                                    <div className="flex items-center gap-1.5 text-amber-700 font-black uppercase text-[11px]">
                                                        <AlertCircle size={14} className="shrink-0" />
                                                        <span>ZAROORI NIYAM (IMPORTANT RULE):</span>
                                                    </div>
                                                    <p className="leading-relaxed">
                                                        Overlapping agreement tabhi create kariyega jab bacche ka picchle hostel / room ka agreement khtm hone wala ho ya fir 1 mahine se kam bacha ho agreement khtm hone ko.
                                                    </p>
                                                </div>

                                                {sameHostelOverlap && (
                                                    <div className="flex flex-col gap-2 p-3 bg-red-50 rounded-xl border border-red-100">
                                                        <p className="text-xs font-bold text-red-900 leading-relaxed">
                                                            <strong className="uppercase">SAME HOSTEL AMENDMENT:</strong> {foundStudent.full_name} ka issi hostel me ek active agreement already chal raha hai (Valid until: {formatDateDisplay(sameHostelOverlap.valid_until)}). Naya agreement bhejne par purana agreement replace (supersede) ho jayega.
                                                        </p>
                                                        <label className="flex items-start gap-2 mt-1 cursor-pointer">
                                                            <input 
                                                                type="checkbox" 
                                                                checked={isSameHostelAck}
                                                                onChange={(e) => setIsSameHostelAck(e.target.checked)}
                                                                className="mt-0.5 rounded text-red-600 focus:ring-red-500 bg-white border-red-300 w-4 h-4"
                                                            />
                                                            <span className="text-xs font-bold text-red-800">
                                                                Main acknowledge karta/karti hoon ki yeh action purane agreement ko replace karke naya amended contract generate karega.
                                                            </span>
                                                        </label>
                                                    </div>
                                                )}

                                                {externalHostelOverlap && (
                                                    <div className="flex flex-col gap-2 p-3 bg-amber-50 rounded-xl border border-amber-200">
                                                        <p className="text-xs font-bold text-amber-900 leading-relaxed">
                                                            <strong className="uppercase">CROSS-HOSTEL TRANSFER:</strong> {foundStudent.full_name} ka active agreement <strong className="text-amber-700">{externalHostelOverlap.hostel_name}</strong> me already chal raha hai. Naya agreement create karne par unhe picchle hostel portal se manual Checkout / Notice Period initiate karna hoga.
                                                        </p>
                                                        <label className="flex items-start gap-2 mt-1 cursor-pointer">
                                                            <input 
                                                                type="checkbox" 
                                                                checked={isExternalHostelAck}
                                                                onChange={(e) => setIsExternalHostelAck(e.target.checked)}
                                                                className="mt-0.5 rounded text-amber-600 focus:ring-amber-500 bg-white border-amber-300 w-4 h-4"
                                                            />
                                                            <span className="text-xs font-bold text-amber-800">
                                                                Main acknowledge karta/karti hoon ki student ka doosre hostel me active agreement hai aur main fir bhi naya agreement assign karna chahta/chahti hoon.
                                                            </span>
                                                        </label>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* 5. Action Buttons Bar: Cancel (muted grey pill) & Send Agreement (solid orange pill) */}
                                        <div className="flex flex-col-reverse xs:flex-row items-stretch xs:items-center justify-end gap-2.5 sm:gap-3 pt-2">
                                            <button
                                                type="button"
                                                onClick={() => setFoundStudent(null)}
                                                className="w-full xs:w-auto px-6 py-2.5 sm:py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-all cursor-pointer text-center"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const hasSameOverlap = Boolean(sameHostelOverlap);
                                                    const hasExternalOverlap = Boolean(externalHostelOverlap);
                                                    const isAckMissing = (hasSameOverlap && !isSameHostelAck) || (hasExternalOverlap && !isExternalHostelAck);
                                                    
                                                    if (isAssigning || isAckMissing) return;

                                                    triggerConfirm({
                                                        title: 'Send Rent Agreement',
                                                        message: `Kya aap ${foundStudent.full_name} (${foundStudent.aava_id}) ko rent agreement link bhejna chahte hain?`,
                                                        confirmText: 'Yes, Send Agreement',
                                                        cancelText: 'Cancel',
                                                        isDestructive: false,
                                                        onConfirm: () => {
                                                            handleAssignAgreement();
                                                        }
                                                    });
                                                }}
                                                disabled={isAssigning || (sameHostelOverlap && !isSameHostelAck) || (externalHostelOverlap && !isExternalHostelAck)}
                                                className={`w-full xs:w-auto px-8 py-2.5 sm:py-3 rounded-full font-bold text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-2 ${
                                                    (isAssigning || (sameHostelOverlap && !isSameHostelAck) || (externalHostelOverlap && !isExternalHostelAck))
                                                        ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none opacity-80'
                                                        : 'bg-[#ea580c] hover:bg-[#c2410c] active:bg-[#9a3412] text-white cursor-pointer hover:shadow-md'
                                                }`}
                                            >
                                                {isAssigning ? <Loader2 size={16} className="animate-spin" /> : <Send2 size={16} variant="Bold" />}
                                                <span>Send Agreement</span>
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                            </div>

                            {/* Assigned Students Status Log Section */}
                            <div className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-6 md:p-8 shadow-sm">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 mb-6">
                                    <div>
                                        <h3 className="font-[1000] text-lg sm:text-xl text-slate-900 flex items-center gap-2.5">
                                            <History size={22} className="text-[#ea580c]" />
                                            Linked Student Agreements ({currentAssigned.length})
                                        </h3>
                                        <p className="text-xs text-slate-500 font-medium mt-1">
                                            Track check-in validity period and digital signature acceptance status for each student.
                                        </p>
                                    </div>
                                </div>

                                {currentAssigned.length === 0 ? (
                                    <div className="text-center py-12 sm:py-16 bg-slate-50/80 rounded-3xl border border-dashed border-slate-300 p-6">
                                        <UserCheck size={44} className="mx-auto text-slate-300 mb-3" />
                                        <p className="font-bold text-slate-800 text-base">No students linked to agreement yet</p>
                                        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">Use the search box above to find a student and assign the digital stay agreement.</p>
                                    </div>
                                ) : (
                                    <>
                                        {/* DESKTOP TABLE VIEW (lg and up) */}
                                        <div className="hidden lg:block overflow-x-auto">
                                            <table className="w-full text-left border-collapse min-w-[950px]">
                                                <thead>
                                                    <tr className="border-b border-slate-200 text-[11px] font-[1000] uppercase text-slate-400 tracking-wider">
                                                        <th className="pb-4 pl-3">Student & Aava ID</th>
                                                        <th className="pb-4">Room</th>
                                                        <th className="pb-4">Agreed Rent</th>
                                                        <th className="pb-4">Start Date</th>
                                                        <th className="pb-4">Valid Until</th>
                                                        <th className="pb-4">Digital Status</th>
                                                        <th className="pb-4">AI ID Audit</th>
                                                        <th className="pb-4 text-right pr-3">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                                                    {paginatedAssigned.map((item) => (
                                                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors group">
                                                            <td className="py-4 pl-3">
                                                                <div className="font-[1000] text-slate-900 text-sm">{item.full_name}</div>
                                                                <div className="flex items-center gap-1.5 mt-1">
                                                                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#3b0764] text-purple-100 font-mono font-bold text-[10px] border border-purple-900/60 shadow-2xs">
                                                                        {item.aava_id}
                                                                    </span>
                                                                    {item.booking_source === 'Prebooking' || item.prebooking_id ? (
                                                                        <span className="inline-block px-2 py-0.5 rounded-md bg-purple-100 text-purple-700 font-extrabold text-[9px] border border-purple-200">
                                                                            Prebooking
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 font-extrabold text-[9px] border border-emerald-200">
                                                                            Direct Entry
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="py-4 font-[1000] text-slate-800 text-sm">{item.room_number}</td>
                                                            <td className="py-4 font-[1000] text-[#ea580c] text-sm">
                                                                {item.rent_amount && item.rent_amount !== 'N/A' 
                                                                    ? item.rent_amount 
                                                                    : (item.monthly_rent ? `₹${Number(item.monthly_rent).toLocaleString()}` : 'N/A')}
                                                            </td>
                                                            <td className="py-4">
                                                                <span className="text-slate-900 font-bold block">{item.start_date || item.assigned_at}</span>
                                                                <span className="text-[10px] text-slate-400 font-semibold block">Issued: {item.assigned_at}</span>
                                                            </td>
                                                            <td className="py-4">
                                                                <span className="font-[1000] text-slate-900 block">{item.valid_until}</span>
                                                                <span className="text-[11px] text-slate-400 font-bold">({item.validity_months})</span>
                                                            </td>
                                                            <td className="py-4">
                                                                {item.status === 'Signed & Verified' ? (
                                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white font-[1000] text-[11px] shadow-xs">
                                                                        <CheckCircle2 size={13} className="text-white" />
                                                                        Signed & Verified
                                                                    </span>
                                                                ) : item.status === 'Pending Verification' ? (
                                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white font-[1000] text-[11px] shadow-xs">
                                                                        <Clock size={13} className="text-white" />
                                                                        Pending Verification
                                                                    </span>
                                                                ) : item.status === 'Rejected' ? (
                                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white font-[1000] text-[11px] shadow-xs">
                                                                        <ShieldAlert size={13} className="text-white" />
                                                                        Rejected
                                                                    </span>
                                                                ) : item.status === 'Expired' || item.early_checkout_reason ? (
                                                                    <div>
                                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white font-[1000] text-[11px] shadow-xs">
                                                                            <XCircle size={13} className="text-white" />
                                                                            Expired {item.early_checkout_reason ? '(Left Early)' : ''}
                                                                        </span>
                                                                        {item.early_checkout_reason && (
                                                                            <span className="text-[10px] text-rose-600 font-extrabold block mt-0.5 max-w-[170px] leading-tight">
                                                                                {item.early_checkout_reason}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 text-slate-100 font-[1000] text-[11px]">
                                                                        <Clock size={13} className="text-slate-300" />
                                                                        Signature Pending
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="py-4">
                                                                {item.ai_verification_status === 'APPROVED' || item.ai_verification_status === 'EXPIRED_EARLY' ? (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSelectedKycModal({ isOpen: true, item })}
                                                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-extrabold text-[11px] border border-emerald-300 transition-colors cursor-pointer shadow-2xs"
                                                                    >
                                                                        <ShieldCheck size={13} /> AI Approved ({item.ai_verification_score != null ? `${item.ai_verification_score}%` : 'Admin'})
                                                                    </button>
                                                                ) : item.ai_verification_status === 'REJECTED' ? (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSelectedKycModal({ isOpen: true, item })}
                                                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 hover:bg-red-200 text-red-800 font-extrabold text-[11px] border border-red-300 transition-colors cursor-pointer shadow-2xs"
                                                                    >
                                                                        <ShieldAlert size={13} /> Rejected ({item.ai_verification_score != null ? `${item.ai_verification_score}%` : '0%'})
                                                                    </button>
                                                                ) : item.ai_verification_status === 'NEEDS_REVIEW' || item.id_proof_url ? (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSelectedKycModal({ isOpen: true, item })}
                                                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 font-extrabold text-[11px] border border-amber-300 transition-colors cursor-pointer shadow-2xs"
                                                                    >
                                                                        <ShieldAlert size={13} /> Needs Review ({item.ai_verification_score != null ? `${item.ai_verification_score}%` : 'Pending'})
                                                                    </button>
                                                                ) : (
                                                                    <span className="text-slate-400 font-medium text-[11px]">No ID Uploaded</span>
                                                                )}
                                                            </td>
                                                            <td className="py-4 text-right pr-3">
                                                                <div className="flex items-center justify-end gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setSelectedPreviewAgreement(item);
                                                                            setIsPreviewModalOpen(true);
                                                                        }}
                                                                        className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                                                        title="View Agreement Copy"
                                                                    >
                                                                        <Eye size={14} /> View Copy
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleRevokeAssignment(item.id)}
                                                                        className="p-1.5 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                                                        title="Revoke Link"
                                                                    >
                                                                        <Trash2 size={16} />
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* MOBILE & TABLET CARD VIEW (below lg) */}
                                        <div className="block lg:hidden space-y-3.5">
                                            {paginatedAssigned.map((item) => (
                                                <div key={item.id} className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-3 shadow-xs">
                                                    {/* Header: Student Name & ID Badges */}
                                                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                                                        <div className="min-w-0">
                                                            <h4 className="font-[1000] text-slate-900 text-sm sm:text-base truncate">{item.full_name}</h4>
                                                            <div className="flex items-center gap-1.5 mt-1">
                                                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#3b0764] text-purple-100 font-mono font-bold text-[10px] border border-purple-900/60 shadow-2xs">
                                                                    {item.aava_id}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Main Status Badge & Source Badge below it */}
                                                        <div className="shrink-0 flex flex-col items-end gap-1 text-right">
                                                            {item.status === 'Signed & Verified' ? (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[10px] shadow-2xs">
                                                                    <CheckCircle2 size={12} className="text-white" />
                                                                    Signed
                                                                </span>
                                                            ) : item.status === 'Pending Verification' ? (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500 text-white font-bold text-[10px] shadow-2xs">
                                                                    <Clock size={12} className="text-white" />
                                                                    Pending
                                                                </span>
                                                            ) : item.status === 'Rejected' ? (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-bold text-[10px] shadow-2xs">
                                                                    <ShieldAlert size={12} className="text-white" />
                                                                    Rejected
                                                                </span>
                                                            ) : item.status === 'Expired' || item.early_checkout_reason ? (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-bold text-[10px] shadow-2xs">
                                                                    <XCircle size={12} className="text-white" />
                                                                    Expired
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-800 text-white font-bold text-[10px]">
                                                                    <Clock size={12} className="text-slate-300" />
                                                                    Pending
                                                                </span>
                                                            )}

                                                            {/* Direct Entry / Prebooking Badge just below Status */}
                                                            {item.booking_source === 'Prebooking' || item.prebooking_id ? (
                                                                <span className="inline-block px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-extrabold text-[9px] border border-purple-200">
                                                                    Prebooking
                                                                </span>
                                                            ) : (
                                                                <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-extrabold text-[9px] border border-emerald-200">
                                                                    Direct Entry
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Expired Reason & AI Audit Pills Row if available */}
                                                    {(item.early_checkout_reason || item.id_proof_url || item.ai_verification_status) && (
                                                        <div className="flex items-center justify-between gap-2 flex-wrap text-[10px] bg-slate-50 p-2 rounded-xl border border-slate-100">
                                                            {item.early_checkout_reason ? (
                                                                <span className="text-rose-600 font-bold leading-tight flex items-center gap-1">
                                                                    <AlertCircle size={12} /> Left early ({item.early_checkout_reason})
                                                                </span>
                                                            ) : <span className="text-slate-400 font-medium">Identity & Audit Status</span>}

                                                            {item.ai_verification_status === 'APPROVED' || item.ai_verification_status === 'EXPIRED_EARLY' ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setSelectedKycModal({ isOpen: true, item })}
                                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[9px] border border-emerald-200 cursor-pointer ml-auto"
                                                                >
                                                                    <ShieldCheck size={11} /> AI Approved ({item.ai_verification_score != null ? `${item.ai_verification_score}%` : 'Admin'})
                                                                </button>
                                                            ) : item.ai_verification_status === 'REJECTED' ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setSelectedKycModal({ isOpen: true, item })}
                                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[9px] border border-rose-200 cursor-pointer ml-auto"
                                                                >
                                                                    <ShieldAlert size={11} /> AI Rejected ({item.ai_verification_score != null ? `${item.ai_verification_score}%` : '0%'})
                                                                </button>
                                                            ) : item.ai_verification_status === 'NEEDS_REVIEW' || item.id_proof_url ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setSelectedKycModal({ isOpen: true, item })}
                                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[9px] border border-amber-200 cursor-pointer ml-auto"
                                                                >
                                                                    <ShieldAlert size={11} /> Needs Review ({item.ai_verification_score != null ? `${item.ai_verification_score}%` : 'Pending'})
                                                                </button>
                                                            ) : null}
                                                        </div>
                                                    )}

                                                    {/* 2x2 Details Grid */}
                                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                                        <div className="bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                                                            <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wider">Room</span>
                                                            <span className="font-[1000] text-slate-900 text-xs">Room {item.room_number}</span>
                                                        </div>
                                                        <div className="bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                                                            <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wider">Agreed Rent</span>
                                                            <span className="font-[1000] text-orange-600 text-xs">
                                                                {item.rent_amount && item.rent_amount !== 'N/A' 
                                                                    ? item.rent_amount 
                                                                    : (item.monthly_rent ? `₹${Number(item.monthly_rent).toLocaleString()}` : 'N/A')}
                                                            </span>
                                                        </div>
                                                        <div className="bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                                                            <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wider">Start Date</span>
                                                            <span className="font-bold text-slate-800 text-[11px]">{item.start_date || item.assigned_at}</span>
                                                        </div>
                                                        <div className="bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                                                            <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wider">Valid Until</span>
                                                            <span className="font-bold text-slate-800 text-[11px]">{item.valid_until}</span>
                                                        </div>
                                                    </div>

                                                    {/* Mobile Actions Toolbar */}
                                                    <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedPreviewAgreement(item);
                                                                setIsPreviewModalOpen(true);
                                                            }}
                                                            className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs active:scale-95"
                                                        >
                                                            <Eye size={14} /> <span>View Copy</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedKycModal({ isOpen: true, item })}
                                                            className="flex-1 py-2 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs active:scale-95"
                                                        >
                                                            <ShieldCheck size={14} /> <span>AI Audit</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleRevokeAssignment(item.id)}
                                                            className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 shrink-0 cursor-pointer active:scale-95"
                                                            title="Revoke Link"
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Pagination Controls Bar (25 items per page) */}
                                        {currentAssigned.length > 0 && (
                                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 mt-5 border-t border-slate-100">
                                                <div className="text-xs font-bold text-slate-500">
                                                    Showing <span className="text-slate-900 font-extrabold">{Math.min((assignedPage - 1) * ASSIGNED_PER_PAGE + 1, currentAssigned.length)}</span> to <span className="text-slate-900 font-extrabold">{Math.min(assignedPage * ASSIGNED_PER_PAGE, currentAssigned.length)}</span> of <span className="text-slate-900 font-extrabold">{currentAssigned.length}</span> linked agreements
                                                </div>

                                                {totalAssignedPages > 1 && (
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            disabled={assignedPage === 1}
                                                            onClick={() => setAssignedPage(prev => Math.max(prev - 1, 1))}
                                                            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 cursor-pointer"
                                                        >
                                                            <ChevronLeft size={14} /> Previous
                                                        </button>

                                                        <div className="flex items-center gap-1 px-1">
                                                            {Array.from({ length: totalAssignedPages }, (_, i) => i + 1).map((pageNum) => {
                                                                if (
                                                                    pageNum === 1 || 
                                                                    pageNum === totalAssignedPages || 
                                                                    (pageNum >= assignedPage - 1 && pageNum <= assignedPage + 1)
                                                                ) {
                                                                    return (
                                                                        <button
                                                                            key={pageNum}
                                                                            type="button"
                                                                            onClick={() => setAssignedPage(pageNum)}
                                                                            className={`w-8 h-8 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                                                                assignedPage === pageNum 
                                                                                    ? 'bg-slate-900 text-white shadow-xs' 
                                                                                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                                                                            }`}
                                                                        >
                                                                            {pageNum}
                                                                        </button>
                                                                    );
                                                                } else if (
                                                                    (pageNum === 2 && assignedPage > 3) || 
                                                                    (pageNum === totalAssignedPages - 1 && assignedPage < totalAssignedPages - 2)
                                                                ) {
                                                                    return <span key={pageNum} className="text-slate-400 font-bold px-0.5 text-xs">...</span>;
                                                                }
                                                                return null;
                                                            })}
                                                        </div>

                                                        <button
                                                            type="button"
                                                            disabled={assignedPage === totalAssignedPages}
                                                            onClick={() => setAssignedPage(prev => Math.min(prev + 1, totalAssignedPages))}
                                                            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 cursor-pointer"
                                                        >
                                                            Next <ChevronRight size={14} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                    {/* Add New Clause Modal */}
                    <AnimatePresence>
                        {isAddModalOpen && (
                            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 overflow-y-auto">
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="fixed inset-0 bg-slate-900/75 backdrop-blur-md"
                                />
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                                    className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden z-10 p-6 sm:p-8"
                                >
                                    <div className="flex items-center justify-between pb-5 border-b border-slate-100 mb-6">
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center border border-orange-500/20">
                                                <Plus size={22} />
                                            </div>
                                            <div>
                                                <h3 className="font-[1000] text-lg text-slate-900">Add Agreement Rule Point</h3>
                                                <p className="text-xs font-bold text-slate-400">For {currentHostel?.name}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setIsAddModalOpen(false)}
                                            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                                        >
                                            <X size={18} />
                                        </button>
                                    </div>

                                    <form onSubmit={handleAddClause} className="space-y-5">
                                        <div>
                                            <label className="block text-xs font-[1000] text-slate-500 uppercase tracking-wider mb-2">Point Title</label>
                                            <input
                                                type="text"
                                                required
                                                value={newClauseForm.title}
                                                onChange={(e) => setNewClauseForm({ ...newClauseForm, title: e.target.value })}
                                                placeholder="e.g. Electricity Usage Rules"
                                                className="w-full px-4 py-3 rounded-2xl border border-slate-200 font-bold text-sm text-slate-900 focus:outline-none focus:border-orange-500 transition-all bg-slate-50/60 focus:bg-white"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-[1000] text-slate-500 uppercase tracking-wider mb-2">Rule Wording / Description</label>
                                            <textarea
                                                rows={4}
                                                required
                                                value={newClauseForm.content}
                                                onChange={(e) => setNewClauseForm({ ...newClauseForm, content: e.target.value })}
                                                placeholder="Type the exact rule description here..."
                                                className="w-full px-4 py-3 rounded-2xl border border-slate-200 font-medium text-sm text-slate-800 leading-relaxed focus:outline-none focus:border-orange-500 transition-all bg-slate-50/60 focus:bg-white"
                                            />
                                        </div>

                                        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                                            <button
                                                type="button"
                                                onClick={() => setIsAddModalOpen(false)}
                                                className="px-5 py-3 rounded-2xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                className="px-6 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                                            >
                                                Add Rule Point
                                            </button>
                                        </div>
                                    </form>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Tenant Agreement Preview Modal */}
                    <AgreementPreviewModal 
                        isOpen={isPreviewModalOpen}
                        onClose={() => {
                            setIsPreviewModalOpen(false);
                            setSelectedPreviewAgreement(null);
                        }}
                        selectedPreviewAgreement={selectedPreviewAgreement}
                        currentHostel={currentHostel}
                        currentConfig={currentConfig}
                        currentClauses={currentClauses}
                        onSendAgreement={() => {
                            setIsPreviewModalOpen(false);
                            if (!selectedPreviewAgreement) {
                                setActiveTab('assign');
                            }
                        }}
                    />

                    {/* AI Aadhaar & ID Verification Audit Modal */}
                    {selectedKycModal.isOpen && selectedKycModal.item && (
                        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen z-[10000] flex items-center justify-center p-4 overflow-y-auto m-0">
                            <div 
                                onClick={() => setSelectedKycModal({ isOpen: false, item: null })}
                                className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200 m-0 cursor-pointer"
                            />
                            <div className="relative z-10 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-2xl w-[94%] sm:w-full shadow-2xl space-y-3.5 sm:space-y-5 border border-slate-200 my-auto max-h-[90vh] overflow-y-auto custom-scrollbar">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 sm:pb-3">
                                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                                            <ShieldCheck size={18} className="sm:w-5 sm:h-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="font-[1000] text-slate-900 text-xs sm:text-base leading-snug truncate">Aadhaar & Identity Verification Audit</h3>
                                            <p className="text-[10px] sm:text-xs text-slate-500 font-medium truncate">{selectedKycModal.item.full_name} ({selectedKycModal.item.aava_id})</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setSelectedKycModal({ isOpen: false, item: null })}
                                        className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer shrink-0"
                                    >
                                        <X size={16} className="sm:w-5 sm:h-5" />
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                                    {/* Uploaded ID Proof Image with Spinner & Fullscreen Trigger */}
                                    <div className="space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-200 flex flex-col justify-between">
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-600">Uploaded Aadhaar Document</span>
                                                {selectedKycModal.item.id_proof_url && (
                                                    <span className="text-[10px] font-bold text-orange-600 flex items-center gap-1">
                                                        <ZoomIn size={12} /> Expand
                                                    </span>
                                                )}
                                            </div>

                                            {selectedKycModal.item.id_proof_url ? (
                                                <div 
                                                    onClick={() => setIsFullScreenImageOpen(true)}
                                                    className="relative w-full h-44 sm:h-52 rounded-xl overflow-hidden border border-slate-200 shadow-2xs group cursor-pointer bg-slate-100 flex items-center justify-center"
                                                >
                                                    {/* Image Loading Spinner */}
                                                    {isKycImageLoading && (
                                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100/90 backdrop-blur-xs z-10 space-y-2">
                                                            <Loader2 size={24} className="animate-spin text-orange-500" />
                                                            <span className="text-[11px] font-bold text-slate-500">Loading document image...</span>
                                                        </div>
                                                    )}

                                                    <img 
                                                        src={selectedKycModal.item.id_proof_url} 
                                                        alt="Uploaded Aadhaar" 
                                                        onLoad={() => setIsKycImageLoading(false)}
                                                        onError={() => setIsKycImageLoading(false)}
                                                        className={`w-full h-44 sm:h-52 object-cover rounded-xl transition-all duration-300 group-hover:scale-105 ${isKycImageLoading ? 'opacity-0' : 'opacity-100'}`} 
                                                    />

                                                    {/* Hover Overlay */}
                                                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-bold text-xs">
                                                        <Maximize2 size={16} />
                                                        <span>Full Screen Preview</span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="h-44 sm:h-52 flex items-center justify-center bg-slate-100 rounded-xl text-slate-400 text-xs font-bold">
                                                    No document image available
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-[10px] text-slate-400 font-medium text-center italic mt-1">
                                            Click photo to open full-screen inspector view
                                        </p>
                                    </div>

                                    {/* AI Audit & Mismatch Report */}
                                    <div className="space-y-3 bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-200 flex flex-col justify-between">
                                        <div className="space-y-2">
                                            <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-600 block">AI Match Report</span>
                                            
                                            <div className="flex items-center justify-between text-xs font-bold bg-white p-2.5 rounded-xl border border-slate-200">
                                                <span className="text-slate-500">Confidence Score:</span>
                                                <span className="text-orange-600 font-black">
                                                    {selectedKycModal.item.ai_verification_score != null 
                                                        ? `${selectedKycModal.item.ai_verification_score}%` 
                                                        : '0%'}
                                                </span>
                                            </div>

                                            <div className="text-xs bg-white p-2.5 rounded-xl border border-slate-200 space-y-1">
                                                <div className="font-bold text-slate-700">Registered Name:</div>
                                                <div className="font-black text-slate-900">{selectedKycModal.item.full_name}</div>
                                            </div>

                                            {selectedKycModal.item.extracted_name && (
                                                <div className="text-xs bg-white p-2.5 rounded-xl border border-slate-200 space-y-1">
                                                    <div className="font-bold text-slate-700">Extracted Name:</div>
                                                    <div className="font-black text-slate-900">{selectedKycModal.item.extracted_name}</div>
                                                </div>
                                            )}

                                            {selectedKycModal.item.ai_discrepancy_notes && (
                                                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-semibold text-amber-900">
                                                    {selectedKycModal.item.ai_discrepancy_notes}
                                                </div>
                                            )}
                                        </div>

                                        {/* Admin Action Buttons OR Status Badge (Hidden after Rejection or Approval) */}
                                        <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                                            {selectedKycModal.item.status === 'Rejected' || selectedKycModal.item.ai_verification_status === 'REJECTED' ? (
                                                <div className="w-full py-2.5 px-3 rounded-xl bg-rose-100 text-rose-800 font-black text-xs flex items-center justify-center gap-2 border border-rose-200">
                                                    <XCircle size={16} className="text-rose-600 shrink-0" />
                                                    <span>Document Rejected</span>
                                                </div>
                                            ) : selectedKycModal.item.status === 'Signed & Verified' || selectedKycModal.item.status === 'Expired' || selectedKycModal.item.ai_verification_status === 'APPROVED' || selectedKycModal.item.ai_verification_status === 'EXPIRED_EARLY' ? (
                                                <div className="w-full py-2.5 px-3 rounded-xl bg-emerald-100 text-emerald-800 font-black text-xs flex items-center justify-center gap-2 border border-emerald-200">
                                                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                                                    <span>Signed & Verified</span>
                                                </div>
                                            ) : (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setConfirmModalConfig({
                                                                isOpen: true,
                                                                title: "Approve Aadhaar Document?",
                                                                message: `Are you sure you want to approve identity document for ${selectedKycModal.item.full_name}? Verification status will be updated to Signed & Verified.`,
                                                                confirmText: "Approve ID",
                                                                cancelText: "Cancel",
                                                                isDestructive: false,
                                                                onConfirm: () => {
                                                                    setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
                                                                    handleOverrideKycStatus(selectedKycModal.item.id, 'APPROVED');
                                                                }
                                                            });
                                                        }}
                                                        disabled={updatingKycStatus}
                                                        className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                                                    >
                                                        {updatingKycStatus ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                                                        <span>Approve ID</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setConfirmModalConfig({
                                                                isOpen: true,
                                                                title: "Reject Aadhaar Document?",
                                                                message: `Are you sure you want to reject identity document for ${selectedKycModal.item.full_name}? The document will be marked as rejected.`,
                                                                confirmText: "Reject ID",
                                                                cancelText: "Cancel",
                                                                isDestructive: true,
                                                                onConfirm: () => {
                                                                    setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
                                                                    handleOverrideKycStatus(selectedKycModal.item.id, 'REJECTED');
                                                                }
                                                            });
                                                        }}
                                                        disabled={updatingKycStatus}
                                                        className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                                                    >
                                                        {updatingKycStatus ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
                                                        <span>Reject ID</span>
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Full-Screen Image Lightbox Preview Modal */}
                    <AnimatePresence>
                        {isFullScreenImageOpen && selectedKycModal.item?.id_proof_url && (
                            <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen z-[10001] flex items-center justify-center p-4 overflow-hidden m-0">
                                <motion.div 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={() => setIsFullScreenImageOpen(false)}
                                    className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen bg-black/90 backdrop-blur-md cursor-pointer m-0"
                                />
                                
                                <div className="relative z-10 max-w-5xl w-full max-h-[90vh] flex flex-col items-center justify-center">
                                    <button
                                        onClick={() => setIsFullScreenImageOpen(false)}
                                        className="absolute -top-12 right-0 p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold px-3.5 py-1.5"
                                    >
                                        <X size={16} /> Close Full Screen
                                    </button>

                                    <motion.img 
                                        initial={{ scale: 0.9, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.9, opacity: 0 }}
                                        src={selectedKycModal.item.id_proof_url}
                                        alt="Full Screen Document"
                                        className="max-h-[85vh] max-w-full object-contain rounded-2xl shadow-2xl border border-white/20"
                                    />

                                    <p className="text-white/60 text-xs font-medium mt-3">
                                        Click anywhere on backdrop to exit full screen view
                                    </p>
                                </div>
                            </div>
                        )}
                    </AnimatePresence>
                </main>
            </div>
        </div>
    );
}
