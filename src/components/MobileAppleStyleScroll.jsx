import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wallet,
  ShieldCheck,
  ClipboardList,
  Smartphone,
  BedDouble,
  Building2,
  FileText,
  Megaphone,
  Utensils
} from 'lucide-react';
import WardenOpsMockup from './WardenOpsMockup';

export default function MobileAppleStyleScroll() {
  const [activeFeature, setActiveFeature] = useState(0);

  const mockups = [
    // 0: Financials
    <div key="0" className="w-full max-w-sm space-y-4">
      <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex justify-between items-center">
        <div>
          <div className="text-sm font-medium text-slate-500">Total Revenue</div>
          <div className="text-2xl font-bold text-slate-900">₹4,52,000</div>
        </div>
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">+12%</div>
      </div>
      <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="text-sm font-bold text-slate-900 mb-4">Recent Transactions</div>
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-100" />
                <div className="space-y-2">
                  <div className="w-24 h-2 bg-slate-200 rounded-full" />
                  <div className="w-16 h-1.5 bg-slate-100 rounded-full" />
                </div>
              </div>
              <div className="w-16 h-2 bg-emerald-200 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>,

    // 1: Security
    <div key="1" className="w-48 h-[280px] sm:w-56 sm:h-[330px] shrink-0 bg-white rounded-[1.5rem] shadow-[0_15px_40px_rgb(0,0,0,0.08)] border-[5px] border-slate-900 p-4 relative overflow-hidden flex flex-col items-center justify-between">
      <div className="w-12 h-3 bg-slate-900 absolute top-0 left-1/2 -translate-x-1/2 rounded-b-xl z-20" />
      <div className="mt-6 flex flex-col items-center">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <div className="text-sm font-bold text-slate-900">Rahul Kumar</div>
        <div className="text-[10px] text-slate-500 font-medium">Room 204 • Paid</div>
      </div>
      <div className="w-full bg-slate-50 rounded-xl p-3 border border-slate-100">
        <div className="w-full h-24 bg-white rounded-lg flex items-center justify-center">
          <div className="w-16 h-16 rounded-xl bg-slate-900 flex items-center justify-center">
            <div className="w-12 h-12 border-2 border-white/20 rounded-lg relative">
              <div className="absolute top-1 left-1 w-2 h-2 border-t-2 border-l-2 border-white" />
              <div className="absolute top-1 right-1 w-2 h-2 border-t-2 border-r-2 border-white" />
              <div className="absolute bottom-1 left-1 w-2 h-2 border-b-2 border-l-2 border-white" />
              <div className="absolute bottom-1 right-1 w-2 h-2 border-b-2 border-r-2 border-white" />
            </div>
          </div>
        </div>
      </div>
    </div>,

    // 2: Capacity
    <div key="2" className="w-full max-w-sm space-y-4">
      <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] relative overflow-hidden">
        <div className="flex justify-between items-center mb-4 relative z-10">
          <div className="font-bold text-slate-900">Live Capacity</div>
          <div className="px-3 py-1 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-full">85% Full</div>
        </div>
        <div className="flex gap-2 relative z-10">
          <div className="h-2 flex-grow bg-emerald-500 rounded-full" />
          <div className="h-2 flex-grow bg-emerald-500 rounded-full" />
          <div className="h-2 flex-grow bg-emerald-500 rounded-full" />
          <div className="h-2 flex-grow bg-orange-400 rounded-full" />
          <div className="h-2 flex-grow bg-slate-100 rounded-full" />
        </div>
      </div>
      <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
        <div className="font-bold text-slate-900 mb-4 text-sm">Room Categories</div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3"><div className="w-2 h-2 rounded-full bg-emerald-500" /><span className="text-sm font-medium text-slate-600">Single</span></div>
            <div className="text-sm font-bold text-slate-900">12/15</div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3"><div className="w-2 h-2 rounded-full bg-emerald-500" /><span className="text-sm font-medium text-slate-600">Double</span></div>
            <div className="text-sm font-bold text-slate-900">28/30</div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3"><div className="w-2 h-2 rounded-full bg-slate-300" /><span className="text-sm font-medium text-slate-600">Triple</span></div>
            <div className="text-sm font-bold text-slate-900">10/40</div>
          </div>
        </div>
      </div>
    </div>,

    // 3: WardenOps
    <WardenOpsMockup key="3" />,

    // 4: Confessions
    <div key="4" className="w-48 h-[270px] sm:w-56 sm:h-[320px] shrink-0 bg-white rounded-[1.5rem] shadow-[0_15px_40px_rgb(0,0,0,0.06)] border-[4px] border-slate-900 p-3 flex flex-col relative overflow-hidden">
      <div className="w-12 h-3 bg-slate-900 absolute top-0 left-1/2 -translate-x-1/2 rounded-b-xl z-20" />
      <div className="mt-4 mb-3 flex items-center justify-between px-1">
        <div className="font-bold text-slate-900 text-sm">Confessions</div>
        <div className="w-5 h-5 rounded-full bg-orange-100 flex items-center justify-center"><div className="w-1 h-1 bg-orange-600 rounded-full" /></div>
      </div>
      <div className="flex-1 space-y-3 overflow-hidden">
        {[1, 2].map((i) => (
          <div key={i} className="bg-slate-50 rounded-xl p-3 border border-slate-100 relative">
            <div className="absolute top-2 right-2 px-2 py-0.5 bg-white text-slate-400 text-[8px] font-bold rounded-md shadow-sm">Anonymous</div>
            <div className="w-8 h-8 rounded-full bg-slate-200 mb-2 flex items-center justify-center">
              <div className="w-4 h-4 bg-slate-300 rounded-full" />
            </div>
            <div className="space-y-1.5">
              <div className="w-full h-1.5 bg-slate-200 rounded-full" />
              <div className="w-4/5 h-1.5 bg-slate-200 rounded-full" />
              <div className="w-1/2 h-1.5 bg-slate-200 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>,

    // 5: Agreement
    <div key="5" className="w-full max-w-sm">
      <div className="bg-white p-6 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] relative overflow-hidden">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div className="font-bold text-slate-900 text-sm">Rent Agreement</div>
          </div>
          <div className="px-2.5 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase tracking-wider rounded-md">Signed</div>
        </div>
        <div className="space-y-3 mb-6">
          <div className="w-full h-2 bg-slate-100 rounded-full" />
          <div className="w-5/6 h-2 bg-slate-100 rounded-full" />
          <div className="w-4/6 h-2 bg-slate-100 rounded-full" />
          <div className="w-full h-2 bg-slate-100 rounded-full mt-4" />
          <div className="w-3/4 h-2 bg-slate-100 rounded-full" />
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 border-dashed">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Student Signature</div>
          <div className="font-[Caveat,cursive] text-2xl text-slate-800 -rotate-2">Rahul Sharma</div>
          <div className="text-[10px] text-slate-400 mt-1 font-medium">Verified via OTP • Today, 10:42 AM</div>
        </div>
      </div>
    </div>,

    // 6: Announcements
    <div key="6" className="w-full max-w-sm space-y-4">
      <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] relative overflow-hidden border-l-4 border-orange-500">
        <div className="flex gap-4">
          <div className="mt-1">
            <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="font-bold text-slate-900 mb-1.5 text-sm">Water Supply Maintenance</div>
            <div className="text-xs text-slate-500 leading-relaxed font-medium">Water supply will be disrupted tomorrow between 10 AM and 2 PM. Please store water.</div>
            <div className="text-[10px] font-bold text-slate-400 mt-3 uppercase tracking-wide">Today, 4:00 PM</div>
          </div>
        </div>
      </div>
      <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Utensils className="w-4 h-4 text-emerald-600" />
            <div className="font-bold text-slate-900 text-sm">Today's Dinner</div>
          </div>
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">8:00 PM - 10:00 PM</div>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between items-center"><div className="text-sm font-medium text-slate-700">Paneer Butter Masala</div><div className="w-2 h-2 rounded-full bg-emerald-500" /></div>
          <div className="flex justify-between items-center"><div className="text-sm font-medium text-slate-700">Jeera Rice & Dal Tadka</div><div className="w-2 h-2 rounded-full bg-emerald-500" /></div>
          <div className="flex justify-between items-center"><div className="text-sm font-medium text-slate-700">Gulab Jamun</div><div className="w-2 h-2 rounded-full bg-orange-500" /></div>
        </div>
      </div>
    </div>
  ];

  const content = [
    {
      icon: <Wallet className="w-6 h-6" />,
      title: "Automate your finances",
      desc: "Stop chasing students for rent. Aavastay automatically generates invoices, tracks late fees, and provides clear GST billing. See exactly who has paid and who hasn't at a single glance.",
      bullets: ["Automated monthly billing", "Real-time revenue analytics", "Integrated late fee tracking"]
    },
    {
      icon: <ShieldCheck className="w-6 h-6" />,
      title: "Ironclad security & logs",
      desc: "Transform your hostel into a fortress. Digitally log every entry and exit. Know exactly who is on your premises and automatically alert parents if a student hasn't returned by curfew.",
      bullets: ["Biometric/QR code check-ins", "Automated parent notifications", "Real-time visitor logs"]
    },
    {
      icon: <BedDouble className="w-6 h-6" />,
      title: "Live capacity tracking",
      desc: "Never double-book a bed again. Our live capacity engine shows exactly which rooms are empty, which are occupied, and which are scheduled for move-out. Maximize your occupancy instantly.",
      bullets: ["Visual room layouts", "Upcoming vacancy alerts", "Dynamic pricing per room type"]
    },
    {
      icon: <Building2 className="w-6 h-6" />,
      title: "Empower your wardens",
      desc: "Give your staff the tools they need on their phones. From marking daily attendance to verifying late entries, wardens can manage operations from anywhere in the building.",
      bullets: ["Mobile warden dashboard", "One-tap attendance taking", "Parent notification triggers"]
    },
    {
      icon: <Smartphone className="w-6 h-6" />,
      title: "Anonymous confessions",
      desc: "Foster a safe community. Let students anonymously report issues, suggest improvements, or share thoughts. A secure channel to understand your hostel's true vibe.",
      bullets: ["100% anonymous posting", "Moderation tools for wardens", "Instant feedback loop"]
    },
    {
      icon: <ClipboardList className="w-6 h-6" />,
      title: "Digital agreements",
      desc: "Ditch the paperwork. Generate state-compliant rent agreements, collect e-signatures via OTP, and securely store all tenant documents in the cloud.",
      bullets: ["Aadhaar-based e-signatures", "Auto-generated contracts", "Cloud document vault"]
    },
    {
      icon: <Megaphone className="w-6 h-6" />,
      title: "Keep everyone in the loop",
      desc: "Broadcast important updates instantly and keep your students informed about daily dining. No more messy WhatsApp groups or unread notice boards.",
      bullets: ["Push notification announcements", "Interactive daily mess menus", "Student voting on food items"]
    }
  ];

  return (
    <div className="block lg:hidden relative pb-32">
      {/* 1) STICKY CENTER STAGE (MOCKUPS) */}
      <div className="sticky top-0 h-[100vh] w-full flex items-center justify-center overflow-hidden pointer-events-none z-0">
        <div className="relative w-full h-full flex items-center justify-center p-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFeature}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="w-full flex items-center justify-center transform scale-[0.80] sm:scale-100 origin-center"
            >
              {mockups[activeFeature]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* 2) SCROLLING TEXT FOREGROUND */}
      <div className="relative z-10 w-full px-4" style={{ marginTop: "-90vh" }}>
        {content.map((item, index) => (
          <div key={index} className="h-[100vh] flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0.3, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              onViewportEnter={() => setActiveFeature(index)}
              viewport={{ margin: "-45% 0px -45% 0px" }}
              transition={{ duration: 0.4 }}
              className="bg-white/90 backdrop-blur-xl border border-white/50 p-5 sm:p-8 rounded-2xl sm:rounded-3xl shadow-[0_20px_60px_rgb(0,0,0,0.15)] w-[90%] max-w-[320px] sm:max-w-sm relative pointer-events-auto"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-3 sm:mb-5">
                <div className="scale-75 sm:scale-100 flex items-center justify-center">{item.icon}</div>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2 sm:mb-3">{item.title}</h3>
              <p className="text-slate-600 text-[13px] sm:text-[15px] leading-snug sm:leading-relaxed mb-4 sm:mb-6">
                {item.desc}
              </p>
              <ul className="space-y-2">
                {item.bullets.map((bullet, i) => (
                  <li key={i} className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-slate-600 font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                    {bullet}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        ))}
      </div>
    </div>
  );
}
