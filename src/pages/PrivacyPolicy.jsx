import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, Eye, Users, FileText, Mail, Phone, MapPin, ChevronRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

const PrivacyPolicy = () => {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const sections = [
        {
            id: 'information-we-collect',
            title: '1. Information We Collect',
            icon: <FileText className="w-5 h-5" />,
            content: (
                <>
                    <p className="mb-4">
                        We collect digital personal data (as defined under the DPDP Act) in the following ways:
                    </p>
                    <div className="space-y-4">
                        <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-lg">
                            <h4 className="font-bold text-gray-900 mb-2">Data you provide directly:</h4>
                            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                                <li><strong>Registration and profile information:</strong> name, email address, phone number, date of birth, gender, address, educational institution details, profile photo (optional).</li>
                                <li><strong>Student/tenant details:</strong> student ID, course details, parent/guardian contact (if provided), hostel preferences.</li>
                                <li><strong>Warden/admin details:</strong> employment details, contact information, institution affiliation.</li>
                                <li><strong>Booking and payment-related information:</strong> booking dates, payment method details (processed securely via third-party gateways; we do not store full card details).</li>
                                <li><strong>Communications:</strong> messages, complaints, reviews, or support tickets submitted through the platform.</li>
                            </ul>
                        </div>

                        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg">
                            <h4 className="font-bold text-gray-900 mb-2">Automatically collected data:</h4>
                            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                                <li><strong>Device and usage information:</strong> IP address, browser type, device ID, operating system, pages visited, time spent, referral sources.</li>
                                <li><strong>Location data:</strong> approximate location (if location services are enabled for hostel search features).</li>
                                <li><strong>Cookies and similar technologies:</strong> for session management, analytics, and preferences (see our Cookie Policy below).</li>
                            </ul>
                        </div>

                        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg">
                            <h4 className="font-bold text-gray-900 mb-2">Data from third parties:</h4>
                            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                                <li>From educational institutions, wardens, or admins (e.g., student verification data).</li>
                                <li>From payment processors or identity verification services (limited to transaction confirmations).</li>
                            </ul>
                        </div>
                    </div>
                    <p className="mt-4 text-sm italic text-gray-600">
                        We practice data minimization and collect only what is necessary for the specified purposes.
                    </p>
                </>
            )
        },
        {
            id: 'how-we-use',
            title: '2. How We Use Your Personal Data',
            icon: <Eye className="w-5 h-5" />,
            content: (
                <>
                    <p className="mb-4">
                        We process your personal data for the following purposes:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                        <li>To provide, maintain, and improve the Services (e.g., listing hostels, managing dashboards, facilitating bookings and communications).</li>
                        <li>To verify identity and eligibility (e.g., student status for discounts).</li>
                        <li>To process bookings, payments, refunds, and dispute resolution.</li>
                        <li>To communicate with you (e.g., booking confirmations, reminders, support responses, important notices).</li>
                        <li>To personalize your experience (e.g., recommended hostels).</li>
                        <li>To ensure platform security, prevent fraud, and enforce our Terms of Service.</li>
                        <li>To comply with legal obligations (e.g., responding to lawful requests from authorities).</li>
                        <li>With your consent, for marketing communications (you can opt out anytime).</li>
                    </ul>
                    <p className="mt-4 text-sm italic text-gray-600">
                        We process data only for specified, explicit, and legitimate purposes and will not use it incompatibly without fresh consent or legal basis.
                    </p>
                </>
            )
        },
        {
            id: 'consent',
            title: '3. Consent',
            icon: <Users className="w-5 h-5" />,
            content: (
                <>
                    <p className="mb-4">
                        Where required under the DPDP Act, we obtain your free, specific, informed, unconditional, and unambiguous consent before processing your personal data. You provide consent by affirmative action (e.g., ticking a box during registration or booking).
                    </p>
                    <p className="mb-4">
                        You may withdraw consent at any time by contacting us or using in-app settings (where available). Withdrawal does not affect the lawfulness of prior processing.
                    </p>
                    <p className="text-gray-700">
                        For minors (under 18) or persons with disabilities requiring guardian support, we obtain verifiable parental/guardian consent where applicable, and we do not process data in ways that could cause harm.
                    </p>
                </>
            )
        },
        {
            id: 'sharing-disclosure',
            title: '4. Sharing and Disclosure of Personal Data',
            icon: <Users className="w-5 h-5" />,
            content: (
                <>
                    <p className="mb-4 font-semibold text-orange-600">
                        We do not sell your personal data. We may share it only as follows:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                        <li>With wardens, admins, or hostel owners (as relevant role-based users) for managing accommodations, bookings, and hostel operations.</li>
                        <li>With service providers (e.g., cloud hosting, payment gateways, analytics tools, email services) who are bound by confidentiality and data protection obligations.</li>
                        <li>With educational institutions (if integrated for verification purposes).</li>
                        <li>To comply with law, respond to subpoenas, court orders, or protect rights/safety.</li>
                        <li>In connection with a merger, acquisition, or sale of assets (with notice where required).</li>
                    </ul>
                    <p className="mt-4 text-sm italic text-gray-600">
                        We ensure appropriate safeguards for any sharing, including contracts with processors.
                    </p>
                </>
            )
        },
        {
            id: 'data-security',
            title: '5. Data Security',
            icon: <Lock className="w-5 h-5" />,
            content: (
                <>
                    <p className="mb-4">
                        We implement reasonable organizational and technical security measures (e.g., encryption in transit/rest, access controls, regular security audits) to protect your personal data from unauthorized access, loss, misuse, or alteration. However, no system is 100% secure, and we cannot guarantee absolute security.
                    </p>
                    <p className="text-gray-700">
                        In case of a personal data breach likely to cause harm, we will notify you and the Data Protection Board as required under the DPDP Act.
                    </p>
                </>
            )
        },
        {
            id: 'data-retention',
            title: '6. Data Retention',
            icon: <FileText className="w-5 h-5" />,
            content: (
                <>
                    <p className="mb-4">
                        We retain personal data only as long as necessary for the purposes outlined or as required by law (e.g., accounting, tax, or dispute resolution). After that, we securely delete or anonymize it.
                    </p>
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="font-bold text-gray-900 mb-3">Typical retention periods:</h4>
                        <ul className="space-y-2 text-sm text-gray-700">
                            <li className="flex items-start gap-2">
                                <ChevronRight className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                                <span><strong>Active account data:</strong> during your use of the Services + 1 year post-termination.</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <ChevronRight className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                                <span><strong>Booking records:</strong> 7 years (for legal/compliance reasons).</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <ChevronRight className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                                <span><strong>Logs/usage data:</strong> up to 1-2 years.</span>
                            </li>
                        </ul>
                    </div>
                </>
            )
        },
        {
            id: 'your-rights',
            title: '7. Your Rights as a Data Principal',
            icon: <Shield className="w-5 h-5" />,
            content: (
                <>
                    <p className="mb-4">
                        Under the DPDP Act, you have the right to:
                    </p>
                    <div className="grid sm:grid-cols-2 gap-3">
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                            <p className="font-semibold text-orange-900">✓ Access your personal data</p>
                        </div>
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                            <p className="font-semibold text-orange-900">✓ Correct inaccurate or incomplete data</p>
                        </div>
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                            <p className="font-semibold text-orange-900">✓ Erase data (subject to legal exceptions)</p>
                        </div>
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                            <p className="font-semibold text-orange-900">✓ Nominate a person to exercise rights</p>
                        </div>
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 sm:col-span-2">
                            <p className="font-semibold text-orange-900">✓ Grieve any violation (contact us first, or approach the Data Protection Board)</p>
                        </div>
                    </div>
                    <p className="mt-4 text-sm text-gray-700">
                        To exercise these rights, contact us at <a href="mailto:privacy@aavastay.com" className="text-orange-600 hover:text-orange-700 font-semibold underline">privacy@aavastay.com</a> or through the in-app support. We will respond within timelines prescribed by law.
                    </p>
                </>
            )
        },
        {
            id: 'international-transfers',
            title: '8. International Data Transfers',
            icon: <MapPin className="w-5 h-5" />,
            content: (
                <p className="text-gray-700">
                    If data is processed outside India, we ensure adequate protections (e.g., contracts incorporating DPDP Act standards).
                </p>
            )
        },
        {
            id: 'cookies',
            title: '9. Cookies and Tracking Technologies',
            icon: <Eye className="w-5 h-5" />,
            content: (
                <p className="text-gray-700">
                    We use cookies, pixels, and similar tools for essential functions, analytics, and (with consent) advertising. You can manage preferences via your browser or our cookie banner. For details, see our separate Cookie Policy.
                </p>
            )
        },
        {
            id: 'children-privacy',
            title: "10. Children's Privacy",
            icon: <Shield className="w-5 h-5" />,
            content: (
                <p className="text-gray-700">
                    Our Services are not directed at children under 18 without guardian involvement. We do not knowingly process children's data without verifiable consent.
                </p>
            )
        },
        {
            id: 'changes',
            title: '11. Changes to This Privacy Policy',
            icon: <FileText className="w-5 h-5" />,
            content: (
                <p className="text-gray-700">
                    We may update this Policy to reflect changes in our practices or law. We will post the revised version here with an updated "Last updated" date. Significant changes will be notified via email or in-app notice.
                </p>
            )
        },
        {
            id: 'contact',
            title: '12. Contact Us',
            icon: <Mail className="w-5 h-5" />,
            content: (
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 border-2 border-orange-200 rounded-xl p-6">
                    <p className="mb-4 text-gray-700">For questions, rights requests, or complaints:</p>
                    <div className="space-y-3">
                        <div className="flex items-start gap-3">
                            <MapPin className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="font-bold text-gray-900">Aavastay</p>
                                <p className="text-sm text-gray-700">Bhopal, Madhya Pradesh, India</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Mail className="w-5 h-5 text-orange-600 flex-shrink-0" />
                            <a href="mailto:privacy@aavastay.com" className="text-orange-600 hover:text-orange-700 font-semibold underline">
                                privacy@aavastay.com
                            </a>
                        </div>
                        <div className="flex items-center gap-3">
                            <Phone className="w-5 h-5 text-orange-600 flex-shrink-0" />
                            <a href="tel:+919407175982" className="text-orange-600 hover:text-orange-700 font-semibold">
                                +91 9407175982
                            </a>
                        </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-orange-200">
                        <p className="text-sm text-gray-600">
                            <strong>Grievance Officer:</strong> Available via email above
                        </p>
                    </div>
                </div>
            )
        }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
            <Navbar />

            {/* Hero Section */}
            <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white py-16 sm:py-20 pt-20 sm:pt-24">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-center mb-6">
                        <div className="bg-white/20 backdrop-blur-sm p-4 rounded-2xl">
                            <Shield className="w-12 h-12 sm:w-16 sm:h-16" />
                        </div>
                    </div>
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-center mb-4">
                        Privacy Policy
                    </h1>
                    <p className="text-center text-orange-100 text-sm sm:text-base max-w-2xl mx-auto">
                        Last updated: January 22, 2026
                    </p>
                    <p className="text-center text-white/90 text-sm sm:text-base max-w-3xl mx-auto mt-4">
                        Your privacy matters to us. Learn how we collect, use, and protect your personal data.
                    </p>
                </div>
            </div>

            {/* Introduction */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8 mb-8">
                    <p className="text-gray-700 leading-relaxed mb-4">
                        Aavastay ("we", "us", "our") operates the Aavastay platform, including our website(s), mobile application(s), and related services (collectively, the "Services"). The Services provide hostel and student accommodation listings, role-based dashboards for admins, wardens, students, and other users, along with booking, management, communication, and related features.
                    </p>
                    <p className="text-gray-700 leading-relaxed mb-4">
                        We are committed to protecting your privacy and handling your personal data responsibly in compliance with applicable laws, including the <strong>Digital Personal Data Protection Act, 2023 ("DPDP Act")</strong> and rules thereunder in India. This Privacy Policy explains how we collect, use, store, share, and protect personal data when you use our Services.
                    </p>
                    <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-lg">
                        <p className="text-gray-800 font-semibold">
                            By using the Services, you consent to the practices described in this Privacy Policy. If you do not agree, please do not use the Services.
                        </p>
                    </div>
                </div>

                {/* Sections */}
                <div className="space-y-6">
                    {sections.map((section, index) => (
                        <div
                            key={section.id}
                            id={section.id}
                            className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8 hover:shadow-xl transition-shadow duration-300"
                        >
                            <div className="flex items-start gap-4 mb-4">
                                <div className="bg-orange-100 text-orange-600 p-3 rounded-xl flex-shrink-0">
                                    {section.icon}
                                </div>
                                <h2 className="text-xl sm:text-2xl font-black text-gray-900 leading-tight">
                                    {section.title}
                                </h2>
                            </div>
                            <div className="text-gray-700 leading-relaxed">
                                {section.content}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Closing Statement */}
                <div className="mt-12 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl shadow-xl p-8 text-center">
                    <Shield className="w-12 h-12 mx-auto mb-4" />
                    <h3 className="text-2xl font-black mb-3">Thank You for Trusting Aavastay</h3>
                    <p className="text-orange-100 max-w-2xl mx-auto">
                        We strive to handle your data with care and transparency. If you have any questions or concerns, please don't hesitate to reach out to us.
                    </p>
                    <div className="mt-6">
                        <Link
                            to="/contact"
                            className="inline-flex items-center gap-2 bg-white text-orange-600 px-6 py-3 rounded-full font-bold hover:bg-orange-50 transition-colors"
                        >
                            <Mail className="w-5 h-5" />
                            Contact Us
                        </Link>
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
};

export default PrivacyPolicy;
