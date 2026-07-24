import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Lock, QrCode as QrCodeIcon, Loader2 } from 'lucide-react';
import { supabase } from '../services/supabase';
import QRCode from 'qrcode';

export default function QrCheckinDisplay() {
    const [accessCode, setAccessCode] = useState('');
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [error, setError] = useState('');
    const [isAuthenticating, setIsAuthenticating] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(true);

    // Secure Session State
    const [config, setConfig] = useState(null);
    const [qrImageUrl, setQrImageUrl] = useState('');
    const [countdown, setCountdown] = useState(0);

    const intervalRef = useRef(null);
    const countdownRef = useRef(null);

    // Cryptographic HMAC-SHA256 Signer
    const generateSignature = async (payload, secretStr) => {
        const enc = new TextEncoder();
        const keyMaterial = await window.crypto.subtle.importKey(
            "raw",
            enc.encode(secretStr),
            { name: "HMAC", hash: "SHA-256" },
            false,
            ["sign"]
        );
        const signatureBuffer = await window.crypto.subtle.sign(
            "HMAC",
            keyMaterial,
            enc.encode(payload)
        );
        // Convert to hex
        const hashArray = Array.from(new Uint8Array(signatureBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    };

    const updateQrCode = async () => {
        if (!config) return;

        try {
            const currentEpoch = Math.floor(Date.now() / 1000);
            const payloadString = `${config.hostel_id}|${currentEpoch}`;
            const signature = await generateSignature(payloadString, config.hostel_secret);
            
            // Final secure string
            const securePayload = `${payloadString}|${signature}`;
            
            // Wrap in UPI format for the hardware displays if needed, or just plain text
            // The hardware uses: upi://pay?pa=aavastay@upi&tn={payload}
            const qrData = `upi://pay?pa=aavastay@upi&tn=${securePayload}`;
            
            const url = await QRCode.toDataURL(qrData, {
                width: 400,
                margin: 2,
                color: {
                    dark: '#0f172a', // slate-900
                    light: '#ffffff'
                }
            });
            
            setQrImageUrl(url);
            setCountdown(config.interval_seconds);
        } catch (err) {
            console.error("QR Generation Error:", err);
        }
    };

    const authenticateCode = async (codeToUse) => {
        setIsAuthenticating(true);
        setError('');

        const { data, error: rpcError } = await supabase.rpc('qr_display_auth', {
            p_access_code: codeToUse
        });

        setIsAuthenticating(false);

        if (rpcError || !data?.ok) {
            setError(rpcError?.message || data?.error || 'Invalid access code or code already used.');
            localStorage.removeItem('qr_session');
            return false;
        } else {
            // Success! Store the secure session in memory and localStorage
            const sessionData = {
                hostel_id: data.hostel_id,
                hostel_secret: data.hostel_secret,
                device_token: data.device_token,
                interval_seconds: data.interval_seconds
            };
            setConfig(sessionData);
            setIsUnlocked(true);
            localStorage.setItem('qr_session', JSON.stringify(sessionData));
            return true;
        }
    };

    // Auto-login on mount if session exists in localStorage
    useEffect(() => {
        const savedSessionStr = localStorage.getItem('qr_session');
        if (savedSessionStr) {
            try {
                const savedSession = JSON.parse(savedSessionStr);
                // Trust the local session to render immediately, ping will verify it
                setConfig(savedSession);
                setIsUnlocked(true);
            } catch (e) {
                localStorage.removeItem('qr_session');
            }
        }
        setIsInitialLoading(false);
    }, []);

    const handleUnlock = async (e) => {
        e.preventDefault();
        if (accessCode.length !== 8) {
            setError('Please enter a valid 8-character code.');
            return;
        }
        await authenticateCode(accessCode);
    };

    // Main Loop & Polling
    useEffect(() => {
        let pingInterval;

        if (isUnlocked && config) {
            // Generate immediately
            updateQrCode();

            // Set up main rotation interval
            intervalRef.current = setInterval(() => {
                updateQrCode();
            }, config.interval_seconds * 1000);

            // Set up visual countdown timer
            countdownRef.current = setInterval(() => {
                setCountdown(prev => (prev > 0 ? prev - 1 : 0));
            }, 1000);

            // Ping server every 5 seconds to check if still active
            pingInterval = setInterval(async () => {
                const { data, error } = await supabase.rpc('qr_display_ping', { 
                    p_device_token: String(config.device_token) 
                });
                if (error || !data?.ok || data.is_active === false) {
                    // System was terminated, code rotated, or device invalidated
                    setIsUnlocked(false);
                    setConfig(null);
                    setAccessCode('');
                    localStorage.removeItem('qr_session');
                    if (intervalRef.current) clearInterval(intervalRef.current);
                    if (countdownRef.current) clearInterval(countdownRef.current);
                    if (error) console.error("Ping error:", error);
                } else if (data.interval_seconds && data.interval_seconds !== config.interval_seconds) {
                    // Interval was updated
                    setConfig(prev => {
                        const newConf = { ...prev, interval_seconds: data.interval_seconds };
                        localStorage.setItem('qr_session', JSON.stringify(newConf));
                        return newConf;
                    });
                }
            }, 5000);

            return () => {
                if (intervalRef.current) clearInterval(intervalRef.current);
                if (countdownRef.current) clearInterval(countdownRef.current);
                if (pingInterval) clearInterval(pingInterval);
            };
        }
    }, [isUnlocked, config]);

    if (isUnlocked && config) {
        return (
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 select-none">
                <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-slate-900 border border-slate-800 p-8 md:p-12 rounded-3xl text-center max-w-lg w-full shadow-2xl relative overflow-hidden"
                >
                    {/* Progress Bar Background */}
                    <div className="absolute top-0 left-0 h-1 bg-slate-800 w-full">
                        <motion.div 
                            key={countdown}
                            initial={{ width: "100%" }}
                            animate={{ width: "0%" }}
                            transition={{ duration: config.interval_seconds, ease: "linear" }}
                            className="h-full bg-green-500"
                        />
                    </div>

                    <h1 className="text-3xl font-[1000] text-white tracking-tight mb-2">Scan to Check-In</h1>
                    <p className="text-slate-400 font-medium mb-8">
                        Point your Aavastay app scanner here.
                    </p>

                    <div className="bg-white p-4 rounded-2xl inline-block shadow-xl mb-8 relative">
                        {qrImageUrl ? (
                            <img src={qrImageUrl} alt="Dynamic Secure QR" className="w-64 h-64 object-contain rounded-xl" draggable="false" />
                        ) : (
                            <div className="w-64 h-64 flex items-center justify-center bg-slate-100 rounded-xl">
                                <Loader2 size={40} className="text-slate-400 animate-spin" />
                            </div>
                        )}
                        
                        {/* Overlay text for extra security deterrence */}
                        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] uppercase tracking-widest px-3 py-1 rounded-full border border-slate-700 whitespace-nowrap font-bold">
                            Valid for {countdown}s
                        </div>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                        <div className="text-left">
                            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-1">Status</p>
                            <p className="text-sm font-bold text-green-400 flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse"></span>
                                Live & Secure
                            </p>
                        </div>
                        <button 
                            onClick={() => {
                                setIsUnlocked(false);
                                setConfig(null);
                                setAccessCode('');
                                localStorage.removeItem('qr_session');
                            }}
                            className="text-xs font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-wider bg-slate-800 px-4 py-2 rounded-lg"
                        >
                            Lock Display
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    }

    if (isInitialLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 size={40} className="text-orange-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-slate-200 p-8 sm:p-10 rounded-[32px] shadow-sm max-w-md w-full"
            >
                <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <Lock size={32} />
                </div>
                
                <h1 className="text-2xl font-bold text-slate-900 text-center mb-2">Restricted Display</h1>
                <p className="text-slate-500 text-center text-sm mb-8 font-medium">
                    This is a secure QR Check-In screen. Please enter the 8-character access code generated by the administrator to unlock it.
                </p>

                <form onSubmit={handleUnlock} className="space-y-6">
                    <div>
                        <input
                            type="text"
                            maxLength={8}
                            value={accessCode}
                            onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                            placeholder="ENTER 8-DIGIT CODE"
                            disabled={isAuthenticating}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 text-center text-2xl font-mono font-bold text-slate-900 uppercase tracking-[0.3em] focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all placeholder:text-slate-300 placeholder:tracking-normal placeholder:text-lg disabled:opacity-50"
                        />
                        {error && (
                            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 text-sm font-bold text-center mt-3">
                                {error}
                            </motion.p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isAuthenticating}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-2xl transition-colors flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                    >
                        {isAuthenticating ? <Loader2 size={20} className="animate-spin" /> : <ShieldCheck size={20} />}
                        {isAuthenticating ? 'Authenticating...' : 'Unlock Display'}
                    </button>
                </form>
            </motion.div>
        </div>
    );
}
