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

    const sections = [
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
        <>
            <Seo
                title="Terms & Conditions | AavaStay - AI Student Hostel Management Software"
                description="Read AavaStay's terms and conditions for using our AI-powered student hostel management software and verified PG finder platform."
                keywords="terms and conditions, AavaStay, hostel software terms, PG accommodation rules, student hostel agreement"
                canonicalPath="/terms-and-conditions"
            />
            {/* Base Claymorphism background */}
            <div className="min-h-screen bg-slate-100 font-sans text-slate-700 selection:bg-orange-200 selection:text-orange-800 flex flex-col overflow-x-hidden">
                <Navbar />

                {/* Hero Section - Clay Style */}
                <div className="pt-24 sm:pt-32 pb-6 sm:pb-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full">
                    <div className="bg-slate-100 rounded-3xl sm:rounded-[2.5rem] p-6 sm:p-12 md:p-16 shadow-[12px_12px_24px_#cbd5e1,-12px_-12px_24px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(0,0,0,0.02)] flex flex-col items-center text-center mx-2 sm:mx-0">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-slate-100 rounded-2xl sm:rounded-[1.5rem] shadow-[8px_8px_16px_#cbd5e1,-8px_-8px_16px_#ffffff] flex items-center justify-center text-orange-500 mb-6 sm:mb-8 transition-transform hover:scale-105">
                            <Scale className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12" />
                        </div>
                        <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-slate-800 tracking-tight mb-4">
                            Terms & Conditions
                        </h1>
                        <p className="text-slate-500 font-bold tracking-wide uppercase text-xs sm:text-sm md:text-base px-4 sm:px-6 py-2 bg-slate-100 rounded-full shadow-[inset_4px_4px_8px_#cbd5e1,inset_-4px_-4px_8px_#ffffff]">
                            Last updated: January 22, 2026
                        </p>
                    </div>
                </div>

                {/* Main Content */}
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-6 sm:space-y-10 w-full">

                    {/* Welcome Message */}
                    <div className="bg-slate-100 rounded-3xl sm:rounded-[2rem] p-6 sm:p-10 shadow-[10px_10px_20px_#cbd5e1,-10px_-10px_20px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(0,0,0,0.02)] mx-2 sm:mx-0">
                        <h2 className="text-xl sm:text-3xl font-black text-slate-800 mb-4 sm:mb-6">Hey there, welcome to Aavastay.</h2>
                        <div className="space-y-4 text-xs sm:text-base text-slate-600 font-medium leading-relaxed">
                            <p>
                                We're really glad you're here—whether you're a student looking for a good place to stay, a warden keeping things running smoothly, a hostel owner managing your property, or just checking us out. We've put these Terms and Conditions together in a straightforward way so everyone knows what's what. We keep it simple and fair because we believe in being honest and helpful, not complicated or tricky.
                            </p>
                            <p>
                                These Terms apply when you use our website, app, dashboards, or any Aavastay services (together called the "Platform"). By signing up, browsing, booking, listing, or using any part of Aavastay, you agree to follow these rules. If something doesn't sit right with you, please don't use the Platform—we want everyone to feel comfortable.
                            </p>
                        </div>
                    </div>

                    {/* Dynamic Sections */}
                    {sections.map((section, index) => (
                        <div key={index} className="bg-slate-100 rounded-3xl sm:rounded-[2rem] p-6 sm:p-10 shadow-[10px_10px_20px_#cbd5e1,-10px_-10px_20px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(0,0,0,0.02)] mx-2 sm:mx-0">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 mb-4 sm:mb-6">
                                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-slate-100 rounded-2xl sm:rounded-[1.25rem] shadow-[6px_6px_12px_#cbd5e1,-6px_-6px_12px_#ffffff] flex items-center justify-center text-orange-500 flex-shrink-0">
                                    {section.icon}
                                </div>
                                <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-800">
                                    {index + 1}. {section.title}
                                </h2>
                            </div>

                            <div className="space-y-4 text-xs sm:text-base text-slate-600 font-medium leading-relaxed">
                                {section.content && section.content.map((para, i) => (
                                    <p key={i}>{para}</p>
                                ))}

                                {section.points && (
                                    <ul className="space-y-3 sm:space-y-4 mt-4 sm:mt-6">
                                        {section.points.map((point, i) => (
                                            <li key={i} className="flex items-start gap-3 sm:gap-4">
                                                <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 shadow-[2px_2px_4px_#cbd5e1,-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0 text-orange-500">
                                                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                                </div>
                                                <span>{point}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    ))}

                    {/* Payment Terms - Special Highlight */}
                    <div className="bg-orange-50 rounded-3xl sm:rounded-[2rem] p-6 sm:p-10 shadow-[10px_10px_20px_#cbd5e1,-10px_-10px_20px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(234,88,12,0.05)] mx-2 sm:mx-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 mb-6 sm:mb-8">
                            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-orange-50 rounded-2xl sm:rounded-[1.25rem] shadow-[6px_6px_12px_rgba(234,88,12,0.15),-6px_-6px_12px_#ffffff] flex items-center justify-center text-orange-600 flex-shrink-0">
                                <CreditCard className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-800">Payment Terms (For Owners)</h2>
                        </div>

                        <div className="space-y-6 text-xs sm:text-base text-slate-700 font-medium leading-relaxed">
                            <p>
                                We know money stuff can feel stressful, so here's the clear part for owners who get students through us (especially pre-bookings).
                            </p>
                            <p>
                                A <strong>Pre-Booking</strong> is when a student confirms interest and pays an advance through Aavastay before actual check-in.
                            </p>

                            <div className="bg-orange-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-[inset_4px_4px_8px_rgba(234,88,12,0.1),inset_-4px_-4px_8px_#ffffff]">
                                <p className="font-black text-slate-800 mb-3 sm:mb-4 text-sm sm:text-lg">To keep things running and cover the work we do:</p>
                                <ul className="space-y-3 sm:space-y-4">
                                    <li className="flex items-start gap-3 sm:gap-4">
                                        <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-orange-50 shadow-[2px_2px_4px_rgba(234,88,12,0.15),-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                        </div>
                                        <span>We charge a service fee of <strong className="text-orange-600">10% of the total pre-booking amount</strong> the student pays.</span>
                                    </li>
                                    <li className="flex items-start gap-3 sm:gap-4">
                                        <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-orange-50 shadow-[2px_2px_4px_rgba(234,88,12,0.15),-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                        </div>
                                        <span>This is per student, per booking.</span>
                                    </li>
                                    <li className="flex items-start gap-3 sm:gap-4">
                                        <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-orange-50 shadow-[2px_2px_4px_rgba(234,88,12,0.15),-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                        </div>
                                        <span>It's how we stay going and bring you good leads—non-negotiable unless we both agree in writing otherwise.</span>
                                    </li>
                                </ul>
                            </div>

                            <div className="bg-orange-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-[inset_4px_4px_8px_rgba(234,88,12,0.1),inset_-4px_-4px_8px_#ffffff]">
                                <p className="font-black text-slate-800 mb-3 sm:mb-4 text-sm sm:text-lg">How payment works:</p>
                                <ul className="space-y-3 sm:space-y-4">
                                    <li className="flex items-start gap-3 sm:gap-4">
                                        <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-orange-50 shadow-[2px_2px_4px_rgba(234,88,12,0.15),-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                        </div>
                                        <span>We usually deduct the 10% directly from what the student paid us (easiest for everyone).</span>
                                    </li>
                                    <li className="flex items-start gap-3 sm:gap-4">
                                        <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-orange-50 shadow-[2px_2px_4px_rgba(234,88,12,0.15),-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                        </div>
                                        <span>Or, if needed, you pay us within 7 working days of confirmation via bank transfer, UPI, or mode we tell you.</span>
                                    </li>
                                </ul>
                            </div>

                            <div className="bg-red-50 rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-[inset_4px_4px_8px_rgba(220,38,38,0.15),inset_-4px_-4px_8px_#ffffff] mt-4">
                                <div className="flex flex-col sm:flex-row gap-4">
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-50 rounded-xl shadow-[4px_4px_8px_rgba(220,38,38,0.15),-4px_-4px_8px_#ffffff] flex items-center justify-center text-red-500 flex-shrink-0">
                                        <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6" />
                                    </div>
                                    <div>
                                        <p className="font-black text-red-800 mb-2 sm:mb-3 text-sm sm:text-lg">This 10% is non-refundable, even if:</p>
                                        <ul className="space-y-2 text-red-700 font-semibold mb-3 sm:mb-4">
                                            <li>• The student cancels later</li>
                                            <li>• They change dates or don't show up</li>
                                            <li>• Any other reason</li>
                                        </ul>
                                        <p className="text-xs sm:text-sm text-red-700/80">
                                            <strong>Why?</strong> Because we've already done the marketing, verification, coordination, and support work. It's standard for platforms like us.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <p className="text-xs sm:text-sm text-slate-500 italic mt-4 sm:mt-6 px-2 sm:px-4">
                                Late payments: If fees aren't paid on time, we may add small penalties, hold future settlements, or pause listings until cleared.
                            </p>
                        </div>
                    </div>

                    {/* Cancellations */}
                    <div className="bg-slate-100 rounded-3xl sm:rounded-[2rem] p-6 sm:p-10 shadow-[10px_10px_20px_#cbd5e1,-10px_-10px_20px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(0,0,0,0.02)] mx-2 sm:mx-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 mb-4 sm:mb-6">
                            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-slate-100 rounded-2xl sm:rounded-[1.25rem] shadow-[6px_6px_12px_#cbd5e1,-6px_-6px_12px_#ffffff] flex items-center justify-center text-orange-500 flex-shrink-0">
                                <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-800">5. Cancellations, Refunds, and Disputes</h2>
                        </div>
                        <ul className="space-y-3 sm:space-y-4 text-xs sm:text-base text-slate-600 font-medium">
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 shadow-[2px_2px_4px_#cbd5e1,-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                </div>
                                <span>Cancellation/refund rules depend on the hostel owner's policy (check listing or ask them).</span>
                            </li>
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 shadow-[2px_2px_4px_#cbd5e1,-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                </div>
                                <span>We help mediate if needed, but final call on refunds is with the owner.</span>
                            </li>
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 shadow-[2px_2px_4px_#cbd5e1,-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                </div>
                                <span>If there's a real issue (fraud, big mismatch), contact us—we'll do our best to sort it fairly.</span>
                            </li>
                        </ul>
                    </div>

                    {/* Responsibility */}
                    <div className="bg-slate-100 rounded-3xl sm:rounded-[2rem] p-6 sm:p-10 shadow-[10px_10px_20px_#cbd5e1,-10px_-10px_20px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(0,0,0,0.02)] mx-2 sm:mx-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 mb-4 sm:mb-6">
                            <div className="w-12 h-12 sm:w-16 h-16 bg-slate-100 rounded-2xl sm:rounded-[1.25rem] shadow-[6px_6px_12px_#cbd5e1,-6px_-6px_12px_#ffffff] flex items-center justify-center text-orange-500 flex-shrink-0">
                                <Shield className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-800">6. Our Responsibility (and Limits)</h2>
                        </div>
                        <p className="text-xs sm:text-base text-slate-600 font-medium mb-4 sm:mb-6">
                            We work hard to make things smooth and safe, but:
                        </p>
                        <ul className="space-y-3 sm:space-y-4 text-xs sm:text-base text-slate-600 font-medium">
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 shadow-[2px_2px_4px_#cbd5e1,-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                </div>
                                <span>We're not responsible for how hostels run, room quality, behavior of other residents, loss of belongings, injury, etc.</span>
                            </li>
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 shadow-[2px_2px_4px_#cbd5e1,-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                </div>
                                <span>No guarantees on uninterrupted service (tech glitches happen).</span>
                            </li>
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="mt-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 shadow-[2px_2px_4px_#cbd5e1,-2px_-2px_4px_#ffffff] flex items-center justify-center flex-shrink-0">
                                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-orange-500"></div>
                                </div>
                                <span>We limit our liability to the extent law allows—usually not more than fees you paid us recently.</span>
                            </li>
                        </ul>
                    </div>

                    {/* Privacy */}
                    <div className="bg-slate-100 rounded-3xl sm:rounded-[2rem] p-6 sm:p-10 shadow-[10px_10px_20px_#cbd5e1,-10px_-10px_20px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(0,0,0,0.02)] mx-2 sm:mx-0">
                        <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-800 mb-3 sm:mb-4">7. Your Data and Privacy</h2>
                        <p className="text-xs sm:text-base text-slate-600 font-medium">
                            We handle your info carefully—see our <Link to="/privacy" className="text-orange-500 hover:text-orange-600 font-black underline underline-offset-4 decoration-2">Privacy Policy</Link> for details.
                        </p>
                    </div>

                    {/* Changes */}
                    <div className="bg-slate-100 rounded-3xl sm:rounded-[2rem] p-6 sm:p-10 shadow-[10px_10px_20px_#cbd5e1,-10px_-10px_20px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(0,0,0,0.02)] mx-2 sm:mx-0">
                        <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-800 mb-3 sm:mb-4">8. Changes to These Terms</h2>
                        <p className="text-xs sm:text-base text-slate-600 font-medium">
                            We might update these Terms (life and laws change). Big changes get notified via email or app. Keep using Aavastay = you accept updates.
                        </p>
                    </div>

                    {/* Governing Law */}
                    <div className="bg-slate-100 rounded-3xl sm:rounded-[2rem] p-6 sm:p-10 shadow-[10px_10px_20px_#cbd5e1,-10px_-10px_20px_#ffffff,inset_2px_2px_5px_#ffffff,inset_-3px_-3px_7px_rgba(0,0,0,0.02)] mx-2 sm:mx-0">
                        <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-800 mb-3 sm:mb-4">9. Governing Law</h2>
                        <p className="text-xs sm:text-base text-slate-600 font-medium">
                            Everything here follows Indian laws. Disputes go to courts in Bhopal, Madhya Pradesh (or as we decide fairly).
                        </p>
                    </div>
                </div>

                {/* Contact Section - Clay Style */}
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 w-full mb-8 sm:mb-12">
                    <div className="bg-orange-500 text-white rounded-3xl sm:rounded-[3rem] shadow-[12px_12px_24px_#cbd5e1,-12px_-12px_24px_#ffffff,inset_2px_2px_5px_rgba(255,255,255,0.4),inset_-3px_-3px_7px_rgba(154,52,18,0.4)] p-6 sm:p-12 md:p-16 mx-2 sm:mx-0">
                        <div className="text-center mb-8 sm:mb-10">
                            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-orange-500 rounded-2xl sm:rounded-3xl shadow-[8px_8px_16px_rgba(194,65,12,0.5),-8px_-8px_16px_rgba(251,146,60,0.5)] flex items-center justify-center mx-auto mb-4 sm:mb-6">
                                <Mail className="w-8 h-8 sm:w-10 sm:h-10" />
                            </div>
                            <h3 className="text-xl sm:text-3xl md:text-4xl font-black mb-3 sm:mb-4">10. Contact Us</h3>
                            <p className="text-orange-100 text-xs sm:text-base font-medium max-w-2xl mx-auto">
                                Questions, worries, or just want to chat? We're here.
                            </p>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4 sm:gap-8 max-w-3xl mx-auto mb-8 sm:mb-12">
                            <a
                                href="mailto:support@aavastay.com"
                                className="bg-orange-500 rounded-2xl sm:rounded-[2rem] shadow-[inset_6px_6px_12px_rgba(194,65,12,0.4),inset_-6px_-6px_12px_rgba(251,146,60,0.4)] p-4 sm:p-8 flex flex-col items-center hover:shadow-[8px_8px_16px_rgba(194,65,12,0.5),-8px_-8px_16px_rgba(251,146,60,0.5)] transition-all group"
                            >
                                <Mail className="w-6 h-6 sm:w-8 sm:h-8 mb-2 sm:mb-4 group-hover:-translate-y-1 transition-transform" />
                                <p className="text-xs sm:text-base font-bold text-center break-all">support@aavastay.com</p>
                            </a>
                            <div className="bg-orange-500 rounded-2xl sm:rounded-[2rem] shadow-[inset_6px_6px_12px_rgba(194,65,12,0.4),inset_-6px_-6px_12px_rgba(251,146,60,0.4)] p-4 sm:p-8 flex flex-col items-center">
                                <Phone className="w-6 h-6 sm:w-8 sm:h-8 mb-2 sm:mb-4" />
                                <p className="text-xs sm:text-base font-bold text-center">Or use in-app help</p>
                            </div>
                        </div>

                        <div className="text-center pt-6 sm:pt-10 border-t-2 border-orange-400/50">
                            <p className="text-orange-100 text-xs sm:text-base font-medium mb-3 sm:mb-4 max-w-3xl mx-auto leading-relaxed">
                                Thanks for reading all this—seriously, it means a lot that you care enough to check. We're a small team trying to make hostel life better for everyone, one fair step at a time. Let's keep it good together.
                            </p>
                            <p className="text-white font-black text-base sm:text-xl">Your friends at Aavastay ❤️</p>
                        </div>
                    </div>
                </div>

                <Footer />
            </div>
        </>
    );
};

export default TermsAndConditions;
