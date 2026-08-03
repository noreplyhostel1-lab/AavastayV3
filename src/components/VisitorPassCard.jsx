import React from 'react';
import { motion } from 'framer-motion';
import {
    UserCheck, Clock, Calendar, MapPin, Phone,
    CheckCircle2, XCircle, ArrowRight, ChevronRight, ShieldCheck
} from 'lucide-react';

/* -------------------------------------------------------------------------- */
/*  Status theming (single source of truth for pass look & feel)             */
/* -------------------------------------------------------------------------- */

export const STATUS_META = {
    Pending: {
        label: 'Pending',
        icon: Clock,
        text: 'text-orange-600 dark:text-orange-400',
        badge: 'bg-orange-50 dark:bg-orange-500/10 border-orange-200/80 dark:border-orange-500/30',
        chip: 'bg-orange-100/80 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300',
        avatar: 'bg-orange-500',
        accent: 'bg-orange-500',
        dot: 'bg-orange-500',
        glow: 'bg-orange-400/30',
        ring: 'group-hover:border-orange-300 dark:group-hover:border-orange-500/40 group-hover:shadow-orange-500/10',
    },
    Approved: {
        label: 'Approved',
        icon: CheckCircle2,
        text: 'text-emerald-600 dark:text-emerald-400',
        badge: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/30',
        chip: 'bg-emerald-100/80 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
        avatar: 'bg-emerald-500',
        accent: 'bg-emerald-500',
        dot: 'bg-emerald-500',
        glow: 'bg-emerald-400/30',
        ring: 'group-hover:border-emerald-300 dark:group-hover:border-emerald-500/40 group-hover:shadow-emerald-500/10',
    },
    Rejected: {
        label: 'Rejected',
        icon: XCircle,
        text: 'text-rose-600 dark:text-rose-400',
        badge: 'bg-rose-50 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-500/30',
        chip: 'bg-rose-100/80 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300',
        avatar: 'bg-rose-500',
        accent: 'bg-rose-500',
        dot: 'bg-rose-500',
        glow: 'bg-rose-400/30',
        ring: 'group-hover:border-rose-300 dark:group-hover:border-rose-500/40 group-hover:shadow-rose-500/10',
    },
    Used: {
        label: 'Used',
        icon: UserCheck,
        text: 'text-blue-600 dark:text-blue-400',
        badge: 'bg-blue-50 dark:bg-blue-500/10 border-blue-200/80 dark:border-blue-500/30',
        chip: 'bg-blue-100/80 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300',
        avatar: 'bg-blue-500',
        accent: 'bg-blue-500',
        dot: 'bg-blue-500',
        glow: 'bg-blue-400/30',
        ring: 'group-hover:border-blue-300 dark:group-hover:border-blue-500/40 group-hover:shadow-blue-500/10',
    },
    Expired: {
        label: 'Expired',
        icon: ShieldCheck,
        text: 'text-slate-500 dark:text-slate-400',
        badge: 'bg-slate-100 dark:bg-slate-700/40 border-slate-200 dark:border-slate-600/60',
        chip: 'bg-slate-200/80 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300',
        avatar: 'bg-slate-500',
        accent: 'bg-slate-500',
        dot: 'bg-slate-400',
        glow: 'bg-slate-400/30',
        ring: 'group-hover:border-slate-300 dark:group-hover:border-slate-600/60 group-hover:shadow-slate-500/10',
    },
};

const DEFAULT_META = STATUS_META.Pending;

/* -------------------------------------------------------------------------- */
/*  Premium status badge                                                      */
/* -------------------------------------------------------------------------- */

export const VisitorPassStatusBadge = ({ status, pulse = false }) => {
    const meta = STATUS_META[status] || DEFAULT_META;
    const Icon = meta.icon;

    return (
        <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider ${meta.text} ${meta.badge} px-2.5 py-1 rounded-full border shrink-0 shadow-sm`}>
            {status === 'Pending' ? (
                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} ${pulse ? 'animate-pulse' : ''}`} />
            ) : (
                <Icon size={11} strokeWidth={3} />
            )}
            {meta.label}
        </span>
    );
};

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

