import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles, Utensils, MessageSquare, CreditCard,
  FileText, Smartphone, BellRing, ArrowRight,
  ShoppingBag, Moon, Briefcase, Lock, CheckCircle2,
  ThumbsUp, Share2, Heart, DollarSign, Clock, MessageCircle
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
    <>
      <Seo
        title="Student Experience | AI Hostel & Verified PG Finder"
        description="Discover how AavaStay transforms student hostel living. Verified PG finder, AI hostel booking system, QR check-in, and student-friendly features for private accommodation."
        keywords="student hostel experience, verified PG finder, AI hostel booking, student accommodation app, AavaStay student life"
        canonicalPath="/student-experience"
      />
      <div className="min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 flex flex-col">
      <Seo
        title="Student Experience | AI Hostel & Verified PG Finder"
        description="Discover how AavaStay transforms student hostel living. Verified PG finder, AI hostel booking system, QR check-in, and student-friendly features for private accommodation."
        keywords="student hostel experience, verified PG finder, AI hostel booking, student accommodation app, AavaStay student life"
        canonicalPath="/student-experience"
      />
      <Navbar />

      <main className="flex-1 pt-32 pb-24">
        {/* Hero Section - Natural Human Hinglish */}
        <section className="max-w-7xl mx-auto px-6 mb-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-100 text-orange-700 font-bold text-sm mb-6 border border-orange-200"
          >
            <Sparkles size={16} />
            Aavastay Student Life
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl font-[1000] text-slate-900 tracking-tight mb-6 leading-tight"
          >
            Hostel Life Ab Full <br/>
            <span className="text-orange-600">Smooth & Super Chill</span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-slate-600 font-medium max-w-3xl mx-auto mb-8 leading-relaxed"
          >
            Rent payment, late-night pizza contri, purana cooler buy/sell, ya anonymous confessions—sab kuch ek app me. No random WhatsApp groups, 100% hostel vibes!
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button 
              onClick={() => navigate('/tenant-registration')}
              className="px-7 py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl shadow-sm transition-all active:scale-95 flex items-center gap-2"
            >
              Register as Tenant <ArrowRight size={18} />
            </button>
            <button 
              onClick={() => navigate('/login')}
              className="px-7 py-3.5 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl border border-slate-300 transition-all active:scale-95"
            >
              Sign In to App
            </button>
          </motion.div>
        </section>

        {/* 4 EXCLUSIVE COMMUNITY FEATURES SECTION */}
        <section className="max-w-7xl mx-auto px-6 mb-24">
          <div className="mb-12 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-orange-600 bg-orange-100 px-3 py-1 rounded-md">Real Hostel Features</span>
            <h2 className="text-3xl md:text-4xl font-[1000] text-slate-900 tracking-tight mt-2 mb-3">Hostel Community Super-Features 🚀</h2>
            <p className="text-slate-600 font-medium text-base max-w-2xl mx-auto">
              Sirf basic rent ya complaints nahi, ye hain 4 special features jo aapki rozmarra ki hostel life ko asli me chill banate hain.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Feature 1: Anonymous Confessions */}
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:border-orange-300 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
                    <MessageSquare size={24} strokeWidth={2.5} />
                  </div>
                  <span className="text-xs font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-full border border-slate-200">100% Secret Identity</span>
                </div>
                
                <h3 className="text-2xl font-[1000] text-slate-900 mb-3 tracking-tight">1. Anonymous Confession Box 🤫</h3>
                <p className="text-slate-600 font-medium text-sm leading-relaxed mb-6">
                  Jo baat official hostel group me bolne me darr lagta hai, wo yahan bina naam bataye post kar do! Late-night campus gossip ho, warden rules ka funny rant, ya kisi ki playlist ki taarif—sab secretly bol sakte ho.
                </p>
              </div>

              {/* Real Human UI Mock Box */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
                  <span className="text-orange-600 font-extrabold">#HostelConfession #308</span>
                  <span>15 mins ago</span>
                </div>
                <p className="text-sm font-semibold text-slate-800 italic mb-3 leading-snug">
                  "A1 Block Floor 2 walon, raat ko 2 baje speakers pe 'O Sethji' bajana kab band karoge bhai?? Kal subah 9 baje sessional exam hai mera 😭🙏 (waise song choice mast hai bro)"
                </p>
                <div className="flex items-center gap-4 text-xs font-bold text-slate-500 border-t border-slate-200 pt-3">
                  <span className="flex items-center gap-1 text-orange-600"><ThumbsUp size={14} /> 34 Agree</span>
                  <span className="flex items-center gap-1"><MessageCircle size={14} /> 12 Comments</span>
                </div>
              </div>
            </div>

            {/* Feature 2: Hostel Marketplace */}
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:border-orange-300 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
                    <ShoppingBag size={24} strokeWidth={2.5} />
                  </div>
                  <span className="text-xs font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-full border border-slate-200">City-Wise Market</span>
                </div>
                
                <h3 className="text-2xl font-[1000] text-slate-900 mb-3 tracking-tight">2. Hostel Marketplace (City-Wise) 🛍️</h3>
                <p className="text-slate-600 font-medium text-sm leading-relaxed mb-6">
                  Semester end hone par ghar jaate waqt cooler, books, ya study lamp carry nahi kar sakte? Apne sheher (Kota, Delhi, Pune etc.) ke baaki hostelers ke saath directly buy/sell karo. Seniors se sasta stuff lo aur apna purana saman cash me badlo.
                </p>
              </div>

              {/* Real Human UI Mock Box */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="text-[10px] font-extrabold text-orange-600 uppercase tracking-wider">Kota Market • Room 302</span>
                    <h4 className="text-sm font-bold text-slate-900">Bajaj 25L Air Cooler + Iron Stand</h4>
                  </div>
                  <span className="text-base font-[1000] text-slate-900 bg-orange-100 text-orange-700 px-2.5 py-1 rounded-lg">₹850</span>
                </div>
                <p className="text-xs font-medium text-slate-600 mb-3 leading-relaxed">
                  "Pass out ho raha hu isiliye jaldi nikalna hai. Motor ekdum mast chal rahi hai, chill hawa deta hai. Pick up from Landmark City."
                </p>
                <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-xs font-bold">
                  <span className="text-slate-600">Verified Hosteler</span>
                  <span className="text-orange-600 hover:underline">Direct Message Seller →</span>
                </div>
              </div>
            </div>

            {/* Feature 3: Night Owl Contri */}
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:border-orange-300 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
                    <Moon size={24} strokeWidth={2.5} />
                  </div>
                  <span className="text-xs font-bold bg-orange-100 text-orange-700 px-3 py-1 rounded-full border border-orange-200">Late-Night Pooling</span>
                </div>
                
                <h3 className="text-2xl font-[1000] text-slate-900 mb-3 tracking-tight">3. Night Owl (Late-Night Pool Orders) 🦉🍕</h3>
                <p className="text-slate-600 font-medium text-sm leading-relaxed mb-6">
                  Raat ko 1:30 baje sessional padhte waqt bhook lagi hai par Zomato/Swiggy ka heavy delivery fees akele nahi bharna? Night Owl pe pool lagao! Hostel ke baaki bhookhe dost add honge, Fir ikattha mangao and split krke khao.
                </p>
              </div>

              {/* Real Human UI Mock Box */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    🌯 Kadhai Paneer and Butter Naan (Golu ka Dhaba)
                  </span>
                  <span className="text-[10px] font-extrabold bg-orange-600 text-white px-2 py-0.5 rounded">Active</span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-3">
                  <span>Joined: 4 Students</span>
                  <span>Delivery Fee: <strong className="text-orange-600">₹10/person (₹40 Saved)</strong></span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-3">
                  <div className="bg-orange-600 h-full w-[80%] rounded-full"></div>
                </div>
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-500">Auto-Order at 1:45 AM</span>
                  <span className="text-orange-600">Join Pool & Split →</span>
                </div>
              </div>
            </div>

            {/* Feature 4: Micro Jobs */}
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm hover:border-orange-300 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
                    <Briefcase size={24} strokeWidth={2.5} />
                  </div>
                  <span className="text-xs font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-full border border-slate-200">Pocket Money</span>
                </div>
                
                <h3 className="text-2xl font-[1000] text-slate-900 mb-3 tracking-tight">4. Micro Jobs & Campus Gigs 💼✨</h3>
                <p className="text-slate-600 font-medium text-sm leading-relaxed mb-6">
                  Reel shoot karwani hai, aesthetic Notion notes design karwane hain, ya presentation styling chahiye? Small gigs post karo ya accept karo. Apni skills use karke mast daily pocket money earn karo!
                </p>
              </div>

              {/* Real Human Aesthetic UI Mock Box */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="text-[10px] font-extrabold text-orange-600 uppercase tracking-wider">Creative Gig • High Demand</span>
                    <h4 className="text-sm font-bold text-slate-900">Aesthetic Sunset Reel & Portrait Shoot 📸✨</h4>
                  </div>
                  <span className="text-base font-[1000] text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">₹450</span>
                </div>
                <p className="text-xs font-medium text-slate-600 mb-3 leading-relaxed">
                  "Need someone with iPhone 15 Pro / DSLR for 30-min terrace portrait shoot @ 5:30 PM sunset + quick CapCut color grading."
                </p>
                <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-xs font-bold">
                  <span className="text-slate-600">Posted by Ananya From Neha Girls Hostel</span>
                  <span className="text-orange-600 hover:underline">Accept Gig & Earn →</span>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* DAILY ESSENTIALS UTILITIES SECTION (Natural Hinglish) */}
        <section className="bg-white py-20 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-14">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-3 py-1 rounded-md">Daily Essentials</span>
              <h2 className="text-2xl md:text-3xl font-[1000] text-slate-900 tracking-tight mt-2 mb-2">Rozmarra ke Daily Utilities 🛠️</h2>
              <p className="text-slate-600 font-medium text-sm md:text-base max-w-2xl mx-auto">
                Hostel me rehne ke liye jo zaroori kaam hote hain—rent payment, complaint, mess, gate pass—sab app se instant ho jate hain.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              
              {/* Rent Records */}
              <div className="bg-slate-50 p-7 rounded-2xl border border-slate-200 hover:border-orange-300 transition-colors">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-5 border border-slate-200">
                  <CreditCard className="text-orange-600" size={22} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Transparent Rent & Dues</h3>
                <p className="text-slate-600 font-medium text-xs leading-relaxed">
                  Monthly rent breakdown, deposit refund, aur pending dues clear dikhte hain. Online pay karo aur instant digital receipt download karo.
                </p>
              </div>

              {/* Complaints */}
              <div className="bg-slate-50 p-7 rounded-2xl border border-slate-200 hover:border-orange-300 transition-colors">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-5 border border-slate-200">
                  <Utensils className="text-orange-600" size={22} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Quick Repair Tickets</h3>
                <p className="text-slate-600 font-medium text-xs leading-relaxed">
                  Pankha kharab ho ya Wi-Fi disconnected? Photo attach karke ticket lagao. Jab warden fix kar dega tab status Update ho jayega.
                </p>
              </div>

              {/* Mess Menu */}
              <div className="bg-slate-50 p-7 rounded-2xl border border-slate-200 hover:border-orange-300 transition-colors">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-5 border border-slate-200">
                  <Utensils className="text-orange-600" size={22} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Daily Mess Schedule</h3>
                <p className="text-slate-600 font-medium text-xs leading-relaxed">
                  Aapke hostel ka weekly breakfast, lunch aur dinner menu app me live rehta hai. Khana kaisa bana tha uska feedback bhi de sakte ho.
                </p>
              </div>

              {/* Agreements */}
              <div className="bg-slate-50 p-7 rounded-2xl border border-slate-200 hover:border-orange-300 transition-colors">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-5 border border-slate-200">
                  <FileText className="text-orange-600" size={22} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Digital Rent Agreement</h3>
                <p className="text-slate-600 font-medium text-xs leading-relaxed">
                  Apna signed rent agreement aur hostel rules kisi bhi waqt online dekho. Physical documents kho jaane ka koi tension nahi.
                </p>
              </div>

              {/* Leave Pass */}
              <div className="bg-slate-50 p-7 rounded-2xl border border-slate-200 hover:border-orange-300 transition-colors">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-5 border border-slate-200">
                  <Smartphone className="text-orange-600" size={22} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Gate & Leave Passes</h3>
                <p className="text-slate-600 font-medium text-xs leading-relaxed">
                  Home leave ya night-out ke liye online pass apply karo. Warden approve karega aur main gate par QR code scan karke exit karo.
                </p>
              </div>

              {/* Notices */}
              <div className="bg-slate-50 p-7 rounded-2xl border border-slate-200 hover:border-orange-300 transition-colors">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-5 border border-slate-200">
                  <BellRing className="text-orange-600" size={22} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Instant Notices & Alerts</h3>
                <p className="text-slate-600 font-medium text-xs leading-relaxed">
                  Warden ke koi bhi zaroori announcements ya maintenance updates sidhe aapke phone par push notification me aayenge.
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* FINAL CTA SECTION (Hinglish) */}
        <section className="max-w-7xl mx-auto px-6 py-20 text-center">
          <div className="bg-slate-900 rounded-3xl p-8 md:p-14 border border-slate-800 text-white">
            <h2 className="text-3xl md:text-5xl font-[1000] text-white tracking-tight mb-4">
              Apni Hostel Life Ko Smart & Chill Karo! 🚀
            </h2>
            <p className="text-slate-300 font-medium text-sm md:text-base max-w-xl mx-auto mb-8">
              Agar aapka hostel Aavastay dwara powered hai, toh abhi sign up karke apne portal me enter karo!
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={() => navigate('/tenant-registration')}
                className="px-7 py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl transition-all active:scale-95 flex items-center gap-2 shadow-sm"
              >
                Register as Tenant
              </button>
              <button 
                onClick={() => navigate('/login')}
                className="px-7 py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl border border-slate-700 transition-all active:scale-95 flex items-center gap-2"
              >
                Sign In to Portal
              </button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      </div>
    </>
  );
}
