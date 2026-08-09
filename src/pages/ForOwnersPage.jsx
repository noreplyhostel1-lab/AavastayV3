import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import {
  Wallet, Users, QrCode, FileText, Megaphone, ReceiptText,
  ArrowRight, IndianRupee, TrendingUp, LayoutDashboard,
  ShieldCheck, Banknote, Building2, PhoneCall
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

const DEMO_TABS = [
  {
    id: 'finance',
    icon: Wallet,
    label: 'Finance & Rent',
    tagline: 'Kaun paid, kaun pending — ek glance me',
    panel: (
      <div className="w-full space-y-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-center">
          <div>
            <div className="text-xs font-medium text-slate-500 mb-1">Collected this month</div>
            <div className="text-2xl font-black text-slate-900">₹4,52,000</div>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm">+12%</div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <div className="text-sm font-black text-slate-900 mb-4">Recent Transactions</div>
          <div className="space-y-3.5">
            {[
              { name: "Rahul • Room 204", tag: "Rent (Cash)", amount: "+₹8,500", done: true },
              { name: "Skyline Hostel • Warden", tag: "Cash Collection", amount: "+₹24,000", done: true },
              { name: "Room 112 • Aman", tag: "Rent (UPI)", amount: "+₹8,500", done: true },
              { name: "Room 301 • Kabir", tag: "Rent Due", amount: "−₹8,500", done: false }
            ].map((t, i) => (
              <div key={i} className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full ${t.done ? 'bg-orange-100 text-orange-600' : 'bg-rose-50 text-rose-500'} flex items-center justify-center text-xs font-black`}>
                    {t.name[0]}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{t.name}</div>
                    <div className="text-xs font-medium text-slate-500">{t.tag}</div>
                  </div>
                </div>
                <span className={`text-sm font-black ${t.done ? "text-emerald-600" : "text-rose-500"}`}>{t.amount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  },
  {
    id: 'expenses',
    icon: ReceiptText,
    label: 'Petty Cash',
    tagline: 'approve, reject, auto-deduct',
    panel: (
      <div className="w-full space-y-3.5">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-black text-slate-900">Pending Approvals</span>
          <span className="text-xs font-black bg-orange-500 text-white px-3 py-1 rounded-full">2 Requests</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div>
              <div className="text-sm font-black text-slate-900">Plumber repair • Room 102</div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">by Rajesh (Maintenance)</div>
            </div>
            <div className="text-lg font-black text-slate-900">₹350</div>
          </div>
          <div className="flex gap-2.5">
            <button className="flex-1 py-2 bg-slate-100 hover:bg-rose-50 rounded-lg text-sm font-bold text-slate-600 hover:text-rose-600 transition-colors">Reject</button>
            <button className="flex-1 py-2 bg-orange-600 hover:bg-orange-700 rounded-lg text-sm font-bold text-white shadow-md shadow-orange-600/30 transition-all active:scale-95">Approve</button>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex justify-between items-center mb-2">
            <div className="text-sm font-black text-slate-900">Market advance</div>
            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-md">Pending</span>
          </div>
          <div className="text-xs font-medium text-slate-500">₹1,200 • Mausam • Daily kitchen veg</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-sm font-black text-slate-900">Cook salary advance</div>
            <div className="text-xs font-medium text-slate-500">₹2,000 • will auto-deduct this month</div>
          </div>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">Auto-deduct</span>
        </div>
      </div>
    )
  },
  {
    id: 'properties',
    icon: Building2,
    label: 'Multi-Property',
    tagline: 'saare hostels, ek screen pe',
    panel: (
      <div className="w-full space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-black text-slate-900 flex items-center gap-2"><LayoutDashboard className="w-4 h-4 text-orange-500" /> My Properties</span>
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">3 active</span>
        </div>
        {[
          { name: "Sunrise Residence", beds: 38, total: 40, pct: 95, color: "bg-orange-500" },
          { name: "Skyline PG", beds: 24, total: 30, pct: 80, color: "bg-amber-500" },
          { name: "Park Hostel", beds: 12, total: 12, pct: 100, color: "bg-emerald-500" }
        ].map((p, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex justify-between items-center mb-2.5">
              <span className="text-sm font-black text-slate-900">{p.name}</span>
              <span className="text-xs font-bold text-slate-600">{p.beds}/{p.total} beds</span>
            </div>
            <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${p.pct}%` }}
                transition={{ duration: 1.2, delay: i * 0.2 }}
                className={`${p.color} h-full rounded-full`}
              />
            </div>
          </div>
        ))}
      </div>
    )
  },
  {
    id: 'gate',
    icon: QrCode,
    label: 'Gate & QR',
    tagline: 'entry-exit, timestamps ke saath',
    panel: (
      <div className="w-full space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-black text-slate-900">Gate Activity • Today</span>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md flex items-center gap-1"><ShieldCheck size={12} /> QR secure</span>
        </div>
        {[
          { name: "Rahul Sharma", time: "In • 09:12 AM", tag: "Tenant", color: "bg-orange-100 text-orange-700" },
          { name: "Anita Verma", time: "Out • 04:40 PM", tag: "Tenant", color: "bg-orange-100 text-orange-700" },
          { name: "Amit Kumar (Father)", time: "Visit • Approved", tag: "Visitor", color: "bg-emerald-100 text-emerald-700" },
          { name: "Vikram • Room 305", time: "Late return 01:12 AM", tag: "Alert", color: "bg-rose-100 text-rose-700" }
        ].map((g, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-black text-slate-900">{g.name}</div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">{g.time}</div>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-md ${g.color}`}>{g.tag}</span>
          </div>
        ))}
      </div>
    )
  }
];

export default function ForOwnersPage() {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const [activeTab, setActiveTab] = useState('finance');

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });

  const heroY = useTransform(heroScroll, [0, 1], [0, 150]);
  const heroOpacity = useTransform(heroScroll, [0, 1], [1, 0]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const activeDemo = DEMO_TABS.find((t) => t.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-orange-200 selection:text-orange-800 flex flex-col overflow-x-hidden">
      <Seo
        title="For Property Owners | AI Private Hostel & PG Management Software"
        description="Grow revenue and simplify operations with AavaStay - the AI-powered private student hostel accommodation software for PG & hostel owners. List verified properties and automate management."
        keywords="hostel owner software, PG management software, private hostel listing, student hostel management software, AavaStay for owners"
        canonicalPath="/for-owners"
      />
      <Navbar />

      <main className="flex-1">
        {/* HERO */}
        <section ref={heroRef} className="relative min-h-[85vh] flex items-center pt-24 pb-16 overflow-hidden bg-slate-50 z-10">
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
            <motion.div
              animate={{ y: [0, -30, 0], x: [0, 20, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-[10%] left-[5%] w-[400px] h-[400px] bg-orange-400/20 rounded-full blur-[80px]"
            />
            <motion.div
              animate={{ y: [0, 40, 0], x: [0, -30, 0] }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-[30%] right-[5%] w-[500px] h-[500px] bg-emerald-300/10 rounded-full blur-[100px]"
            />
            <motion.div
              animate={{ y: [0, -40, 0], x: [0, -20, 0] }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
              className="absolute bottom-[-10%] left-[25%] w-[600px] h-[600px] bg-amber-300/15 rounded-full blur-[120px]"
            />
          </div>

          <motion.div
            style={{ y: heroY, opacity: heroOpacity }}
            className="max-w-7xl mx-auto px-6 w-full text-center relative z-10"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/80 backdrop-blur-md border border-slate-100 shadow-sm text-orange-600 font-bold text-sm sm:text-base mb-8 uppercase tracking-wide"
            >
              <Building2 size={18} className="text-orange-500" />
              Made For PG & Hostel Owners
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-[5rem] font-black text-slate-900 tracking-tight mb-8 leading-[1.08]"
            >
              Hostel Chalana Ab Tension Nahi, <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-rose-500">Pure Business Hai. 🚀</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-lg md:text-xl text-slate-600 font-medium max-w-3xl mx-auto mb-10 leading-relaxed"
            >
              Roz subah rent ke liye tenants ke peeche bhagna, aur raat ko register mein hisaab milana band karo. Aavastay ke saath apne PG aur hostels ko 100% auto-pilot par daalo!
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-5"
            >
              <button
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto px-8 py-4 bg-orange-500 hover:bg-orange-600 text-white font-black text-lg rounded-xl shadow-lg shadow-orange-500/30 transition-all transform hover:-translate-y-1 flex items-center justify-center gap-3"
              >
                Register Your Property <ArrowRight size={20} />
              </button>
              <button
                onClick={() => navigate('/login')}
                className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-slate-50 text-slate-700 font-black text-lg rounded-xl shadow-md border border-slate-200 transition-all transform hover:-translate-y-1"
              >
                Sign In to Portal
              </button>
            </motion.div>
          </motion.div>
        </section>

        {/* STATS STRIP */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-4 pb-4 relative z-20">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { icon: Wallet, value: "₹0", label: "rupees lost to forgotten cash" },
              { icon: LayoutDashboard, value: "1", label: "dashboard for every building" },
              { icon: ShieldCheck, value: "100%", label: "traceable staff & warden actions" },
              { icon: TrendingUp, value: "24×7", label: "you & tenants on one app" }
            ].map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="bg-white p-4 sm:p-6 rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col items-center text-center gap-1.5 sm:gap-2"
              >
                <item.icon className="text-orange-500" size={22} strokeWidth={2.5} />
                <span className="text-2xl sm:text-3xl font-black text-slate-900">{item.value}</span>
                <span className="text-xs sm:text-sm text-slate-500 font-medium leading-snug">{item.label}</span>
              </motion.div>
            ))}
          </div>
        </section>

        {/* INTERACTIVE OWNER CONSOLE */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <div className="mb-12 sm:mb-14 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-4 py-1.5 rounded-full shadow-sm">The Owner Console</span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight mt-6 mb-4">Ek hi screen, poora property ka haal</h2>
            <p className="text-base sm:text-lg text-slate-600 font-medium max-w-2xl mx-auto leading-relaxed">
              Neeche ke tabs pe click karke dekh lo — wahi controls jo aapko roz chahiye, bina register kiye.
            </p>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-6 sm:gap-8 lg:gap-12 items-start">
            {/* Tab list */}
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 sm:gap-4">
              {DEMO_TABS.map((tab, idx) => {
                const isActive = activeTab === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                    onClick={() => setActiveTab(tab.id)}
                    className={`text-left p-3.5 sm:p-5 rounded-2xl border transition-all ${
                      isActive
                        ? "bg-orange-50 border-orange-200 shadow-[0_8px_30px_rgba(249,115,22,0.12)]"
                        : "bg-white border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:-translate-y-0.5"
                    }`}
                  >
                    <div className="flex items-center gap-2 sm:gap-2.5 mb-1.5 sm:mb-2">
                      <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${isActive ? "bg-orange-500 text-white" : "bg-slate-50 text-slate-600"}`}>
                        <tab.icon size={16} strokeWidth={2.5} />
                      </div>
                      <span className={`text-sm sm:text-base font-black leading-tight ${isActive ? "text-orange-600" : "text-slate-900"}`}>{tab.label}</span>
                    </div>
                    <p className="text-[11px] sm:text-xs font-medium text-slate-500 leading-snug hidden sm:block">{tab.tagline}</p>
                  </motion.button>
                );
              })}
            </div>

            {/* Demo panel */}
            <div className="relative">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5 }}
                className="bg-slate-50 border border-slate-100 rounded-3xl p-4 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-orange-500 via-rose-500 to-orange-500 opacity-80" />
                <div className="flex items-center justify-between gap-2 flex-wrap mb-5 sm:mb-6">
                  <div className="flex items-center gap-1.5 sm:gap-2.5">
                    <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-400" />
                    <span className="ml-2 sm:ml-3 text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest truncate">Owner Dashboard</span>
                  </div>
                  <span className="text-[10px] sm:text-xs font-black text-orange-600 bg-orange-100 px-2.5 sm:px-3 py-1 rounded-full">Live Demo</span>
                </div>

                <div className="min-h-[340px] sm:min-h-[360px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.3 }}
                    >
                      {activeDemo.panel}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>

              <div className="mt-5 flex items-center justify-center gap-2">
                {DEMO_TABS.map((tab) => (
                  <span
                    key={tab.id}
                    className={`h-1.5 rounded-full transition-all duration-300 ${activeTab === tab.id ? "w-8 bg-orange-500" : "w-3 bg-slate-200"}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* DAILY OWNER TOOLKIT GRID */}
        <section className="bg-white py-20 sm:py-24 lg:py-32 overflow-hidden border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-14 sm:mb-20">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full">Daily Owner Toolkit</span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight mt-6 mb-4">Har din ki door, ek hi app</h2>
              <p className="text-base sm:text-lg text-slate-600 font-medium max-w-2xl mx-auto leading-relaxed">
                Jo kaam pehle call, register, aur logbooks pe rehta tha — ab sab digital, 24×7 kahi se bhi.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
              {[
                { icon: Wallet, title: "Rent & Dues Tracking", desc: "Live ledger: kaun paid, kaun pending, kaun late — daily receipts aur month-end statement ek hi jagah." },
                { icon: ReceiptText, title: "Petty Cash & Expenses", desc: "Bill photo ke saath approval flow. Staff advances salary se auto-deduct. No more mismatched copies." },
                { icon: Users, title: "Staff & Warden Roles", desc: "Defined roles with own visibility. Sab ka kya approve karta hai, staff bonus-tracking bhi clear." },
                { icon: QrCode, title: "QR Check-in / Check-out", desc: "Dynamic QR gate log. Treat problem of 'kal kaun andar aaya' with live, honest records." },
                { icon: FileText, title: "Digital Agreements & KYC", desc: "Tenant ID proof, room assignment, rent agreement — sab documents upload, expiration alert bhi." },
                { icon: Megaphone, title: "Announcements & Complaints", desc: "One-tap notice to all tenants + complaints automated flow — 'kab fix hua' wala waada khatam." }
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="bg-white p-6 sm:p-8 rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 transition-transform hover:-translate-y-2 group"
                >
                  <div className="w-14 h-14 sm:w-16 sm:h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-5 sm:mb-6 border border-slate-100 group-hover:bg-orange-50 transition-colors">
                    <item.icon className="text-slate-700 group-hover:text-orange-500 transition-colors" size={26} strokeWidth={2.5} />
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 mb-3">{item.title}</h3>
                  <p className="text-sm text-slate-600 font-medium leading-relaxed">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

{/* WHY SWITCH */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600 bg-orange-100 px-4 py-1.5 rounded-full shadow-sm">The Switch is Worth It</span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight mt-6 mb-4">Paisa kahan gaya, iska hisaab rakhna ab asaan hai.</h2>
              <p className="text-base sm:text-lg text-slate-600 font-medium leading-relaxed mb-8">
                Mahine ke ant mein kitna profit hua aur kitna kharcha, ab exactly pata chalega. Aavastay aapko 100% financial clarity deta hai — no surprises.
              </p>
              <div className="space-y-5">
                {[
                  { icon: Banknote, title: "Clear Monthly Statements", desc: "Har building ka exact hisaab. Bina kisi jhanjhat ke CA-ready GST reports download karein." },
                  { icon: Users, title: "Faster Tenant Onboarding", desc: "Register ke zamane gaye. Ab KYC se leke rent agreement tak sab kuch 100% digital aur secure." },
                  { icon: PhoneCall, title: "One App For Everyone", desc: "Phone aur WhatsApp par constant calls ka headache band. Owners, staff aur tenants sab ek hi jagah connected." }
                ].map((b, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.5, delay: idx * 0.1 }}
                    className="flex gap-4"
                  >
                    <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center">
                      <b.icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div>
                      <h3 className="font-black text-slate-900 mb-1">{b.title}</h3>
                      <p className="text-sm text-slate-600 font-medium leading-relaxed">{b.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="relative">
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.6 }}
                className="bg-slate-900 rounded-3xl p-6 sm:p-10 text-white relative overflow-hidden"
              >
                <div className="absolute -top-20 -right-20 w-64 h-64 bg-orange-500/20 rounded-full blur-[70px]" />
                <div className="relative z-10">
                  <IndianRupee className="text-orange-400 w-10 h-10 mb-6" />
                  <h3 className="text-xl sm:text-2xl lg:text-3xl font-black mb-4 leading-snug">
                    "Rent lena sabko aata hai,<br /> lekin sahi hisaab rakhna sabse zaroori hai."
                  </h3>
                  <p className="text-slate-300 font-medium text-sm leading-relaxed mb-8">
                    Aavastay ke saath har ek rupaye ka track rahega. Kahan se aaya, kahan gaya, aur month ke end mein kitna profit bacha. Sirf business grow karne pe focus karein.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <button
                      onClick={() => navigate('/register')}
                      className="w-full sm:w-auto px-6 py-3.5 bg-orange-500 hover:bg-orange-600 text-white font-black rounded-xl shadow-lg shadow-orange-500/30 transition-all hover:-translate-y-0.5 flex items-center justify-center gap-2"
                    >
                      Register Your Property <ArrowRight size={18} />
                    </button>
                    <button
                      onClick={() => navigate('/contact')}
                      className="w-full sm:w-auto px-6 py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl border border-slate-700 transition-colors"
                    >
                      Talk to Us
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24 text-center">
          <div className="bg-orange-500 rounded-3xl p-8 sm:p-10 md:p-20 shadow-xl text-white relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.2),transparent_50%)] pointer-events-none" />

            <h2 className="text-3xl sm:text-4xl md:text-6xl font-black text-white tracking-tight mb-6 relative z-10">
              Apni Property Ko Smart Banao, <br className="hidden sm:block" /> Daily Tension Ko Alvida Kaho
            </h2>
            <p className="text-orange-100 font-medium text-base sm:text-lg md:text-xl max-w-2xl mx-auto mb-12 relative z-10">
              Aaj hi register karein, apne staff ko add karein, aur pehle hi din se rent collection aur management ko auto-pilot par daalein.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 relative z-10">
              <button
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto px-10 py-5 bg-white text-orange-600 font-black text-lg rounded-xl shadow-lg transition-all transform hover:-translate-y-1 active:translate-y-0 hover:shadow-xl flex items-center justify-center gap-2"
              >
                Register as Owner
              </button>
              <button
                onClick={() => navigate('/login')}
                className="w-full sm:w-auto px-10 py-5 bg-orange-600 text-white font-black text-lg rounded-xl border border-orange-400 transition-all transform hover:-translate-y-1 active:translate-y-0 flex items-center justify-center gap-2 hover:bg-orange-700 shadow-lg"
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