const getInitials = (name = '') =>
    name
        .split(' ')
        .filter(Boolean)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'VP';

const formatShortDate = (d) => {
    if (!d) return '-';
    try {
        return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
        return d;
    }
};

const formatTime = (t) => (t && t.length >= 5 ? t.substring(0, 5) : t || '-');

/* -------------------------------------------------------------------------- */
/*  Shared sub-pieces                                                         */
/* -------------------------------------------------------------------------- */

const VisitorAvatar = ({ name, status }) => {
    const meta = STATUS_META[status] || DEFAULT_META;
    return (
        <div className="relative shrink-0">
            <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl ${meta.avatar} flex items-center justify-center text-white font-black text-base sm:text-lg shadow-lg ring-4 ring-white/60 dark:ring-slate-900/60 select-none`}>
                {getInitials(name)}
            </div>
            <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${meta.dot}`} />
        </div>
    );
};

const PassChip = ({ children }) => (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-lg shadow-sm">
        <ShieldCheck size={10} className="text-slate-400 dark:text-slate-500 shrink-0" />
        {children}
    </span>
);

const InfoTile = ({ icon: Icon, label, iconClass, children }) => (
    <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 p-3 sm:p-3.5 min-w-0 transition-colors group-hover:bg-orange-50/60 dark:group-hover:bg-orange-950/20 group-hover:border-orange-100 dark:group-hover:border-orange-900/40">
        <p className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1 mb-1.5">
            <Icon size={11} className={`${iconClass} shrink-0`} /> {label}
        </p>
        {children}
    </div>
);

/* -------------------------------------------------------------------------- */
/*  Main card                                                                 */
/* -------------------------------------------------------------------------- */

