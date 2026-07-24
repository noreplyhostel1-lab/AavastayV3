import React from 'react';
import { motion } from 'framer-motion';
import { Building, Trash2, ImagePlus, Loader2, Save, PenTool, ShieldCheck, Lock, ExternalLink, Wand2 } from 'lucide-react';

export default function SignatureUploadCard({
    hostels,
    selectedSignatureHostel,
    setSelectedSignatureHostel,
    existingSignatureUrl,
    setIsDeleteSignatureModalOpen,
    isDeletingSignature,
    isSavingSignature,
    handleSignatureFileChange,
    signaturePreview,
    signatureUploadFile,
    handleSaveSignature
}) {
    return (
        <form onSubmit={handleSaveSignature} className="space-y-6">
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden"
            >
                <div className="p-4 sm:p-6 md:p-8">
                    {/* Section Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 mb-6 gap-2">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-[1000] shrink-0 border border-orange-200/60">
                                <PenTool size={20} />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-base sm:text-lg font-[1000] text-slate-900 tracking-tight">Digital Signature Upload Section</h3>
                                    <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-[1000] text-[10px] uppercase tracking-wider flex items-center gap-1 shadow-2xs">
                                        <Lock size={10} className="text-orange-400" /> Private Bucket
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">
                                    Upload official admin signature for digital rent contracts & verified receipts.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Background Removal Helper Banner */}
                    <div className="mb-8 bg-orange-50/50 border border-orange-200/60 rounded-xl sm:rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                        <div className="flex gap-3 items-start sm:items-center">
                            <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                                <Wand2 size={16} />
                            </div>
                            <div>
                                <h4 className="text-sm font-[1000] text-slate-900">Upload a Background-Removed Signature</h4>
                                <p className="text-xs text-slate-600 font-medium mt-0.5 leading-relaxed">
                                    For best results on digital contracts, please remove the white background from your signature image before uploading.
                                </p>
                            </div>
                        </div>
                        <a 
                            href="https://www.adobe.com/express/feature/image/remove-background" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-[1000] text-[11px] rounded-lg shadow-2xs transition-all w-full sm:w-auto justify-center"
                        >
                            <ExternalLink size={14} /> Remove Background Free
                        </a>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                        {/* Hostel Selector & Security Badges */}
                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                                    Select Hostel Property <span className="text-red-500">*</span>
                                </label>
                                <div className="relative group">
                                    <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                    <select
                                        value={selectedSignatureHostel}
                                        onChange={e => setSelectedSignatureHostel(e.target.value)}
                                        required
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-bold text-xs sm:text-sm focus:outline-none focus:border-orange-500 appearance-none transition-all cursor-pointer"
                                    >
                                        <option value="">Choose property to assign signature...</option>
                                        {hostels?.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            <p className="text-xs text-slate-500 leading-relaxed font-medium">
                                Uploaded digital signatures are stored inside a <strong>100% Private Bucket</strong> with strict RLS encryption. Only authorized property admins and assigned students can view the contract signature.
                            </p>

                            {/* Specs Banner */}
                            <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-xl sm:rounded-2xl space-y-2 text-xs text-slate-600">
                                <div className="flex items-center gap-2 font-[1000] text-slate-900 text-xs">
                                    <ShieldCheck size={16} className="text-orange-500" />
                                    <span>Signature Upload Rules & Constraints:</span>
                                </div>
                                <ul className="space-y-1 text-[11px] text-slate-500 font-semibold list-disc pl-5">
                                    <li><strong>Max File Size:</strong> 20 MB Maximum</li>
                                    <li><strong>Allowed Formats:</strong> Images ONLY (PNG, JPG, WEBP). Videos & PDFs strictly blocked.</li>
                                    <li><strong>Auto Format:</strong> Converted to high-res <strong>.webp</strong> format before storing.</li>
                                </ul>
                            </div>
                        </div>

                        {/* Signature Dropzone & Preview */}
                        <div className="space-y-4">
                            <div className="flex justify-between items-center px-1">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                                    Signature Preview & File Dropzone
                                </label>
                                {existingSignatureUrl && (
                                    <button
                                        type="button"
                                        onClick={() => setIsDeleteSignatureModalOpen(true)}
                                        disabled={isDeletingSignature || isSavingSignature}
                                        className="text-red-500 hover:text-red-600 font-bold hover:bg-red-50 px-3 py-1 rounded-lg transition-all disabled:opacity-50 flex items-center gap-1.5 text-xs border border-red-200/60 shadow-2xs cursor-pointer"
                                    >
                                        {isDeletingSignature ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                                        Remove Signature
                                    </button>
                                )}
                            </div>

                            <div className="relative border-2 border-dashed border-slate-300 rounded-2xl sm:rounded-3xl bg-slate-50/70 hover:bg-slate-100/80 transition-colors flex flex-col items-center justify-center h-48 sm:h-52 overflow-hidden group cursor-pointer">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleSignatureFileChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                />
                                {signaturePreview ? (
                                    <div className="absolute inset-0 bg-white flex flex-col items-center justify-center p-4">
                                        <img src={signaturePreview} alt="Digital Signature Preview" className="max-h-32 object-contain p-2" />
                                        <span className="mt-2 text-[10px] font-[1000] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                                            ✓ Auto-Converted to WebP & Verified
                                        </span>
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <p className="text-white font-bold text-xs bg-black/60 px-4 py-2 rounded-full">Click or Drag to Replace</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center p-6 text-center space-y-2.5">
                                        <div className="w-12 h-12 bg-white rounded-2xl shadow-2xs border border-slate-200 flex items-center justify-center text-slate-400 group-hover:text-orange-500 transition-colors group-hover:scale-105 duration-300">
                                            <ImagePlus size={22} />
                                        </div>
                                        <div>
                                            <p className="text-xs sm:text-sm font-bold text-slate-800">Upload Admin Digital Signature</p>
                                            <p className="text-[11px] text-slate-400 mt-0.5">Drag & drop PNG, JPG or WEBP (Max 20MB)</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Submit Action Button */}
                    <div className="flex justify-end pt-5 border-t border-slate-100 mt-6">
                        <button
                            type="submit"
                            disabled={isSavingSignature || !selectedSignatureHostel || !signatureUploadFile}
                            className="bg-orange-500 hover:bg-orange-600 text-white disabled:opacity-50 disabled:cursor-not-allowed px-7 py-3 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 cursor-pointer w-full sm:w-auto"
                        >
                            {isSavingSignature ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    Saving Signature...
                                </>
                            ) : (
                                <>
                                    <Save size={16} />
                                    Save Signature to Private Bucket
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </motion.div>
        </form>
    );
}
