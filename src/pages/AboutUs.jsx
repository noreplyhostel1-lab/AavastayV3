import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Users, Shield, Home, CheckCircle, Mail, Phone, Globe, Sparkles, Target, TrendingUp, MessageCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

const AboutUs = () => {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const features = [
        {
            icon: <Users className="w-6 h-6" />,
            title: "For Students & Seekers",
            description: "Browse verified hostels with real photos, clear details on rooms, food, rules, fees, and actual reviews from other residents. Search easily, book securely, pay online, and get all your updates in one spot—no more endless calls or surprises when you arrive."
        },
        {
            icon: <Shield className="w-6 h-6" />,
            title: "For Wardens & Managers",
            description: "A full hostel management system that makes daily operations easier: automated rent collection, complaint tracking, attendance, QR-based leave & visitor systems, finance tools, inventory management, and instant announcements."
        }
    ];

    const capabilities = [
        "Automated rent collection with reminders and secure online payments",
        "Quick complaint logging and tracking so issues get fixed faster",
        "Attendance tracking (daily check-ins, who's present or absent)",
        "QR-based leave system — students request, parents/guardians approve easily, wardens get notified",
        "QR-based visitor pass system — generate passes on the spot, track entries/exits securely",
        "Basic finance tools — track hostel income, expenses, staff salaries",
        "Inventory management — keep tabs on beds, furniture, mess supplies",
        "Pre-booking and room allocation handling",
        "Announcements and notices — push important updates to everyone instantly"
    ];

    const values = [
        {
            icon: <Heart className="w-6 h-6" />,
            title: "People First",
            description: "Whether you're paying rent or collecting it, we always put people first."
        },
        {
            icon: <Shield className="w-6 h-6" />,
            title: "Transparent & Honest",
            description: "No hidden fees, clear rules, honest listings and reports."
        },
        {
            icon: <CheckCircle className="w-6 h-6" />,
            title: "Building Trust",
            description: "Verified places, careful data handling, and quick support when you reach out."
        },
        {
            icon: <Sparkles className="w-6 h-6" />,
            title: "Simple & Human",
            description: "We're not robots; we reply personally, admit when we mess up, and keep improving."
        },
        {
            icon: <Home className="w-6 h-6" />,
            title: "Creating Belonging",
            description: "A good hostel is more than walls—it's where you make friends, study late, and feel okay being away from home."
        }
    ];

    return (
        <>
            <Seo
                title="About AavaStay | AI Private Student Hostel Management Software"
                description="Learn about AavaStay - the AI-powered private student hostel accommodation software that helps students find verified PGs and hostels easily. Discover our student hostel management software mission."
                keywords="about AavaStay, student hostel management software, verified PG finder, private hostel accommodation, AI hostel booking system"
                canonicalPath="/aboutus"
            />
            <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
                <Navbar />

            {/* Hero Section */}
            <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white py-16 sm:py-20 pt-20 sm:pt-24">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-center mb-6">
                        <div className="bg-white/20 backdrop-blur-sm p-4 rounded-2xl">
                            <Heart className="w-12 h-12 sm:w-16 sm:h-16" />
                        </div>
                    </div>
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-center mb-4">
                        About Us
                    </h1>
                    <p className="text-center text-white/90 text-base sm:text-lg max-w-3xl mx-auto leading-relaxed">
                        Simplifying hostel life, one kind step at a time.
                    </p>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

                {/* Our Story */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8 mb-8">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-orange-100 text-orange-600 p-3 rounded-xl">
                            <MessageCircle className="w-6 h-6" />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-gray-900">Our Story</h2>
                    </div>

                    <div className="space-y-4 text-gray-700 leading-relaxed">
                        <p>
                            We're just a small team from Chhattisgarh who genuinely wanted to make things a little easier for everyone involved in hostel life. Whether it's a student far from home trying to settle in, a warden handling a million small things every day, or a hostel owner trying to keep everything running smoothly without losing sleep—we've seen (and felt) how tough it can get.
                        </p>
                        <p>
                            That's why we created <span className="font-bold text-orange-600">Aavastay</span>: not to be the flashiest platform out there, but to quietly solve real, everyday problems with simple, honest tools.
                        </p>
                        <p>
                            We started because we know hostel management isn't just about beds and rent—it's about people feeling safe, supported, and at home while they study, work, or grow. Moving cities for education or a job, dealing with paperwork, chasing payments, tracking who's in or out, handling complaints at odd hours... it adds up. We wanted to lighten that load for everyone—students, wardens, managers, admins, and owners alike.
                        </p>
                    </div>
                </div>

                {/* What Aavastay Really Is */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8 mb-8">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-orange-100 text-orange-600 p-3 rounded-xl">
                            <Target className="w-6 h-6" />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-gray-900">What Aavastay Really Is</h2>
                    </div>

                    <p className="text-gray-700 leading-relaxed mb-6">
                        Aavastay is a complete hostel management and listing platform that helps with both finding the right place and running it day-to-day.
                    </p>

                    {/* Feature Cards */}
                    <div className="grid sm:grid-cols-2 gap-6 mb-8">
                        {features.map((feature, index) => (
                            <div key={index} className="bg-gradient-to-br from-orange-50 to-amber-50 border-2 border-orange-200 rounded-xl p-6">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="bg-orange-600 text-white p-2 rounded-lg">
                                        {feature.icon}
                                    </div>
                                    <h3 className="text-lg font-black text-gray-900">{feature.title}</h3>
                                </div>
                                <p className="text-sm text-gray-700 leading-relaxed">
                                    {feature.description}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Capabilities List */}
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-6">
                        <h3 className="text-lg font-black text-gray-900 mb-4">Complete Management Features:</h3>
                        <div className="grid sm:grid-cols-2 gap-3">
                            {capabilities.map((capability, index) => (
                                <div key={index} className="flex items-start gap-2">
                                    <CheckCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                                    <p className="text-sm text-gray-700 leading-snug">{capability}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mt-6 bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-lg">
                        <p className="text-gray-800 leading-relaxed">
                            Everything lives in simple, role-based dashboards: students see what they need, wardens handle operations smoothly, owners get the big-picture view without digging through files.
                        </p>
                    </div>

                    <p className="mt-6 text-gray-700 leading-relaxed italic">
                        We didn't build this to favor just one side—we built it to bring balance. When the hostel runs better, students feel more comfortable. When students are happy, occupancy stays high and owners breathe easier. It's all connected.
                    </p>
                </div>

                {/* Where We Come From */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8 mb-8">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-orange-100 text-orange-600 p-3 rounded-xl">
                            <TrendingUp className="w-6 h-6" />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-gray-900">Where We Come From & How We Grow</h2>
                    </div>

                    <div className="space-y-4 text-gray-700 leading-relaxed">
                        <p>
                            We're proudly based in <span className="font-bold text-orange-600">Chhattisgarh</span>, but we're here for hostels and students anywhere in India—Raipur, Bilaspur, Nagpur, Delhi, Pune, Bangalore, you name it.
                        </p>
                        <p>
                            We started small, talking to real people: students who hated broker hassles, wardens buried in registers, owners tired of cash-only chaos. Every feature came from those honest chats. We're still a growing team, learning every single day from your feedback, fixing things when they break, and adding what actually helps.
                        </p>
                    </div>
                </div>

                {/* Our Values */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8 mb-8">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-orange-100 text-orange-600 p-3 rounded-xl">
                            <Sparkles className="w-6 h-6" />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-gray-900">What Keeps Us Going</h2>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {values.map((value, index) => (
                            <div key={index} className="bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-200 rounded-xl p-5">
                                <div className="bg-orange-600 text-white p-2.5 rounded-lg inline-block mb-3">
                                    {value.icon}
                                </div>
                                <h3 className="text-base font-black text-gray-900 mb-2">{value.title}</h3>
                                <p className="text-sm text-gray-700 leading-relaxed">{value.description}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Closing Message */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8 mb-8">
                    <p className="text-gray-700 leading-relaxed mb-4">
                        We're not claiming to be perfect or the biggest. We're just committed to doing this right—one easier day, one happier resident, one smoother hostel at a time.
                    </p>
                    <p className="text-gray-700 leading-relaxed">
                        If you're a student searching for your next stay, a warden juggling too much, or an owner wanting better control—come try us. We'd be really grateful to help.
                    </p>
                </div>

                {/* Contact CTA */}
                <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl shadow-xl p-8 sm:p-10">
                    <div className="text-center mb-8">
                        <Heart className="w-12 h-12 mx-auto mb-4" />
                        <h3 className="text-2xl sm:text-3xl font-black mb-3">Let's Connect</h3>
                        <p className="text-orange-100 max-w-2xl mx-auto leading-relaxed">
                            Questions, ideas, feedback, or partnership thoughts? Write to us—we read every single message.
                        </p>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
                        <a
                            href="mailto:hello@aavastay.com"
                            className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4 hover:bg-white/20 transition-all group"
                        >
                            <Mail className="w-6 h-6 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                            <p className="text-sm font-bold text-center">hello@aavastay.com</p>
                        </a>
                        <a
                            href="tel:+919407175982"
                            className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4 hover:bg-white/20 transition-all group"
                        >
                            <Phone className="w-6 h-6 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                            <p className="text-sm font-bold text-center">+91 9407175982</p>
                        </a>
                        <a
                            href="https://www.aavastay.com"
                            className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4 hover:bg-white/20 transition-all group"
                        >
                            <Globe className="w-6 h-6 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                            <p className="text-sm font-bold text-center">www.aavastay.com</p>
                        </a>
                    </div>

                    <div className="text-center mt-8 pt-8 border-t border-white/20">
                        <p className="text-orange-100 text-lg mb-2">Thanks for being here. It means a lot.</p>
                        <p className="text-white font-black text-xl">Your friends at Aavastay ❤️</p>
                    </div>
                </div>
            </div>

            <Footer />
            </div>
        </>
    );
};

export default AboutUs;
