import React, { useState } from 'react';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { useSubscription } from '@/context/SubscriptionContext';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import ConfirmationModal from '../../../components/ConfirmationModal';

// Presentation Components
import AnnouncementFormCard from '../components/announcements/AnnouncementFormCard';
import AnnouncementStatsCard from '../components/announcements/AnnouncementStatsCard';
import AnnouncementFeedCard from '../components/announcements/AnnouncementFeedCard';

export default function Announcement() {
    const { user, hostels, userName } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const managedHostels = (hostels || []).filter(h => isHostelManaged(h.id));
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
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
    } = useAnnouncements(user);

    return (
        <div className="min-h-screen bg-slate-50 flex font-body">
            {toastConfig && (
                <Toast
                    message={toastConfig.message}
                    type={toastConfig.type}
                    onClose={() => setToastConfig(null)}
                />
            )}

            <AdminSidebar isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                onClose={() => !isDeleting && setIsDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="Delete Announcement?"
                message="This will instantly remove the announcement from the student dashboards. This cannot be undone."
                confirmText={isDeleting ? 'Deleting...' : 'Delete Permanently'}
                cancelText="Keep It"
                isLoading={isDeleting}
                isDestructive={true}
            />

            <div className="flex-1 flex flex-col min-w-0 lg:ml-[211px]">
                <AdminNavbar 
                    userName={userName}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)} 
                />

                <main className="flex-1 p-4 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden">
                    {/* Header */}
                    <div className="mb-8">
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Broadcasting</h1>
                        <p className="text-slate-500 font-medium mt-1">Create and manage global or hostel-specific announcements</p>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                        {/* LEFT COLUMN: Create Form */}
                        <div className="xl:col-span-5 space-y-6">
                            <AnnouncementFormCard 
                                title={title} setTitle={setTitle}
                                content={content} setContent={setContent}
                                endDate={endDate} setEndDate={setEndDate}
                                isAnnounceToAll={isAnnounceToAll} toggleAnnounceAll={toggleAnnounceAll}
                                selectedHostels={selectedHostels} handleHostelToggle={handleHostelToggle}
                                hostels={managedHostels}
                                submitting={submitting} handleSubmit={handleSubmit}
                            />
                        </div>

                        {/* RIGHT COLUMN: Feed & Stats */}
                        <div className="xl:col-span-7 space-y-6">
                            <AnnouncementStatsCard stats={stats} />
                            
                            <AnnouncementFeedCard 
                                viewMode={viewMode} setViewMode={setViewMode}
                                loadingAnnouncements={loadingAnnouncements} 
                                announcements={announcements}
                                openDeleteModal={openDeleteModal}
                                hasMore={hasMore}
                                isFetchingMore={isFetchingMore}
                                loadMore={loadMore}
                            />
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
