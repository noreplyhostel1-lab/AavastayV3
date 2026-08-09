import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ShieldCheck, MonitorCheck, Wallet, Users, IndianRupee, TrendingUp, CalendarCheck, ArrowRight } from 'lucide-react'

const tenantSteps = [
  {
    id: "01",
    title: "Smooth Onboarding & Room Booking",
    description: "Make new residents feel welcome right away. Easy online room selection and instant booking confirmations mean zero stress for students and parents.",
    visual: <img src="/tenantmanagement/booking.png" alt="Smooth Onboarding" className="w-full max-w-sm h-auto object-contain mx-auto drop-shadow-xl" />
  },
  {
    id: "02",
    title: "Instant Digital Verification & KYC",
    description: "Quick, paperless identity verification using Aadhaar. Simple, secure, and completed in minutes so residents can move in without any delays.",
    visual: <img src="/tenantmanagement/verification.png" alt="Instant Digital Verification" className="w-full max-w-sm h-auto object-contain mx-auto drop-shadow-xl" />
  },
  {
    id: "03",
    title: "Hassle-Free Digital Agreements",
    description: "Generate and sign rental agreements online with quick e-signatures. Safe, legally compliant, and stored securely in one place.",
    visual: <img src="/tenantmanagement/agrement.png" alt="Hassle-Free Agreements" className="w-full max-w-sm h-auto object-contain mx-auto drop-shadow-xl" />
  },
  {
    id: "04",
    title: "Daily Living & Stay Management",
    description: "Manage room requests, terms, and daily resident needs effortlessly. Keep your hostel running smoothly while giving residents a great stay.",
    visual: <img src="/tenantmanagement/management.png" alt="Daily Living Management" className="w-full max-w-sm h-auto object-contain mx-auto drop-shadow-xl" />
  },
  {
    id: "05",
    title: "Easy Renewals & Departure Care",
    description: "Handle contract extensions and hassle-free move-outs digitally. Clear timelines and instant updates make transitions smooth for everyone.",
    visual: <img src="/tenantmanagement/moveout.png" alt="Easy Renewals & Departure" className="w-full max-w-sm h-auto object-contain mx-auto drop-shadow-xl" />
  },
  {
    id: "06",
    title: "Helpdesk, Complaints & Feedback",
    description: "Listen to your residents and resolve maintenance issues fast. Quick responses build trust and make residents feel genuinely cared for.",
    visual: <img src="/tenantmanagement/complaint.png" alt="Helpdesk & Feedback" className="w-full max-w-sm h-auto object-contain mx-auto drop-shadow-xl" />
  }
];

