import { Settings, Droplet, Box, Wifi, Wrench } from 'lucide-react';

export const COMPLAINTS_PER_PAGE = 10;

export const CATEGORIES = [
    { id: 'electrical', label: 'Electrical', icon: Settings, color: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
    { id: 'plumbing', label: 'Plumbing', icon: Droplet, color: 'text-blue-500 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/40' },
    { id: 'cleaning', label: 'Cleaning', icon: Box, color: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
    { id: 'internet', label: 'Internet', icon: Wifi, color: 'text-indigo-500 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/40' },
    { id: 'other', label: 'Other', icon: Wrench, color: 'text-slate-500 dark:text-slate-400', bg: 'bg-slate-50 dark:bg-slate-800' },
];

export const TABS_ACTIVE_MODE = ['All', 'Open', 'In Progress'];
export const TABS_HISTORY_MODE = ['All', 'Resolved', 'Cancelled'];
