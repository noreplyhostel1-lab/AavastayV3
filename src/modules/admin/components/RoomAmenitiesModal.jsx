import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, Check } from 'lucide-react';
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
    SearchNormal1,
    Cup,
    Brush,
    Health
} from 'iconsax-react';

// Comprehensive Real-World Hostel / PG / Co-living Amenities Catalog (50+ Amenities)
export const STANDARD_AMENITIES = [
    // 1. Space & Layout
    { id: 'attached_washroom', name: 'Attached Bathroom', category: 'Space & Layout', icon: 'Drop' },
    { id: 'private_balcony', name: 'Private Balcony', category: 'Space & Layout', icon: 'Buildings' },
    { id: 'western_toilet', name: 'Western Toilet', category: 'Space & Layout', icon: 'ShieldTick' },
    { id: 'ventilation_window', name: 'Large Window / Sunlight', category: 'Space & Layout', icon: 'Sun1' },
    { id: 'corner_room', name: 'Corner Room (Spacious)', category: 'Space & Layout', icon: 'House' },
    { id: 'soundproof_room', name: 'Soundproof Walls', category: 'Space & Layout', icon: 'ShieldSecurity' },
    { id: 'wooden_flooring', name: 'Premium Wooden Flooring', category: 'Space & Layout', icon: 'House' },
    { id: 'pool_facing', name: 'Garden / Open View Balcony', category: 'Space & Layout', icon: 'Sun1' },
    { id: 'private_terrace', name: 'Private Rooftop / Terrace', category: 'Space & Layout', icon: 'Buildings' },

    // 2. Furniture & Comfort
    { id: 'study_table', name: 'Study Table & Ergonomic Chair', category: 'Furniture & Comfort', icon: 'Book1' },
    { id: 'wardrobe', name: 'Spacious Personal Wardrobe', category: 'Furniture & Comfort', icon: 'ArchiveBox' },
    { id: 'bedding_mattress', name: 'Bed & Orthopedic Mattress', category: 'Furniture & Comfort', icon: 'Lamp' },
    { id: 'bookshelf', name: 'Bookshelf & Wall Racks', category: 'Furniture & Comfort', icon: 'ArchiveBook' },
    { id: 'side_table', name: 'Bedside Nightstand / Table', category: 'Furniture & Comfort', icon: 'Box1' },
    { id: 'shoe_rack', name: 'Dedicated Shoe Rack', category: 'Furniture & Comfort', icon: 'ArchiveBox' },
    { id: 'dressing_mirror', name: 'Full-Length Dressing Mirror', category: 'Furniture & Comfort', icon: 'Mirror' },
    { id: 'blackout_curtains', name: 'Blackout Privacy Curtains', category: 'Furniture & Comfort', icon: 'Moon' },
    { id: 'study_lamp', name: 'LED Study Table Lamp', category: 'Furniture & Comfort', icon: 'LampOn' },
    { id: 'recliner_chair', name: 'Comfort Lounger / Bean Bag', category: 'Furniture & Comfort', icon: 'Lamp' },
    { id: 'coat_hanger', name: 'Wall Coat & Bag Hanger', category: 'Furniture & Comfort', icon: 'Box1' },
    { id: 'memory_foam_pillow', name: 'Memory Foam Pillow & Quilt', category: 'Furniture & Comfort', icon: 'Lamp' },
    { id: 'luggage_rack', name: 'Foldable Luggage Rack', category: 'Furniture & Comfort', icon: 'Box1' },
    { id: 'underbed_storage', name: 'Hydraulic Under-Bed Storage', category: 'Furniture & Comfort', icon: 'Box1' },

    // 3. Appliances & Climate
    { id: 'ac', name: 'Split Air Conditioner', category: 'Appliances & Climate', icon: 'CloudSnow' },
    { id: 'geyser', name: 'Instant Hot Water Geyser', category: 'Appliances & Climate', icon: 'FlashCircle' },
    { id: 'fan', name: 'Ceiling Fan (High Speed)', category: 'Appliances & Climate', icon: 'Wind2' },
    { id: 'smart_tv', name: 'Smart LED TV with OTT', category: 'Appliances & Climate', icon: 'Monitor' },
    { id: 'mini_fridge', name: 'In-Room Mini Refrigerator', category: 'Appliances & Climate', icon: 'ArchiveBox' },
    { id: 'electric_kettle', name: 'Electric Tea / Water Kettle', category: 'Appliances & Climate', icon: 'Coffee' },
    { id: 'microwave_oven', name: 'In-Room Microwave Oven', category: 'Appliances & Climate', icon: 'ArchiveBox' },
    { id: 'room_heater', name: 'Winter Room Heater', category: 'Appliances & Climate', icon: 'FlashCircle' },
    { id: 'air_purifier', name: 'In-Room Air Purifier', category: 'Appliances & Climate', icon: 'Wind' },
    { id: 'induction_cooktop', name: 'Single Induction Cooktop', category: 'Appliances & Climate', icon: 'FlashCircle' },
    { id: 'clothes_iron', name: 'Steam Iron & Press Board', category: 'Appliances & Climate', icon: 'Flash' },
    { id: 'hair_dryer', name: 'Bathroom Hair Dryer', category: 'Appliances & Climate', icon: 'Wind2' },
    { id: 'exhaust_fan', name: 'Bathroom Exhaust Fan', category: 'Appliances & Climate', icon: 'Wind2' },

    // 4. Utilities & Safety
    { id: 'high_speed_wifi', name: 'Dedicated High-Speed Wi-Fi', category: 'Utilities & Safety', icon: 'Wifi' },
    { id: 'lan_port', name: 'Gigabit LAN Ethernet Port', category: 'Utilities & Safety', icon: 'Wifi' },
    { id: 'power_backup', name: '24/7 Power Backup (Inverter)', category: 'Utilities & Safety', icon: 'Flash' },
    { id: 'bed_charging_points', name: 'Bedside Charging Sockets', category: 'Utilities & Safety', icon: 'LampCharge' },
    { id: 'usb_charging_hub', name: 'USB-C / Fast Charging Hub', category: 'Utilities & Safety', icon: 'LampCharge' },
    { id: 'smart_lock', name: 'Digital Keyless Smart Lock', category: 'Utilities & Safety', icon: 'Lock' },
    { id: 'personal_safe', name: 'Digital Locker / Safe', category: 'Utilities & Safety', icon: 'SecuritySafe' },
    { id: 'smoke_detector', name: 'Smoke Detector & Fire Safety', category: 'Utilities & Safety', icon: 'ShieldSecurity' },
    { id: 'intercom', name: 'Reception Intercom Phone', category: 'Utilities & Safety', icon: 'CallCalling' },
    { id: 'first_aid_kit', name: 'In-Room First Aid Box', category: 'Utilities & Safety', icon: 'Health' },
    { id: 'emergency_torch', name: 'Emergency Rechargeable Torch', category: 'Utilities & Safety', icon: 'LampOn' },

    // 5. Services & Perks
    { id: 'daily_housekeeping', name: 'Daily Room Housekeeping', category: 'Services & Perks', icon: 'Broom' },
    { id: 'linen_change', name: 'Weekly Bed Linen Change', category: 'Services & Perks', icon: 'MagicStar' },
    { id: 'ro_water', name: 'RO Drinking Water In-Room', category: 'Services & Perks', icon: 'Drop' },
    { id: 'dustbin_laundry', name: 'Room Dustbin & Basket', category: 'Services & Perks', icon: 'Trash' },
    { id: 'laundry_doorstep', name: 'Doorstep Laundry Service', category: 'Services & Perks', icon: 'MagicStar' },
    { id: 'room_meal_delivery', name: 'Meal In-Room Delivery', category: 'Services & Perks', icon: 'Coffee' },
    { id: 'gym_access', name: 'In-House Fitness / Gym Access', category: 'Services & Perks', icon: 'MagicStar' },
];

