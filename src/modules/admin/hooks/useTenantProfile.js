import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { tenantService } from '@/services/tenantService';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export function useTenantProfile() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user } = useAdminAuth();

    const [toastConfig, setToastConfig] = useState(null);
    const [localTenantId, setLocalTenantId] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [profileData, setProfileData] = useState(null);
    const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);

    const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
    const [isCheckingOut, setIsCheckingOut] = useState(false);

    useEffect(() => {
        const id = searchParams.get('id');
        if (id) {
            setLocalTenantId(id);
            fetchProfileData(id);
        }
    }, [searchParams]);

    const fetchProfileData = async (tenantId) => {
        if (!tenantId.trim()) return;

        setIsSearching(true);
        setProfileData(null);
        setProfilePhotoUrl(null);
        setToastConfig(null);

        try {
            const data = await tenantService.getTenantProfile(tenantId.trim().toUpperCase());
            if (!data.success) {
                setToastConfig({ message: data.error, type: 'error' });
                return;
            }

            setProfileData(data);
        } catch (err) {
            console.error(err);
            setToastConfig({ message: 'Error retrieving tenant profile.', type: 'error' });
        } finally {
            setIsSearching(false);
        }
    };

    useEffect(() => {
        const fetchImage = async () => {
            if (profileData?.stay_data?.profile_photo_url) {
                try {
                    const signedUrl = await tenantService.getSignedProfilePhotoUrl(profileData.stay_data.profile_photo_url);
                    setProfilePhotoUrl(signedUrl);
                } catch (e) {
                    setProfilePhotoUrl(null);
                }
            } else {
                setProfilePhotoUrl(null);
            }
        };
        fetchImage();
    }, [profileData]);

    const handleDownloadPDF = async () => {
        if (!profileData) return;
        setToastConfig({ message: 'Generating PDF, please wait...', type: 'info' });

        try {
            const element = document.getElementById('tenant-profile-content');

            // Temporarily hide action bar and search bar for printing
            const actionBar = document.getElementById('admin-actions-bar');
            const searchBar = document.getElementById('admin-search-bar');
            if (actionBar) actionBar.style.display = 'none';
            if (searchBar) searchBar.style.display = 'none';

            // IMPORTANT: Remove overflow and height restrictions so html2canvas sees everything
            const originalHeight = element.style.height;
            const originalOverflow = element.style.overflow;
            element.style.height = 'max-content';
            element.style.overflow = 'visible';

            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#f8fafc',
                windowWidth: element.scrollWidth,
                windowHeight: element.scrollHeight
            });

            // Restore styles & elements
            element.style.height = originalHeight;
            element.style.overflow = originalOverflow;
            if (actionBar) actionBar.style.display = '';
            if (searchBar) searchBar.style.display = '';

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            // We give it a slight margin
            const imgWidth = pdfWidth;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            let heightLeft = imgHeight;
            let position = 0;

            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft > 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            pdf.save(`Tenant_Profile_${profileData.stay_data.local_tenant_id}.pdf`);
            setToastConfig({ message: 'PDF downloaded successfully!', type: 'success' });
        } catch (error) {
            console.error('PDF Error:', error);
            setToastConfig({ message: 'Failed to generate PDF.', type: 'error' });
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (localTenantId.trim()) {
            // Update URL so it can be refreshed
            navigate(`/admin/tenant-profile?id=${localTenantId.trim()}`, { replace: true });
        }
    };

    // State for Early Checkout Flow
    const [earlyCheckoutData, setEarlyCheckoutData] = useState(null);
    const [isEarlyCheckoutModalOpen, setIsEarlyCheckoutModalOpen] = useState(false);

    const handlePreCheckout = async () => {
        if (!profileData?.stay_data?.id) return;
        setIsCheckingOut(true);
        try {
            const data = await tenantService.checkEarlyCheckoutStatus(profileData.stay_data.id);
            if (data?.is_early) {
                setEarlyCheckoutData(data);
                setIsEarlyCheckoutModalOpen(true);
            } else {
                // Not early or no agreement, just standard checkout
                setIsCheckoutModalOpen(true);
            }
        } catch (err) {
            console.error(err);
            setToastConfig({ message: 'Failed to check agreement status.', type: 'error' });
        } finally {
            setIsCheckingOut(false);
        }
    };

    const handleCheckout = async (penaltyAmount = 0, penaltyNote = '') => {
        if (!profileData?.stay_data?.id) return;
        setIsCheckingOut(true);
        try {
            const data = await tenantService.checkoutTenant(
                profileData.stay_data.id,
                user?.id,
                penaltyAmount,
                penaltyNote
            );
            if (!data.success) {
                setToastConfig({ message: data.error, type: 'error' });
                return;
            }

            setToastConfig({ message: 'Tenant checkout successful.', type: 'success' });
            // Re-fetch to update status
            setIsCheckoutModalOpen(false);
            setIsEarlyCheckoutModalOpen(false);
            setProfileData(null);
            handleSearch({ preventDefault: () => { } });
        } catch (err) {
            console.error(err);
            setToastConfig({ message: 'Failed to checkout tenant.', type: 'error' });
        } finally {
            setIsCheckingOut(false);
        }
    };

    return {
        toastConfig, setToastConfig,
        localTenantId, setLocalTenantId,
        isSearching,
        profileData, setProfileData,
        profilePhotoUrl,
        isCheckoutModalOpen, setIsCheckoutModalOpen,
        isCheckingOut,
        handleDownloadPDF,
        handleSearch,
        handlePreCheckout,
        handleCheckout,
        earlyCheckoutData,
        isEarlyCheckoutModalOpen, setIsEarlyCheckoutModalOpen
    };
}