export default function TenantManagementSection() {
  const [activeMobileIndex, setActiveMobileIndex] = useState(0);
  const [activeDesktopIndex, setActiveDesktopIndex] = useState(0);

  // Auto-play interval for mobile carousel
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveMobileIndex((prev) => (prev + 1) % tenantSteps.length);
    }, 2000); // 2 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="py-12 md:py-32 bg-white overflow-hidden relative">
      <style>{`
        @keyframes scan {
          0%, 100% { top: 0; }
          50% { top: calc(100% - 2px); }
        }
      `}</style>

      {/* MOBILE VIEW (Carousel) */}
      <div className="block md:hidden px-4">
        <div className="bg-white rounded-[2rem] pt-12 pb-8 px-6 text-center text-slate-900 relative shadow-2xl flex flex-col items-center border border-slate-100">
          
          <div className="inline-block px-4 py-1.5 bg-orange-500 text-white font-bold rounded-md text-[10px] mb-8 uppercase tracking-wider shadow-sm">
            RESIDENT CARE & LIVING
          </div>
          
          <h2 className="text-3xl font-display font-bold mb-4 leading-tight">
            Complete Care, From <br/><span className="text-orange-500">Day One to Move-Out</span>
          </h2>
          <p className="text-sm text-slate-500 mb-10 max-w-[280px]">
            Everything your residents need for a comfortable stay, handled with warmth and care.
          </p>

          <div className="relative w-full h-[250px] flex items-center justify-center mb-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`visual-${activeMobileIndex}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0 flex items-center justify-center scale-90"
              >
                {tenantSteps[activeMobileIndex].visual}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="w-full bg-slate-200 h-0.5 rounded-full mb-6 relative overflow-hidden">
             <motion.div 
               className="absolute top-0 bottom-0 left-0 bg-orange-500"
               initial={{ width: 0 }}
               animate={{ width: `${((activeMobileIndex + 1) / tenantSteps.length) * 100}%` }}
               transition={{ duration: 0.3 }}
             />
          </div>

          <div className="text-left w-full h-[180px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`text-${activeMobileIndex}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col h-full"
              >
                <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold text-xs mb-4">
                  {tenantSteps[activeMobileIndex].id}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">
                  {tenantSteps[activeMobileIndex].title}
                </h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  {tenantSteps[activeMobileIndex].description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

        </div>
      </div>

      {/* DESKTOP VIEW (Timeline) */}
      <div className="hidden md:block max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
          className="text-center max-w-3xl mx-auto mb-24"
        >
          <div className="inline-block px-4 py-1.5 bg-orange-500 text-white font-bold rounded-sm text-sm mb-6 uppercase tracking-wider">
            RESIDENT CARE & LIVING
          </div>
          <h2 className="text-4xl md:text-5xl font-display font-bold text-slate-900 mb-6 leading-tight">
            Complete Care, From Day One to Move-Out
          </h2>
          <p className="text-lg md:text-xl text-slate-500">
            Everything your residents need for a comfortable stay, handled with care so you can focus on building a warm community.
          </p>
        </motion.div>

        {/* Timeline Container */}
        <div className="relative ml-4 md:ml-8 space-y-24 pb-12 pt-24">
          
          {/* Static Background Line */}
          <div className="absolute left-[1px] -translate-x-1/2 top-0 bottom-0 w-[2px] bg-slate-200" />
          
          {tenantSteps.map((step, index) => (
            <motion.div 
              key={step.id}
              onViewportEnter={() => setActiveDesktopIndex(index)}
              viewport={{ amount: "some", margin: "-40% 0px -40% 0px" }}
              className="relative pl-8 md:pl-16 lg:pl-24 flex flex-col md:flex-row items-start gap-12 group min-h-[250px]"
            >
              {/* Timeline dot/number */}
              <div 
                className={`absolute left-[1px] top-0 -translate-x-1/2 flex items-center justify-center w-12 h-12 rounded-full border-2 font-bold font-display text-lg z-20 shadow-sm bg-white transition-all duration-300 ${
                  activeDesktopIndex === index 
                    ? 'border-orange-500 text-orange-500 ring-4 ring-orange-100 scale-110' 
                    : 'border-slate-200 text-slate-400'
                }`}
              >
                {step.id}
              </div>
              
              {/* Content Wrapper (Strictly mutually exclusive via activeDesktopIndex) */}
              <motion.div 
                animate={{ 
                  opacity: activeDesktopIndex === index ? 1 : 0, 
                  scale: activeDesktopIndex === index ? 1 : 0.95, 
                  y: activeDesktopIndex === index ? 0 : 20 
                }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                style={{ pointerEvents: activeDesktopIndex === index ? 'auto' : 'none' }}
                className="w-full flex flex-col md:flex-row items-start gap-12 pt-1"
              >
                {/* Text Content */}
                <div className="w-full md:w-1/2">
                  <h3 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                    {step.title}
                  </h3>
                  <p className="text-slate-500 leading-relaxed text-lg">
                    {step.description}
                  </p>
                </div>

                {/* Visual Content */}
                <div className="w-full md:w-1/2 flex justify-center md:justify-end">
                  {step.visual}
                </div>
              </motion.div>
            </motion.div>
          ))}

        </div>
      </div>

      {/* BANNER CTA SECTION */}
      <div className="mt-16 md:mt-32 mx-4 sm:mx-6 lg:mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] bg-orange-50 border border-orange-200/50"
        >
          {/* Background decorative dots */}
          <div className="absolute inset-0 opacity-[0.04] z-0" style={{ backgroundImage: 'radial-gradient(#f97316 2px, transparent 2px)', backgroundSize: '24px 24px' }} />
          
          {/* Background decorative circles */}
          <div className="absolute -top-20 -right-20 w-72 h-72 bg-orange-300/20 rounded-full blur-3xl z-0" />
          <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-orange-200/30 rounded-full blur-2xl z-0" />

          <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6 lg:gap-12 px-5 py-6 sm:px-8 sm:py-8 lg:px-14 lg:py-6">
            {/* Left: Text Content */}
            <div className="flex-1 space-y-4 lg:space-y-5 text-center lg:text-left relative z-20 w-full">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white rounded-full border border-orange-100 shadow-xs">
                <Users className="w-3.5 h-3.5 text-orange-600" />
                <span className="text-[11px] sm:text-xs font-bold text-orange-700 uppercase tracking-wider">Built for Hostels. Backed by Trust.</span>
              </div>

              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-display font-black text-slate-900 leading-tight">
                Don't Just Manage<br className="hidden sm:block" /> Your Hostel.{' '}
                <span className="text-orange-500">Build a Better One.</span>
              </h2>

              <p className="text-xs sm:text-base lg:text-lg text-slate-600 leading-relaxed max-w-lg mx-auto lg:mx-0">
                Aavastay brings your hostel operations, residents, payments and insights together in one intelligent platform.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 pt-2 relative justify-center lg:justify-start">
                <button
                  onClick={() => window.open('https://calendly.com', '_blank')}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-300 shadow-lg shadow-orange-500/30 active:scale-95 flex items-center justify-center gap-3 cursor-pointer group z-10 relative"
                >
                  <CalendarCheck className="w-4.5 h-4.5" />
                  <span>Book a Demo</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
                <div className="hidden sm:flex items-center">
                  <svg width="36" height="36" viewBox="0 0 40 40" fill="none" className="text-orange-500 shrink-0 mx-1.5">
                    <path d="M35 15 Q 20 10 5 25" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M12 20 L 5 25 L 12 32" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="text-xs sm:text-[14px] font-bold text-orange-600 italic -rotate-6">See Aavastay<br/>in Action</span>
                </div>
              </div>
            </div>

            {/* Right: Building Image with Floating Stats */}
            <div className="flex-1 w-full relative flex items-center justify-center min-h-[260px] sm:min-h-[340px] lg:min-h-[380px] py-4 sm:py-0">
              
              {/* Big Solid Orange Circle behind the building */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] sm:w-[80%] lg:w-[105%] aspect-square bg-orange-500 rounded-full z-0 shadow-2xl shadow-orange-500/20">
                {/* Inner gradient/glow for depth */}
                <div className="absolute inset-0 bg-gradient-to-tr from-orange-400/20 to-orange-600/20 mix-blend-overlay rounded-full" />
              </div>

              {/* Glowing connected nodes */}
              <svg className="absolute inset-0 w-full h-full z-0 pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
                <path d="M 30 20 L 60 10 L 80 25" stroke="rgba(255,255,255,0.4)" strokeWidth="0.5" fill="none" />
                <path d="M 20 50 L 35 60 L 50 85" stroke="rgba(255,255,255,0.4)" strokeWidth="0.5" fill="none" />
                <path d="M 70 85 L 90 60" stroke="rgba(255,255,255,0.4)" strokeWidth="0.5" fill="none" />
                
                <circle cx="30" cy="20" r="1.5" fill="white" className="drop-shadow-[0_0_5px_rgba(255,255,255,1)]" />
                <circle cx="60" cy="10" r="2" fill="white" className="drop-shadow-[0_0_6px_rgba(255,255,255,1)]" />
                <circle cx="80" cy="25" r="1.5" fill="white" className="drop-shadow-[0_0_5px_rgba(255,255,255,1)]" />
                
                <circle cx="20" cy="50" r="1.5" fill="white" className="drop-shadow-[0_0_5px_rgba(255,255,255,1)]" />
                <circle cx="35" cy="60" r="1.5" fill="white" className="drop-shadow-[0_0_5px_rgba(255,255,255,1)]" />
                <circle cx="50" cy="85" r="2" fill="white" className="drop-shadow-[0_0_6px_rgba(255,255,255,1)]" />
                
                <circle cx="70" cy="85" r="1.5" fill="white" className="drop-shadow-[0_0_5px_rgba(255,255,255,1)]" />
                <circle cx="90" cy="60" r="2" fill="white" className="drop-shadow-[0_0_6px_rgba(255,255,255,1)]" />
              </svg>

              {/* Floating Stat Card 1 (Top Left) */}
              <motion.div
                initial={{ opacity: 0, y: -15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="absolute -top-2 -left-2 sm:-top-3 sm:left-4 lg:-left-4 z-20 bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-[0_6px_20px_rgb(0,0,0,0.1)] p-2 sm:p-3 lg:p-4 flex flex-col border border-white w-[110px] sm:w-[130px] lg:w-[145px]"
              >
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/30 shrink-0">
                    <Users className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                  </div>
                  <div>
                    <div className="text-sm sm:text-lg lg:text-xl font-black text-slate-900 leading-none">128</div>
                    <div className="text-[9px] sm:text-[10px] font-bold text-slate-800 tracking-tight sm:tracking-wide mt-0.5">Residents</div>
                  </div>
                </div>
                <div className="hidden sm:block text-[9px] text-slate-500 mt-1 pl-0.5">Staying happy</div>
                <svg className="w-full h-4 sm:h-5 lg:h-6 mt-1 sm:mt-2 text-orange-500 drop-shadow-[0_2px_3px_rgba(249,115,22,0.4)]" viewBox="0 0 100 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M 5 15 L 25 8 L 45 14 L 65 5 L 85 10 L 95 2" />
                </svg>
              </motion.div>

              {/* Floating Stat Card 2 (Top Right) */}
              <motion.div
                initial={{ opacity: 0, x: 15 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="absolute -top-2 -right-2 sm:top-4 sm:-right-2 lg:-right-8 z-20 bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-[0_6px_20px_rgb(0,0,0,0.1)] p-2 sm:p-3 lg:p-4 flex flex-col border border-white w-[110px] sm:w-[130px] lg:w-[145px]"
              >
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/30 shrink-0">
                    <TrendingUp className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                  </div>
                  <div>
                    <div className="text-sm sm:text-lg lg:text-xl font-black text-slate-900 leading-none">92%</div>
                    <div className="text-[9px] sm:text-[10px] font-bold text-slate-800 tracking-tight sm:tracking-wide mt-0.5">Occupancy</div>
                  </div>
                </div>
                <div className="hidden sm:block text-[9px] text-slate-500 mt-1 pl-0.5">This Month</div>
                <svg className="w-full h-4 sm:h-5 lg:h-6 mt-1 sm:mt-2 text-orange-500 drop-shadow-[0_2px_3px_rgba(249,115,22,0.4)]" viewBox="0 0 100 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M 5 18 L 25 14 L 45 16 L 65 8 L 85 12 L 95 2" />
                </svg>
              </motion.div>

              {/* Floating Stat Card 3 (Bottom Left) */}
              <motion.div
                initial={{ opacity: 0, x: -15 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="absolute -bottom-2 -left-2 sm:bottom-10 sm:-left-2 lg:-left-12 z-20 bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-[0_6px_20px_rgb(0,0,0,0.1)] p-2 sm:p-3 lg:p-4 flex flex-col border border-white w-[115px] sm:w-[135px] lg:w-[155px]"
              >
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/30 shrink-0">
                    <IndianRupee className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                  </div>
                  <div>
                    <div className="text-sm sm:text-lg lg:text-xl font-black text-slate-900 leading-none">₹2.4L</div>
                    <div className="text-[9px] sm:text-[10px] font-bold text-slate-800 tracking-tight sm:tracking-wide mt-0.5">Collected</div>
                  </div>
                </div>
                <div className="hidden sm:block text-[9px] text-slate-500 mt-1 pl-0.5">This Month</div>
                <svg className="w-full h-4 sm:h-5 lg:h-6 mt-1 sm:mt-2 text-orange-500 drop-shadow-[0_2px_3px_rgba(249,115,22,0.4)]" viewBox="0 0 100 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M 5 16 L 25 10 L 45 15 L 65 6 L 85 9 L 95 3" />
                </svg>
              </motion.div>

              {/* Floating Stat Card 4 (Bottom Right) */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="absolute -bottom-2 -right-2 sm:bottom-2 sm:-right-2 lg:-right-4 z-20 bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-[0_6px_20px_rgb(0,0,0,0.1)] p-2 sm:p-3 lg:p-4 flex flex-col border border-white w-[115px] sm:w-[135px] lg:w-[155px]"
              >
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/30 shrink-0">
                    <CalendarCheck className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                  </div>
                  <div>
                    <div className="text-sm sm:text-lg lg:text-xl font-black text-slate-900 leading-none">24</div>
                    <div className="text-[9px] sm:text-[10px] font-bold text-slate-800 tracking-tight sm:tracking-wide mt-0.5">Pending</div>
                  </div>
                </div>
                <div className="hidden sm:block text-[9px] text-slate-500 mt-1 pl-0.5">Needs Attention</div>
                <svg className="w-full h-4 sm:h-5 lg:h-6 mt-1 sm:mt-2 text-orange-500 drop-shadow-[0_2px_3px_rgba(249,115,22,0.4)]" viewBox="0 0 100 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M 5 14 L 25 17 L 45 8 L 65 12 L 85 4 L 95 6" />
                </svg>
              </motion.div>

              {/* Building Image */}
              <img
                src="/tenantmanagement/bannercta.png"
                alt="Aavastay Hostel Management Platform"
                className="w-full max-w-[190px] sm:max-w-xs md:max-w-md lg:max-w-[440px] h-auto object-contain drop-shadow-2xl relative z-10 max-h-[220px] sm:max-h-[300px] lg:max-h-[360px]"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
