import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '@/services/supabase';
import '../styles/ContactPage.css';
import Seo from '../seo/Seo';

// Custom SVGs - Claymorphism aesthetic (Softer, rounded strokes)
const CustomMailIcon = () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="16" rx="4" />
        <path d="M2 8l10 6 10-6" />
    </svg>
);

const CustomPhoneIcon = () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
    </svg>
);

const CustomMapIcon = () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
    </svg>
);

const CustomSendIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="22" y1="2" x2="11" y2="13"></line>
        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
    </svg>
);

const Contact = () => {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: ''
    });

    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess(false);

        try {
            if (!formData.name || !formData.email || !formData.subject || !formData.message) {
                setError('Please fill in all required fields');
                setLoading(false);
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(formData.email)) {
                setError('Please enter a valid email address');
                setLoading(false);
                return;
            }

            const { data, error: insertError } = await supabase
                .from('contact_messages')
                .insert([
                    {
                        name: formData.name.trim(),
                        email: formData.email.trim().toLowerCase(),
                        phone: formData.phone.trim() || null,
                        subject: formData.subject.trim(),
                        message: formData.message.trim(),
                        status: 'unread'
                    }
                ]);

            if (insertError) {
                console.error('Supabase error:', insertError);
                setError('Failed to send message. Please try again or contact us directly.');
                setLoading(false);
                return;
            }

            setSuccess(true);
            setFormData({
                name: '',
                email: '',
                phone: '',
                subject: '',
                message: ''
            });

            setTimeout(() => {
                setSuccess(false);
            }, 5000);

        } catch (err) {
            console.error('Error submitting form:', err);
            setError('An unexpected error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Seo
                title="Contact AavaStay | Say Hello to the Future of Housing"
                description="Drop us a line. AavaStay is transforming student housing into a smart, digital ecosystem. Reach out for partnerships, support, or inquiries."
                keywords="contact AavaStay, student housing tech, smart hostel software"
                canonicalPath="/contact"
            />
            {/* Soft background for claymorphism to pop */}
            <div className="min-h-screen bg-slate-100 font-sans text-slate-700">
                <Navbar />

                <div className="pt-24 lg:pt-32 pb-12 lg:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    
                    {/* Main Container - Clay Card Layout */}
                    <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-center">
                        
                        {/* Left Side: Soft Typography & Contact Info */}
                        <div className="w-full lg:w-5/12 flex flex-col relative">
                            
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5 }}
                            >
                                <h1 className="text-5xl sm:text-6xl font-black text-slate-800 tracking-tight leading-[1.1] mb-6">
                                    Let's Build<br/>
                                    <span className="text-orange-500">The Future.</span>
                                </h1>
                                <p className="text-lg sm:text-xl text-slate-500 font-medium mb-12 max-w-sm">
                                    Got a wild idea? A property to transform? Or just want to say hi? Drop a message. We're always online.
                                </p>
                            </motion.div>

                            <div className="space-y-6">
                                <motion.div 
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.5, delay: 0.2 }}
                                    className="flex items-center gap-6 group cursor-pointer"
                                >
                                    {/* Clay Icon Box */}
                                    <div className="w-16 h-16 bg-slate-100 text-orange-500 flex items-center justify-center rounded-[1.5rem] shadow-[8px_8px_16px_#cbd5e1,-8px_-8px_16px_#ffffff,inset_2px_2px_4px_#ffffff,inset_-2px_-2px_4px_rgba(0,0,0,0.05)] transition-all group-hover:shadow-[inset_4px_4px_8px_#cbd5e1,inset_-4px_-4px_8px_#ffffff]">
                                        <CustomMailIcon />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-400 font-bold uppercase tracking-wider mb-1">Email Us</p>
                                        <a href="mailto:hello@aavastay.com" className="text-lg font-bold text-slate-700 hover:text-orange-500 transition-colors">hello@aavastay.com</a>
                                    </div>
                                </motion.div>

                                <motion.div 
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.5, delay: 0.3 }}
                                    className="flex items-center gap-6 group cursor-pointer"
                                >
                                    <div className="w-16 h-16 bg-slate-100 text-orange-500 flex items-center justify-center rounded-[1.5rem] shadow-[8px_8px_16px_#cbd5e1,-8px_-8px_16px_#ffffff,inset_2px_2px_4px_#ffffff,inset_-2px_-2px_4px_rgba(0,0,0,0.05)] transition-all group-hover:shadow-[inset_4px_4px_8px_#cbd5e1,inset_-4px_-4px_8px_#ffffff]">
                                        <CustomPhoneIcon />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-400 font-bold uppercase tracking-wider mb-1">Call Us</p>
                                        <a href="tel:+919407175982" className="text-lg font-bold text-slate-700 hover:text-orange-500 transition-colors">+91 9407175982</a>
                                    </div>
                                </motion.div>

                                <motion.div 
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.5, delay: 0.4 }}
                                    className="flex items-center gap-6 group cursor-pointer"
                                >
                                    <div className="w-16 h-16 bg-slate-100 text-orange-500 flex items-center justify-center rounded-[1.5rem] shadow-[8px_8px_16px_#cbd5e1,-8px_-8px_16px_#ffffff,inset_2px_2px_4px_#ffffff,inset_-2px_-2px_4px_rgba(0,0,0,0.05)] transition-all group-hover:shadow-[inset_4px_4px_8px_#cbd5e1,inset_-4px_-4px_8px_#ffffff]">
                                        <CustomMapIcon />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-400 font-bold uppercase tracking-wider mb-1">Visit Us</p>
                                        <p className="text-lg font-bold text-slate-700">Bhopal, Madhya Pradesh</p>
                                    </div>
                                </motion.div>
                            </div>
                        </div>

                        {/* Right Side: Contact Form (Big Clay Card) */}
                        <div className="w-full lg:w-7/12 p-8 sm:p-12 bg-slate-100 rounded-[2.5rem] shadow-[12px_12px_24px_#cbd5e1,-12px_-12px_24px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(0,0,0,0.02)] relative">
                            
                            {/* Lightweight Lottie Animation */}
                            <div className="hidden sm:block absolute -top-12 -right-6 w-32 h-32 opacity-90 pointer-events-none drop-shadow-xl">
                                <DotLottieReact
                                    src="https://lottie.host/807b53a7-fb12-4f36-b52e-fb6a18d17208/eX2dKxG4bI.lottie"
                                    loop
                                    autoplay
                                />
                            </div>

                            <div className="mb-10 relative z-10">
                                <h2 className="text-3xl sm:text-4xl font-black text-slate-800 mb-2">Send a Message</h2>
                                <p className="text-slate-500 font-medium">We usually reply within a few hours.</p>
                            </div>

                            {success && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="mb-8 p-5 bg-green-50 rounded-2xl shadow-[inset_4px_4px_8px_#bbf7d0,inset_-4px_-4px_8px_#ffffff] text-green-800"
                                >
                                    <p className="font-black text-lg">Boom! Message Sent. 🚀</p>
                                    <p className="font-bold text-sm mt-1">We'll get back to you faster than you expect.</p>
                                </motion.div>
                            )}

                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="mb-8 p-5 bg-red-50 rounded-2xl shadow-[inset_4px_4px_8px_#fecaca,inset_-4px_-4px_8px_#ffffff] text-red-800"
                                >
                                    <p className="font-black text-lg">Oops! Something went wrong.</p>
                                    <p className="font-bold text-sm mt-1">{error}</p>
                                </motion.div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                                <div className="grid sm:grid-cols-2 gap-6">
                                    <div className="flex flex-col">
                                        <label className="text-sm font-black text-slate-500 uppercase tracking-wider mb-2 ml-2">Your Name</label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            required
                                            className="px-5 py-4 bg-slate-100 rounded-2xl shadow-[inset_6px_6px_12px_#cbd5e1,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus:shadow-[inset_4px_4px_8px_#cbd5e1,inset_-4px_-4px_8px_#ffffff,0_0_0_2px_#ea580c] transition-all font-bold text-slate-700 placeholder:text-slate-400"
                                            placeholder="John Doe"
                                        />
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-sm font-black text-slate-500 uppercase tracking-wider mb-2 ml-2">Email Address</label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            required
                                            className="px-5 py-4 bg-slate-100 rounded-2xl shadow-[inset_6px_6px_12px_#cbd5e1,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus:shadow-[inset_4px_4px_8px_#cbd5e1,inset_-4px_-4px_8px_#ffffff,0_0_0_2px_#ea580c] transition-all font-bold text-slate-700 placeholder:text-slate-400"
                                            placeholder="john@example.com"
                                        />
                                    </div>
                                </div>

                                <div className="grid sm:grid-cols-2 gap-6">
                                    <div className="flex flex-col">
                                        <label className="text-sm font-black text-slate-500 uppercase tracking-wider mb-2 ml-2">Phone Number</label>
                                        <input
                                            type="tel"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            className="px-5 py-4 bg-slate-100 rounded-2xl shadow-[inset_6px_6px_12px_#cbd5e1,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus:shadow-[inset_4px_4px_8px_#cbd5e1,inset_-4px_-4px_8px_#ffffff,0_0_0_2px_#ea580c] transition-all font-bold text-slate-700 placeholder:text-slate-400"
                                            placeholder="+91 9876543210"
                                        />
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-sm font-black text-slate-500 uppercase tracking-wider mb-2 ml-2">Subject</label>
                                        <input
                                            type="text"
                                            name="subject"
                                            value={formData.subject}
                                            onChange={handleChange}
                                            required
                                            className="px-5 py-4 bg-slate-100 rounded-2xl shadow-[inset_6px_6px_12px_#cbd5e1,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus:shadow-[inset_4px_4px_8px_#cbd5e1,inset_-4px_-4px_8px_#ffffff,0_0_0_2px_#ea580c] transition-all font-bold text-slate-700 placeholder:text-slate-400"
                                            placeholder="What's this about?"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col">
                                    <label className="text-sm font-black text-slate-500 uppercase tracking-wider mb-2 ml-2">Message</label>
                                    <textarea
                                        name="message"
                                        value={formData.message}
                                        onChange={handleChange}
                                        required
                                        rows="4"
                                        className="px-5 py-4 bg-slate-100 rounded-2xl shadow-[inset_6px_6px_12px_#cbd5e1,inset_-6px_-6px_12px_#ffffff] focus:outline-none focus:shadow-[inset_4px_4px_8px_#cbd5e1,inset_-4px_-4px_8px_#ffffff,0_0_0_2px_#ea580c] transition-all font-bold text-slate-700 placeholder:text-slate-400 resize-none"
                                        placeholder="Tell us everything..."
                                    ></textarea>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full sm:w-auto mt-6 px-10 py-4 bg-orange-500 text-white rounded-[1.5rem] font-black uppercase tracking-wider flex items-center justify-center gap-3 shadow-[8px_8px_16px_rgba(234,88,12,0.3),-8px_-8px_16px_rgba(255,255,255,0.8),inset_2px_2px_4px_rgba(255,255,255,0.4),inset_-2px_-2px_4px_rgba(154,52,18,0.4)] hover:shadow-[inset_4px_4px_8px_rgba(154,52,18,0.6),inset_-4px_-4px_8px_rgba(255,255,255,0.3)] hover:text-orange-100 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {loading ? (
                                        <>
                                            <div className="w-5 h-5 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                                            SENDING...
                                        </>
                                    ) : (
                                        <>
                                            SHOOT MESSAGE
                                            <CustomSendIcon />
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>

                </div>
                <Footer />
            </div>
        </>
    );
};

export default Contact;
