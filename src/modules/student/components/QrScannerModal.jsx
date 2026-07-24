import React, { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, X, AlertTriangle } from 'lucide-react';
import jsQR from 'jsqr';

export default function QrScannerModal({ isOpen, onClose, onScan }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [error, setError] = useState('');
    const [scanning, setScanning] = useState(true);

    useEffect(() => {
        let stream = null;
        let animationFrame = null;
        let isActive = true;

        const startCamera = async () => {
            if (!isOpen) return;
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                if (videoRef.current && isActive) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.setAttribute('playsinline', true);
                    
                    // We catch the AbortError just in case it is interrupted by unmount
                    videoRef.current.play().catch(e => {
                        if (e.name !== 'AbortError') console.error("Play error:", e);
                    });
                    
                    requestAnimationFrame(tick);
                }
            } catch (err) {
                if (isActive) setError('Failed to access camera. Please allow camera permissions.');
            }
        };

        const tick = () => {
            if (!isActive) return;
            if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
                const video = videoRef.current;
                const canvas = canvasRef.current;
                if (!canvas) return;

                const context = canvas.getContext('2d', { willReadFrequently: true });

                canvas.height = video.videoHeight;
                canvas.width = video.videoWidth;
                context.drawImage(video, 0, 0, canvas.width, canvas.height);

                const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
                const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "dontInvert" });

                if (code && code.data && isActive) {
                    setScanning(false);
                    isActive = false;
                    if (stream) {
                        stream.getTracks().forEach(track => track.stop());
                    }
                    onScan(code.data);
                    return; // Stop animation loop
                }
            }
            if (scanning && isOpen && isActive) {
                animationFrame = requestAnimationFrame(tick);
            }
        };

        if (isOpen) {
            setScanning(true);
            setError('');
            startCamera();
        }

        return () => {
            isActive = false;
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
            if (animationFrame) {
                cancelAnimationFrame(animationFrame);
            }
        };
    }, [isOpen, onScan, scanning]);

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
            <style>{`
                @keyframes scanline {
                    0% { top: 0%; transform: translateY(0); }
                    50% { top: 100%; transform: translateY(-100%); }
                    100% { top: 0%; transform: translateY(0); }
                }
                .animate-scanline { animation: scanline 2.5s ease-in-out infinite; }
            `}</style>

            <div className="bg-white max-w-md w-full rounded-2xl shadow-xl overflow-hidden relative">
                <div className="flex justify-between items-center p-4 border-b border-slate-100">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2"><Camera size={18} className="text-orange-600" /> Scan QR Code</h3>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-700 font-bold rounded-lg transition-colors"><X size={18} /></button>
                </div>

                <div className="p-6 flex flex-col items-center bg-slate-50">
                    {error ? (
                        <div className="p-4 bg-rose-50 text-rose-700 rounded-xl flex items-center gap-3 w-full border border-rose-100">
                            <AlertTriangle size={20} className="shrink-0" />
                            <p className="text-sm font-semibold">{error}</p>
                        </div>
                    ) : (
                        <div className="relative w-full aspect-square bg-black rounded-3xl overflow-hidden ring-4 ring-white shadow-lg pointer-events-none">
                            <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" />
                            <canvas ref={canvasRef} className="hidden" />

                            {/* Scanning Guide UI */}
                            <div className="absolute inset-0 border-[40px] border-black/40 z-10" />
                            <div className="absolute inset-10 border-2 border-orange-500/80 z-20 rounded-2xl shadow-[0_0_0_999px_rgba(0,0,0,0.4)]" />

                            {scanning && (
                                <div className="absolute w-full h-0.5 bg-orange-500 shadow-[0_0_15px_3px_rgba(234,88,12,0.8)] z-30 animate-scanline mix-blend-screen" />
                            )}
                        </div>
                    )}

                    <div className="mt-8 text-center space-y-1">
                        <h4 className="text-sm font-extrabold text-slate-800">Align QR Code</h4>
                        <p className="text-xs font-semibold text-slate-500 max-w-[250px]">
                            Point your camera at the screen to scan the QR code and check-in.
                        </p>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
