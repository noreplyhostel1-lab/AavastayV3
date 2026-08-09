import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles, Utensils, MessageSquare, CreditCard,
  FileText, Smartphone, BellRing, ArrowRight,
  ShoppingBag, Moon, Briefcase, ThumbsUp, MessageCircle, ShieldCheck,
  Gift
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

export default function StudentExperiencePage() {
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-orange-200 selection:text-orange-800 flex flex-col overflow-x-hidden">
      <Seo
        title="Student Experience | AI Hostel & Verified PG Finder"
        description="Discover the ultimate student living experience with AavaStay. Verified PG finder, AI hostel booking, digital rent payments, and exclusive campus communities."
        keywords="student hostel experience, verified PG finder, AI hostel booking, student accommodation app, AavaStay community"
        canonicalPath="/student-experience"
      />
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION: Asymmetric Two-Column Layout */}
        <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
            {/* Left Column: Typography */}
            <div className="max-w-2xl">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-50 border border-orange-100 shadow-sm text-orange-700 font-bold text-xs sm:text-sm mb-8"
              >
                <Sparkles size={16} className="text-orange-500" />
                Made strictly for Students
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="text-4xl sm:text-6xl lg:text-[4.5rem] font-black text-slate-900 tracking-tight leading-[1.05] mb-6"
              >
                Your Hostel Life. <br />
                <span className="text-orange-600">Reimagined.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-lg sm:text-xl text-slate-600 font-medium mb-10 leading-relaxed"
              >
                Experience the easiest way to live on campus. Pay rent, eat, complain, and hang out—all through one incredibly seamless app.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex flex-col sm:flex-row items-center gap-4"
              >
                <button
                  onClick={() => navigate('/tenant-registration')}
                  className="w-full sm:w-auto px-8 py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-base rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] transition-all transform hover:-translate-y-1 flex items-center justify-center gap-2"
                >
                  Find Accommodation <ArrowRight size={18} />
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-slate-50 text-slate-900 font-bold text-base rounded-2xl shadow-sm border border-slate-200 transition-all transform hover:-translate-y-1"
                >
                  Sign In
                </button>
              </motion.div>
            </div>

            {/* Right Column: Floating UI Cards */}
            <div className="relative hidden lg:block h-[500px]">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-orange-400/15 blur-3xl rounded-full -z-10" />
              
              <motion.div 
                initial={{ opacity: 0, x: 50, y: -20 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.7, delay: 0.2 }}
                className="absolute top-10 right-4 xl:right-10 w-64 bg-white p-5 rounded-3xl shadow-[0_20px_40px_rgba(0,0,0,0.08)] border border-slate-100 z-20"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600"><ShieldCheck size={20} /></div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Gate Pass</div>
                    <div className="text-xs font-bold text-emerald-600">Approved</div>
                  </div>
                </div>
                <div className="w-full h-24 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs font-bold border-dashed">
                  [ QR Code Hologram ]
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, x: 30, y: 40 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.7, delay: 0.4 }}
                className="absolute bottom-16 left-0 xl:-left-10 w-72 bg-white p-5 rounded-3xl shadow-[0_20px_40px_rgba(0,0,0,0.08)] border border-slate-100 z-30"
              >
                <div className="text-xs font-bold text-orange-500 mb-2 uppercase tracking-wide">Rent Receipt</div>
                <div className="text-3xl font-black text-slate-900 mb-1">₹8,500</div>
                <div className="text-xs font-medium text-slate-500 mb-4">Paid on 4th Aug via UPI</div>
                <button className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm rounded-xl transition-colors">Download PDF</button>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.6 }}
                className="absolute top-1/2 right-1/4 translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-orange-500 rounded-2xl shadow-[0_15px_30px_rgba(249,115,22,0.3)] flex items-center justify-center z-10"
              >
                <Sparkles className="text-white w-10 h-10" />
              </motion.div>
            </div>
          </div>
        </section>

        {/* BENTO BOX UI: Community Features */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="mb-12 sm:mb-16">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-4 text-center">
              Built for Community.
            </h2>
            <p className="text-lg text-slate-600 font-medium max-w-2xl mx-auto text-center">
              A suite of exclusive features designed to bring your hostel together and make campus life infinitely better.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 auto-rows-auto md:auto-rows-[280px] lg:auto-rows-[300px]">
            
            {/* 1. Anonymous Confessions (Spans 2 cols) */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5 }}
              className="md:col-span-2 bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col justify-between overflow-hidden relative group"
            >
              <div className="relative z-10 max-w-md">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mb-6">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3">Anonymous Confessions</h3>
                <p className="text-slate-600 font-medium leading-relaxed">
                  Share campus gossip, rate the mess food, or post a crush confession. 100% anonymous, safe, and wildly entertaining.
                </p>
              </div>

              {/* Decorative Mockup */}
              <div className="absolute right-[-10%] bottom-[-20%] md:right-8 md:bottom-[-40px] w-full max-w-[280px] bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-lg transform rotate-[-5deg] group-hover:rotate-0 transition-transform duration-500">
                <div className="flex justify-between items-center mb-3">
                  <div className="w-16 h-2 bg-slate-200 rounded-full" />
                  <div className="w-8 h-2 bg-slate-200 rounded-full" />
                </div>
                <p className="text-sm font-semibold text-slate-700 italic mb-4">
                  "Whoever keeps playing jazz at 2 AM in Block B... please don't stop. It's actually helping me study."
                </p>
                <div className="flex gap-4 border-t border-slate-200 pt-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-orange-500"><ThumbsUp size={14} /> 42</div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400"><MessageCircle size={14} /> 5</div>
                </div>
              </div>
            </motion.div>

            {/* 2. Campus Market (Spans 1 col) */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center mb-6">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-3">Campus Market</h3>
                <p className="text-slate-600 font-medium leading-relaxed text-sm">
                  Buy, sell, or trade textbooks, coolers, and electronics directly with verified students in your city.
                </p>
              </div>
            </motion.div>

            {/* 3. Interactive Mess Menu (Spans 1 col) */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-orange-50 rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-orange-100 flex flex-col justify-between relative overflow-hidden group"
            >
              <div className="relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-white text-orange-600 flex items-center justify-center mb-6 shadow-sm">
                  <Utensils className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-3">Live Mess Menu</h3>
                <p className="text-slate-600 font-medium leading-relaxed text-sm">
                  Never guess what's for dinner. View daily menus, skip meals to save money, and rate the food instantly.
                </p>
              </div>
            </motion.div>

            {/* 4. Student Gigs (Spans 2 cols) */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="md:col-span-2 bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col md:flex-row items-center gap-8 justify-between overflow-hidden"
            >
              <div className="flex-1">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mb-6">
                  <Briefcase className="w-6 h-6" />
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3">Micro Jobs & Gigs</h3>
                <p className="text-slate-600 font-medium leading-relaxed">
                  Need a photographer for a sunset reel? Or a designer for a presentation? Post micro-jobs and hire talented peers, or offer your own skills to earn pocket money.
                </p>
              </div>
              <div className="w-full md:w-auto shrink-0 bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-sm hidden sm:block">
                <div className="text-xs font-bold text-indigo-500 uppercase tracking-wider mb-1">New Gig</div>
                <div className="text-sm font-bold text-slate-900 mb-3">Video Editing for YouTube</div>
                <div className="flex items-center justify-between gap-6">
                  <span className="text-xs font-medium text-slate-500">By Sarah • Block A</span>
                  <span className="text-sm font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">₹500</span>
                </div>
              </div>
            </motion.div>

            {/* 5. Referral Rewards (Spans 2 cols) */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="md:col-span-2 bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.1)] border border-slate-700 flex flex-col md:flex-row items-center gap-8 justify-between overflow-hidden relative"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/20 rounded-full blur-[80px]" />
              <div className="flex-1 relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-orange-500/20 text-orange-400 flex items-center justify-center mb-6 border border-orange-500/30">
                  <Gift className="w-6 h-6" />
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white mb-3">Referral Earning</h3>
                <p className="text-slate-300 font-medium leading-relaxed">
                  Bring your friends to Aavastay and earn flat cash rewards for every successful booking. Share your unique code and watch your wallet grow.
                </p>
              </div>
              <div className="relative z-10 shrink-0 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 w-full md:w-auto">
                <div className="text-xs font-medium text-slate-300 mb-1">Your Earnings</div>
                <div className="text-3xl font-black text-white mb-3">₹4,500</div>
                <button className="w-full py-2 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm rounded-xl transition-colors shadow-lg shadow-orange-500/25">Withdraw</button>
              </div>
            </motion.div>

            {/* 6. Night Owl (Spans 1 col) */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col justify-between overflow-hidden relative group"
            >
              <div className="relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Moon className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-3">Night Owl Pools</h3>
                <p className="text-slate-600 font-medium leading-relaxed text-sm">
                  Craving midnight pizza? Start a food pool with hostel mates and split hefty delivery fees.
                </p>
              </div>
            </motion.div>

          </div>
        </section>

        {/* DAILY ESSENTIALS GRID (Minimalist) */}
        <section className="bg-white border-t border-slate-100 py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-12 sm:mb-16 text-center">
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-4">
                Your Daily Toolkit.
              </h2>
              <p className="text-lg text-slate-600 font-medium max-w-2xl mx-auto">
                Manage your entire accommodation experience without ever leaving your room.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {[
                { icon: CreditCard, title: "Digital Rent Payments", desc: "Pay rent seamlessly via UPI, Cards, or Net Banking. Download instant invoices." },
                { icon: Utensils, title: "Maintenance Tickets", desc: "Broken fan? Leaking tap? Snap a photo, raise a ticket, and track its resolution status live." },
                { icon: FileText, title: "Digital Documents", desc: "Access your signed rent agreements, house rules, and KYC documents securely at any time." },
                { icon: ShieldCheck, title: "Secure Gate Passes", desc: "Apply for leave or night-out passes digitally. Scan your dynamic QR code for entry and exit." },
                { icon: BellRing, title: "Push Announcements", desc: "Receive instant notifications for important hostel updates, maintenance downtime, or events." }
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                  className="group flex flex-col bg-slate-50 hover:bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 hover:border-slate-200 shadow-sm hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition-all duration-300"
                >
                  <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                    <item.icon className="text-slate-700" size={20} strokeWidth={2.5} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-slate-500 font-medium text-sm leading-relaxed">
                    {item.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA: Minimalist & Clean */}
        <section className="bg-slate-50 py-20 sm:py-32">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight mb-6">
              Ready to upgrade your campus life?
            </h2>
            <p className="text-lg text-slate-600 font-medium mb-10 max-w-2xl mx-auto">
              Join thousands of students who have already switched to a smarter, safer, and more connected living experience.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => navigate('/tenant-registration')}
                className="w-full sm:w-auto px-8 py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold text-base rounded-2xl shadow-[0_8px_30px_rgba(249,115,22,0.25)] transition-all transform hover:-translate-y-1"
              >
                Find Accommodation
              </button>
              <button
                onClick={() => navigate('/login')}
                className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-slate-100 text-slate-900 font-bold text-base rounded-2xl shadow-sm border border-slate-200 transition-all transform hover:-translate-y-1"
              >
                Sign In to Portal
              </button>
            </div>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
