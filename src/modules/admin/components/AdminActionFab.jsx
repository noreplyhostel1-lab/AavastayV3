import React, { useState } from 'react';
import { Plus, QrCode, Banknote, X, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminActionFab({ onScanClick, onAdvanceClick, onAddEnquiryClick }) {
    const [isOpen, setIsOpen] = useState(false);

    const toggleOpen = () => setIsOpen(!isOpen);

    const menuItems = [
        {
            id: 'scan',
            label: 'Scan QR',
            icon: <QrCode size={20} />,
            color: 'bg-blue-500 hover:bg-blue-600',
            onClick: () => {
                setIsOpen(false);
                onScanClick();
            }
        },
        {
            id: 'advance',
            label: 'Give Advance',
            icon: <Banknote size={20} />,
            color: 'bg-emerald-500 hover:bg-emerald-600',
            onClick: () => {
                setIsOpen(false);
                onAdvanceClick();
            }
        },
        {
            id: 'enquiry',
            label: 'Add Enquiry',
            icon: <Users size={20} />,
            color: 'bg-indigo-500 hover:bg-indigo-600',
            onClick: () => {
                setIsOpen(false);
                onAddEnquiryClick();
            }
        }
    ];

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 15, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 15, scale: 0.9 }}
                        transition={{ duration: 0.2 }}
                        className="flex flex-col items-end gap-3"
                    >
                        {menuItems.map((item, index) => (
                            <motion.button
                                key={item.id}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ delay: index * 0.05 }}
                                onClick={item.onClick}
                                className="flex items-center gap-3 group"
                            >
                                <span className="px-3 py-1.5 bg-white text-slate-700 text-sm font-bold rounded-lg shadow-sm border border-slate-100 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0">
                                    {item.label}
                                </span>
                                <div className={`w-12 h-12 rounded-full text-white shadow-lg flex items-center justify-center transition-transform hover:scale-110 ${item.color}`}>
                                    {item.icon}
                                </div>
                            </motion.button>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            <button
                onClick={toggleOpen}
                className={`w-14 h-14 rounded-full text-white shadow-xl shadow-orange-500/30 flex items-center justify-center transition-all duration-300 hover:scale-110 ${
                    isOpen ? 'bg-slate-800 rotate-45' : 'bg-orange-500'
                }`}
            >
                {isOpen ? <X size={24} /> : <Plus size={24} />}
            </button>
        </div>
    );
}
