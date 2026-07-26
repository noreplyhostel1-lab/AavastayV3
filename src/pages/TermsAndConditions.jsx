import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Shield, Users, Home, CreditCard, AlertCircle, Mail, Phone, Scale, CheckCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

const TermsAndConditions = () => {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <>
            <Seo
                title="Terms & Conditions | AavaStay - AI Student Hostel Management Software"
                description="Read AavaStay's terms and conditions for using our AI-powered student hostel management software and verified PG finder platform."
                keywords="terms and conditions, AavaStay, hostel software terms, PG accommodation rules, student hostel agreement"
                canonicalPath="/terms-and-conditions"
            />
            <div className="min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 flex flex-col">
                <Navbar />
        {
            icon: <Home className="w-5 h-5 sm:w-6 sm:h-6" />,
            title: "Who We Are and What We Do",
            content: [
                "Aavastay is a platform that helps connect students (and others) with hostels/PGs, and gives hostel owners, wardens, managers, and admins easy tools to run things day-to-day. We're like a helpful middle ground: we list verified hostels, handle bookings and pre-bookings, and offer management features like rent reminders, attendance, QR passes, complaints, announcements, inventory, and more.",
                "Important: We're not the owner or manager of any hostel. We don't own the rooms, set the rules for living there, or decide who gets in/out. The actual agreement to stay (rent, rules, check-in/out, refunds, etc.) is directly between you (the student/user) and the hostel owner/warden. We just facilitate the connection and provide tools."
            ]
        },
        {
            icon: <Users className="w-5 h-5 sm:w-6 sm:h-6" />,
            title: "Using the Platform",
            points: [
                "You must be at least 18 or have guardian permission if younger.",
                "Give us true info when you sign up—no fake names, emails, or details.",
                "Keep your account safe—don't share passwords. If something looks off, tell us right away.",
                "Use the Platform only for honest purposes: searching, booking, managing hostels—not spam, fraud, or anything illegal.",
                "We can suspend or close accounts if we see misuse, but we'll usually reach out first if it's not serious."
            ]
        },
        {
            icon: <FileText className="w-5 h-5 sm:w-6 sm:h-6" />,
            title: "Listings and Information",
            content: [
                "Hostel owners and managers are responsible for providing all property details. By choosing to list or 'Enable Visibility' for a hostel on our platform, you explicitly acknowledge and agree that your property's information—including rent structures, room availability (seat counts), uploaded property images, and listed amenities—will be made publicly accessible to all users and potential visitors on aavastay.com."
            ],
            points: [
                "Listing Accuracy: Owners must ensure all public information is true, accurate, and kept up-to-date in real-time.",
                "Public Indexing: Once a hostel is published, its details are searchable by the public to facilitate discovery and student bookings.",
                "Verification: While we try to verify basics, we rely on owners to maintain the integrity and quality of their own property listings.",
                "Dynamic Changes: Listings might change—users should always confirm specific details directly with the hostel before making final arrangements.",
                "User Content: Reviews and photos shared by users are public and reflects their personal experiences; we do not edit these unless they violate our safety guidelines."
            ]
        },
        {
            icon: <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6" />,
            title: "Bookings and Pre-Bookings",
            content: [
                "When you book or pre-book through Aavastay:"
            ],
            points: [
                "It's a request to the hostel owner—they confirm or reject.",
                "Once confirmed, you're in a direct deal with the owner for stay terms.",
                "We help with secure payments where possible, but final rent, deposit, food, etc., are handled as per the owner's policy."
            ]
        }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
            <Navbar />

            {/* Hero Section */}
            <div className="bg-[#EA580C] text-white py-12 sm:py-16 md:py-20 pt-16 sm:pt-20 md:pt-24">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-center mb-4 sm:mb-6">
                        <div className="bg-white/20 backdrop-blur-sm p-3 sm:p-4 rounded-2xl">
                            <Scale className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16" />
                        </div>
                    </div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-center mb-3 sm:mb-4">
                        Terms and Conditions
                    </h1>
                    <p className="text-center text-white/90 text-xs sm:text-sm md:text-base max-w-3xl mx-auto leading-relaxed px-4">
                        Last updated: January 22, 2026
                    </p>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 md:py-16">

                {/* Welcome Message */}
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900 mb-3 sm:mb-4">Hey there, welcome to Aavastay.</h2>
                    <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed">
                        <p>
                            We're really glad you're here—whether you're a student looking for a good place to stay, a warden keeping things running smoothly, a hostel owner managing your property, or just checking us out. We've put these Terms and Conditions together in a straightforward way so everyone knows what's what. We keep it simple and fair because we believe in being honest and helpful, not complicated or tricky.
                        </p>
                        <p>
                            These Terms apply when you use our website, app, dashboards, or any Aavastay services (together called the "Platform"). By signing up, browsing, booking, listing, or using any part of Aavastay, you agree to follow these rules. If something doesn't sit right with you, please don't use the Platform—we want everyone to feel comfortable.
                        </p>
                    </div>
                </div>

                {/* Main Sections */}
                {sections.map((section, index) => (
                    <div key={index} className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
                        <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                            <div className="bg-orange-100 text-[#EA580C] p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                                {section.icon}
                            </div>
                            <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">{index + 1}. {section.title}</h2>
                        </div>

                        <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed">
                            {section.content && section.content.map((para, i) => (
                                <p key={i}>{para}</p>
                            ))}

                            {section.points && (
                                <ul className="space-y-2 sm:space-y-3 ml-4 sm:ml-6">
                                    {section.points.map((point, i) => (
                                        <li key={i} className="flex items-start gap-2">
                                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                                            <span>{point}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                ))}

                {/* Payment Terms - Special Highlight */}
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 border-2 border-[#EA580C] rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                        <div className="bg-[#EA580C] text-white p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                            <CreditCard className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">Payment Terms & Conditions (For Hostel/PG Owners)</h2>
                    </div>

                    <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed">
                        <p>
                            We know money stuff can feel stressful, so here's the clear part for owners who get students through us (especially pre-bookings).
                        </p>
                        <p>
                            A <strong>Pre-Booking</strong> is when a student confirms interest and pays an advance through Aavastay (via platform, our team, or channels) before actual check-in.
                        </p>

                        <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-4 md:p-6 border border-orange-200">
                            <p className="font-bold text-gray-900 mb-2 sm:mb-3 text-sm sm:text-base md:text-lg">To keep things running and cover the work we do:</p>
                            <ul className="space-y-2 sm:space-y-3 ml-4 sm:ml-6">
                                <li className="flex items-start gap-2">
                                    <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                                    <span>We charge a service fee of <strong className="text-[#EA580C]">10% of the total pre-booking amount</strong> the student pays.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                                    <span>This is per student, per booking.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                                    <span>It's how we stay going and bring you good leads—non-negotiable unless we both agree in writing otherwise.</span>
                                </li>
                            </ul>
                        </div>

                        <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-4 md:p-6 border border-orange-200">
                            <p className="font-bold text-gray-900 mb-2 sm:mb-3 text-sm sm:text-base md:text-lg">How payment works:</p>
                            <ul className="space-y-2 sm:space-y-3 ml-4 sm:ml-6">
                                <li className="flex items-start gap-2">
                                    <span className="text-[#EA580C] font-bold flex-shrink-0">•</span>
                                    <span>We usually deduct the 10% directly from what the student paid us (easiest for everyone).</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-[#EA580C] font-bold flex-shrink-0">•</span>
                                    <span>Or, if needed, you pay us within 7 working days of confirmation via bank transfer, UPI, or mode we tell you.</span>
                                </li>
                            </ul>
                        </div>

                        <div className="bg-red-50 border border-red-200 rounded-lg sm:rounded-xl p-3 sm:p-4 md:p-6">
                            <div className="flex items-start gap-2 sm:gap-3">
                                <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-red-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-bold text-red-900 mb-2 text-sm sm:text-base">This 10% is non-refundable, even if:</p>
                                    <ul className="space-y-1 sm:space-y-2 ml-4 sm:ml-6 text-red-800 text-xs sm:text-sm">
                                        <li>• The student cancels later</li>
                                        <li>• They change dates or don't show up</li>
                                        <li>• Any other reason</li>
                                    </ul>
                                    <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-red-800">
                                        <strong>Why?</strong> Because we've already done the marketing, verification, coordination, and support work. It's standard for platforms like us.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <p className="text-xs sm:text-sm text-gray-600 italic">
                            Late payments: If fees aren't paid on time, we may add small penalties, hold future settlements, or pause listings until cleared.
                        </p>
                    </div>
                </div>

                {/* Remaining Sections */}
                <div className="space-y-6 sm:space-y-8">
                    {/* Cancellations */}
                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8">
                        <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                            <div className="bg-orange-100 text-[#EA580C] p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                                <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">5. Cancellations, Refunds, and Disputes</h2>
                        </div>
                        <ul className="space-y-2 sm:space-y-3 ml-4 sm:ml-6 text-xs sm:text-sm md:text-base text-gray-700">
                            <li className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                                <span>Cancellation/refund rules depend on the hostel owner's policy (check listing or ask them).</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                                <span>We help mediate if needed, but final call on refunds is with the owner.</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                                <span>If there's a real issue (fraud, big mismatch), contact us—we'll do our best to sort it fairly.</span>
                            </li>
                        </ul>
                    </div>

                    {/* Responsibility */}
                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8">
                        <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                            <div className="bg-orange-100 text-[#EA580C] p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                                <Shield className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">6. Our Responsibility (and Limits)</h2>
                        </div>
                        <p className="text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed mb-3 sm:mb-4">
                            We work hard to make things smooth and safe, but:
                        </p>
                        <ul className="space-y-2 sm:space-y-3 ml-4 sm:ml-6 text-xs sm:text-sm md:text-base text-gray-700">
                            <li className="flex items-start gap-2">
                                <span className="text-[#EA580C] font-bold flex-shrink-0">•</span>
                                <span>We're not responsible for how hostels run, room quality, behavior of other residents, loss of belongings, injury, etc.</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-[#EA580C] font-bold flex-shrink-0">•</span>
                                <span>No guarantees on uninterrupted service (tech glitches happen).</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-[#EA580C] font-bold flex-shrink-0">•</span>
                                <span>We limit our liability to the extent law allows—usually not more than fees you paid us recently.</span>
                            </li>
                        </ul>
                    </div>

                    {/* Privacy */}
                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8">
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900 mb-3 sm:mb-4">7. Your Data and Privacy</h2>
                        <p className="text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed">
                            We handle your info carefully—see our <Link to="/privacy" className="text-[#EA580C] hover:text-[#C2410C] font-bold underline">Privacy Policy</Link> for details.
                        </p>
                    </div>

                    {/* Changes */}
                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8">
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900 mb-3 sm:mb-4">8. Changes to These Terms</h2>
                        <p className="text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed">
                            We might update these Terms (life and laws change). Big changes get notified via email or app. Keep using Aavastay = you accept updates.
                        </p>
                    </div>

                    {/* Governing Law */}
                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8">
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900 mb-3 sm:mb-4">9. Governing Law</h2>
                        <p className="text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed">
                            Everything here follows Indian laws. Disputes go to courts in Bhopal, Madhya Pradesh (or as we decide fairly).
                        </p>
                    </div>
                </div>

                {/* Contact Section */}
                <div className="bg-[#EA580C] text-white rounded-xl sm:rounded-2xl shadow-xl p-6 sm:p-8 md:p-10 mt-6 sm:mt-8">
                    <div className="text-center mb-6 sm:mb-8">
                        <Mail className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 sm:mb-4" />
                        <h3 className="text-xl sm:text-2xl md:text-3xl font-black mb-2 sm:mb-3">10. Contact Us</h3>
                        <p className="text-white/90 text-xs sm:text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
                            Questions, worries, or just want to chat? We're here.
                        </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 sm:gap-4 max-w-2xl mx-auto mb-6 sm:mb-8">
                        <a
                            href="mailto:support@aavastay.com"
                            className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg sm:rounded-xl p-3 sm:p-4 hover:bg-white/20 transition-all group"
                        >
                            <Mail className="w-5 h-5 sm:w-6 sm:h-6 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                            <p className="text-xs sm:text-sm font-bold text-center break-all">support@aavastay.com</p>
                        </a>
                        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg sm:rounded-xl p-3 sm:p-4">
                            <Phone className="w-5 h-5 sm:w-6 sm:h-6 mx-auto mb-2" />
                            <p className="text-xs sm:text-sm font-bold text-center">Or use in-app help</p>
                        </div>
                    </div>

                    <div className="text-center pt-6 sm:pt-8 border-t border-white/20">
                        <p className="text-white/90 text-xs sm:text-sm md:text-base mb-2 sm:mb-3 leading-relaxed">
                            Thanks for reading all this—seriously, it means a lot that you care enough to check. We're a small team trying to make hostel life better for everyone, one fair step at a time. Let's keep it good together.
                        </p>
                        <p className="text-white font-black text-base sm:text-lg md:text-xl">Your friends at Aavastay ❤️</p>
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
};

export default TermsAndConditions;
