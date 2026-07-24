import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Loader2, CheckCircle2, Info } from 'lucide-react';
import { supabase } from '@/services/supabase';

export default function AavaIdCheckInModal({ isOpen, onSuccess, onSkip, isOnboardingMode }) {
    const [searchAavaId, setSearchAavaId] = useState('');
    const [isSearchingAava, setIsSearchingAava] = useState(false);
    const [aavaError, setAavaError] = useState('');

    const handleSearchAava = async (e) => {
        if (e) e.preventDefault();
        if (!searchAavaId.trim() || searchAavaId.length !== 6) {
            setAavaError("Please enter a valid 6-character AAVA ID");
            return;
        }

        setIsSearchingAava(true);
        setAavaError('');
        try {
            const { data, error } = await supabase.rpc('rpc_get_tenant_for_registration', { p_aava_id: searchAavaId.trim() });
            if (error) throw error;

            let hydratedData = { ...data };

            // Securely generate signed URLs for KYC documents if they exist
            const fetchSignedUrl = async (bucket, path) => {
                if (!path) return null;
                const { data: signedData, error: signedError } = await supabase.storage
                    .from(bucket)
                    .createSignedUrl(path, 60 * 60); // 1 hour validity
                return signedError ? null : signedData.signedUrl;
            };

            hydratedData.preview_profile_photo = await fetchSignedUrl('tenant_public', data.profile_photo_url);
            hydratedData.preview_aadhaar_front = await fetchSignedUrl('tenant_kyc', data.aadhaar_front_url);
            hydratedData.preview_aadhaar_back = await fetchSignedUrl('tenant_kyc', data.aadhaar_back_url);

            // Normalize Sandbox KYC gender ('M'/'F') safely to match Select component values
            let safeGender = hydratedData.gender ? hydratedData.gender.toString().trim().toUpperCase() : '';
            if (safeGender === 'M' || safeGender === 'MALE') hydratedData.gender = 'Male';
            else if (safeGender === 'F' || safeGender === 'FEMALE') hydratedData.gender = 'Female';
            else hydratedData.gender = ''; // Clear out garbage strings so the dropdown defaults cleanly

            // Successfully fetched data with embedded previews
            if (onSuccess) onSuccess(hydratedData);
        } catch (err) {
            setAavaError(err.message || "Failed to fetch student data");
        } finally {
            setIsSearchingAava(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    // Restores visibility to Navbar/Sidebar while fixing the mobile layout bug by adding left-0 explicitly!
                    className="fixed top-16 left-0 lg:left-[211px] right-0 bottom-0 z-40 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-hidden"
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        className="bg-white rounded-[2rem] p-8 max-w-md w-full shadow-2xl relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-bl-[100px] pointer-events-none" />

                        {isOnboardingMode && (
                            <div className="mb-6 -mt-2 p-4 bg-slate-900 rounded-xl flex items-start gap-4 shadow-sm border border-slate-800">
                                <div className="p-2 rounded-full bg-slate-800 flex items-center justify-center flex-shrink-0">
                                    <Info size={16} className="text-orange-500" />
                                </div>
                                <div className="flex-1 mt-0.5">
                                    <p className="text-white font-bold text-sm tracking-wide">LEGACY ONBOARDING MODE</p>
                                    <p className="text-slate-400 text-xs mt-1 font-medium leading-tight">
                                        You are registering an existing student. No deposit / prorated rent will be charged.
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center mb-6">
                            <User size={32} />
                        </div>

                        <h2 className="text-2xl font-black text-slate-900 mb-2">Student Check-In</h2>
                        <p className="text-sm text-slate-500 mb-6 font-medium leading-relaxed">
                            Enter the student's unique AAVA ID to instantly fetch their pre-registered profile and verify their active stays before allocating a property.
                        </p>

                        <form onSubmit={handleSearchAava} className="space-y-4 relative z-10 w-full">
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">AAVA ID Validator</label>
                                <input
                                    type="text"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 outline-none focus:border-orange-500 focus:bg-white transition-all font-bold text-slate-700 placeholder-slate-400 uppercase"
                                    placeholder="E.g. XA8K9M"
                                    value={searchAavaId}
                                    onChange={(e) => setSearchAavaId(e.target.value.toUpperCase())}
                                    disabled={isSearchingAava}
                                    maxLength={6}
                                />
                                {aavaError && (
                                    <div className={`mt-3 p-3 rounded-xl border flex flex-col gap-1 ${aavaError.includes('AADHAAR NOT VERIFIED') ? 'bg-red-50 border-red-200 text-red-700' : 'bg-orange-50 border-orange-200 text-orange-700'}`}>
                                        <p className="text-xs font-bold flex items-center gap-1.5 uppercase tracking-wide">
                                            <span className={`w-1.5 h-1.5 rounded-full ${aavaError.includes('AADHAAR NOT VERIFIED') ? 'bg-red-500 animate-pulse' : 'bg-orange-500'}`} />
                                            {aavaError.includes('AADHAAR NOT VERIFIED') ? 'Verification Block' : 'Error'}
                                        </p>
                                        <p className="text-sm font-medium leading-tight">
                                            {aavaError}
                                        </p>
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={isSearchingAava}
                                className="w-full bg-slate-900 text-white font-bold py-3.5 rounded-xl hover:bg-orange-600 transition-colors shadow-md flex items-center justify-center gap-2"
                            >
                                {isSearchingAava ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle2 size={20} />}
                                Fetch Pre-Filled Status
                            </button>

                        </form>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}