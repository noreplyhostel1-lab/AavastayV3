import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import Toast from '../../admin/components/Toast';
import {
    AlertTriangle, Plus, Search, CheckCircle2, Clock,
    Settings, Wrench, Wifi, Droplet,
    X, ImagePlus, Box, Ticket, MessageSquare, CalendarClock, Loader2
} from 'lucide-react';

const CATEGORIES = [
    { id: 'electrical', label: 'Electrical', icon: Settings, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-500/10' },
    { id: 'plumbing', label: 'Plumbing', icon: Droplet, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
    { id: 'cleaning', label: 'Cleaning', icon: Box, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
    { id: 'internet', label: 'Internet', icon: Wifi, color: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-500/10' },
    { id: 'other', label: 'Other', icon: Wrench, color: 'text-slate-500', bg: 'bg-slate-50 dark:bg-slate-500/10' },
];

const StatusBadge = ({ status }) => {
    switch (status) {
        case 'Open':
            return (
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 px-3 py-1.5 rounded-xl border border-rose-100 dark:border-rose-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span> Open
                </span>
            );
        case 'In Progress':
            return (
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-100 dark:border-amber-500/20">
                    <Clock size={12} strokeWidth={3} /> In Progress
                </span>
            );
        case 'Resolved':
            return (
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-100 dark:border-emerald-500/20">
                    <CheckCircle2 size={12} strokeWidth={3} /> Resolved
                </span>
            );
        default:
            return null;
    }
};

const convertToWebp = (file) => {
    return new Promise((resolve, reject) => {
        if (file.size > 20 * 1024 * 1024) return reject(new Error("File size cannot exceed 20MB."));
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement("canvas");
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0);
                canvas.toBlob((blob) => {
                    if (blob) {
                        const newFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".webp", { type: "image/webp" });
                        resolve(newFile);
                    } else reject(new Error("WebP conversion failed"));
                }, "image/webp", 0.85);
            };
            img.onerror = () => reject(new Error("Invalid image file."));
            img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsDataURL(file);
    });
};

export default function StudentComplaints() {
    const { tenantData, isAssigned, activeStay } = useOutletContext();
    const [complaints, setComplaints] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const [activeTab, setActiveTab] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Form state
    const [selectedCategory, setSelectedCategory] = useState('');
    const [title, setTitle] = useState('');
    const [location, setLocation] = useState('');
    const [description, setDescription] = useState('');
    const [photo, setPhoto] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toast, setToast] = useState({ message: '', type: 'success' });

    const fetchComplaints = async () => {
        try {
            const { data, error } = await supabase.rpc('rpc_get_my_complaints');
            if (error) throw error;
            setComplaints(data || []);
        } catch (error) {
            console.error(error);
            setToast({ message: "Failed to load complaints.", type: "error" });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (tenantData?.id) {
            fetchComplaints();
            // Subscribe to real-time updates for complaints
            const channel = supabase.channel('complaints_realtime_student')
                .on('postgres_changes', {
                    event: '*',
                    schema: 'public',
                    table: 'student_complaints'
                }, () => {
                    fetchComplaints();
                }).subscribe();

            return () => { supabase.removeChannel(channel); };
        }
    }, [tenantData]);

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) setPhoto(file);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isAssigned) {
            setToast({ message: "You must have an active room assignment to raise a complaint.", type: "error" });
            return;
        }
        if (!selectedCategory || !title.trim() || !description.trim()) {
            setToast({ message: "Please select a category and fill out title and description.", type: "error" });
            return;
        }

        setIsSubmitting(true);
        try {
            let photoUrl = null;
            if (photo) {
                const webpFile = await convertToWebp(photo);
                // Strict path injection: hostel_id/tenant_id/timestamp_ms.webp
                const filePath = `${activeStay.hostel_id}/${tenantData.id}/${Date.now()}.webp`;

                const { error: uploadError } = await supabase.storage
                    .from('complaints_media')
                    .upload(filePath, webpFile, { upsert: false });

                if (uploadError) throw new Error("Photo upload failed: " + uploadError.message);
                photoUrl = filePath;
            }

            const { error: rpcError } = await supabase.rpc('rpc_submit_complaint', {
                p_category: selectedCategory,
                p_title: title.trim(),
                p_description: description.trim(),
                p_location_details: location.trim() || null,
                p_photo_url: photoUrl
            });

            if (rpcError) throw new Error(rpcError.message);

            setToast({ message: "Complaint raised successfully!", type: "success" });
            setIsModalOpen(false);

            // Clean up form
            setSelectedCategory('');
            setTitle('');
            setLocation('');
            setDescription('');
            setPhoto(null);

            fetchComplaints();
        } catch (err) {
            setToast({ message: err.message || "Failed to submit complaint", type: "error" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const filteredComplaints = complaints.filter(c => {
        const matchesTab = activeTab === 'All' || c.status === activeTab;
        const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesTab && matchesSearch;
    });

    const stats = {
        total: complaints.length,
        open: complaints.filter(c => c.status === 'Open' || c.status === 'In Progress').length,
        resolved: complaints.filter(c => c.status === 'Resolved').length
    };

    return (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500 pb-10 relative">
            {toast.message && (
                <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
            )}

            {/* Header Section */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 sm:gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                        <AlertTriangle className="text-rose-500 shrink-0" size={28} strokeWidth={2.5} />
                        Help & Complaints
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium text-sm">
                        Raise an issue or track the progress of your existing complaints.
                    </p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    disabled={!isAssigned}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed text-white px-6 py-3.5 sm:py-3 rounded-2xl font-bold shadow-lg shadow-slate-900/20 transition-all active:scale-95 shrink-0"
                >
                    <Plus size={18} strokeWidth={2.5} />
                    Raise Complaint
                </button>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6">
                <div className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl sm:rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5 sm:mb-1">Total Issues</span>
                    <span className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-white">{isLoading ? '-' : stats.total}</span>
                </div>
                <div className="bg-orange-50 dark:bg-orange-500/10 p-4 sm:p-6 rounded-2xl sm:rounded-[2rem] border-2 border-orange-100 dark:border-orange-500/20 shadow-sm flex flex-col justify-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-orange-600 dark:text-orange-400 mb-0.5 sm:mb-1">In Progress</span>
                    <span className="text-2xl sm:text-3xl font-[1000] text-orange-700 dark:text-orange-400">{isLoading ? '-' : stats.open}</span>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-500/10 p-4 sm:p-6 rounded-2xl sm:rounded-[2rem] border-2 border-emerald-100 dark:border-emerald-500/20 shadow-sm flex flex-col justify-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-0.5 sm:mb-1">Resolved</span>
                    <span className="text-2xl sm:text-3xl font-[1000] text-emerald-700 dark:text-emerald-400">{isLoading ? '-' : stats.resolved}</span>
                </div>
            </div>

            {/* Tools Panel: Search & Tabs */}
            <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white dark:bg-slate-900 p-2 rounded-2xl sm:rounded-full border border-slate-200/60 dark:border-slate-800 shadow-sm">
                {/* Visual Tabs */}
                <div className="flex gap-1 w-full md:w-auto overflow-x-auto hide-scrollbar p-1">
                    {['All', 'Open', 'In Progress', 'Resolved'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`shrink-0 px-6 py-2.5 rounded-full text-sm font-bold transition-all ${activeTab === tab
                                ? 'bg-slate-100 text-slate-900'
                                : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Search Bar */}
                <div className="w-full md:w-80 relative p-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search complaints..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-50 border-none rounded-full py-2.5 pl-10 pr-4 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    />
                </div>
            </div>

            {/* Complaints List */}
            {isLoading ? (
                <div className="py-20 flex justify-center items-center">
                    <Loader2 className="animate-spin text-orange-500" size={32} />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
                    <AnimatePresence mode="popLayout">
                        {filteredComplaints.length > 0 ? (
                            filteredComplaints.map(complaint => {
                                const catConfig = CATEGORIES.find(c => c.id === (complaint.category || 'other').toLowerCase()) || CATEGORIES[4];
                                const Icon = catConfig.icon;
                                const dateFormatted = new Date(complaint.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

                                return (
                                    <motion.div
                                        layout
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        key={complaint.id}
                                        className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-7 border border-slate-100 dark:border-slate-800 shadow-[0_4px_20px_rgb(0,0,0,0.02)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:border-slate-200 dark:hover:border-slate-700 transition-all flex flex-col group"
                                    >
                                        <div className="flex justify-between items-start mb-5">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${catConfig.bg} ${catConfig.color}`}>
                                                    <Icon size={24} strokeWidth={2.5} />
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">
                                                        {catConfig.label}
                                                    </p>
                                                    <p className="text-xs font-bold text-slate-600 dark:text-slate-500 flex items-center gap-1.5">
                                                        <CalendarClock size={12} /> {dateFormatted}
                                                    </p>
                                                </div>
                                            </div>
                                            <StatusBadge status={complaint.status} />
                                        </div>

                                        <div className="mb-6 flex-1">
                                            <h3 className="text-lg font-[1000] text-slate-900 dark:text-white tracking-tight mb-2 line-clamp-1">
                                                {complaint.title}
                                            </h3>
                                            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium leading-relaxed line-clamp-2">
                                                {complaint.description}
                                            </p>

                                            {complaint.admin_remarks && (
                                                <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Admin Remarks</p>
                                                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{complaint.admin_remarks}</p>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center justify-between pt-5 border-t border-slate-100 dark:border-slate-800">
                                            <span className="text-slate-400 text-xs font-bold flex items-center gap-1.5">
                                                <Ticket size={14} /> ID: {complaint.complaint_uid || 'PENDING'}
                                            </span>
                                            {complaint.photo_url && (
                                                <button
                                                    onClick={() => window.open(supabase.storage.from('complaints_media').getPublicUrl(complaint.photo_url).data.publicUrl, '_blank')}
                                                    className="text-orange-600 text-sm font-bold flex items-center gap-1 hover:text-orange-700 transition-colors"
                                                >
                                                    <ImagePlus size={16} /> View Photo
                                                </button>
                                            )}
                                        </div>
                                    </motion.div>
                                );
                            })
                        ) : (
                            <motion.div
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                className="col-span-full py-16 flex flex-col items-center justify-center bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-800"
                            >
                                <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300 dark:text-slate-500 mb-4">
                                    <MessageSquare size={32} />
                                </div>
                                <h3 className="text-xl font-[1000] text-slate-800 dark:text-white mb-1">No Complaints Found</h3>
                                <p className="text-slate-500 dark:text-slate-400 font-medium">You're all caught up! Everything looks good.</p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}


            {/* Create Complaint Modal UI */}
            {typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    {isModalOpen && (
                        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-0">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                                onClick={() => !isSubmitting && setIsModalOpen(false)}
                            />
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                                className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 z-10 flex flex-col max-h-[90vh] sm:max-h-[85vh]"
                            >
                                <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/50 shrink-0">
                                    <h3 className="text-lg font-[1000] text-slate-900 dark:text-white">New Complaint</h3>
                                    <button
                                        onClick={() => !isSubmitting && setIsModalOpen(false)}
                                        disabled={isSubmitting}
                                        className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all disabled:opacity-50"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 overflow-y-auto hide-scrollbar">
                                    {/* Category Selection */}
                                    <div className="space-y-3">
                                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Select Category *</label>
                                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                                            {CATEGORIES.map(cat => (
                                                <button
                                                    type="button"
                                                    key={cat.id}
                                                    onClick={() => setSelectedCategory(cat.id)}
                                                    className={`flex flex-col items-center justify-center gap-1.5 sm:gap-2 p-2 sm:p-3 rounded-xl sm:rounded-2xl border-2 transition-all ${selectedCategory === cat.id
                                                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 shadow-sm'
                                                        : 'border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:border-slate-200 dark:hover:border-slate-600'
                                                        }`}
                                                >
                                                    <cat.icon className="w-5 h-5 sm:w-6 sm:h-6" />
                                                    <span className="text-[9px] sm:text-[10px] font-bold text-center leading-tight">{cat.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Issue Title *</label>
                                        <input
                                            type="text"
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            placeholder="Briefly describe the issue..."
                                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Location Details (Optional)</label>
                                        <input
                                            type="text"
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                            placeholder="E.g. Room 102, 1st Floor Corridor"
                                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Description *</label>
                                        <textarea
                                            rows="2"
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder="Provide more details about the problem..."
                                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-none"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Photo Attachment (Optional)</label>
                                        <label className={`flex flex-col items-center justify-center w-full h-24 border-2 border-dashed ${photo ? 'border-orange-400 bg-orange-50 dark:bg-orange-500/10' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'} rounded-2xl transition-colors cursor-pointer group pb-2 pt-4 relative overflow-hidden`}>
                                            <ImagePlus className={`${photo ? 'text-orange-500' : 'text-slate-400 dark:text-slate-500 group-hover:text-orange-500'} mb-1 transition-colors`} size={24} />
                                            <span className={`text-xs font-bold ${photo ? 'text-orange-600 dark:text-orange-400' : 'text-slate-500 dark:text-slate-400'}`}>
                                                {photo ? 'Photo Selected. Tap to change' : 'Tap to upload a photo'}
                                            </span>
                                            {photo && (
                                                <span className="text-[9px] font-black uppercase text-orange-400 track-widest mt-0.5 max-w-[80%] truncate">
                                                    {photo.name}
                                                </span>
                                            )}
                                            <input type="file" onChange={handlePhotoChange} className="hidden" accept="image/*" />
                                        </label>
                                    </div>

                                    <div className="pt-2 sticky bottom-0 bg-white dark:bg-slate-900 pb-1">
                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 text-white font-bold py-3.5 rounded-2xl shadow-[0_8px_20px_rgb(15,23,42,0.15)] transition-all active:scale-[0.98]"
                                        >
                                            {isSubmitting ? (
                                                <><Loader2 className="animate-spin" size={18} /> Submitting Issue...</>
                                            ) : (
                                                'Submit Complaint'
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>,
                document.body
            )}
        </div>
    );
}
