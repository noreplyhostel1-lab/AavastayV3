import { Coffee, Sun, Sunset, Moon } from 'lucide-react';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const MEALS = [
    { id: 'Breakfast', icon: Coffee, color: 'text-amber-500', bg: 'bg-amber-50', border: 'focus-within:border-amber-400' },
    { id: 'Lunch', icon: Sun, color: 'text-orange-500', bg: 'bg-orange-50', border: 'focus-within:border-orange-400' },
    { id: 'Snacks', icon: Sunset, color: 'text-rose-500', bg: 'bg-rose-50', border: 'focus-within:border-rose-400' },
    { id: 'Dinner', icon: Moon, color: 'text-indigo-500', bg: 'bg-indigo-50', border: 'focus-within:border-indigo-400' }
];

export const DEFAULT_ITEMS = {
    Breakfast: 'Poha, Upma, Tea, Coffee',
    Lunch: 'Dal, Rice, Roti, Sabzi',
    Snacks: 'Tea, Biscuits, Samosa',
    Dinner: 'Dal Makhani, Rice, Roti, Paneer'
};

export const DEFAULT_TIMINGS = {
    Breakfast: { start: '07:30', end: '09:30' },
    Lunch: { start: '12:30', end: '14:30' },
    Snacks: { start: '17:00', end: '18:00' },
    Dinner: { start: '20:00', end: '22:00' }
};
