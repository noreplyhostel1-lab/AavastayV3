import React from 'react';
import { motion } from 'framer-motion';
import { Building, Trash2, ImagePlus, Loader2, Save } from 'lucide-react';

export default function BrandingSettingsCard({
    hostels,
    selectedHostel,
    setSelectedHostel,
    existingLogoUrl,
    setIsDeleteModalOpen,
    isDeleting,
    isSaving,
    handleImageChange,
    previewImage,
    uploadFile,
    handleSaveLogo
}) {
    return (
        <form onSubmit={handleSaveLogo} className="space-y-6">
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden"
            >
                <div className="p-6 md:p-8">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-100 pb-2 mb-6">Branding & Logo Settings</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Select Hostel to brand <span className="text-red-500">*</span></label>
                                <div className="relative group">
                                    <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                    <select
                                        value={selectedHostel}
                                        onChange={e => setSelectedHostel(e.target.value)}
                                        required
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 appearance-none transition-all"
                                    >
                                        <option value="">Choose a hostel...</option>
                                        {hostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                                    </select>
                                </div>
                            </div>
                            <p className="text-sm text-slate-500 leading-relaxed">
                                Select a specific hostel from your workspace to assign a custom logo.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div className="flex justify-between items-end px-1">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Logo Management</label>
                                {existingLogoUrl && (
                                    <button
                                        type="button"
                                        onClick={() => setIsDeleteModalOpen(true)}
                                        disabled={isDeleting || isSaving}
                                        className="text-red-500 hover:text-red-600 font-bold hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all disabled:opacity-50 flex items-center gap-1.5 text-xs border border-transparent hover:border-red-100 shadow-sm"
                                    >
                                        {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                        Remove Logo
                                    </button>
                                )}
                            </div>

                            <div className="relative border-2 border-dashed border-slate-300 rounded-3xl bg-slate-50 hover:bg-slate-100 transition-colors flex flex-col items-center justify-center h-48 overflow-hidden group cursor-pointer">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                />
                                {previewImage ? (
                                    <div className="absolute inset-0 bg-white">
                                        <img src={previewImage} alt="Logo Preview" className="w-full h-full object-contain p-4" />
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <p className="text-white font-bold text-sm bg-black/50 px-4 py-2 rounded-full">Click to Change</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center p-6 text-center space-y-3">
                                        <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center text-slate-400 group-hover:text-orange-500 transition-colors group-hover:scale-110 duration-300">
                                            <ImagePlus size={24} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-700">Drag & drop or browse</p>
                                            <p className="text-xs text-slate-500 mt-1">Supports PNG, JPG (Max 2MB)</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>

            <div className="flex justify-end pt-4 border-t border-slate-100 mt-6">
                <button
                    type="submit"
                    disabled={isSaving || !selectedHostel || !uploadFile}
                    className="bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed group px-8 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-slate-900/20 w-full sm:w-auto"
                >
                    {isSaving ? (
                        <>
                            <Loader2 size={18} className="animate-spin" />
                            Publishing...
                        </>
                    ) : (
                        <>
                            <Save size={18} className="group-hover:-translate-y-0.5 transition-transform" />
                            Update Branding
                        </>
                    )}
                </button>
            </div>
        </form>
    );
}
