import React, { useState, useEffect } from 'react';
import { Camera } from 'lucide-react';

export default function FloatingQRButton({ onClick, label = "Scan QR" }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
        if (isHovered) {
            setIsExpanded(true);
            return;
        }

        const interval = setInterval(() => {
            setIsExpanded(prev => !prev);
        }, 5000);

        return () => clearInterval(interval);
    }, [isHovered]);

    const showText = isExpanded || isHovered;

    return (
        <div className="fixed bottom-6 sm:bottom-10 left-0 lg:left-[211px] right-0 z-40 flex justify-center pointer-events-none px-4">
            <button
                onClick={onClick}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                // Smooth hardware-accelerated transform for hover, rest is handled by layout
                className="pointer-events-auto bg-white/90 backdrop-blur-xl border border-white/60 hover:border-orange-200 text-slate-800 font-bold p-1.5 rounded-full shadow-[0_16px_30px_-5px_rgba(0,0,0,0.12)] ring-1 ring-black/5 hover:-translate-y-1 hover:shadow-[0_20px_40px_-5px_rgba(234,88,12,0.2)] active:scale-95 flex items-center transition-all duration-300"
            >
                {/* Fixed Circular Camera Icon Hub */}
                <div className="w-10 h-10 shrink-0 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-inner relative z-10 overflow-hidden">
                    <Camera size={18} className="drop-shadow-md" />
                </div>

                {/* 1fr/0fr CSS Grid Trick: The absolute butter-smooth way to animate width without JS/Jitter */}
                <div
                    className="grid transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] items-center"
                    style={{ gridTemplateColumns: showText ? '1fr' : '0fr' }}
                >
                    <div className="overflow-hidden whitespace-nowrap">
                        <span
                            className={`block pl-2.5 pr-4 text-[14px] font-[900] tracking-wide transition-opacity duration-300 ${showText ? 'opacity-100 delay-100' : 'opacity-0'
                                }`}
                        >
                            {label}
                        </span>
                    </div>
                </div>
            </button>
        </div>
    );
}
