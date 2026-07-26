import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Send, CheckCircle, AlertCircle, MessageCircle, Clock, Users } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '@/services/supabase';
import '../styles/ContactPage.css';
import Seo from '../seo/Seo';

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
            // Validate required fields
            if (!formData.name || !formData.email || !formData.subject || !formData.message) {
                setError('Please fill in all required fields');
                setLoading(false);
                return;
            }

            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(formData.email)) {
                setError('Please enter a valid email address');
                setLoading(false);
                return;
            }

            // Insert into Supabase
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

            // Success!
            setSuccess(true);
            setFormData({
                name: '',
                email: '',
                phone: '',
                subject: '',
                message: ''
            });

            // Reset success message after 5 seconds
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

    const contactInfo = [
        {
            icon: <Mail className="w-6 h-6" />,
            title: "Email Us",
            content: "hello@aavastay.com",
            link: "mailto:hello@aavastay.com",
            description: "We'll respond within 24 hours"
        },
        {
            icon: <Phone className="w-6 h-6" />,
            title: "Call Us",
            content: "+91 9407175982",
            link: "tel:+919407175982",
            description: "Mon-Sat, 10:00 AM - 7:30 PM"
        },
        {
            icon: <MapPin className="w-6 h-6" />,
            title: "Visit Us",
            content: "Bhopal, Madhya Pradesh",
            link: null,
            description: "India"
        }
    ];

    const quickLinks = [
        { icon: <Users className="w-5 h-5" />, title: "Student Support", desc: "Help with bookings, payments, or account issues" },
        { icon: <MessageCircle className="w-5 h-5" />, title: "Property Owners", desc: "Partnership and listing inquiries" },
        { icon: <Clock className="w-5 h-5" />, title: "General Inquiries", desc: "Any other questions or feedback" }
    ];

    return (
        <>
            <Seo
                title="Contact AavaStay | AI Student Hostel Software & Verified PG Support"
                description="Get in touch with AavaStay - the AI-powered private student hostel accommodation software. Contact us for verified PG finder inquiries, student hostel bookings, and software support."
                keywords="contact AavaStay, student hostel management software support, verified PG finder inquiry, private hostel accommodation help"
                canonicalPath="/contact"
            />
            <div className="contact-page-container min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
                <Navbar />

                {/* Hero Section */}
                <div className="bg-[#EA580C] text-white py-12 sm:py-16 md:py-20 pt-16 sm:pt-20 md:pt-24">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-center mb-4 sm:mb-6">
                        <div className="bg-white/20 backdrop-blur-sm p-3 sm:p-4 rounded-2xl">
                            <MessageCircle className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16" />
                        </div>
                    </div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-center mb-3 sm:mb-4">
                        Get In Touch
                    </h1>
                    <p className="text-center text-white/90 text-sm sm:text-base md:text-lg max-w-3xl mx-auto leading-relaxed px-4">
                        Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible.
                    </p>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 md:py-16">

                <div className="grid md:grid-cols-3 lg:grid-cols-3 gap-6 sm:gap-8 mb-8 sm:mb-12">
                    {/* Contact Info Cards */}
                    {contactInfo.map((info, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 hover:shadow-xl transition-shadow"
                        >
                            <div className="bg-orange-100 text-[#EA580C] p-3 rounded-xl inline-block mb-3 sm:mb-4">
                                {info.icon}
                            </div>
                            <h3 className="text-base sm:text-lg font-black text-gray-900 mb-2">{info.title}</h3>
                            {info.link ? (
                                <a href={info.link} className="text-[#EA580C] hover:text-[#C2410C] font-bold text-sm sm:text-base block mb-1 break-all">
                                    {info.content}
                                </a>
                            ) : (
                                <p className="text-gray-900 font-bold text-sm sm:text-base mb-1">{info.content}</p>
                            )}
                            <p className="text-xs sm:text-sm text-gray-600">{info.description}</p>
                        </motion.div>
                    ))}
                </div>

                <div className="grid lg:grid-cols-5 gap-6 sm:gap-8">
                    {/* Contact Form */}
                    <div className="lg:col-span-3">
                        <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8">
                            <div className="flex items-center gap-3 mb-4 sm:mb-6">
                                <div className="bg-orange-100 text-[#EA580C] p-2 sm:p-3 rounded-xl">
                                    <Send className="w-5 h-5 sm:w-6 sm:h-6" />
                                </div>
                                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900">Send us a Message</h2>
                            </div>

                            {success && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="mb-4 sm:mb-6 p-3 sm:p-4 bg-green-50 border-2 border-green-200 rounded-xl sm:rounded-2xl flex items-start gap-3"
                                >
                                    <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-green-600 flex-shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-sm sm:text-base font-bold text-green-900">Message sent successfully!</p>
                                        <p className="text-xs sm:text-sm text-green-700 mt-1">We'll get back to you within 24 hours.</p>
                                    </div>
                                </motion.div>
                            )}

                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3"
                                >
                                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                                    <p className="text-xs sm:text-sm font-bold text-red-600">{error}</p>
                                </motion.div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                                <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
                                    <div>
                                        <label className="block text-xs sm:text-sm font-bold text-gray-700 mb-2">
                                            Your Name <span className="text-[#EA580C]">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-400 rounded-lg sm:rounded-xl focus:border-[#EA580C] focus:ring-2 focus:ring-orange-200 outline-none transition-all"
                                            placeholder="John Doe"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs sm:text-sm font-bold text-gray-700 mb-2">
                                            Email Address <span className="text-[#EA580C]">*</span>
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-400 rounded-lg sm:rounded-xl focus:border-[#EA580C] focus:ring-2 focus:ring-orange-200 outline-none transition-all"
                                            placeholder="john@example.com"
                                        />
                                    </div>
                                </div>

                                <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
                                    <div>
                                        <label className="block text-xs sm:text-sm font-bold text-gray-700 mb-2">
                                            Phone Number <span className="text-gray-400 text-xs">(Optional)</span>
                                        </label>
                                        <input
                                            type="tel"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-400 rounded-lg sm:rounded-xl focus:border-[#EA580C] focus:ring-2 focus:ring-orange-200 outline-none transition-all"
                                            placeholder="+91 9876543210"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs sm:text-sm font-bold text-gray-700 mb-2">
                                            Subject <span className="text-[#EA580C]">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="subject"
                                            value={formData.subject}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-400 rounded-lg sm:rounded-xl focus:border-[#EA580C] focus:ring-2 focus:ring-orange-200 outline-none transition-all"
                                            placeholder="How can we help?"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs sm:text-sm font-bold text-gray-700 mb-2">
                                        Message <span className="text-[#EA580C]">*</span>
                                    </label>
                                    <textarea
                                        name="message"
                                        value={formData.message}
                                        onChange={handleChange}
                                        required
                                        rows="5"
                                        className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-400 rounded-lg sm:rounded-xl focus:border-[#EA580C] focus:ring-2 focus:ring-orange-200 outline-none transition-all resize-none"
                                        placeholder="Tell us more about your inquiry..."
                                    ></textarea>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-[#EA580C] text-white py-3 sm:py-4 px-6 rounded-xl sm:rounded-2xl font-black text-sm sm:text-base hover:bg-[#C2410C] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
                                >
                                    {loading ? (
                                        <>
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="w-5 h-5" />
                                            Send Message
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Quick Links Sidebar */}
                    <div className="lg:col-span-2 space-y-4 sm:space-y-6">
                        <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6">
                            <h3 className="text-lg sm:text-xl font-black text-gray-900 mb-4">How can we help?</h3>
                            <div className="space-y-3 sm:space-y-4">
                                {quickLinks.map((link, index) => (
                                    <div key={index} className="flex items-start gap-3 p-3 sm:p-4 bg-orange-50 rounded-lg sm:rounded-xl border border-orange-100">
                                        <div className="bg-[#EA580C] text-white p-2 rounded-lg flex-shrink-0">
                                            {link.icon}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-gray-900 text-sm sm:text-base mb-1">{link.title}</h4>
                                            <p className="text-xs sm:text-sm text-gray-600">{link.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-[#EA580C] text-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6">
                            <h3 className="text-lg sm:text-xl font-black mb-3">Response Time</h3>
                            <div className="space-y-2 sm:space-y-3">
                                <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                                    <p className="text-xs sm:text-sm"><strong>Email:</strong> Within 24 hours</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Phone className="w-4 h-4 sm:w-5 sm:h-5" />
                                    <p className="text-xs sm:text-sm"><strong>Phone:</strong> Immediate (during business hours)</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Footer />
            </div>
        </>
    );
};

export default Contact;
