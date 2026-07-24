import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RefreshCcw, Check, FileSignature } from 'lucide-react';
import SignatureCanvas from 'react-signature-canvas';

export default function ESignModal({ isOpen, onClose, onSave, isSaving }) {
    const sigCanvas = useRef(null);
    const wrapperRef = useRef(null);
    const [isSigned, setIsSigned] = useState(false);

    // Fix for canvas drawing alignment issue (especially on mobile & scaled displays)
    useEffect(() => {
        if (isOpen && sigCanvas.current && wrapperRef.current) {
            const resizeCanvas = () => {
                const canvas = sigCanvas.current.getCanvas();
                const wrapper = wrapperRef.current;
                
                // Get the exact dimensions of the wrapper
                const { width, height } = wrapper.getBoundingClientRect();
                
                // Adjust for high DPI displays
                const ratio = Math.max(window.devicePixelRatio || 1, 1);
                
                canvas.width = width * ratio;
                canvas.height = height * ratio;
                canvas.style.width = width + 'px';
                canvas.style.height = height + 'px';
                
                canvas.getContext("2d").scale(ratio, ratio);
                sigCanvas.current.clear(); // Clear to prevent glitchy strokes after resize
                setIsSigned(false);
            };

            // Small delay to allow framer-motion animation to finish rendering DOM dimensions
            const timeout = setTimeout(resizeCanvas, 300);
            
            // Also handle window resize
            window.addEventListener('resize', resizeCanvas);
            
            return () => {
                clearTimeout(timeout);
                window.removeEventListener('resize', resizeCanvas);
            };
        }
    }, [isOpen]);

    const handleClear = () => {
        sigCanvas.current.clear();
        setIsSigned(false);
    };

    const handleSave = () => {
        if (sigCanvas.current.isEmpty() || isSaving) {
            return;
        }
        // Save the signature as a base64 string
        // Note: Using getCanvas() instead of getTrimmedCanvas() to avoid trim-canvas module error
        const dataURL = sigCanvas.current.getCanvas().toDataURL('image/png');
        onSave(dataURL);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center sm:p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, y: "100%" }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[90vh]"
                    >
                        {/* Header */}
                        <div className="p-6 pt-6 sm:pt-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                                    <FileSignature size={20} />
                                </div>
                                <div>
                                    <h3 className="font-[1000] text-lg">Sign Document</h3>
                                    <p className="text-xs text-slate-400 font-medium">Please draw your signature below</p>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                disabled={isSaving}
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Canvas Area */}
                        <div className="p-6 bg-slate-50 relative flex-grow flex flex-col min-h-0">
                            {isSaving && (
                                <div className="absolute inset-0 z-50 bg-white/50 backdrop-blur-[2px] flex flex-col items-center justify-center rounded-xl">
                                    <div className="w-10 h-10 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin mb-3"></div>
                                    <span className="font-[1000] text-slate-700 text-sm">Saving Signature...</span>
                                </div>
                            )}
                            <div 
                                ref={wrapperRef}
                                className="bg-white rounded-2xl border-2 border-dashed border-slate-300 shadow-inner relative flex-grow w-full h-[45vh] sm:h-56 touch-none"
                            >
                                {!isSigned && (
                                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-40 select-none">
                                        <span className="text-slate-400 font-[1000] text-2xl rotate-[-10deg]">Sign Here</span>
                                    </div>
                                )}
                                <SignatureCanvas
                                    ref={sigCanvas}
                                    canvasProps={{
                                        style: { position: 'absolute', top: 0, left: 0, zIndex: 10, touchAction: 'none' }
                                    }}
                                    onEnd={() => setIsSigned(true)}
                                />
                            </div>
                            <div className="mt-4 flex items-center justify-between shrink-0">
                                <button
                                    onClick={handleClear}
                                    disabled={isSaving}
                                    className="px-5 py-3.5 rounded-2xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <RefreshCcw size={14} /> Clear Signature
                                </button>
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                                    Digital E-Sign
                                </span>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-5 bg-white border-t border-slate-200/80 flex items-center gap-3 shrink-0">
                            <button
                                onClick={onClose}
                                disabled={isSaving}
                                className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={!isSigned || isSaving}
                                className="px-6 py-3.5 rounded-2xl bg-slate-900 text-white font-bold text-sm shadow-md transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {isSaving ? 'Saving...' : 'Apply Signature'}
                                {!isSaving && <Check size={18} />}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
