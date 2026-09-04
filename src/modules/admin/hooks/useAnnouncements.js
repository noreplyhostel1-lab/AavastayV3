import { useState, useEffect, useCallback } from 'react';
import { getAnnouncements, getAnnouncementStats, manageAnnouncement, deleteAnnouncement } from '@/services/announcementService';
import { ANNOUNCEMENT_CONSTANTS } from '../utils/announcementConstants';
import { useSubscription } from '@/context/SubscriptionContext';

export function useAnnouncements(user) {
    const { isHostelManaged } = useSubscription();
    // Toast
    const [toastConfig, setToastConfig] = useState(null);
    const showToast = useCallback((message, type = 'success') => setToastConfig({ message, type }), []);

    // Data States
    const [announcements, setAnnouncements] = useState([]);
    const [stats, setStats] = useState({ active: 0, history: 0, total: 0 });
    const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
    const [viewMode, setViewMode] = useState(ANNOUNCEMENT_CONSTANTS.VIEW_MODES.ACTIVE);
    
    // Pagination states
    const [offset, setOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [isFetchingMore, setIsFetchingMore] = useState(false);

    // Form States
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedHostels, setSelectedHostels] = useState(new Set());
    const [isAnnounceToAll, setIsAnnounceToAll] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Delete Modal States
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [announcementToDelete, setAnnouncementToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const setDefaultDates = useCallback(() => {
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        setStartDate(today.toISOString().split('T')[0]);
        setEndDate(nextWeek.toISOString().split('T')[0]);
    }, []);

    const loadStats = useCallback(async () => {
        try {
            const data = await getAnnouncementStats();
            if (data) setStats(data);
        } catch (error) {
            console.error('Failed stats RPC:', error);
        }
    }, []);

    const loadAnnouncements = useCallback(async (isInitial = true) => {
        if (isInitial) {
            setLoadingAnnouncements(true);
            setOffset(0);
            setHasMore(true);
        } else {
            setIsFetchingMore(true);
        }

        try {
            const currentOffset = isInitial ? 0 : offset;
            const data = await getAnnouncements(viewMode, ANNOUNCEMENT_CONSTANTS.PAGINATION.LIMIT, currentOffset);
            
            if (data) {
                if (data.length < ANNOUNCEMENT_CONSTANTS.PAGINATION.LIMIT) {
                    setHasMore(false);
                }
                
                if (isInitial) {
                    setAnnouncements(data);
                } else {
                    setAnnouncements(prev => [...prev, ...data]);
                }
                setOffset(currentOffset + data.length);
            } else {
                setHasMore(false);
            }
        } catch (error) {
            console.error('Failed to load announcements:', error);
            showToast('Failed to load announcements', 'error');
        } finally {
            setLoadingAnnouncements(false);
            setIsFetchingMore(false);
        }
    }, [viewMode, offset, showToast]);

    useEffect(() => {
        if (user) {
            setDefaultDates();
            loadAnnouncements(true);
            loadStats();
        }
    }, [user, viewMode]); // When viewMode changes, reload from scratch

    const loadMore = useCallback(() => {
        if (!isFetchingMore && hasMore && !loadingAnnouncements) {
            loadAnnouncements(false);
        }
    }, [isFetchingMore, hasMore, loadingAnnouncements, loadAnnouncements]);

    // Defensive: purge unpaid ids if subscription changes mid-session
    useEffect(() => {
        const filtered = Array.from(selectedHostels).filter((id) => isHostelManaged(id));
        if (filtered.length !== selectedHostels.size) setSelectedHostels(new Set(filtered));
    }, [selectedHostels, isHostelManaged]);

    const handleHostelToggle = (hostelId) => {
        if (!isHostelManaged(hostelId)) return;
        const newSelected = new Set(selectedHostels);
        if (newSelected.has(hostelId)) newSelected.delete(hostelId);
        else newSelected.add(hostelId);
        setSelectedHostels(newSelected);
    };

    const toggleAnnounceAll = () => {
        setIsAnnounceToAll(!isAnnounceToAll);
        if (!isAnnounceToAll) setSelectedHostels(new Set());
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedTitle = title.trim();
        const trimmedContent = content.trim();

        if (!trimmedTitle || !trimmedContent) {
            return showToast('Please enter title and content', 'error');
        }
        if (!isAnnounceToAll && selectedHostels.size === 0) {
            return showToast('Please select at least one hostel', 'error');
        }
        // Mirror the server rule: Valid Until cannot be in the past
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (!endDate) {
            return showToast('Please choose a Valid Until date', 'error');
        }
        if (new Date(endDate) < today) {
            return showToast('Valid Until cannot be in the past', 'error');
        }

        setSubmitting(true);
        try {
            const targetHostelIds = isAnnounceToAll ? [] : Array.from(selectedHostels).filter((id) => isHostelManaged(id));

            const data = await manageAnnouncement({
                title: trimmedTitle,
                content: trimmedContent,
                endDate: endDate,
                isAllHostels: isAnnounceToAll,
                targetHostelIds: targetHostelIds
            });

            showToast(data.message || 'Announcement published', 'success');
            setTitle('');
            setContent('');
            setDefaultDates();
            await loadAnnouncements(true);
            await loadStats();
        } catch (err) {
            console.error(err);
            showToast(err.message || 'Failed to publish announcement', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const openDeleteModal = (id) => {
        setAnnouncementToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!announcementToDelete) return;
        setIsDeleting(true);
        try {
            await deleteAnnouncement(announcementToDelete);
            
            showToast('Announcement deleted', 'success');
            loadAnnouncements(true);
            loadStats();
        } catch (err) {
            console.error(err);
            showToast('Failed to delete', 'error');
        } finally {
            setIsDeleting(false);
            setIsDeleteModalOpen(false);
            setAnnouncementToDelete(null);
        }
    };

    return {
        toastConfig, setToastConfig,
        announcements, stats, loadingAnnouncements,
        viewMode, setViewMode,
        hasMore, isFetchingMore, loadMore,
        title, setTitle, content, setContent,
        startDate, endDate, setEndDate,
        selectedHostels, isAnnounceToAll,
        handleHostelToggle, toggleAnnounceAll,
        submitting, handleSubmit,
        isDeleteModalOpen, setIsDeleteModalOpen,
        isDeleting, confirmDelete, openDeleteModal
    };
}
