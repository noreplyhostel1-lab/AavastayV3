import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Settings } from 'lucide-react';
import { 
    Drop,
    Buildings,
    ShieldTick,
    Sun1,
    House,
    ShieldSecurity,
    Book1,
    ArchiveBox,
    Lamp,
    ArchiveBook,
    Box1,
    Mirror,
    Moon,
    LampOn,
    CloudSnow,
    FlashCircle,
    Wind2,
    Monitor,
    Coffee,
    Wind,
    Wifi,
    Flash,
    LampCharge,
    Lock,
    SecuritySafe,
    CallCalling,
    Broom,
    MagicStar,
    Trash,
    TickCircle,
    Cup,
    Brush,
    Health
} from 'iconsax-react';
import { getAmenityIcon } from './RoomAmenitiesModal';

export default function ViewRoomAmenitiesModal({
    isOpen,
    onClose,
    room,
    onOpenConfigure
}) {
    // ESC key listener to close drawer
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const activeAmenities = useMemo(() => {
        if (!room || !Array.isArray(room.amenities)) return [];
        return room.amenities;
    }, [room]);

    // Group active amenities by category
    const groupedAmenities = useMemo(() => {
        const groups = {};
        activeAmenities.forEach(item => {
            const category = typeof item === 'object' && item.category ? item.category : 'General';
            if (!groups[category]) groups[category] = [];
            groups[category].push(item);
        });
        return groups;
    }, [activeAmenities]);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[85] flex justify-end overflow-hidden">
                {/* Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs cursor-pointer"
                    onClick={onClose}
                />

                {/* Right-Aligned Slide-Over Drawer */}
                <motion.div
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ type: 'spring', damping: 30, stiffness: 300, mass: 0.8 }}
                    className="relative w-full max-w-full sm:max-w-[480px] bg-slate-50/95 h-[100dvh] shadow-2xl flex flex-col z-10 sm:border-l border-slate-200 overflow-hidden"
                >
                    {/* 1. Header with Centered Dark Purple Room Chip */}
                    <div className="bg-white px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-200/80 shrink-0">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight shrink-0">
                                Room Amenities
                            </h3>

                            {/* Centered Dark Purple Room Chip */}
                            <div className="flex-1 flex items-center justify-center px-1">
                                <span className="font-mono text-[11px] sm:text-xs font-bold bg-[#3b0764] text-purple-100 px-3 py-0.5 sm:py-1 rounded-full border border-purple-900/60 shadow-xs tracking-wide">
                                    Room {room?.room_number}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={onClose}
                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-slate-200 hover:bg-slate-100 active:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
                                title="Close"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    </div>

                    {/* 2. Scrollable Body (Responsive: 1-col on mobile, 2-col on sm+) */}
                    <div className="flex-1 overflow-y-auto p-3.5 xs:p-4 sm:p-6 space-y-4 sm:space-y-5">
                        {activeAmenities.length === 0 ? (
                            <div className="py-12 px-4 text-center bg-white rounded-2xl border border-dashed border-slate-200 space-y-3.5 shadow-2xs">
                                <div className="w-12 h-12 rounded-full bg-orange-50 border border-orange-200 text-[#ea580c] flex items-center justify-center mx-auto">
                                    <MagicStar size={24} variant="Linear" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-slate-900">No Amenities Configured</h4>
                                    <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                                        This room currently has no amenities or perks assigned.
                                    </p>
                                </div>
                                {onOpenConfigure && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onClose();
                                            onOpenConfigure();
                                        }}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                                    >
                                        <Settings size={13} />
                                        Configure Amenities Now
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {Object.entries(groupedAmenities).map(([category, items]) => (
                                    <div key={category} className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                                {category} ({items.length})
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                                            {items.map((item, i) => {
                                                const name = typeof item === 'string' ? item : item.name;
                                                const iconName = typeof item === 'object' ? item.icon : 'MagicStar';

                                                return (
                                                    <div
                                                        key={i}
                                                        className="p-3 sm:p-3.5 rounded-xl border border-slate-200/90 bg-white flex items-center gap-3 shadow-2xs hover:border-slate-300 transition-colors"
                                                    >
                                                        <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-orange-50 text-[#ea580c] border border-orange-100 flex items-center justify-center shrink-0">
                                                            {getAmenityIcon(iconName, 18)}
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-bold text-slate-900 leading-tight">
                                                                {name}
                                                            </p>
                                                            <div className="flex items-center gap-1 mt-0.5">
                                                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-semibold">
                                                                    <TickCircle size={11} variant="Bold" /> Active
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* 3. Resized Compact Footer */}
                    <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 border-t border-slate-200/80 bg-white flex items-center justify-between gap-2 shrink-0 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
                        <span className="text-[11px] sm:text-xs text-slate-600 font-semibold truncate">
                            {activeAmenities.length} perk{activeAmenities.length !== 1 ? 's' : ''} active
                        </span>

                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-xl transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                            {onOpenConfigure && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onClose();
                                        onOpenConfigure();
                                    }}
                                    className="px-3.5 py-1.5 sm:px-4 sm:py-2 bg-[#ea580c] hover:bg-[#c2410c] active:bg-[#9a3412] text-white text-[11px] sm:text-xs font-bold rounded-lg sm:rounded-xl transition-all shadow-2xs hover:shadow-xs active:scale-95 flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Settings size={13} />
                                    <span>Configure</span>
                                </button>
                            )}
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