export default function VisitorPassCard({ pass, layout = 'card', onSelect, pulse = true }) {
    const status = pass?.status || 'Pending';
    const meta = STATUS_META[status] || DEFAULT_META;

    const handleClick = () => {
        if (onSelect) onSelect(pass);
    };

    /* --------------------------- CARD LAYOUT --------------------------- */
    if (layout !== 'list') {
        return (
            <motion.div
                layout
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                onClick={handleClick}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleClick()}
                className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:-translate-y-1 hover:shadow-xl ${meta.ring} transition-all duration-300 cursor-pointer flex flex-col p-4 sm:p-5`}
            >
                {/* Status accent band */}
                <div className={`absolute inset-x-0 top-0 h-1 ${meta.accent}`} />

                {/* Corner glow on hover */}
                <div className={`absolute -top-12 -right-12 w-32 h-32 rounded-full ${meta.glow} blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`} />

                {/* Header row */}
                <div className="flex items-start justify-between gap-3 sm:gap-3.5">
                    {/* Left Column: Avatar + Name + Pass ID */}
                    <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
                        <div className="hidden sm:block shrink-0">
                            <VisitorAvatar name={pass?.visitor_name} status={status} />
                        </div>
                        <div className="flex flex-col min-w-0 flex-1 pt-0.5">
                            <h3 className="font-black text-slate-900 dark:text-white text-base sm:text-lg leading-tight truncate group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                                {pass?.visitor_name}
                            </h3>
                            <div className="flex items-center gap-1.5 mt-1.5">
                                <PassChip>{pass?.pass_uid}</PassChip>
                            </div>
                        </div>
                    </div>
                    {/* Right Column: Status + Relation */}
                    <div className="flex flex-col items-end shrink-0 pt-0.5 gap-2">
                        <VisitorPassStatusBadge status={status} pulse={pulse} />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 bg-slate-100/80 dark:bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-200/50 dark:border-slate-700/50">
                            {pass?.relation}
                        </span>
                    </div>
                </div>

                {/* Info tiles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 mb-4">
                    <InfoTile icon={MapPin} label="Destination" iconClass="text-orange-500 dark:text-orange-400">
                        <p className="font-bold text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-tight truncate">{pass?.hostel_name}</p>
                        <p className="font-semibold text-slate-500 dark:text-slate-400 text-[11px] sm:text-xs leading-tight mt-0.5 truncate">{pass?.tenant_name}</p>
                        <span className={`inline-flex mt-1.5 text-[10px] font-black uppercase tracking-wider ${meta.chip} px-2 py-0.5 rounded-md`}>
                            Room {pass?.room_number || '—'}
                        </span>
                    </InfoTile>
                    <InfoTile icon={Calendar} label="Visit Window" iconClass="text-sky-500 dark:text-sky-400">
                        <p className="font-bold text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-tight truncate">
                            {formatShortDate(pass?.visit_date)}
                        </p>
                        <p className={`font-bold text-[11px] sm:text-xs mt-0.5 leading-tight flex items-center gap-1 ${meta.text}`}>
                            <Clock size={11} className="shrink-0" />
                            {formatTime(pass?.check_in_time)} – {formatTime(pass?.check_out_time)}
                        </p>
                    </InfoTile>
                </div>

                {/* Footer */}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-slate-200 dark:border-slate-800 pt-3.5">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl min-w-0 truncate">
                        <Phone size={12} className="text-slate-400 dark:text-slate-500 shrink-0" />
                        {pass?.visitor_phone}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[11px] sm:text-xs font-black uppercase tracking-wider ${meta.text} opacity-90 group-hover:opacity-100 transition-all`}>
                        Review
                        <span className="w-5 h-5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                            <ArrowRight size={11} />
                        </span>
                    </span>
                </div>
            </motion.div>
        );
    }

    /* --------------------------- LIST LAYOUT --------------------------- */
    return (
        <motion.div
            layout
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={handleClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleClick()}
            className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/40 hover:shadow-xl hover:shadow-orange-500/5 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer p-3.5 sm:p-4`}
        >
            {/* Status accent band */}
            <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${meta.accent}`} />

            <div className="flex items-center gap-3 sm:gap-4">
                <div className="hidden sm:block shrink-0">
                    <VisitorAvatar name={pass?.visitor_name} status={status} />
                </div>

                <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-3 items-center">
                    {/* Primary */}
                    <div className="sm:col-span-4 min-w-0">
                        <h3 className="font-black text-slate-900 dark:text-white text-sm sm:text-base truncate group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                            {pass?.visitor_name}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md">
                                {pass?.pass_uid}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">{pass?.relation}</span>
                            <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                <Phone size={11} className="text-slate-400 dark:text-slate-500" /> {pass?.visitor_phone}
                            </span>
                        </div>
                    </div>

                    {/* Destination */}
                    <div className="sm:col-span-3 min-w-0">
                        <p className="font-bold text-slate-800 dark:text-slate-200 text-xs sm:text-sm truncate flex items-center gap-1">
                            <MapPin size={12} className="text-orange-500 dark:text-orange-400 shrink-0" />
                            {pass?.hostel_name}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {pass?.tenant_name}
                        </p>
                    </div>

                    {/* Visit window */}
                    <div className="sm:col-span-3 min-w-0">
                        <p className="font-bold text-slate-800 dark:text-slate-200 text-xs sm:text-sm truncate flex items-center gap-1">
                            <Calendar size={12} className="text-sky-500 dark:text-sky-400 shrink-0" />
                            {formatShortDate(pass?.visit_date)}
                        </p>
                        <p className={`text-[11px] font-bold mt-0.5 flex items-center gap-1 ${meta.text}`}>
                            <Clock size={11} className="shrink-0" />
                            {formatTime(pass?.check_in_time)} – {formatTime(pass?.check_out_time)}
                            <span className="hidden lg:inline">• Room {pass?.room_number || '—'}</span>
                        </p>
                    </div>

                    {/* Status + CTA */}
                    <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2 min-w-0">
                        <VisitorPassStatusBadge status={status} pulse={pulse} />
                        <ChevronRight size={16} className="text-slate-300 dark:text-slate-600 group-hover:text-orange-500 dark:group-hover:text-orange-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
