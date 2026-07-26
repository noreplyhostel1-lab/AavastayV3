import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Calendar, AlertCircle, CheckCircle, CreditCard, Clock, Mail, Users, Shield, Info } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

const CancellationRefundPolicy = () => {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <>
            <Seo
                title="Cancellation & Refund Policy | AavaStay - AI Student Hostel Software"
                description="Understand AavaStay's cancellation and refund policies for student hostel bookings, pre-bookings, and PG accommodations."
                keywords="cancellation policy, refund policy, AavaStay, student hostel booking cancellation, PG refund rules"
                canonicalPath="/cancellation-refund-policy"
            />
            <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
                <Navbar />
            
            {/* Hero Section */}
            <div className="bg-[#EA580C] text-white py-12 sm:py-16 md:py-20 pt-16 sm:pt-20 md:pt-24">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-center mb-4 sm:mb-6">
                        <div className="bg-white/20 backdrop-blur-sm p-3 sm:p-4 rounded-2xl">
                            <RotateCcw className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16" />
                        </div>
                    </div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-center mb-3 sm:mb-4">
                        Cancellation & Refund Policy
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
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900 mb-3 sm:mb-4">Hey there,</h2>
                    <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed">
                        <p>
                            We know how life can change plans unexpectedly—especially when it comes to moving cities, starting college, or joining a new job. Cancellations and no-shows happen, and we want to handle them in a way that's fair to everyone: students who need flexibility, hostel owners who reserve beds and turn away others, and us as the platform trying to keep things running smoothly and honestly.
                        </p>
                        <p>
                            This Cancellation & Refund Policy explains how things work on Aavastay. It's written clearly so there are no surprises. Please read it carefully before you book or pre-book—by using our Platform, you agree to these rules.
                        </p>
                    </div>
                </div>

                {/* Section 1: General Approach */}
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                        <div className="bg-orange-100 text-[#EA580C] p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                            <Info className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">1. General Approach</h2>
                    </div>
                    
                    <ul className="space-y-2 sm:space-y-3 ml-4 sm:ml-6 text-xs sm:text-sm md:text-base text-gray-700">
                        <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                            <span>All final stay agreements (rent, rules, check-in, refunds) are directly between you (the student/user) and the hostel owner/warden.</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                            <span>Aavastay helps facilitate bookings and pre-bookings, handles secure payments where possible, and provides tools—but we are not a party to your stay contract.</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                            <span>Cancellation and refund rules can vary slightly by hostel (some are stricter, some more lenient). Always check the listing details or ask the owner before confirming.</span>
                        </li>
                    </ul>
                    
                    <p className="mt-3 sm:mt-4 text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed">
                        We try to make the process as transparent and kind as possible, but we also need to protect everyone's time and effort.
                    </p>
                </div>

                {/* Section 2: Pre-Booking - HIGHLIGHTED */}
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 border-2 border-[#EA580C] rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                        <div className="bg-[#EA580C] text-white p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                            <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">2. Pre-Booking (Advance Confirmation Before Check-In)</h2>
                    </div>
                    
                    <div className="space-y-4 sm:space-y-6">
                        <p className="text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed">
                            A <strong>Pre-Booking</strong> is when a student pays an advance or confirms interest through Aavastay (via app, website, our team, or channels) to hold a bed/room before physically joining.
                        </p>

                        {/* Pre-Booking Validity */}
                        <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-4 md:p-6 border border-orange-200">
                            <h3 className="text-base sm:text-lg md:text-xl font-black text-gray-900 mb-2 sm:mb-3 flex items-center gap-2">
                                <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-[#EA580C]" />
                                Pre-Booking Validity Period
                            </h3>
                            <p className="text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed mb-3 sm:mb-4">
                                Your pre-booking stays valid for <strong className="text-[#EA580C]">10 days</strong> from the date we confirm it (unless the hostel owner agrees to a different period in writing). This gives you time to arrange travel, documents, or final decisions.
                            </p>
                            
                            <div className="space-y-3 sm:space-y-4">
                                {/* If Join Within 10 Days */}
                                <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4">
                                    <h4 className="font-bold text-green-900 text-sm sm:text-base mb-2 flex items-center gap-2">
                                        <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                                        If You Join Within 10 Days
                                    </h4>
                                    <p className="text-xs sm:text-sm text-green-800">Great! Everything proceeds normally—welcome home. 😊</p>
                                </div>

                                {/* If Don't Join */}
                                <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4">
                                    <h4 className="font-bold text-red-900 text-sm sm:text-base mb-2 flex items-center gap-2">
                                        <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                                        If You Don't Join Within 10 Days (No-Joining / Late Cancellation)
                                    </h4>
                                    <p className="text-xs sm:text-sm text-red-800 mb-2 sm:mb-3">
                                        If you don't check in within those 10 days, it's treated as a no-joining after the validity period.
                                    </p>
                                    <p className="text-xs sm:text-sm text-red-800 mb-2">In this case:</p>
                                    <ul className="space-y-2 ml-4 sm:ml-6 text-xs sm:text-sm text-red-800">
                                        <li className="flex items-start gap-2">
                                            <span className="text-red-600 font-bold flex-shrink-0">•</span>
                                            <span>The hostel owner can charge you <strong>35% of the total booking amount</strong> (advance + any agreed first-month rent) as a cancellation/no-joining fee.</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span className="text-red-600 font-bold flex-shrink-0">•</span>
                                            <span>This covers the owner for holding the bed, turning away other students, and lost opportunity during those days.</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span className="text-red-600 font-bold flex-shrink-0">•</span>
                                            <span>Out of that 35% the owner collects (or becomes entitled to), they must pay Aavastay <strong>10% of the original total booking amount</strong> as our service fee.</span>
                                        </li>
                                    </ul>
                                </div>

                                {/* Why 10% Non-Refundable */}
                                <div className="bg-orange-100 border-2 border-[#EA580C] rounded-lg p-3 sm:p-4">
                                    <h4 className="font-bold text-gray-900 text-sm sm:text-base mb-2">Why? Our 10% share is non-refundable, no matter the reason:</h4>
                                    <ul className="space-y-1 sm:space-y-2 ml-4 sm:ml-6 text-xs sm:text-sm text-gray-700">
                                        <li>• You changed your mind</li>
                                        <li>• Personal/family issues</li>
                                        <li>• Academic delays</li>
                                        <li>• Travel problems</li>
                                        <li>• Anything else</li>
                                    </ul>
                                    <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-gray-700 font-bold">
                                        It's standard because the work was already done on our end (marketing, verification, coordination, brand support).
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Section 3: How Payments Work */}
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                        <div className="bg-orange-100 text-[#EA580C] p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                            <CreditCard className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">3. How Payments & Refunds Work in No-Joining Cases</h2>
                    </div>
                    
                    <ul className="space-y-2 sm:space-y-3 ml-4 sm:ml-6 text-xs sm:text-sm md:text-base text-gray-700">
                        <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="font-bold mb-1">The hostel owner is fully responsible for:</p>
                                <ul className="ml-4 sm:ml-6 space-y-1 text-xs sm:text-sm">
                                    <li>• Telling you about the 35% charge (they should communicate clearly)</li>
                                    <li>• Collecting any due amount from you</li>
                                    <li>• Handling any back-and-forth or disputes with you</li>
                                </ul>
                            </div>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                            <span>Aavastay is not involved in student refund discussions or collections—we stay out of that to keep things simple.</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                            <span>The owner must transfer our 10% share to us within 7 working days after they collect (or the amount becomes due).</span>
                        </li>
                    </ul>
                </div>

                {/* Section 4: Regular Cancellations */}
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                        <div className="bg-orange-100 text-[#EA580C] p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                            <RotateCcw className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">4. Regular Cancellations (Before or During Stay)</h2>
                    </div>
                    
                    <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm md:text-base text-gray-700">
                        <div className="bg-gray-50 rounded-lg p-3 sm:p-4 border border-gray-200">
                            <h4 className="font-bold text-gray-900 mb-2">If you cancel before the 10-day validity ends:</h4>
                            <p className="text-xs sm:text-sm">
                                Refunds (if any) follow the hostel owner's own policy as mentioned in the listing or agreement. Some give full/partial refunds; others may keep part for admin/holding costs. We'll help show you the owner's stated policy, but the final call is theirs.
                            </p>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-3 sm:p-4 border border-gray-200">
                            <h4 className="font-bold text-gray-900 mb-2">If you cancel after joining (mid-stay):</h4>
                            <p className="text-xs sm:text-sm">
                                Again, it's per the owner's rules—usually prorated rent minus any notice period, deposits, etc.
                            </p>
                        </div>

                        <p className="text-xs sm:text-sm italic">
                            We encourage owners to be fair and student-friendly, but we can't force refunds. If something feels really unfair, reach out to us—we'll try to mediate gently.
                        </p>
                    </div>
                </div>

                {/* Section 5: Important Rules */}
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                        <div className="bg-orange-100 text-[#EA580C] p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                            <Shield className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">5. Important Rules for Everyone</h2>
                    </div>
                    
                    <ul className="space-y-2 sm:space-y-3 ml-4 sm:ml-6 text-xs sm:text-sm md:text-base text-gray-700">
                        <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                            <span><strong>No circumvention:</strong> Hostel owners agree not to bypass Aavastay and deal directly with students we introduced to avoid fees. It's not fair to the effort we put in, and it can end the partnership.</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                            <span><strong>Honour confirmed bookings:</strong> Owners should keep the promised bed/room available.</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#EA580C] flex-shrink-0 mt-0.5" />
                            <span><strong>Be kind and communicate:</strong> If plans change, talk early—most issues get solved when people are upfront.</span>
                        </li>
                    </ul>
                </div>

                {/* Section 6: Our Role */}
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                        <div className="bg-orange-100 text-[#EA580C] p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0">
                            <Users className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900">6. Our Role & Limits</h2>
                    </div>
                    
                    <p className="text-xs sm:text-sm md:text-base text-gray-700 leading-relaxed mb-3 sm:mb-4">
                        We do our best to make cancellations smooth and clear, but:
                    </p>
                    
                    <ul className="space-y-2 sm:space-y-3 ml-4 sm:ml-6 text-xs sm:text-sm md:text-base text-gray-700">
                        <li className="flex items-start gap-2">
                            <span className="text-[#EA580C] font-bold flex-shrink-0">•</span>
                            <span>We're not responsible for refund amounts, room quality, or stay disputes.</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-[#EA580C] font-bold flex-shrink-0">•</span>
                            <span>Any issues go first to the hostel owner, then to us if needed.</span>
                        </li>
                    </ul>
                </div>

                {/* Contact Section */}
                <div className="bg-[#EA580C] text-white rounded-xl sm:rounded-2xl shadow-xl p-6 sm:p-8 md:p-10">
                    <div className="text-center mb-6 sm:mb-8">
                        <Mail className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 sm:mb-4" />
                        <h3 className="text-xl sm:text-2xl md:text-3xl font-black mb-2 sm:mb-3">7. Questions or Help Needed?</h3>
                        <p className="text-white/90 text-xs sm:text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
                            Life happens, and we get it. If you're stuck, confused, or just want to talk it through:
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
                            <Mail className="w-5 h-5 sm:w-6 sm:h-6 mx-auto mb-2" />
                            <p className="text-xs sm:text-sm font-bold text-center">Or use in-app chat/help</p>
                        </div>
                    </div>

                    <div className="text-center pt-6 sm:pt-8 border-t border-white/20">
                        <p className="text-white/90 text-xs sm:text-sm md:text-base mb-2 sm:mb-3 leading-relaxed">
                            Thanks for taking the time to read this. We really appreciate it. We're a small team from Chhattisgarh trying to build something fair and helpful for students, wardens, and owners alike—one understanding step at a time.
                        </p>
                        <p className="text-white font-black text-base sm:text-lg md:text-xl">Your friends at Aavastay ❤️</p>
                    </div>
                </div>
            </div>

            <Footer />
      </div>
    </>
  );
};

export default CancellationRefundPolicy;