export const getAmenityIcon = (iconName, sizeOrClassName = 16, className = "") => {
    let size = 16;
    let cls = className;
    if (typeof sizeOrClassName === 'string') {
        cls = sizeOrClassName;
        size = 14;
    } else if (typeof sizeOrClassName === 'number') {
        size = sizeOrClassName;
    }
    const props = { size, className: cls, variant: "Linear" };
    switch (iconName) {
        case 'Drop':
        case 'Bath':
            return <Drop {...props} />;
        case 'Buildings':
        case 'Maximize':
            return <Buildings {...props} />;
        case 'ShieldTick':
        case 'ShieldCheck':
            return <ShieldTick {...props} />;
        case 'Sun1':
        case 'SunMedium':
            return <Sun1 {...props} />;
        case 'House':
            return <House {...props} />;
        case 'ShieldSecurity':
            return <ShieldSecurity {...props} />;
        case 'Book1':
        case 'BookOpen':
            return <Book1 {...props} />;
        case 'ArchiveBox':
        case 'Archive':
            return <ArchiveBox {...props} />;
        case 'Lamp':
        case 'Bed':
            return <Lamp {...props} />;
        case 'ArchiveBook':
        case 'Bookmark':
            return <ArchiveBook {...props} />;
        case 'Box1':
            return <Box1 {...props} />;
        case 'Mirror':
            return <Mirror {...props} />;
        case 'Moon':
            return <Moon {...props} />;
        case 'LampOn':
            return <LampOn {...props} />;
        case 'CloudSnow':
        case 'Snowflake':
            return <CloudSnow {...props} />;
        case 'FlashCircle':
        case 'Flame':
            return <FlashCircle {...props} />;
        case 'Wind2':
        case 'Wind':
            return <Wind2 {...props} />;
        case 'Monitor':
        case 'Tv':
            return <Monitor {...props} />;
        case 'Coffee':
        case 'Cup':
            return <Coffee {...props} />;
        case 'Wifi':
            return <Wifi {...props} />;
        case 'Flash':
        case 'Zap':
            return <Flash {...props} />;
        case 'LampCharge':
        case 'Plug':
            return <LampCharge {...props} />;
        case 'Lock':
        case 'KeyRound':
        case 'Key':
            return <Lock {...props} />;
        case 'SecuritySafe':
            return <SecuritySafe {...props} />;
        case 'CallCalling':
            return <CallCalling {...props} />;
        case 'Broom':
            return <Broom {...props} />;
        case 'MagicStar':
        case 'Sparkles':
            return <MagicStar {...props} />;
        case 'Trash':
            return <Trash {...props} />;
        case 'Health':
            return <Health {...props} />;
        case 'Brush':
            return <Brush {...props} />;
        default:
            return <MagicStar {...props} />;
    }
};

