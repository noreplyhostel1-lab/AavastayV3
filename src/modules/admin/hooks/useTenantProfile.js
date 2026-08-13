import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { tenantService } from '@/services/tenantService';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

export function useTenantProfile() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user } = useAdminAuth();

    const [toastConfig, setToastConfig] = useState(null);
    const [localTenantId, setLocalTenantId] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [profileData, setProfileData] = useState(null);
    const [paymentData, setPaymentData] = useState(null);
    const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
    const [aadhaarFrontUrl, setAadhaarFrontUrl] = useState(null);
    const [aadhaarBackUrl, setAadhaarBackUrl] = useState(null);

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
        setPaymentData(null);
        setProfilePhotoUrl(null);
        setAadhaarFrontUrl(null);
        setAadhaarBackUrl(null);
        setToastConfig(null);

        try {
            const [data, pData] = await Promise.all([
                tenantService.getTenantProfile(tenantId.trim().toUpperCase()),
                tenantService.getTenantPaymentProfile(tenantId.trim().toUpperCase()).catch(() => null)
            ]);

            if (!data.success) {
                setToastConfig({ message: data.error, type: 'error' });
                return;
            }

            setProfileData(data);
            setPaymentData(pData);
        } catch (err) {
            console.error(err);
            setToastConfig({ message: 'Error retrieving tenant profile.', type: 'error' });
        } finally {
            setIsSearching(false);
        }
    };

    useEffect(() => {
        const fetchImages = async () => {
            if (profileData?.stay_data) {
                // Profile Photo
                if (profileData.stay_data.profile_photo_url) {
                    try {
                        const signedUrl = await tenantService.getSignedProfilePhotoUrl(profileData.stay_data.profile_photo_url);
                        setProfilePhotoUrl(signedUrl);
                    } catch (e) {
                        setProfilePhotoUrl(null);
                    }
                } else {
                    setProfilePhotoUrl(null);
                }

                // Aadhaar Front
                if (profileData.stay_data.aadhaar_card_front_url) {
                    try {
                        const signedUrl = await tenantService.getSignedKycPhotoUrl(profileData.stay_data.aadhaar_card_front_url);
                        setAadhaarFrontUrl(signedUrl);
                    } catch (e) {
                        setAadhaarFrontUrl(null);
                    }
                } else {
                    setAadhaarFrontUrl(null);
                }

                // Aadhaar Back
                if (profileData.stay_data.aadhaar_card_back_url) {
                    try {
                        const signedUrl = await tenantService.getSignedKycPhotoUrl(profileData.stay_data.aadhaar_card_back_url);
                        setAadhaarBackUrl(signedUrl);
                    } catch (e) {
                        setAadhaarBackUrl(null);
                    }
                } else {
                    setAadhaarBackUrl(null);
                }
            } else {
                setProfilePhotoUrl(null);
                setAadhaarFrontUrl(null);
                setAadhaarBackUrl(null);
            }
        };
        fetchImages();
    }, [profileData]);

    const loadImage = (url) =>
        new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Failed to load image'));
            img.src = url;
        });

    const handleDownloadPDF = async () => {
        if (!profileData?.stay_data) return;
        setToastConfig({ message: 'Generating PDF, please wait...', type: 'info' });

        try {
            const s = profileData.stay_data;
            const history = profileData.history || [];

            const fmtDate = (d) =>
                d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

            const maskAadhaar = (num) => {
                if (!num) return '—';
                const last4 = String(num).replace(/\D|-/g, '').slice(-4);
                return `XXXX XXXX ${last4}`;
            };

            const valueOr = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));

            const brand = [234, 88, 12];
            const brandDark = [194, 65, 12];
            const text = [15, 23, 42];
            const muted = [100, 116, 139];
            const border = [226, 232, 240];
            const bg = [248, 250, 252];

            const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
            const pageW = doc.internal.pageSize.getWidth();
            const pageH = doc.internal.pageSize.getHeight();
            const marginX = 16;
            const contentW = pageW - marginX * 2;

            let y = 0;

            const ensure = (needed) => {
                if (y + needed > pageH - 16) {
                    doc.addPage();
                    y = 18;
                }
            };

            const sectionTable = (title, rows) => {
                ensure(20);
                const startY = y;
                doc.autoTable({
                    startY,
                    margin: { left: marginX, right: marginX },
                    head: [[title]],
                    body: rows,
                    theme: 'grid',
                    headStyles: {
                        fillColor: brand,
                        textColor: 255,
                        fontStyle: 'bold',
                        fontSize: 10,
                        cellPadding: 4,
                        halign: 'left'
                    },
                    bodyStyles: {
                        fontSize: 9,
                        cellPadding: 3.5,
                        textColor: [51, 65, 85]
                    },
                    columnStyles: {
                        0: { cellWidth: contentW }
                    }
                });
                y = doc.lastAutoTable.finalY + 3;
            };

            const kvRow = (label, value) => `${label}: ${valueOr(value)}`;

            // ---- HEADER BANNER ----
            doc.setFillColor(...brand);
            doc.rect(0, 0, pageW, 26, 'F');
            doc.setFillColor(...brandDark);
            doc.rect(0, 26, pageW, 1.2, 'F');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(255, 237, 213);
            doc.text('AAVASTAY', marginX, 9);
            doc.setFontSize(14);
            doc.setTextColor(255, 255, 255);
            doc.text('TENANT PROFILE REPORT', marginX, 17);

            const statusText = (s.status || 'ACTIVE').toUpperCase();
            const isActive = s.status === 'Active';
            const statusW = doc.getTextWidth(statusText) + 8;
            doc.setFillColor(255, 255, 255);
            doc.roundedRect(pageW - marginX - statusW, 6.5, statusW, 5.5, 2.8, 2.8, 'F');
            doc.setFontSize(7.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(...(isActive ? [22, 163, 74] : [190, 18, 60]));
            doc.text(statusText, pageW - marginX - statusW / 2, 10.2, { align: 'center' });

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(255, 237, 213);
            doc.text(`Generated on ${new Date().toLocaleString('en-IN')}`, pageW - marginX, 20, { align: 'right' });

            y = 36;

            // ---- HERO: PHOTO + NAME + IDS ----
            let photoImg = null;
            if (profilePhotoUrl) {
                try { photoImg = await loadImage(profilePhotoUrl); } catch (e) { photoImg = null; }
            }

            const photoSize = 30;
            if (photoImg) ensure(photoSize + 2);

            if (photoImg) {
                const cx = pageW - marginX - photoSize / 2;
                const cy = y + photoSize / 2 + 2;
                const r = photoSize / 2;
                doc.setFillColor(241, 245, 249);
                doc.circle(cx, cy, r, 'F');
                doc.setDrawColor(...border);
                doc.setLineWidth(0.4);
                doc.circle(cx, cy, r, 'D');
                doc.addImage(photoImg, 'JPEG', cx - r + 0.5, cy - r + 0.5, photoSize - 1, photoSize - 1, undefined, 'FAST');
            }

            const nameMaxW = contentW - (photoImg ? photoSize + 12 : 0);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(22);
            doc.setTextColor(...text);
            const nameLines = doc.splitTextToSize(s.full_name || '—', nameMaxW);
            doc.text(nameLines, marginX, y + 3);
            y += Math.max(10, nameLines.length * 7) + 4;

            // IDs row with dot separators
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            doc.setTextColor(...muted);
            const localIdStr = `LOCAL ID: ${valueOr(s.local_tenant_id)}`;
            const aavaIdStr = `AAVA ID: ${valueOr(s.aava_id)}`;
            const localIdW = doc.getTextWidth(localIdStr);
            const dotGap = 5;
            doc.text(localIdStr, marginX, y);
            doc.setFillColor(...border);
            doc.circle(marginX + localIdW + dotGap, y + 1.5, 0.8, 'F');
            doc.text(aavaIdStr, marginX + localIdW + dotGap * 2 + 1.6, y);
            y += 9;

            // Meta grid: DOB, Gender, Mobile, Email
            const metaRowH = 6;
            const metaColW = (contentW - 12) / 2;
            let metaY = y;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(...text);
            doc.text(`DOB: ${fmtDate(s.date_of_birth)}`, marginX, metaY);
            doc.text(`Gender: ${valueOr(s.gender)}`, marginX + metaColW + 6, metaY);
            metaY += metaRowH;
            if (s.mobile) doc.text(`Mobile: ${valueOr(s.mobile)}`, marginX, metaY);
            if (s.email) doc.text(`Email: ${valueOr(s.email)}`, marginX + metaColW + 6, metaY);
            y = metaY + metaRowH + 1;
            y += 2;

            // ---- SECTIONS (table format) ----
            sectionTable('Contact Details', [
                [kvRow('Father', s.father_name)],
                [kvRow('Father Mobile', s.father_mobile)],
                [kvRow('Mother', s.mother_name)],
                [kvRow('Mother Mobile', s.mother_mobile)],
                [kvRow('Local Guardian', s.guardian_1_name)],
                [kvRow('Guardian Mobile', s.guardian_1_mobile)],
                [kvRow('Guardian Address', s.guardian_1_address)],
            ].filter(r => r[0] !== '—'));

            sectionTable('Current Allocation', [
                [kvRow('Hostel', s.hostel_name)],
                [kvRow('Floor', s.floor_name)],
                [kvRow('Room', s.room_number ? `Room ${s.room_number}` : '—')],
                [kvRow('Seating', s.capacity ? `${s.capacity}-Seater` : '—')],
                [kvRow('Checked In', fmtDate(s.joined_at))],
                ...(!isActive && s.left_at ? [[kvRow('Checked Out', fmtDate(s.left_at))]] : []),
            ]);

// ---- PAYMENT HISTORY ----
            const payments = paymentData?.payment_history || [];
            if (payments.length > 0) {
                ensure(20);
                const payStartY = y;
                doc.autoTable({
                    startY: payStartY,
                    margin: { left: marginX, right: marginX },
                    head: [['Amount', 'Month', 'Method', 'Status', 'Date']],
                    body: payments.map(p => [
                        `₹${p.amount}`,
                        `${new Date(p.billing_year, p.billing_month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}`,
                        p.payment_method?.replace('_', ' ') || '—',
                        (p.status || '—').toUpperCase(),
                        new Date(p.created_at).toLocaleDateString('en-IN'),
                    ]),
                    theme: 'grid',
                    headStyles: { fillColor: brand, textColor: 255, fontStyle: 'bold', fontSize: 8, cellPadding: 3 },
                    bodyStyles: { fontSize: 8, cellPadding: 3, textColor: [51, 65, 85] },
                    alternateRowStyles: { fillColor: [248, 250, 252] },
                    columnStyles: {
                        0: { cellWidth: 30 },
                        1: { cellWidth: 40 },
                        2: { cellWidth: 30 },
                        3: { cellWidth: 22 },
                        4: { cellWidth: 36 },
                    }
                });
                y = doc.lastAutoTable.finalY + 3;
            } else if (paymentData) {
                ensure(10);
                doc.setFont('helvetica', 'italic');
                doc.setFontSize(9);
                doc.setTextColor(...muted);
                doc.text('No past payments recorded.', marginX, y + 4);
                y += 10;
            }

            sectionTable('Personal & Academic', [
                [kvRow('College', s.college_name)],
                [kvRow('Course', s.course_name)],
                [kvRow('Aadhaar', maskAadhaar(s.aadhaar_number))],
                [kvRow('Permanent Address', s.permanent_address)],
            ]);

            // ---- DOCUMENTS SECTION ----
            if (aadhaarFrontUrl || aadhaarBackUrl) {
                let frontImg = null;
                let backImg = null;
                if (aadhaarFrontUrl) { try { frontImg = await loadImage(aadhaarFrontUrl); } catch (e) { frontImg = null; } }
                if (aadhaarBackUrl) { try { backImg = await loadImage(aadhaarBackUrl); } catch (e) { backImg = null; } }

                ensure(30);
                const docBoxW = (contentW - 5) / 2;
                const docBoxH = 46;
                const docY = y;
                const imgH = docBoxH - 3;

                if (frontImg) {
                    doc.setFillColor(...bg);
                    doc.setDrawColor(...border);
                    doc.setLineWidth(0.3);
                    doc.roundedRect(marginX, docY, docBoxW, docBoxH, 2, 2, 'FD');
                    const fw = frontImg.width;
                    const fh = frontImg.height;
                    let iw = docBoxW - 1;
                    let ih = imgH - 1;
                    if (fw / fh > iw / ih) { ih = iw * (fh / fw); } else { iw = ih * (fw / fh); }
                    const ix = marginX + (docBoxW - iw) / 2;
                    const iy = docY + 1;
                    doc.addImage(frontImg, 'JPEG', ix, iy, iw, ih, undefined, 'FAST');
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(7.5);
                    doc.setTextColor(...muted);
                    doc.text('Aadhaar Front', marginX + 3, docY + docBoxH - 0.5);
                } else {
                    doc.setFillColor(...bg);
                    doc.setDrawColor(...border);
                    doc.setLineWidth(0.3);
                    doc.roundedRect(marginX, docY, docBoxW, docBoxH, 2, 2, 'FD');
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(7.5);
                    doc.setTextColor(...muted);
                    doc.text('Aadhaar Front', marginX + 3, docY + 5);
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7);
                    doc.setTextColor(...text);
                    doc.text('KYC document on file', marginX + 3, docY + 11);
                }

                if (backImg) {
                    const backX = marginX + docBoxW + 5;
                    doc.setFillColor(...bg);
                    doc.setDrawColor(...border);
                    doc.setLineWidth(0.3);
                    doc.roundedRect(backX, docY, docBoxW, docBoxH, 2, 2, 'FD');
                    const bw = backImg.width;
                    const bh = backImg.height;
                    let biw = docBoxW - 1;
                    let bih = imgH - 1;
                    if (bw / bh > biw / bih) { bih = biw * (bh / bw); } else { biw = bih * (bw / bh); }
                    const bix = backX + (docBoxW - biw) / 2;
                    const biy = docY + 1;
                    doc.addImage(backImg, 'JPEG', bix, biy, biw, bih, undefined, 'FAST');
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(7.5);
                    doc.setTextColor(...muted);
                    doc.text('Aadhaar Back', backX + 3, docY + docBoxH - 0.5);
                } else {
                    const backX = marginX + docBoxW + 5;
                    doc.setFillColor(...bg);
                    doc.setDrawColor(...border);
                    doc.setLineWidth(0.3);
                    doc.roundedRect(backX, docY, docBoxW, docBoxH, 2, 2, 'FD');
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(7.5);
                    doc.setTextColor(...muted);
                    doc.text('Aadhaar Back', backX + 3, docY + 5);
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7);
                    doc.setTextColor(...text);
                    doc.text('KYC document on file', backX + 3, docY + 11);
                }
                y = docY + docBoxH + 5;
            }

            // ---- TRANSFER HISTORY ----
            sectionTable('Room Shift History',
                history.length === 0
                    ? [['No room transfers recorded.']]
                    : history.map(hh => [
                        `${valueOr(hh.from_hostel)} → ${valueOr(hh.to_hostel)}  |  ${hh.from_room ? `Room ${hh.from_room}` : '—'} → ${hh.to_room ? `Room ${hh.to_room}` : '—'}  |  ${fmtDate(hh.transferred_at)}  |  By ${valueOr(hh.admin_name)}`
                    ])
            );

            // ---- CLOSING NOTE ----
            y += 4;
            if (y > pageH - 22) { doc.addPage(); y = 18; }
            const note = 'This is a system-generated resident profile report from AAVASTAY. Please contact the hostel administration for any corrections.';
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(...muted);
            doc.text(doc.splitTextToSize(note, contentW), marginX, y);

            // ---- FOOTER ----
            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7);
                doc.setTextColor(...muted);
                doc.text('AAVASTAY · Tenant Profile Report', marginX, pageH - 5);
                doc.text(`Page ${i} of ${pageCount}`, pageW - marginX, pageH - 5, { align: 'right' });
            }

            doc.save(`Tenant_Profile_${s.local_tenant_id || 'tenant'}.pdf`);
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
        paymentData,
        profilePhotoUrl,
        aadhaarFrontUrl,
        aadhaarBackUrl,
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
