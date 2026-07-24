import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, CreditCard, BanknoteIcon, ArrowLeftRight, LogOut, Megaphone, Bell, Trash2, Check, ExternalLink, Users, UserPlus } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const TYPE_CONFIG = {
    payment_captured: { icon: CreditCard, color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/payment' },
    payment_disabled: { icon: BanknoteIcon, color: 'text-red-600', bg: 'bg-red-50', path: '/payment' },
    payment_enabled: { icon: BanknoteIcon, color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/payment' },
    room_transfer: { icon: ArrowLeftRight, color: 'text-blue-600', bg: 'bg-blue-50', path: '/tenants' },
    marked_as_left: { icon: LogOut, color: 'text-slate-600', bg: 'bg-slate-100', path: '/dashboard' },
    leave_applied: { icon: CheckCircle2, color: 'text-blue-600', bg: 'bg-blue-50', path: '/leaves' },
    leave_approved: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/leave' },
    leave_rejected: { icon: CheckCircle2, color: 'text-red-600', bg: 'bg-red-50', path: '/leave' },
    leave_verified: { icon: CheckCircle2, color: 'text-purple-600', bg: 'bg-purple-50', path: '/leaves' },
    complaint_update: { icon: Bell, color: 'text-orange-600', bg: 'bg-orange-50', path: '/complaints' },
    complaint_new: { icon: Bell, color: 'text-orange-600', bg: 'bg-orange-50', path: '/complaints' },
    overdue_report: { icon: BanknoteIcon, color: 'text-red-600', bg: 'bg-red-50', path: '/overdue' },
    assignment_update: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/notifications' },
    student_assigned: { icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50', path: '/tenants' },
    prebooking_created: { icon: UserPlus, color: 'text-teal-600', bg: 'bg-teal-50', path: '/prebookings' },
    announcement: { icon: Megaphone, color: 'text-purple-600', bg: 'bg-purple-50', path: '/dashboard' },
    announcement_new: { icon: Megaphone, color: 'text-purple-600', bg: 'bg-purple-50', path: '/announcements' },
    penalty_new: { icon: BanknoteIcon, color: 'text-red-600', bg: 'bg-red-50', path: '/penalties' },
    penalty_update: { icon: BanknoteIcon, color: 'text-orange-600', bg: 'bg-orange-50', path: '/penalties' },
    penalty_approved: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/penalties' },
    agreement_signed: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/rent-agreement' },
    agreement_verified: { icon: CheckCircle2, color: 'text-purple-600', bg: 'bg-purple-50', path: '/rent-agreement' },
};

function timeAgo(dateStr) {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " yr ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " mo ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";
    return "Just now";
}

export default function NotificationItem({ n, onRead, onDelete }) {
    const navigate = useNavigate();
    const location = useLocation();

    // Determine the base route (/student, /warden, /admin) from current URL
    const rolePrefix = location.pathname.startsWith('/warden') ? '/warden'
        : location.pathname.startsWith('/admin') ? '/admin'
            : '/student';

    const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.announcement;
    const Icon = config.icon;

    // specific routing overrides for student vs warden vs admin
    let finalPath = '';
    if (config.path) {
        if (rolePrefix === '/student') {
            if (config.path === '/leaves') finalPath = '/student/leave';
            else if (config.path === '/dashboard') finalPath = '/student';
            else finalPath = `${rolePrefix}${config.path}`;
        } else if (rolePrefix === '/warden') {
            if (config.path === '/dashboard') finalPath = '/warden';
            else if (config.path === '/leave') finalPath = '/warden/leaves';
            else finalPath = `${rolePrefix}${config.path}`;
        } else if (rolePrefix === '/admin') {
            if (config.path === '/dashboard') finalPath = '/admin';
            else if (config.path === '/payment') finalPath = '/admin/ledger';
            else if (config.path === '/overdue') finalPath = '/admin/overdue-payments';
            else if (config.path === '/prebookings') finalPath = '/admin/prebooking';
            else if (config.path === '/leave') finalPath = '/admin/leaves';
            else finalPath = `${rolePrefix}${config.path}`;
        } else {
            finalPath = `${rolePrefix}${config.path}`;
        }
    }

    const handleClick = () => {
        if (!n.is_read) onRead(n.id);
        if (finalPath) {
            navigate(finalPath);
        }
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className={`flex flex-col gap-3 px-4 sm:px-5 py-3.5 sm:py-4 group transition-colors cursor-pointer border-b border-slate-50 dark:border-slate-700 last:border-0
                ${n.is_read ? 'bg-white dark:bg-slate-900' : 'bg-orange-50/30 dark:bg-slate-800/80'}
                hover:bg-slate-50/80 dark:hover:bg-slate-800/50`}
            onClick={handleClick}
        >
            <div className="flex items-start gap-3">
                {/* Icon */}
                <div className={`w-9 sm:w-10 h-9 sm:h-10 rounded-[12px] flex items-center justify-center shrink-0 shadow-sm ${config.bg} border-[3px] border-white dark:border-slate-900 relative`}>
                    <Icon size={16} className={config.color} />
                    {/* Tiny link indicator for clear UX */}
                    <div className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-800 rounded-full p-0.5 shadow-sm border border-slate-100 dark:border-slate-700 hidden group-hover:block transition-all">
                        <ExternalLink size={10} className="text-slate-400 dark:text-slate-500" />
                    </div>
                </div>

                {/* Header (Title & Time) */}
                <div className="flex-1 min-w-0 flex items-start justify-between gap-3 pt-0.5">
                    <p className={`text-[13px] sm:text-[14px] leading-snug pr-2 ${n.is_read ? 'text-slate-600 dark:text-slate-400 font-semibold' : 'text-slate-900 dark:text-white font-[800]'}`}>
                        {n.title}
                    </p>
                    <p className="text-[9.5px] sm:text-[10px] font-[800] tracking-wider text-slate-400 dark:text-slate-500 uppercase mt-1 shrink-0 whitespace-nowrap">
                        {timeAgo(n.created_at)}
                    </p>
                </div>
            </div>

            {/* Content (Full Width) */}
            <div className="w-full">
                <p className={`text-[11.5px] sm:text-[12px] leading-[1.6] ${n.is_read ? 'text-slate-500 dark:text-slate-500' : 'text-slate-700 dark:text-slate-300 font-medium'}`}>
                    {n.body}
                </p>
            </div>

            {/* Actions (Two Column Grid at Bottom) */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3 mt-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                {!n.is_read ? (
                    <button
                        onClick={(e) => { e.stopPropagation(); onRead(n.id); }}
                        className="flex items-center justify-center gap-1.5 py-1.5 text-[10.5px] sm:text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 hover:text-emerald-700 dark:hover:text-emerald-300 rounded-xl transition-colors w-full"
                    >
                        <Check size={13} /> Mark Read
                    </button>
                ) : (
                    <div /> /* Empty col to keep delete on right */
                )}

                {onDelete && (
                    <button
                        onClick={(e) => { e.stopPropagation(); onDelete(n.id); }}
                        className={`flex items-center justify-center gap-1.5 py-1.5 text-[10.5px] sm:text-[11px] font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 hover:text-red-700 dark:hover:text-red-300 rounded-xl transition-colors w-full ${!n.is_read ? '' : 'col-start-2'}`}
                    >
                        <Trash2 size={13} /> Delete
                    </button>
                )}
            </div>
        </motion.div>
    );
}
