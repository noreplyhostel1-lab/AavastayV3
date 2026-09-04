import { useState, useEffect, useCallback } from 'react';
import { 
    getAdminHostelSettings, 
    getAdminWardenPaymentSetups, 
    toggleHostelOnlinePayments, 
    toggleWardenPaymentAccess,
    updateGlobalLateFee,
    updateHostelLateFee,
    getHostelUploadPath,
    linkHostelLogo,
    logHostelLogoAction,
    unlinkHostelLogo,
    toggleAdminOnboardingMode,
    uploadHostelLogoFile,
    removeHostelLogoFile,
    toggleHostelRentAgreement,
    uploadAdminSignatureFile,
    removeAdminSignatureFile,
    saveAdminSignature,
    deleteAdminSignature
} from '@/services/settingsService';
import { supabase } from '@/services/supabase';
import { convertToWebP, validateLogoImage, validateSignatureImage, convertSignatureToWebP } from '../utils/adminSettingsUtils';
import { useSubscription } from '@/context/SubscriptionContext';

export function useAdminSettings(adminAuthContext) {
    const { isHostelManaged } = useSubscription();
    const { 
        hostels, isOnboardingMode, 
        globalLateFeeEnabled, globalLateFeeAmount, globalGracePeriodDays,
        refreshAdminData 
    } = adminAuthContext;

    const [toastConfig, setToastConfig] = useState({ message: '', type: 'success' });
    
    // UI states
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    // Branding & Logo
    const [selectedHostel, setSelectedHostel] = useState('');
    const [previewImage, setPreviewImage] = useState(null);
    const [uploadFile, setUploadFile] = useState(null);
    const [existingLogoUrl, setExistingLogoUrl] = useState('');

    useEffect(() => {
        setPreviewImage(null);
        setUploadFile(null);
        setExistingLogoUrl('');

        if (selectedHostel && hostels && hostels.length > 0) {
            const h = hostels.find(h => h.id === selectedHostel);
            if (h && h.logo_url) {
                setExistingLogoUrl(h.logo_url);
                setPreviewImage(h.logo_url);
            }
        }
    }, [selectedHostel, hostels]);

    const handleImageChange = useCallback(async (e) => {
        const file = e.target.files[0];
        const validation = validateLogoImage(file);
        
        if (!validation.valid) {
            if (validation.error !== "No file selected.") {
                setToastConfig({ message: validation.error, type: "error" });
            }
            return;
        }

        try {
            setToastConfig({ message: "Securely converting to High-Res WebP...", type: "info" });
            const webpFile = await convertToWebP(file);
            setUploadFile(webpFile);

            const reader = new FileReader();
            reader.onloadend = () => setPreviewImage(reader.result);
            reader.readAsDataURL(webpFile);

            setToastConfig({ message: "Image mapped securely. Ready to Publish.", type: "success" });
        } catch (err) {
            console.error(err);
            setToastConfig({ message: "Corrupted image file rejected.", type: "error" });
        }
    }, []);

    const handleSaveLogo = useCallback(async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!selectedHostel) return;
        if (!uploadFile) {
            setToastConfig({ message: "Please select an image first.", type: 'warning' });
            return;
        }

        setIsSaving(true);
        try {
            const filePath = await getHostelUploadPath(selectedHostel);
            if (!filePath) throw new Error("Failed to generate dynamic upload path.");

            let publicUrl = await uploadHostelLogoFile(filePath, uploadFile);
            publicUrl = publicUrl + "?t=" + new Date().getTime();

            await linkHostelLogo(selectedHostel, publicUrl);

            setToastConfig({ message: "Logo successfully saved & securely updated!", type: "success" });
            setUploadFile(null);
            setExistingLogoUrl(publicUrl);
        } catch (error) {
            console.error("Save Error:", error);
            if (error.message.includes('RATE_LIMIT_EXCEEDED')) {
                setToastConfig({ message: "Security Block: Too many attempts! Please wait 5 minutes before trying again.", type: "error" });
            } else {
                setToastConfig({ message: "Process failed: " + error.message, type: "error" });
            }
            await logHostelLogoAction(selectedHostel, 'FAILED', error.message);
        } finally {
            setIsSaving(false);
        }
    }, [selectedHostel, uploadFile]);

    const handleDeleteLogo = useCallback(async () => {
        if (!selectedHostel || !existingLogoUrl) return;

        setIsDeleting(true);
        try {
            const filePath = await getHostelUploadPath(selectedHostel);
            if (filePath) {
                await removeHostelLogoFile(filePath);
            }
            await unlinkHostelLogo(selectedHostel);

            setToastConfig({ message: "Hostel logo securely removed.", type: "success" });
            setPreviewImage(null);
            setUploadFile(null);
            setExistingLogoUrl('');
        } catch (error) {
            console.error("Delete Error:", error);
            if (error.message.includes('RATE_LIMIT_EXCEEDED')) {
                setToastConfig({ message: "Security Block: Too many attempts! Please wait 5 minutes before trying again.", type: "error" });
            } else {
                setToastConfig({ message: "Delete failed: " + error.message, type: "error" });
            }
            await logHostelLogoAction(selectedHostel, 'FAILED', 'Delete Action Failed: ' + error.message);
        } finally {
            setIsDeleting(false);
            setIsDeleteModalOpen(false);
        }
    }, [selectedHostel, existingLogoUrl]);

    // Financial Controls (Payment Settings)
    const [paymentSettings, setPaymentSettings] = useState([]);
    const [loadingPayments, setLoadingPayments] = useState(true);
    const [savingPayment, setSavingPayment] = useState(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [pendingPaymentAction, setPendingPaymentAction] = useState(null);

    // Warden Setups
    const [wardenSetups, setWardenSetups] = useState([]);
    const [loadingWardens, setLoadingWardens] = useState(true);
    const [savingWarden, setSavingWarden] = useState(null);
    const [isWardenModalOpen, setIsWardenModalOpen] = useState(false);
    const [pendingWardenAction, setPendingWardenAction] = useState(null);

    useEffect(() => {
        const abortController = new AbortController();

        const fetchPaymentSettings = async () => {
            setLoadingPayments(true);
            setLoadingAgreements(true);
            try {
                const data = await getAdminHostelSettings();
                if (!abortController.signal.aborted && data) {
                    setPaymentSettings(data);
                    const agreementsMap = {};
                    data.forEach(item => {
                        agreementsMap[item.hostel_id] = item.rent_agreement_enabled || false;
                    });
                    setAgreementSettings(agreementsMap);
                }
            } catch (err) {
                if (!abortController.signal.aborted) {
                    console.error("Failed to fetch payment settings:", err);
                }
            } finally {
                if (!abortController.signal.aborted) {
                    setLoadingPayments(false);
                    setLoadingAgreements(false);
                }
            }
        }

        const fetchWardenSetups = async () => {
            try {
                const data = await getAdminWardenPaymentSetups();
                if (!abortController.signal.aborted && data) {
                    setWardenSetups(data);
                }
            } catch (err) {
                if (!abortController.signal.aborted) {
                    console.error("Failed to fetch warden payment setups:", err);
                }
            } finally {
                if (!abortController.signal.aborted) {
                    setLoadingWardens(false);
                }
            }
        };

        fetchPaymentSettings();
        fetchWardenSetups();

        return () => {
            abortController.abort();
        };
    }, []);

    // Realtime listener for admin_hostel_settings updates (online payments & rent agreements)
    useEffect(() => {
        const channel = supabase
            .channel('admin_hostel_settings_realtime')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'admin_hostel_settings' },
                (payload) => {
                    if (payload.new && payload.new.hostel_id) {
                        if (typeof payload.new.rent_agreement_enabled === 'boolean') {
                            setAgreementSettings(prev => ({
                                ...prev,
                                [payload.new.hostel_id]: payload.new.rent_agreement_enabled
                            }));
                        }
                        if (typeof payload.new.online_payments_enabled === 'boolean') {
                            setPaymentSettings(prev => prev.map(p => 
                                p.hostel_id === payload.new.hostel_id 
                                    ? { ...p, online_payments_enabled: payload.new.online_payments_enabled } 
                                    : p
                            ));
                        }
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const handlePaymentClick = useCallback((hostelId, currentStatus) => {
        if (!isHostelManaged(hostelId)) {
            setToastConfig({ message: 'This property requires an active paid plan.', type: 'error' });
            return;
        }
        setPendingPaymentAction({ hostelId, currentStatus });
        setIsPaymentModalOpen(true);
    }, [isHostelManaged]);

    const executePaymentToggle = useCallback(async () => {
        if (!pendingPaymentAction) return;
        const { hostelId, currentStatus } = pendingPaymentAction;
        if (!isHostelManaged(hostelId)) {
            setToastConfig({ message: 'This property requires an active paid plan.', type: 'error' });
            setIsPaymentModalOpen(false);
            setPendingPaymentAction(null);
            return;
        }

        setSavingPayment(hostelId);
        try {
            const newStatus = !currentStatus;
            await toggleHostelOnlinePayments(hostelId, newStatus);

            setPaymentSettings(prev => prev.map(p => p.hostel_id === hostelId ? { ...p, online_payments_enabled: newStatus } : p));
            setToastConfig({ message: `Online payments ${newStatus ? 'enabled' : 'disabled'} for this property.`, type: 'success' });
        } catch (err) {
            console.error("Error toggling payments:", err);
            setToastConfig({ message: "Failed to update payment settings.", type: "error" });
        } finally {
            setSavingPayment(null);
            setIsPaymentModalOpen(false);
            setPendingPaymentAction(null);
        }
    }, [pendingPaymentAction, isHostelManaged]);

    const handleWardenClick = useCallback((assignmentId, currentStatus) => {
        setPendingWardenAction({ assignmentId, currentStatus });
        setIsWardenModalOpen(true);
    }, []);

    const executeWardenToggle = useCallback(async () => {
        if (!pendingWardenAction) return;
        const { assignmentId, currentStatus } = pendingWardenAction;

        setSavingWarden(assignmentId);
        try {
            const newStatus = !currentStatus;
            await toggleWardenPaymentAccess(assignmentId, newStatus);

            setWardenSetups(prev => prev.map(w => w.assignment_id === assignmentId ? { ...w, can_collect_payments: newStatus } : w));
            setToastConfig({ message: `Warden cash collection ${newStatus ? 'authorized' : 'revoked'}.`, type: 'success' });
        } catch (err) {
            console.error("Error toggling warden access:", err);
            setToastConfig({ message: "Failed to update access.", type: "error" });
        } finally {
            setSavingWarden(null);
            setIsWardenModalOpen(false);
            setPendingWardenAction(null);
        }
    }, [pendingWardenAction]);

    // Late Fees Settings
    const [isGlobalLateFeeEnabled, setIsGlobalLateFeeEnabled] = useState(globalLateFeeEnabled || false);
    const [lateFeeAmount, setLateFeeAmount] = useState(globalLateFeeAmount?.toString() || '0');
    const [gracePeriodDays, setGracePeriodDays] = useState(globalGracePeriodDays?.toString() || '0');
    const [isSavingLateFee, setIsSavingLateFee] = useState(false);

    const [customLateFeeModal, setCustomLateFeeModal] = useState({ isOpen: false, hostelId: null, hostelName: '', use_custom: false, amount: '0', grace: '0' });
    const [isSavingCustomLateFee, setIsSavingCustomLateFee] = useState(false);

    useEffect(() => {
        setIsGlobalLateFeeEnabled(globalLateFeeEnabled || false);
        setLateFeeAmount(globalLateFeeAmount?.toString() || '0');
        setGracePeriodDays(globalGracePeriodDays?.toString() || '0');
    }, [globalLateFeeEnabled, globalLateFeeAmount, globalGracePeriodDays]);

    const saveGlobalLateFeePolicy = useCallback(async () => {
        setIsSavingLateFee(true);
        try {
            await updateGlobalLateFee({
                enabled: isGlobalLateFeeEnabled,
                amount: Number(lateFeeAmount),
                days: Number(gracePeriodDays)
            });
            
            await refreshAdminData();
            setToastConfig({ message: 'Global Late Fee Policy Saved Successfully', type: 'success' });
        } catch (err) {
            console.error("Error saving global late fee:", err);
            setToastConfig({ message: "Failed to save policy", type: "error" });
        } finally {
            setIsSavingLateFee(false);
        }
    }, [isGlobalLateFeeEnabled, lateFeeAmount, gracePeriodDays, refreshAdminData]);

    const saveCustomLateFeePolicy = useCallback(async () => {
        setIsSavingCustomLateFee(true);
        try {
            await updateHostelLateFee({
                hostelId: customLateFeeModal.hostelId,
                useCustom: customLateFeeModal.use_custom,
                amount: Number(customLateFeeModal.amount),
                days: Number(customLateFeeModal.grace)
            });

            setPaymentSettings(prev => prev.map(p => 
                p.hostel_id === customLateFeeModal.hostelId 
                ? { 
                    ...p, 
                    use_custom_late_fee: customLateFeeModal.use_custom,
                    custom_late_fee_amount: Number(customLateFeeModal.amount),
                    custom_grace_period_days: Number(customLateFeeModal.grace)
                  }
                : p
            ));

            setToastConfig({ message: `Custom policy saved for ${customLateFeeModal.hostelName}`, type: 'success' });
            setCustomLateFeeModal(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
            console.error("Error saving custom late fee:", err);
            setToastConfig({ message: "Failed to save custom policy", type: "error" });
        } finally {
            setIsSavingCustomLateFee(false);
        }
    }, [customLateFeeModal]);

    // System Controls
    const [isDemoOnboardingEnabled, setIsDemoOnboardingEnabled] = useState(isOnboardingMode || false);
    const [isTogglingMode, setIsTogglingMode] = useState(false);

    useEffect(() => {
        setIsDemoOnboardingEnabled(isOnboardingMode || false);
    }, [isOnboardingMode]);

    const toggleDemoMode = useCallback(async () => {
        const n = !isDemoOnboardingEnabled;
        setIsTogglingMode(true);
        try {
            await toggleAdminOnboardingMode(n);
            setIsDemoOnboardingEnabled(n);
            await refreshAdminData();
            setToastConfig({ message: `Onboarding flow ${n ? 'Unlocked' : 'Locked'}.`, type: n ? 'success' : 'info' });
        } catch (err) {
            console.error("Failed to toggle mode:", err);
            setToastConfig({ message: "Failed to update onboarding setting.", type: "error" });
        } finally {
            setIsTogglingMode(false);
        }
    }, [isDemoOnboardingEnabled, refreshAdminData]);

    // Rent Agreement UI states & toggling
    const [agreementSettings, setAgreementSettings] = useState({});
    const [loadingAgreements, setLoadingAgreements] = useState(false);
    const [savingAgreement, setSavingAgreement] = useState(null);

    const handleAgreementToggle = useCallback(async (hostelId, currentStatus) => {
        if (!isHostelManaged(hostelId)) {
            setToastConfig({ message: 'This property requires an active paid plan.', type: 'error' });
            return;
        }
        setSavingAgreement(hostelId);
        try {
            const newStatus = !currentStatus;
            await toggleHostelRentAgreement(hostelId, newStatus);
            setAgreementSettings(prev => ({ ...prev, [hostelId]: newStatus }));
            setToastConfig({ 
                message: `Digital Rent Agreement ${newStatus ? 'enabled' : 'disabled'} for this property.`, 
                type: 'success' 
            });
        } catch (err) {
            console.error("Error toggling rent agreement:", err);
            setToastConfig({ message: "Failed to update rent agreement setting.", type: "error" });
        } finally {
            setSavingAgreement(null);
        }
    }, [isHostelManaged]);

    // -----------------------------------------
    // DIGITAL SIGNATURE UPLOAD SECTION STATES & HANDLERS
    // -----------------------------------------
    const [selectedSignatureHostel, setSelectedSignatureHostel] = useState('');
    const [signaturePreview, setSignaturePreview] = useState(null);
    const [signatureUploadFile, setSignatureUploadFile] = useState(null);
    const [existingSignatureUrl, setExistingSignatureUrl] = useState('');
    const [isSavingSignature, setIsSavingSignature] = useState(false);
    const [isDeletingSignature, setIsDeletingSignature] = useState(false);
    const [isDeleteSignatureModalOpen, setIsDeleteSignatureModalOpen] = useState(false);

    // Fetch existing signature when hostel is selected (paid only)
    useEffect(() => {
        if (selectedSignatureHostel && !isHostelManaged(selectedSignatureHostel)) {
            setSelectedSignatureHostel('');
            return;
        }
        setSignaturePreview(null);
        setSignatureUploadFile(null);
        setExistingSignatureUrl('');

        if (selectedSignatureHostel && paymentSettings && paymentSettings.length > 0) {
            const setting = paymentSettings.find(s => s.hostel_id === selectedSignatureHostel);
            if (setting && setting.signature_url) {
                setExistingSignatureUrl(setting.signature_url);
                setSignaturePreview(setting.signature_url);
            }
        }
    }, [selectedSignatureHostel, paymentSettings, isHostelManaged]);

    const handleSignatureFileChange = useCallback(async (e) => {
        const file = e.target.files[0];
        const validation = validateSignatureImage(file);
        
        if (!validation.valid) {
            if (validation.error !== "No file selected.") {
                setToastConfig({ message: validation.error, type: "error" });
            }
            return;
        }

        try {
            setToastConfig({ message: "Validating signature & converting to high-res .webp...", type: "info" });
            const webpFile = await convertSignatureToWebP(file);
            setSignatureUploadFile(webpFile);

            const reader = new FileReader();
            reader.onloadend = () => setSignaturePreview(reader.result);
            reader.readAsDataURL(webpFile);

            setToastConfig({ message: "Signature image converted to WebP successfully. Ready to Save.", type: "success" });
        } catch (err) {
            console.error("Signature conversion error:", err);
            setToastConfig({ message: "Corrupted signature image file rejected.", type: "error" });
        }
    }, []);

    const handleSaveSignature = useCallback(async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!selectedSignatureHostel) {
            setToastConfig({ message: "Please select a hostel property first.", type: "warning" });
            return;
        }
        if (!isHostelManaged(selectedSignatureHostel)) {
            setToastConfig({ message: "This property requires an active paid plan.", type: "error" });
            return;
        }
        if (!signatureUploadFile) {
            setToastConfig({ message: "Please select a signature image to upload.", type: "warning" });
            return;
        }

        setIsSavingSignature(true);
        try {
            const filePath = `admin_${selectedSignatureHostel}/signature_${Date.now()}.webp`;
            
            // Upload to private bucket 'admin_signatures'
            const signedUrl = await uploadAdminSignatureFile(filePath, signatureUploadFile);
            
            // Save URL to database via RPC
            await saveAdminSignature(selectedSignatureHostel, signedUrl);

            setExistingSignatureUrl(signedUrl);
            setSignatureUploadFile(null);
            setToastConfig({ message: "Digital Signature saved successfully to Private Bucket!", type: "success" });
        } catch (err) {
            console.error("Save Signature Error:", err);
            setToastConfig({ message: "Failed to save signature: " + err.message, type: "error" });
        } finally {
            setIsSavingSignature(false);
        }
    }, [selectedSignatureHostel, signatureUploadFile, isHostelManaged]);

    const handleDeleteSignature = useCallback(async () => {
        if (!selectedSignatureHostel) return;
        if (!isHostelManaged(selectedSignatureHostel)) {
            setToastConfig({ message: "This property requires an active paid plan.", type: "error" });
            return;
        }

        setIsDeletingSignature(true);
        try {
            const filePath = `admin_${selectedSignatureHostel}/signature.webp`;
            try {
                await removeAdminSignatureFile(filePath);
            } catch (e) {
                // Ignore file missing errors in storage
            }
            await deleteAdminSignature(selectedSignatureHostel);

            setSignaturePreview(null);
            setSignatureUploadFile(null);
            setExistingSignatureUrl('');
            setToastConfig({ message: "Digital Signature removed from private bucket.", type: "success" });
        } catch (err) {
            console.error("Delete Signature Error:", err);
            setToastConfig({ message: "Failed to delete signature: " + err.message, type: "error" });
        } finally {
            setIsDeletingSignature(false);
            setIsDeleteSignatureModalOpen(false);
        }
    }, [selectedSignatureHostel, isHostelManaged]);

    return {
        toastConfig,
        setToastConfig,
        
        // Branding states
        selectedHostel, setSelectedHostel,
        previewImage, existingLogoUrl, uploadFile,
        handleImageChange, handleSaveLogo, handleDeleteLogo,
        isSaving, isDeleting,
        isDeleteModalOpen, setIsDeleteModalOpen,

        // Payment settings states
        paymentSettings, loadingPayments, savingPayment,
        isPaymentModalOpen, setIsPaymentModalOpen,
        pendingPaymentAction, setPendingPaymentAction,
        handlePaymentClick, executePaymentToggle,

        // Warden setups states
        wardenSetups, loadingWardens, savingWarden,
        isWardenModalOpen, setIsWardenModalOpen,
        pendingWardenAction, setPendingWardenAction,
        handleWardenClick, executeWardenToggle,

        // Late fees states
        isGlobalLateFeeEnabled, setIsGlobalLateFeeEnabled,
        lateFeeAmount, setLateFeeAmount,
        gracePeriodDays, setGracePeriodDays,
        isSavingLateFee, saveGlobalLateFeePolicy,
        customLateFeeModal, setCustomLateFeeModal,
        isSavingCustomLateFee, saveCustomLateFeePolicy,

        // System states
        isDemoOnboardingEnabled, isTogglingMode, toggleDemoMode,

        // Rent agreement states
        agreementSettings, loadingAgreements, savingAgreement, handleAgreementToggle,

        // Digital Signature states
        selectedSignatureHostel, setSelectedSignatureHostel,
        signaturePreview, existingSignatureUrl, signatureUploadFile,
        isSavingSignature, isDeletingSignature,
        isDeleteSignatureModalOpen, setIsDeleteSignatureModalOpen,
        handleSignatureFileChange, handleSaveSignature, handleDeleteSignature
    };
}