export default function RoomAmenitiesModal({
    isOpen,
    onClose,
    room,
    onSave,
    isSaving = false
}) {
    const [selectedAmenities, setSelectedAmenities] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');

    useEffect(() => {
        if (room && Array.isArray(room.amenities)) {
            setSelectedAmenities(room.amenities);
        } else {
            setSelectedAmenities([]);
        }
        setSearchQuery('');
    }, [room, isOpen]);

    // Handle ESC key to dismiss drawer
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

    const isSelected = (amenityId) => {
        return selectedAmenities.some(item => (typeof item === 'string' ? item === amenityId : item.id === amenityId));
    };

    const toggleStandardAmenity = (item) => {
        if (isSelected(item.id)) {
            setSelectedAmenities(prev => prev.filter(a => (typeof a === 'string' ? a !== item.id : a.id !== item.id)));
        } else {
            setSelectedAmenities(prev => [...prev, {
                id: item.id,
                name: item.name,
                category: item.category,
                icon: item.icon
            }]);
        }
    };

    const applyQuickPreset = (type) => {
        if (type === 'standard') {
            const standardIds = ['study_table', 'wardrobe', 'bedding_mattress', 'high_speed_wifi', 'fan', 'power_backup', 'dustbin_laundry', 'daily_housekeeping', 'bed_charging_points'];
            const standardItems = STANDARD_AMENITIES.filter(a => standardIds.includes(a.id));
            setSelectedAmenities(standardItems);
        } else if (type === 'premium') {
            const premiumIds = ['attached_washroom', 'private_balcony', 'ac', 'geyser', 'study_table', 'wardrobe', 'bedding_mattress', 'high_speed_wifi', 'power_backup', 'daily_housekeeping', 'smart_tv', 'mini_fridge', 'dressing_mirror', 'smart_lock'];
            const premiumItems = STANDARD_AMENITIES.filter(a => premiumIds.includes(a.id));
            setSelectedAmenities(premiumItems);
        } else if (type === 'luxury') {
            const luxuryIds = ['attached_washroom', 'private_balcony', 'western_toilet', 'ac', 'geyser', 'study_table', 'wardrobe', 'bedding_mattress', 'high_speed_wifi', 'power_backup', 'smart_tv', 'mini_fridge', 'electric_kettle', 'dressing_mirror', 'blackout_curtains', 'study_lamp', 'smart_lock', 'daily_housekeeping', 'linen_change'];
            const luxuryItems = STANDARD_AMENITIES.filter(a => luxuryIds.includes(a.id));
            setSelectedAmenities(luxuryItems);
        } else if (type === 'clear') {
            setSelectedAmenities([]);
        }
    };

    const categories = useMemo(() => {
        return ['All', 'Space & Layout', 'Furniture & Comfort', 'Appliances & Climate', 'Utilities & Safety', 'Services & Perks'];
    }, []);

    const filteredStandardAmenities = useMemo(() => {
        return STANDARD_AMENITIES.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                  item.category.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
            return matchesSearch && matchesCategory;
        });
    }, [searchQuery, activeCategory]);

    const handleSave = () => {
        onSave(selectedAmenities);
    };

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

                {/* Right-Aligned Slide-Over Panel */}
                <motion.div
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ type: 'spring', damping: 30, stiffness: 300, mass: 0.8 }}
                    className="relative w-full max-w-full sm:max-w-[480px] bg-slate-50/95 h-[100dvh] shadow-2xl flex flex-col z-10 sm:border-l border-slate-200 overflow-hidden"
                >
                    {/* 1. Header Section */}
                    <div className="bg-white px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-200/80 shrink-0 space-y-3">
                        {/* Title Row with Centered Dark Purple Room Chip & Close Button */}
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight shrink-0">
                                Configure Amenities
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

                        {/* Quick Preset Bundles */}
                        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-100">
                            <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                Bundles:
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => applyQuickPreset('standard')}
                                    className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-slate-100 border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-white transition-all shadow-2xs cursor-pointer active:scale-95"
                                >
                                    Standard
                                </button>
                                <button
                                    type="button"
                                    onClick={() => applyQuickPreset('premium')}
                                    className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-orange-50 border border-orange-200 text-[#ea580c] hover:bg-orange-100 transition-all shadow-2xs cursor-pointer active:scale-95"
                                >
                                    Premium AC
                                </button>
                                <button
                                    type="button"
                                    onClick={() => applyQuickPreset('luxury')}
                                    className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-purple-50 border border-purple-200 text-[#6b21a8] hover:bg-purple-100 transition-all shadow-2xs cursor-pointer active:scale-95"
                                >
                                    Luxury Suite
                                </button>
                                {selectedAmenities.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => applyQuickPreset('clear')}
                                        className="px-2 py-1 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Search & Category Tabs */}
                        <div className="space-y-2 pt-0.5">
                            <div className="relative">
                                <SearchNormal1 size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search 50+ amenities (Wi-Fi, Balcony, Geyser, TV)..."
                                    className="w-full pl-8.5 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#ea580c]/20 focus:border-[#ea580c] transition-all"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                                {categories.map(cat => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setActiveCategory(cat)}
                                        className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                            activeCategory === cat
                                                ? 'bg-slate-900 text-white shadow-xs'
                                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                                        }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* 2. Scrollable Amenities List (Responsive: 1-col on mobile, 2-col on sm+) */}
                    <div className="flex-1 overflow-y-auto p-3.5 xs:p-4 sm:p-6 space-y-3.5 sm:space-y-4">
                        <div className="flex items-center justify-between">
                            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                Amenities Catalog ({filteredStandardAmenities.length})
                            </h4>
                            <span className="text-[11px] sm:text-xs text-slate-500 font-semibold">
                                {selectedAmenities.length} selected
                            </span>
                        </div>

                        {/* Responsive Grid: 1 column on mobile (so names never truncate), 2 on sm+ */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                            {filteredStandardAmenities.map(item => {
                                const active = isSelected(item.id);
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => toggleStandardAmenity(item)}
                                        className={`p-3 sm:p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer select-none ${
                                            active
                                                ? 'bg-orange-50/90 border-[#ea580c] shadow-xs ring-1 ring-[#ea580c]/30'
                                                : 'bg-white border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/80 shadow-2xs'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <div className={`w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                                active
                                                    ? 'bg-[#ea580c] text-white shadow-xs'
                                                    : 'bg-slate-100 text-slate-600'
                                            }`}>
                                                {getAmenityIcon(item.icon, 18)}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className={`text-xs font-bold leading-tight ${
                                                    active ? 'text-slate-900' : 'text-slate-800'
                                                }`}>
                                                    {item.name}
                                                </p>
                                                <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium mt-0.5">
                                                    {item.category}
                                                </p>
                                            </div>
                                        </div>

                                        <div className={`w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                            active
                                                ? 'bg-[#ea580c] text-white'
                                                : 'border border-slate-300 bg-slate-50'
                                        }`}>
                                            {active && <Check size={12} strokeWidth={3} />}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {filteredStandardAmenities.length === 0 && (
                            <p className="text-xs text-slate-400 text-center py-8 bg-white rounded-xl border border-dashed border-slate-200">
                                No amenities matched your filter.
                            </p>
                        )}
                    </div>

                    {/* 3. Resized Compact Low-Profile Footer */}
                    <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 border-t border-slate-200/80 bg-white flex items-center justify-between gap-2 shrink-0 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
                        <span className="text-[11px] sm:text-xs text-slate-600 font-semibold truncate">
                            {selectedAmenities.length} perk{selectedAmenities.length !== 1 ? 's' : ''} active
                        </span>

                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSaving}
                                className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-xl transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={isSaving}
                                className="px-3.5 py-1.5 sm:px-4 sm:py-2 bg-[#ea580c] hover:bg-[#c2410c] active:bg-[#9a3412] text-white text-[11px] sm:text-xs font-bold rounded-lg sm:rounded-xl transition-all shadow-2xs hover:shadow-xs active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {isSaving ? (
                                    <>
                                        <Loader2 size={13} className="animate-spin" />
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    <>
                                        <TickCircle size={14} variant="Bold" />
                                        <span>Save Amenities</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
