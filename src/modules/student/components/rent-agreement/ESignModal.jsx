import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RefreshCcw, Check, FileSignature, Upload, ShieldCheck, Sparkles, AlertCircle, Eye, ArrowLeft, RotateCcw } from 'lucide-react';
import SignatureCanvas from 'react-signature-canvas';
import { supabase } from '@/services/supabase';

export default function ESignModal({ isOpen, onClose, onSave, isSaving, agreementId }) {
    const sigCanvas = useRef(null);
    const wrapperRef = useRef(null);
    
    // Step Control: 1 = ID Proof Upload, 2 = Draw Signature
    const [step, setStep] = useState(1);
    const [isSigned, setIsSigned] = useState(false);
    
    // ID Proof State
    const [idProofFile, setIdProofFile] = useState(null);
    const [idProofPreview, setIdProofPreview] = useState('');
    const [isScanningAi, setIsScanningAi] = useState(false);
    const [aiScanResult, setAiScanResult] = useState(null);
    const [idError, setIdError] = useState('');

    // Shuffling status text effect while saving
    const [savingStatusIndex, setSavingStatusIndex] = useState(0);
    const savingStatuses = ['Uploading...', 'Saving...', 'Checking...', 'Verifying...', 'Almost there...'];

    useEffect(() => {
        let interval;
        if (isSaving) {
            interval = setInterval(() => {
                setSavingStatusIndex((prev) => (prev + 1) % savingStatuses.length);
            }, 750);
        } else {
            setSavingStatusIndex(0);
        }
        return () => clearInterval(interval);
    }, [isSaving]);

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setIsSigned(false);
            setIdProofFile(null);
            setIdProofPreview('');
            setAiScanResult(null);
            setIdError('');
        }
    }, [isOpen]);

    // Canvas resizing
    useEffect(() => {
        if (isOpen && step === 2 && sigCanvas.current && wrapperRef.current) {
            const resizeCanvas = () => {
                const canvas = sigCanvas.current.getCanvas();
                const wrapper = wrapperRef.current;
                if (!wrapper) return;
                
                const { width, height } = wrapper.getBoundingClientRect();
                const ratio = Math.max(window.devicePixelRatio || 1, 1);
                
                canvas.width = width * ratio;
                canvas.height = height * ratio;
                canvas.style.width = width + 'px';
                canvas.style.height = height + 'px';
                
                canvas.getContext("2d").scale(ratio, ratio);
                sigCanvas.current.clear();
                setIsSigned(false);
            };

            const timeout = setTimeout(resizeCanvas, 300);
            window.addEventListener('resize', resizeCanvas);
            
            return () => {
                clearTimeout(timeout);
                window.removeEventListener('resize', resizeCanvas);
            };
        }
    }, [isOpen, step]);

    // Helper: Convert Any Uploaded Image File to Optimized WebP Format (Shrinks Storage Size by 80%)
    const convertImageToWebP = (file, maxDimension = 1920, quality = 0.82) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    if (width > maxDimension || height > maxDimension) {
                        if (width > height) {
                            height = Math.round((height * maxDimension) / width);
                            width = maxDimension;
                        } else {
                            width = Math.round((width * maxDimension) / height);
                            height = maxDimension;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    const webpBase64 = canvas.toDataURL('image/webp', quality);
                    resolve(webpBase64);
                };
                img.onerror = (err) => reject(err);
            };
            reader.onerror = (err) => reject(err);
        });
    };

    // Handle File Pick & Conversion
    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setIdError('Please upload a valid image file (JPG, PNG, WEBP, HEIC). Non-image files are not allowed.');
            return;
        }

        if (file.size > 30 * 1024 * 1024) {
            setIdError('File size exceeds the 30MB limit.');
            return;
        }

        setIdError('');
        setIsScanningAi(true);

        try {
            const webpBase64 = await convertImageToWebP(file);
            setIdProofPreview(webpBase64);
            setIdProofFile(file);
            setAiScanResult({ status: 'READY', confidence_score: null, notes: ['Document ready for verification upon submission.'] });
        } catch (err) {
            console.error('Image Conversion Error:', err);
            setIdError('Failed to process image. Please try another image.');
        } finally {
            setIsScanningAi(false);
        }
    };

    const handleClear = () => {
        if (sigCanvas.current) {
            sigCanvas.current.clear();
            setIsSigned(false);
        }
    };

    const handleFinalSubmit = () => {
        if (!sigCanvas.current || sigCanvas.current.isEmpty() || isSaving) {
            return;
        }
        const signatureDataURL = sigCanvas.current.getCanvas().toDataURL('image/png');
        onSave(signatureDataURL, idProofPreview, aiScanResult);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center sm:p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => !isSaving && onClose()}
                        className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, y: "100%" }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className={`relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[92vh] ${isSaving ? 'pointer-events-none select-none' : ''}`}
                    >
                        {/* Header */}
                        <div className="p-4 sm:p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-2.5 sm:gap-3">
                                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
                                    <FileSignature className="w-4 h-4 sm:w-5 sm:h-5" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-1.5 sm:gap-2">
                                        <h3 className="font-[1000] text-sm sm:text-lg">Sign Rent Agreement</h3>
                                        <span className="text-[9px] sm:text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30">
                                            Step {step} of 2
                                        </span>
                                    </div>
                                    <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
                                        {step === 1 ? 'Upload ID Proof (Aadhaar / Passport)' : 'Draw your digital signature'}
                                    </p>
                                </div>
                            </div>
                            {!isSaving && (
                                <button
                                    onClick={onClose}
                                    className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                                >
                                    <X className="w-4 h-4 sm:w-5 sm:h-5" />
                                </button>
                            )}
                        </div>

                        {/* Content Area */}
                        <div className="p-4 sm:p-6 bg-slate-50 flex-grow flex flex-col min-h-0 overflow-y-auto space-y-3 sm:space-y-4">
                            
                            {/* STEP 1: ID PROOF UPLOAD */}
                            {step === 1 && (
                                <div className="space-y-3 sm:space-y-4">
                                    <div className="p-3 sm:p-4 bg-orange-50 border border-orange-200 rounded-xl sm:rounded-2xl flex items-center gap-2.5 text-orange-900">
                                        <Sparkles className="text-orange-600 shrink-0 w-4 h-4 sm:w-5 sm:h-5" />
                                        <p className="text-[11px] sm:text-xs font-semibold leading-snug">
                                            Please upload a clear photo of your Aadhaar Card / ID Proof to proceed with your digital stay agreement.
                                        </p>
                                    </div>

                                    {/* Upload Area */}
                                    <div className="relative border-2 border-dashed border-slate-300 hover:border-orange-500 rounded-xl sm:rounded-2xl bg-white p-4 sm:p-5 text-center transition-all">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleFileChange}
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                        />

                                        {idProofPreview ? (
                                            <div className="space-y-2 sm:space-y-3">
                                                <img 
                                                    src={idProofPreview} 
                                                    alt="ID Proof" 
                                                    className="max-h-36 sm:max-h-40 mx-auto rounded-lg sm:rounded-xl border border-slate-200 object-cover shadow-xs" 
                                                />
                                                <p className="text-[11px] sm:text-xs font-bold text-slate-600">Click to change uploaded image</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-1.5 py-3 sm:py-4">
                                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                                                    <Upload className="w-5 h-5 sm:w-6 sm:h-6" />
                                                </div>
                                                <h4 className="font-extrabold text-xs sm:text-sm text-slate-900">Upload Aadhaar Card / ID Proof</h4>
                                                <p className="text-[10px] sm:text-xs text-slate-400 font-medium">PNG, JPG up to 5MB</p>
                                            </div>
                                        )}
                                    </div>

                                    {idError && (
                                        <p className="text-[11px] sm:text-xs font-bold text-rose-600 flex items-center gap-1">
                                            <AlertCircle size={14} /> {idError}
                                        </p>
                                    )}

                                    {/* Scanning Feedback */}
                                    {isScanningAi && (
                                        <div className="p-3 sm:p-4 bg-white border border-slate-200 rounded-xl sm:rounded-2xl flex items-center gap-3 animate-pulse">
                                            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center animate-spin">
                                                <Sparkles size={16} />
                                            </div>
                                            <div>
                                                <h5 className="text-[11px] sm:text-xs font-extrabold text-slate-900">Processing Document...</h5>
                                                <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">Preparing file for verification</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Document Ready Banner (No AI text, Fully Responsive) */}
                                    {aiScanResult && !isScanningAi && (
                                        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl border flex items-center justify-between gap-2.5 bg-blue-50 border-blue-200 text-blue-900">
                                            <div className="flex items-center gap-2.5 sm:gap-3">
                                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 bg-blue-100 text-blue-700">
                                                    <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-1.5 sm:gap-2">
                                                        <h5 className="text-[11px] sm:text-xs font-extrabold">
                                                            ID Document Ready
                                                        </h5>
                                                        <span className="text-[9px] sm:text-[10px] font-black px-1.5 py-0.5 rounded-md bg-white border border-blue-300">
                                                            Ready
                                                        </span>
                                                    </div>
                                                    <p className="text-[10px] sm:text-[11px] font-medium opacity-90 mt-0.5 leading-snug">
                                                        Your ID document has been attached and is ready for submission.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* STEP 2: CANVAS SIGNATURE */}
                            {step === 2 && (
                                <div className="space-y-3 sm:space-y-4">
                                    <div 
                                        ref={wrapperRef}
                                        className={`bg-white rounded-xl sm:rounded-2xl border-2 border-dashed border-slate-300 shadow-inner relative flex-grow w-full h-[38vh] sm:h-52 touch-none ${isSaving ? 'pointer-events-none opacity-60' : ''}`}
                                    >
                                        {!isSigned && (
                                            <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-30 select-none">
                                                <span className="text-slate-400 font-[1000] text-xl sm:text-2xl rotate-[-10deg]">Sign Here</span>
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
                                    <div className="flex items-center justify-between shrink-0">
                                        <button
                                            type="button"
                                            onClick={handleClear}
                                            disabled={isSaving}
                                            className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-all flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Clear Signature
                                        </button>
                                        <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                                            Digital Signature
                                        </span>
                                    </div>
                                </div>
                            )}

                        </div>

                        {/* Footer Controls */}
                        <div className="p-3.5 sm:p-5 bg-white border-t border-slate-200/80 flex items-center gap-2.5 sm:gap-3 shrink-0">
                            {step === 1 ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        disabled={isSaving}
                                        className="flex-1 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setStep(2)}
                                        disabled={!idProofPreview || isScanningAi}
                                        className="flex-1 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                                    >
                                        <span>Proceed to Sign</span>
                                    </button>
                                </>
                            ) : (
                                <>
                                    {!isSaving && (
                                        <button
                                            type="button"
                                            onClick={() => setStep(1)}
                                            className="py-2.5 px-3.5 sm:py-3 sm:px-4 rounded-xl sm:rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Back
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleFinalSubmit}
                                        disabled={!isSigned || isSaving}
                                        className={`${isSaving ? 'w-full' : 'flex-1'} py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-md transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer ${isSaving ? 'pointer-events-none' : ''}`}
                                    >
                                        {isSaving ? (
                                            <span className="flex items-center gap-2 animate-pulse">
                                                <RefreshCcw className="w-4 h-4 animate-spin" />
                                                {savingStatuses[savingStatusIndex]}
                                            </span>
                                        ) : (
                                            <>
                                                <span>Submit</span>
                                                <Check className="w-4 h-4 sm:w-5 sm:h-5" />
                                            </>
                                        )}
                                    </button>
                                </>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
