import { useEffect, useState, useCallback, useRef, useMemo, lazy, Suspense } from 'react'
import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import {
  Wallet,
  ShieldCheck,
  ClipboardList,
  Smartphone,
  ArrowRight,
  BedDouble,
  Building2,
  Megaphone,
  Utensils,
  IndianRupee,
  TrendingUp,
  MonitorCheck,
  Users,
  MoreVertical,
  Zap,
  QrCode
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import WardenOpsMockup from '../components/WardenOpsMockup'
import MobileAppleStyleScroll from '../components/MobileAppleStyleScroll'
import TabletStackedCards from '../components/TabletStackedCards'
import Seo from '../seo/Seo'

const TenantManagementSection = lazy(() => import('../components/TenantManagementSection'))

function ScrollAnimatedSectionConnector({ targetRef }) {
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 80%', 'end end']
  });

  const smoothPathLength = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 35,
    restDelta: 0.001
  });

  const nodePercentages = [10, 23, 37, 51, 65, 79, 92];

  const pathD = `M 50,0
    C 50,5 53,7 53,${nodePercentages[0]}
    C 53,${nodePercentages[0] + 5} 47,${nodePercentages[1] - 5} 47,${nodePercentages[1]}
    C 47,${nodePercentages[1] + 5} 53,${nodePercentages[2] - 5} 53,${nodePercentages[2]}
    C 53,${nodePercentages[2] + 5} 47,${nodePercentages[3] - 5} 47,${nodePercentages[3]}
    C 47,${nodePercentages[3] + 5} 53,${nodePercentages[4] - 5} 53,${nodePercentages[4]}
    C 53,${nodePercentages[4] + 5} 47,${nodePercentages[5] - 5} 47,${nodePercentages[5]}
    C 47,${nodePercentages[5] + 5} 53,${nodePercentages[6] - 5} 53,${nodePercentages[6]}
    C 53,${nodePercentages[6] + 3} 50,96 50,100`;

  return (
    <div className="hidden lg:block absolute inset-0 pointer-events-none z-0">
      <svg
        className="w-full h-full"
        viewBox="0 0 100 100"
        fill="none"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="orangeGlowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#ff6b00" stopOpacity="1" />
            <stop offset="100%" stopColor="#ea580c" stopOpacity="0.9" />
          </linearGradient>
          <filter id="glowF" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="0.4" result="b" />
            <feComposite in="SourceGraphic" in2="b" operator="over" />
          </filter>
        </defs>

        <path
          d={pathD}
          stroke="#fed7aa"
          strokeWidth="0.35"
          strokeDasharray="0.8 0.8"
          strokeLinecap="round"
          className="opacity-40"
        />

        <motion.path
          d={pathD}
          stroke="url(#orangeGlowGrad)"
          strokeWidth="0.4"
          strokeDasharray="1 0.8"
          strokeLinecap="round"
          filter="url(#glowF)"
          style={{ pathLength: smoothPathLength }}
        />
      </svg>

      {nodePercentages.map((pct, i) => (
        <div
          key={i}
          style={{ top: `${pct}%`, left: i % 2 === 0 ? '53%' : '47%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
        >
          <div className="absolute w-7 h-7 rounded-full bg-orange-500/20 animate-ping" />
          <div className="absolute w-5 h-5 rounded-full bg-orange-400/25 blur-sm" />
          <div className="w-3.5 h-3.5 rounded-full bg-white border-[2px] border-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)] flex items-center justify-center relative z-10">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-500" />
          </div>
        </div>
      ))}

      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-[20%] flex items-end justify-center z-10 pointer-events-none">
        <motion.img
          src="/assets/svgpathboy.png"
          alt="Aavastay Student"
          className="w-32 sm:w-40 lg:w-48 h-auto drop-shadow-[0_15px_30px_rgba(249,115,22,0.3)] relative z-20"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, delay: 0.2 }}
        />
        <div className="absolute bottom-[20%] left-1/2 -translate-x-1/2 w-24 h-24 bg-orange-500/30 blur-[40px] rounded-full z-10" />
      </div>
    </div>
  );
}

function matchesAbbreviationFast(text, query) {
  const queryWords = query.split(/\s+/)
  if (queryWords.length < 2 || queryWords[0].length > 3) return false

  const abbreviation = queryWords[0]
  const remainingQuery = queryWords.slice(1).join(' ')
  const segments = text.split(/[,\-\s]+/).filter(Boolean)

  for (let index = 0; index < segments.length - 1; index += 1) {
    const initials = segments
      .slice(index, index + abbreviation.length)
      .map((word) => word[0])
      .join('')
      .toLowerCase()

    if (initials === abbreviation) {
      const remainingText = segments.slice(index).join(' ').toLowerCase()
      if (remainingText.includes(remainingQuery)) return true
    }
  }

  return false
}

export default function StudentHomePage() {
  const heroSectionRef = useRef(null)
  const tourSectionRef = useRef(null)
  const navigate = useNavigate()

  // Ultra-smooth Hero Banner Scroll Parallax Animation
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start']
  })
  const bgScale = useTransform(heroScrollProgress, [0, 1], [1, 1.08])
  const [hostels, setHostels] = useState([])
  const [displayImagesByHostelId, setDisplayImagesByHostelId] = useState({})
  const [loading, setLoading] = useState(false)
  const [verifiedHostelIds, setVerifiedHostelIds] = useState([])
  const [activeTab, setActiveTab] = useState('finance')
  const [globalSearchQuery, setGlobalSearchQuery] = useState('')
  const [serverSearchResults, setServerSearchResults] = useState([])
  const [isNearMeLoading, setIsNearMeLoading] = useState(false)
  const latestSearchRequestRef = useRef(0)
  const serverSearchCacheRef = useRef(new Map())

  const handleGlobalSearch = useCallback((query) => {
    const normalized = String(query || '').trimStart()
    setGlobalSearchQuery(normalized.length >= 2 ? normalized : '')
  }, [])

  const loadHostels = useCallback(() => {
    setHostels([])
    setLoading(false)
  }, [])

  useEffect(() => {
    loadHostels()
    const poller = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadHostels()
      }
    }, 12000)
    return () => {
      clearInterval(poller)
    }
  }, [loadHostels])

  const normalizedGlobalQuery = useMemo(() => globalSearchQuery.trim().toLowerCase(), [globalSearchQuery])

  const globalSearchMatches = useMemo(() => {
    if (!normalizedGlobalQuery) return []
    return hostels.filter((hostel) => {
      const name = String(hostel.name || '').toLowerCase()
      const address = String(hostel.address || '').toLowerCase()
      const standardMatch = name.includes(normalizedGlobalQuery) || address.includes(normalizedGlobalQuery)
      if (standardMatch) return true
      return matchesAbbreviationFast(address, normalizedGlobalQuery) || matchesAbbreviationFast(name, normalizedGlobalQuery)
    })
  }, [hostels, normalizedGlobalQuery])

  useEffect(() => {
    if (!normalizedGlobalQuery) {
      setServerSearchResults([])
      return
    }
    setServerSearchResults(globalSearchMatches)
  }, [normalizedGlobalQuery, globalSearchMatches])

  const searchOnlyResults = useMemo(() => {
    if (!normalizedGlobalQuery) return []
    return serverSearchResults.length > 0 ? serverSearchResults : globalSearchMatches
  }, [normalizedGlobalQuery, serverSearchResults, globalSearchMatches])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-body selection:bg-orange-100 selection:text-orange-600">
      <Seo
        title="AI-Powered Private Student Hostel Software & Verified PG Finder"
        description="AavaStay is an AI-powered private student hostel accommodation software that helps students find verified PGs and hostels easily. Features include AI hostel booking system, verified PG finder, automated rent management, and digital QR security."
        keywords="student hostel management software, verified PG finder, private hostel accommodation, AI hostel booking system, AavaStay, student PG accommodation"
        canonicalPath="/"
      />

      <Navbar
        onNearMe={() => {}}
        onClearNearMe={() => {}}
        isNearMeActive={false}
        isNearMeLoading={false}
        locationName={null}
        onGlobalSearch={handleGlobalSearch}
        globalSearchQuery={globalSearchQuery}
        searchResults={searchOnlyResults}
      />

      <main className="relative overflow-clip min-h-[50vh]">
        {/* HERO BACKGROUND BANNER */}
        <section ref={heroSectionRef} className="relative pt-20 md:pt-24 lg:pt-32 overflow-visible bg-white w-full lg:min-h-[85vh] flex items-center">
          
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between w-full">
            {/* Left Side Content */}
            <div className="w-full lg:w-[45%] pt-12 pb-16 lg:py-0 z-20 flex flex-col items-center lg:items-start text-center lg:text-left">
              
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 border border-orange-100 mb-6">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
                <span className="text-[11px] sm:text-xs font-bold text-orange-600 tracking-wide uppercase">The Future of Hostel Living</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-display font-extrabold text-slate-900 tracking-tight leading-[1.1] mb-6">
                Smart Housing.<br/>
                <span className="text-orange-500">Zero Management Hassle.</span>
              </h1>

              <p className="text-slate-500 text-base sm:text-lg leading-relaxed max-w-lg mb-8">
                Empower your hostel with an all-in-one digital operating system. From automated rent collection to real-time resident care, Aavastay puts your entire property on autopilot.
              </p>

              <div className="flex flex-col sm:flex-row justify-center lg:justify-start items-center gap-4 w-full lg:w-auto">
                <button className="w-full sm:w-auto px-8 py-3.5 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/25 transition-all transform hover:-translate-y-0.5">
                  Get Started for Free
                </button>
                <button className="w-full sm:w-auto px-8 py-3.5 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-xl border border-slate-200 transition-all">
                  Book a Demo
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 sm:gap-6 mt-8 pt-6 border-t border-slate-100 w-full justify-center lg:justify-start">
                <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                  <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Zero Setup Fees
                </div>
                <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                  <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  24/7 AI Support
                </div>
                <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                  <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Cloud Secure
                </div>
              </div>

            </div>

            {/* Right Side Image & Floating Elements Container */}
            <div className="relative w-full lg:w-[55%]">
            
            {/* Responsive Background Images with Parallax Scale */}
            <motion.picture style={{ scale: bgScale }} className="w-full block origin-center pointer-events-none bg-white relative z-0">
              <source media="(min-width: 768px)" srcSet="/assets/desktophero.png" />
              <img 
                src="/assets/mobilehero.png" 
                alt="Aavastay Background" 
                className="w-full h-auto block bg-white" 
                loading="lazy" 
              />
            </motion.picture>

            {/* Floating Cards (Tablet and Desktop) */}
            <div className="hidden md:block absolute inset-0 z-10 pointer-events-none">
              
              {/* 1. Complaints Resolved */}
              <div className="absolute right-[75%] top-[70%] -translate-y-1/2 bg-white/95 backdrop-blur-md border border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.06)] rounded-xl p-4 w-40 pointer-events-auto">
                <div className="text-[10px] text-slate-500 font-semibold mb-1">Complaints Resolved</div>
                <div className="flex items-end gap-2 mb-1.5">
                  <div className="text-2xl font-bold text-slate-900 tracking-tight">18 <span className="text-slate-400 font-medium text-lg">→</span> 03</div>
                </div>
                <div className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                  ↓ 83% improvement
                </div>
              </div>

              {/* 2. Occupancy Rate */}
              <div className="absolute left-[52%] bottom-[85%] bg-white/95 backdrop-blur-md border border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.06)] rounded-xl p-4 w-40 pointer-events-auto">
                <div className="text-[10px] text-slate-500 font-semibold mb-1">Occupancy Rate</div>
                <div className="flex items-end justify-between mb-1.5">
                  <div className="text-2xl font-bold text-slate-900 tracking-tight">92.4%</div>
                  <svg className="w-10 h-5 text-orange-500 mb-1" viewBox="0 0 40 16" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M0 12L10 8L20 14L30 4L40 0" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                  ↑ 8.2% this month
                </div>
              </div>

              {/* 3. Monthly Revenue */}
              <div className="absolute left-[82%] bottom-[72%] bg-white/95 backdrop-blur-md border border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.06)] rounded-xl p-4 w-40 pointer-events-auto">
                <div className="text-[10px] text-slate-500 font-semibold mb-1">Monthly Revenue</div>
                <div className="flex items-end gap-2 mb-1.5">
                  <div className="text-2xl font-bold text-slate-900 tracking-tight">₹4.82L</div>
                </div>
                <div className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                  ↑ 12.6% this month
                </div>
              </div>

              {/* 4. Automation Score */}
              <div className="absolute left-[68%] top-[85%] bg-white/95 backdrop-blur-md border border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.06)] rounded-xl p-4 w-40 pointer-events-auto">
                <div className="text-[10px] text-slate-500 font-semibold mb-1">Automation Score</div>
                <div className="flex items-end gap-2 mb-1.5">
                  <div className="text-2xl font-bold text-slate-900 tracking-tight">78%</div>
                </div>
                <div className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                  ↑ 24% this month
                </div>
              </div>

            </div>
          </div>
        </div>
        </section>

        {/* LINE BY LINE WALKTHROUGH WITH SCROLL-ANIMATED CONNECTING SVG PATH */}
        <section id="tour" ref={tourSectionRef} className="relative pt-12 pb-24 lg:pt-16 lg:pt-32 bg-white overflow-clip">
          <ScrollAnimatedSectionConnector targetRef={tourSectionRef} />

          <div className="hidden lg:block max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-32 relative z-10">
            {/* Row 1: Financials */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className="sticky top-[2vh] lg:static z-[11] lg:z-auto flex flex-col lg:flex-row lg:items-center gap-8 sm:gap-10 lg:gap-48 xl:gap-64 bg-slate-50 lg:bg-transparent p-6 sm:p-8 lg:p-0 rounded-[2rem] lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.08)] lg:shadow-none border border-slate-200 lg:border-none relative"
            >
              <div className="flex-1 space-y-5 lg:space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Wallet className="w-6 h-6" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">Automate your finances</h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Stop chasing students for rent. Aavastay automatically generates invoices, tracks late fees, and provides clear GST billing. See exactly who has paid and who hasn't at a single glance.
                </p>
                <ul className="space-y-3 text-slate-600">
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Automated monthly billing</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Real-time revenue analytics</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Integrated late fee tracking</li>
                </ul>
              </div>
              <div className="flex-1 w-full relative">
                <div className="relative min-h-[280px] sm:min-h-[320px] lg:min-h-[360px] bg-slate-50 lg:bg-slate-50 rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center p-4 sm:p-6 border border-slate-100 lg:border-slate-100 bg-white">
                  <div className="w-full max-w-sm space-y-4">
                    <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex justify-between items-center">
                      <div>
                        <div className="text-sm font-medium text-slate-500 mb-1">Total Revenue</div>
                        <div className="text-3xl font-bold text-slate-900">₹4,52,000</div>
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
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Row 2: Security */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className="sticky top-[2vh] lg:static z-[12] lg:z-auto flex flex-col lg:flex-row-reverse lg:items-center gap-8 sm:gap-10 lg:gap-48 xl:gap-64 bg-white lg:bg-transparent p-6 sm:p-8 lg:p-0 rounded-[2rem] lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.08)] lg:shadow-none border border-slate-200 lg:border-none relative"
            >
              <div className="flex-1 space-y-5 lg:space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">Ironclad security & attendance</h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Ditch the paper registers. Our dynamic QR code system logs every entry and exit with timestamp precision. You always know exactly who is inside the premises.
                </p>
                <ul className="space-y-3 text-slate-600">
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Rotating QR codes prevent sharing</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Live attendance dashboard</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Visitor tracking and approval</li>
                </ul>
              </div>
              <div className="flex-1 w-full relative">
                <div className="relative min-h-[280px] sm:min-h-[320px] lg:min-h-[360px] bg-orange-50/50 rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center p-3 sm:p-6 border border-orange-100/50">
                  <div className="w-48 h-[280px] sm:w-56 sm:h-[330px] shrink-0 origin-center bg-white rounded-[1.5rem] sm:rounded-[2rem] shadow-[0_15px_40px_rgb(0,0,0,0.08)] border-[5px] sm:border-[6px] border-slate-900 p-4 sm:p-5 relative overflow-hidden flex flex-col items-center justify-between">
                    <div className="w-16 h-1.5 bg-slate-200 rounded-full absolute top-3 left-1/2 -translate-x-1/2" />
                    <div className="mt-8 text-center w-full">
                      <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-3">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <div className="text-lg font-bold text-slate-900">Student Access</div>
                      <div className="text-xs font-medium text-slate-500 mt-1">Valid for 30s</div>
                    </div>
                    <div className="w-40 h-40 bg-white border-2 border-dashed border-slate-300 rounded-2xl relative flex items-center justify-center p-2 mt-2 mb-4">
                      <div className="w-full h-full bg-slate-900 rounded-xl relative overflow-hidden flex items-center justify-center">
                        <div className="absolute inset-0 grid grid-cols-5 grid-rows-5 gap-1 p-2.5">
                          {[...Array(25)].map((_, i) => (
                            <div key={i} className={`bg-white rounded-sm ${[0, 4, 20, 24].includes(i) ? 'opacity-100 scale-[1.3]' : (i % 2 === 0 || i % 7 === 0 ? 'opacity-90' : 'opacity-0')}`} />
                          ))}
                        </div>
                        <motion.div
                          animate={{ y: [-60, 60, -60] }}
                          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                          className="absolute w-full h-[2px] bg-orange-500 shadow-[0_0_15px_2px_#f97316] z-10"
                        />
                      </div>
                    </div>
                    <div className="w-full py-3 bg-slate-50 rounded-xl text-center">
                      <div className="text-xs font-bold text-slate-900 tracking-widest uppercase">ID: 8492-AV</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Row 3: Capacity Tracking */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className="sticky top-[2vh] lg:static z-[13] lg:z-auto flex flex-col lg:flex-row lg:items-center gap-8 sm:gap-10 lg:gap-48 xl:gap-64 bg-slate-50 lg:bg-transparent p-6 sm:p-8 lg:p-0 rounded-[2rem] lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.08)] lg:shadow-none border border-slate-200 lg:border-none relative"
            >
              <div className="flex-1 space-y-5 lg:space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <BedDouble className="w-6 h-6" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">Live capacity tracking</h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Never double-book a bed again. Our intelligent room mapping gives you a bird's-eye view of your entire property. Track vacant beds, room types, and amenities in real-time.
                </p>
                <ul className="space-y-3 text-slate-600">
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Visual floor plan mapping</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Granular bed-level availability</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Dynamic pricing per room type</li>
                </ul>
              </div>
              <div className="flex-1 w-full relative">
                <div className="relative min-h-[280px] sm:min-h-[320px] lg:min-h-[360px] bg-slate-50 rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center p-3 sm:p-6 border border-slate-100">
                  <div className="w-full max-w-sm space-y-4">
                    <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] relative overflow-hidden">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Deluxe Suite</div>
                          <div className="font-bold text-slate-900 text-lg">Room 302 (3-Sharing)</div>
                        </div>
                        <div className="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">1 Bed Left</div>
                      </div>
                      <div className="grid grid-cols-3 gap-3 mb-5">
                        <div className="bg-slate-50 rounded-xl p-3 flex flex-col items-center justify-center border-2 border-slate-100">
                          <div className="w-8 h-8 bg-slate-200 rounded-md mb-2" />
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Occupied</div>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-3 flex flex-col items-center justify-center border-2 border-slate-100">
                          <div className="w-8 h-8 bg-slate-200 rounded-md mb-2" />
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Occupied</div>
                        </div>
                        <div className="bg-orange-50 rounded-xl p-3 flex flex-col items-center justify-center border-2 border-orange-200 relative shadow-[0_0_15px_rgba(249,115,22,0.1)]">
                          <div className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white" />
                          <div className="w-8 h-8 bg-orange-200 rounded-md mb-2" />
                          <div className="text-[10px] font-bold text-orange-600 uppercase tracking-wide">Available</div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="px-2 py-1 bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider rounded">AC Included</div>
                        <div className="px-2 py-1 bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider rounded">Attached Bath</div>
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex justify-between items-center opacity-70">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 text-sm">Total Capacity</div>
                          <div className="text-xs text-slate-500">Block A</div>
                        </div>
                      </div>
                      <div className="font-bold text-slate-900">142 / 150</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Row 4: Warden Operations */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className="sticky top-[2vh] lg:static z-[14] lg:z-auto flex flex-col lg:flex-row-reverse lg:items-center gap-8 sm:gap-10 lg:gap-48 xl:gap-64 bg-white lg:bg-transparent p-6 sm:p-8 lg:p-0 rounded-[2rem] lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.08)] lg:shadow-none border border-slate-200 lg:border-none relative"
            >
              <div className="flex-1 space-y-5 lg:space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">Empower your wardens</h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Give your staff the tools they need to operate efficiently. From one-tap outpass approvals to assigning maintenance complaints, everything is handled digitally.
                </p>
                <ul className="space-y-3 text-slate-600">
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Digital leave/outpass requests</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Maintenance ticketing system</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Parent notification triggers</li>
                </ul>
              </div>
              <div className="flex-1 w-full relative">
                <div className="relative min-h-[280px] sm:min-h-[320px] lg:min-h-[360px] bg-slate-50 rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center p-3 sm:p-6 border border-slate-100">
                  <WardenOpsMockup />
                </div>
              </div>
            </motion.div>

            {/* Row 5: Student Community */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className="sticky top-[2vh] lg:static z-[15] lg:z-auto flex flex-col lg:flex-row lg:items-center gap-8 sm:gap-10 lg:gap-48 xl:gap-64 bg-slate-50 lg:bg-transparent p-6 sm:p-8 lg:p-0 rounded-[2rem] lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.08)] lg:shadow-none border border-slate-200 lg:border-none relative"
            >
              <div className="flex-1 space-y-5 lg:space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Smartphone className="w-6 h-6" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">A vibrant student community</h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Management software shouldn't just be for operators. We give students a beautiful app to interact with the hostel, order late-night food, and connect with their peers.
                </p>
                <ul className="space-y-3 text-slate-600">
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Anonymous confessions board</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Internal student marketplace</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Night Owl cafe ordering</li>
                </ul>
              </div>
              <div className="flex-1 w-full relative">
                <div className="relative min-h-[280px] sm:min-h-[320px] lg:min-h-[360px] bg-orange-50/50 rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center p-3 sm:p-6 border border-orange-100/50">
                  <div className="w-48 h-[270px] sm:w-56 sm:h-[320px] shrink-0 origin-center bg-white rounded-[1.5rem] sm:rounded-[1.8rem] shadow-[0_15px_40px_rgb(0,0,0,0.06)] border-[4px] sm:border-[5px] border-slate-900 p-3 sm:p-4 flex flex-col relative overflow-hidden">
                    <div className="text-center font-bold text-slate-900 mb-5 pb-3 border-b border-slate-100">Confessions</div>
                    <div className="space-y-5 flex-1">
                      <div className="bg-slate-100 p-3.5 rounded-2xl rounded-tl-none">
                        <div className="w-full h-2 bg-slate-200 rounded-full mb-2.5" />
                        <div className="w-3/4 h-2 bg-slate-200 rounded-full" />
                      </div>
                      <div className="bg-orange-100 p-3.5 rounded-2xl rounded-tr-none ml-auto w-4/5">
                        <div className="w-full h-2 bg-orange-200 rounded-full mb-2.5" />
                        <div className="w-1/2 h-2 bg-orange-200 rounded-full" />
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <div className="w-full h-10 bg-slate-100 rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Row 6: Multiple Properties */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className="sticky top-[2vh] lg:static z-[16] lg:z-auto flex flex-col lg:flex-row-reverse lg:items-center gap-8 sm:gap-10 lg:gap-48 xl:gap-64 bg-white lg:bg-transparent p-6 sm:p-8 lg:p-0 rounded-[2rem] lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.08)] lg:shadow-none border border-slate-200 lg:border-none relative"
            >
              <div className="flex-1 space-y-5 lg:space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Building2 className="w-6 h-6" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">One dashboard, every property</h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Run a single PG or a whole chain of hostels without juggling logins. Track revenue, occupancy, and dues across every branch, then jump into any property in one click.
                </p>
                <ul className="space-y-3 text-slate-600">
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Consolidated revenue across branches</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Branch-level occupancy analytics</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Staff access scoped per property</li>
                </ul>
              </div>
              <div className="flex-1 w-full relative">
                <div className="relative min-h-[280px] sm:min-h-[320px] lg:min-h-[360px] bg-slate-50 rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center p-3 sm:p-6 border border-slate-100">
                  <div className="w-full max-w-sm space-y-3">
                    <div className="bg-white p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] relative overflow-hidden">
                      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div className="font-bold text-slate-900 text-sm">My Properties</div>
                        </div>
                        <div className="px-2.5 py-1 bg-orange-50 text-orange-600 text-[10px] font-bold uppercase tracking-wider rounded-md">3 Active</div>
                      </div>
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <div>
                            <div className="text-xs font-bold text-slate-800">Laxmi Niwas</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">Delhi • 142 beds</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-bold text-emerald-600">₹ 6.4L</div>
                            <div className="text-[9px] text-slate-400 mt-0.5">This Month</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <div>
                            <div className="text-xs font-bold text-slate-800">Shri Ram PG</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">Noida • 88 beds</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-bold text-emerald-600">₹ 2.4L</div>
                            <div className="text-[9px] text-slate-400 mt-0.5">This Month</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                          <div>
                            <div className="text-xs font-bold text-slate-800">Casa Stays</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">Delhi • 64 beds</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-bold text-emerald-600">98%</div>
                            <div className="text-[9px] text-slate-400 mt-0.5">Occupancy</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white p-3 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <TrendingUp className="w-3 h-3" />
                        </div>
                        <div className="text-xs font-bold text-slate-700">Total revenue · All branches</div>
                      </div>
                      <div className="text-sm font-bold text-slate-900">₹ 9.5L</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Row 7: Mess & Announcements */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className="sticky top-[2vh] lg:static z-[17] lg:z-auto flex flex-col lg:flex-row lg:items-center gap-8 sm:gap-10 lg:gap-48 xl:gap-64 bg-slate-50 lg:bg-transparent p-6 sm:p-8 lg:p-0 rounded-[2rem] lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.08)] lg:shadow-none border border-slate-200 lg:border-none relative"
            >
              <div className="flex-1 space-y-5 lg:space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Megaphone className="w-6 h-6" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">Keep everyone in the loop</h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Broadcast important updates instantly and keep your students informed about daily dining. No more messy WhatsApp groups or unread notice boards.
                </p>
                <ul className="space-y-3 text-slate-600">
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Push notification announcements</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Interactive daily mess menus</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Student voting on food items</li>
                </ul>
              </div>
              <div className="flex-1 w-full relative">
                <div className="relative min-h-[280px] sm:min-h-[320px] lg:min-h-[360px] bg-orange-50/50 rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center p-3 sm:p-6 border border-orange-100/50">
                  <div className="w-full max-w-sm space-y-4">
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
                        <div className="flex justify-between items-center">
                          <div className="text-sm font-medium text-slate-700">Paneer Butter Masala</div>
                          <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        </div>
                        <div className="flex justify-between items-center">
                          <div className="text-sm font-medium text-slate-700">Jeera Rice & Dal Tadka</div>
                          <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        </div>
                        <div className="flex justify-between items-center">
                          <div className="text-sm font-medium text-slate-700">Gulab Jamun</div>
                          <div className="w-2 h-2 rounded-full bg-orange-500" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          <TabletStackedCards />
        </section>

        {/* NEW FEATURE GRID (Replacing Clean CTA) */}
        <section className="py-24 md:py-32 bg-slate-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-5xl font-display font-bold text-orange-500 mb-6 tracking-tight">
                The Ultimate Hostel Toolkit
              </h2>
              <p className="text-lg md:text-xl font-body font-bold text-orange-400">
                From revenue to residents, manage your entire property with precision and ease.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1 */}
              <div className="bg-white p-8 md:p-10 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow group">
                <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center mb-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-8 h-8 bg-orange-200 rounded-bl-full transition-transform group-hover:scale-110" />
                  <IndianRupee className="text-orange-500 relative z-10" size={32} />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">Financial Control</h3>
                <p className="text-slate-500 leading-relaxed">
                  Engineered to make all fee collections, dues, and financial operations seamless and hassle-free.
                </p>
              </div>

              {/* Card 2 */}
              <div className="bg-white p-8 md:p-10 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow group">
                <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center mb-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-8 h-8 bg-orange-200 rounded-bl-full transition-transform group-hover:scale-110" />
                  <TrendingUp className="text-orange-500 relative z-10" size={32} />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">Occupancy Growth</h3>
                <p className="text-slate-500 leading-relaxed">
                  Equips your team with powerful insights to drive bookings, convert leads, and maximize revenue.
                </p>
              </div>

              {/* Card 3 */}
              <div className="bg-white p-8 md:p-10 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow group">
                <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center mb-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-8 h-8 bg-orange-200 rounded-bl-full transition-transform group-hover:scale-110" />
                  <MonitorCheck className="text-orange-500 relative z-10" size={32} />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">Operational Mastery</h3>
                <p className="text-slate-500 leading-relaxed">
                  Guarantees efficient, precise, and effortless execution of all daily maintenance and operational tasks.
                </p>
              </div>

              {/* Card 4 */}
              <div className="bg-white p-8 md:p-10 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow group">
                <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center mb-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-8 h-8 bg-orange-200 rounded-bl-full transition-transform group-hover:scale-110" />
                  <Users className="text-orange-500 relative z-10" size={32} />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">Student Engagement</h3>
                <p className="text-slate-500 leading-relaxed">
                  Transforms the resident experience by keeping communication active and making everyday living smooth.
                </p>
              </div>
            </div>
          </div>
        </section>
        <Suspense fallback={<div className="h-40 flex items-center justify-center">Loading...</div>}>
          <TenantManagementSection />
        </Suspense>

{/* OPERATION MANAGEMENT SECTION */}
        <section className="py-16 sm:py-24 bg-white relative">
          <div className="absolute inset-0 bg-slate-50/50 pointer-events-none" />
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            
            {/* Header */}
            <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 flex flex-col items-center">
              <div className="inline-block px-4 py-1.5 bg-orange-500 text-white font-bold rounded-sm text-sm mb-6 uppercase tracking-wider">
                Operation Management
              </div>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-slate-900 tracking-tight mb-4 leading-tight">
                Everything you need to <br className="sm:hidden"/><span className="text-orange-500">run your hostel</span>
              </h2>
              <p className="text-slate-500 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
                From handling student complaints to managing the mess menu, digitize your daily workflows and boost operational efficiency.
              </p>
            </div>

            {/* Masonry Layout */}
            <div className="flex flex-col md:flex-row gap-6 lg:gap-8">
              
              {/* LEFT COLUMN */}
              <div className="flex-1 flex flex-col gap-6 lg:gap-8">
                
                {/* Card 1: Complaint Management */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col xl:flex-row gap-8 items-center transition-transform hover:-translate-y-1 duration-300">
                  {/* Illustration */}
                  <div className="w-full xl:w-1/2 bg-orange-50/50 rounded-2xl p-6 relative flex items-center justify-center min-h-[220px]">
                    <div className="absolute top-4 right-4 bg-[#FEF08A] text-[#854D0E] text-[10px] font-bold px-2 py-1.5 rounded-lg flex items-center gap-1 shadow-sm">
                      <div className="w-3 h-3 bg-green-500 rounded-sm flex items-center justify-center">
                        <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                      </div>
                      Mark as resolved
                    </div>
                    <div className="bg-white rounded-2xl p-4 w-full max-w-[240px] shadow-sm relative mt-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-orange-100 flex items-center justify-center">
                            <ClipboardList className="w-3.5 h-3.5 text-orange-600" />
                          </div>
                          <div className="text-[10px] font-bold text-slate-800">Open Ticket</div>
                        </div>
                        <div className="bg-[#FEF08A] text-[#854D0E] text-[8px] font-bold px-2 py-0.5 rounded">New</div>
                      </div>
                      <div className="flex items-center gap-3 mb-3">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="avatar" className="w-8 h-8 rounded-full bg-slate-100" />
                        <div>
                          <div className="text-xs font-bold text-slate-800">Himanshu Saini</div>
                          <div className="text-[9px] text-slate-400">Room 3 • Laxmi Niwas</div>
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5">
                        <div className="text-[10px] font-bold text-slate-800 mb-0.5">Fridge not working</div>
                        <div className="text-[9px] text-slate-400">Repairs & maintenance • 10:42 AM</div>
                      </div>
                    </div>
                  </div>
                  {/* Text */}
                  <div className="w-full xl:w-1/2">
                    <h3 className="text-xl font-display font-semibold text-[#ea580c] mb-3">Complaints & Issues</h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      Resolve tenant complaints seamlessly. Our automated system tracks and manages maintenance issues from raised tickets to resolution, boosting tenant satisfaction.
                    </p>
                  </div>
                </div>

                {/* Card 3: Food Management */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col-reverse xl:flex-row gap-8 items-center transition-transform hover:-translate-y-1 duration-300">
                  {/* Text */}
                  <div className="w-full xl:w-1/2">
                    <h3 className="text-xl font-display font-semibold text-[#ea580c] mb-3">Mess Menu & Food</h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      Share weekly mess menus, manage daily meal options, and allow students to opt-in or opt-out. Reduce food waste with efficient, real-time meal planning.
                    </p>
                  </div>
                  {/* Illustration */}
                  <div className="w-full xl:w-1/2 bg-orange-50/50 rounded-2xl p-6 relative flex items-center justify-center min-h-[220px]">
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-wrap justify-center gap-1 bg-white/50 backdrop-blur-sm p-1 rounded-full text-[8px] font-bold text-slate-500">
                        <div className="bg-orange-100 text-orange-600 px-2.5 py-1 rounded-full">ALL</div>
                        <div className="px-2.5 py-1 rounded-full">TUESDAY</div>
                        <div className="px-2.5 py-1 rounded-full">WEDNESDAY</div>
                      </div>
                    <div className="bg-white rounded-xl p-3 w-full shadow-sm mt-8 relative max-w-[220px]">
                      <div className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                        <div className="w-5 h-5 bg-[#FEF08A] rounded flex items-center justify-center"><Utensils className="w-3 h-3 text-orange-600" /></div>
                        Lunch
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className="flex items-center gap-1 text-[9px] text-green-600 font-bold mb-0.5">
                            <div className="w-2 h-2 border border-green-600 rounded-sm flex items-center justify-center"><div className="w-1 h-1 bg-green-600 rounded-full" /></div> Veg
                          </div>
                          <div className="text-[9px] text-slate-400">Vada, Idli, Sambhar,</div>
                        </div>
                        <div>
                          <div className="flex items-center gap-1 text-[9px] text-red-500 font-bold mb-0.5">
                            <div className="w-2 h-2 border border-red-500 rounded-sm flex items-center justify-center"><div className="w-1 h-1 bg-red-500 rounded-full" /></div> Non-veg
                          </div>
                          <div className="text-[9px] text-slate-400">Omelette, Boiled egg</div>
                        </div>
                      </div>
                    </div>
                    <div className="absolute bottom-4 left-4 bg-[#FEF08A] text-[#854D0E] text-[8px] font-bold px-2 py-1 rounded">
                      + 88889 tenants opt for this variety
                    </div>
                  </div>
                </div>

                {/* Card 5: Community */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col xl:flex-row gap-8 items-start transition-transform hover:-translate-y-1 duration-300">
                  {/* Illustration */}
                  <div className="w-full xl:w-1/2 bg-orange-50/50 rounded-2xl p-4 relative min-h-[220px]">
                    <div className="bg-white rounded-xl p-3 w-full shadow-sm">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-[8px] font-bold">YB</div>
                        <div className="text-[10px] font-bold text-slate-700">YourBrand</div>
                        <MoreVertical className="w-3 h-3 text-slate-400 ml-auto" />
                      </div>
                      <p className="text-[9px] text-slate-600 mb-2">We've arranged a small get-together at club house today @6pm</p>
                      <div className="w-full h-20 bg-slate-200 rounded-lg overflow-hidden relative">
                         <div className="absolute inset-0 bg-gradient-to-tr from-amber-100 to-orange-100"></div>
                         <div className="absolute inset-0 flex items-center justify-center text-xl">🎉🧁</div>
                      </div>
                    </div>
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[#FEF08A] text-[#854D0E] text-[8px] font-bold px-2 py-1 rounded shadow-sm whitespace-nowrap">
                      + 88889 tenants joined
                    </div>
                  </div>
                  {/* Text */}
                  <div className="w-full xl:w-1/2 pt-2">
                    <h3 className="text-xl font-display font-semibold text-[#ea580c] mb-3">Announcements</h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      Broadcast important hostel announcements, policies, and upcoming events. Keep your tenants informed instantly via digital notice boards.
                    </p>
                  </div>
                </div>

                {/* Card 6: Room Allocation */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col xl:flex-row gap-8 items-start transition-transform hover:-translate-y-1 duration-300">
                  {/* Illustration */}
                  <div className="w-full xl:w-1/2 bg-orange-50/50 rounded-2xl p-4 relative min-h-[220px] flex items-center justify-center">
                    <div className="bg-white rounded-xl p-4 w-full max-w-[240px] shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <div className="text-xs font-bold text-slate-800">1st Floor Overview</div>
                        <div className="bg-orange-50 text-orange-600 px-2 py-0.5 rounded text-[9px] font-bold">2 Vacant</div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {/* Room 101 */}
                        <div className="border border-slate-100 rounded-lg p-2">
                          <div className="text-[10px] font-bold text-slate-700 mb-2">Room 101</div>
                          <div className="flex gap-1.5">
                            <div className="flex-1 h-6 bg-red-100 rounded flex items-center justify-center relative group">
                               <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                            </div>
                            <div className="flex-1 h-6 bg-red-100 rounded flex items-center justify-center relative">
                               <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                            </div>
                          </div>
                        </div>
                        {/* Room 102 */}
                        <div className="border border-slate-100 rounded-lg p-2">
                          <div className="text-[10px] font-bold text-slate-700 mb-2">Room 102</div>
                          <div className="flex gap-1.5">
                            <div className="flex-1 h-6 bg-red-100 rounded flex items-center justify-center relative">
                               <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                            </div>
                            <div className="flex-1 h-6 bg-green-100 rounded flex items-center justify-center relative">
                               <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="absolute top-4 left-4 bg-white/80 backdrop-blur shadow-sm p-1.5 rounded-lg flex items-center gap-1.5 z-10">
                      <BedDouble className="w-3.5 h-3.5 text-orange-600" />
                      <span className="text-[9px] font-bold text-slate-900">Inventory</span>
                    </div>
                  </div>
                  {/* Text */}
                  <div className="w-full xl:w-1/2 pt-2">
                    <h3 className="text-xl font-display font-semibold text-[#ea580c] mb-3">Enquiries & Pre-Booking</h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      Manage prospective leads efficiently. Track walk-in enquiries, handle pre-bookings, and convert leads into tenants seamlessly with our digital onboarding flow.
                    </p>
                  </div>
                </div>

                {/* Card 9: QR Logs & Security */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col-reverse md:flex-col gap-6 transition-transform hover:-translate-y-1 duration-300">
                  {/* Text */}
                  <div>
                    <h3 className="text-xl font-display font-semibold text-[#ea580c] mb-3">QR Logs & Security</h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      Monitor entry and exit logs in real-time. Secure your premises with digital QR-based check-ins for students and staff, complete with instant notifications.
                    </p>
                  </div>
                  {/* Illustration */}
                  <div className="w-full bg-orange-50/50 rounded-2xl p-6 relative flex flex-col items-center justify-center min-h-[220px]">
                    <div className="bg-white rounded-xl p-4 w-full shadow-sm relative max-w-[260px]">
                      <div className="flex items-center justify-between mb-4">
                         <div className="flex items-center gap-2">
                           <div className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center">
                             <QrCode className="w-3.5 h-3.5 text-orange-600" />
                           </div>
                           <div className="text-[10px] font-bold text-slate-800">Recent Scans</div>
                         </div>
                         <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                      </div>
                      
                      <div className="space-y-3">
                        {/* Log 1 */}
                        <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          <div>
                            <div className="text-[10px] font-bold text-slate-700">Ravi Sharma</div>
                            <div className="text-[8px] text-slate-400 mt-0.5">Main Gate Entry</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[9px] text-green-600 font-bold bg-green-100 px-1.5 py-0.5 rounded">Granted</div>
                            <div className="text-[7px] text-slate-400 mt-1">10:42 AM</div>
                          </div>
                        </div>
                        {/* Log 2 */}
                        <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          <div>
                            <div className="text-[10px] font-bold text-slate-700">Sita Devi</div>
                            <div className="text-[8px] text-slate-400 mt-0.5">Staff Exit</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[9px] text-slate-600 font-bold bg-slate-200 px-1.5 py-0.5 rounded">Logged</div>
                            <div className="text-[7px] text-slate-400 mt-1">09:15 AM</div>
                          </div>
                        </div>
                      </div>
                      <button className="w-full mt-3 bg-orange-50 text-orange-600 text-[9px] font-bold py-1.5 rounded-lg flex items-center justify-center gap-1 hover:bg-orange-100 transition-colors">
                        View All Logs
                        <ArrowRight className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                </div>

              </div>

              {/* RIGHT COLUMN */}
              <div className="flex-1 flex flex-col gap-6 lg:gap-8">

                {/* Card 2: Attendance & Outpass */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col-reverse md:flex-col gap-6 transition-transform hover:-translate-y-1 duration-300">
                  {/* Text */}
                  <div>
                    <h3 className="text-xl font-display font-semibold text-[#ea580c] mb-3">Leaves & Visitor Passes</h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      Digitize leave requests and visitor approvals. Maintain accurate attendance logs and handle outpass requests seamlessly, ensuring complete security.
                    </p>
                  </div>
                  {/* Illustration */}
                  <div className="w-full bg-orange-50/50 rounded-2xl p-6 relative flex flex-col items-center justify-center min-h-[220px] gap-3">
                    <div className="flex gap-1 bg-white/50 backdrop-blur-sm p-1 rounded-full text-[8px] font-bold text-slate-500">
                      <div className="bg-orange-100 text-orange-600 px-2.5 py-1 rounded-full">ALL</div>
                      <div className="px-2.5 py-1 rounded-full">NEW</div>
                      <div className="px-2.5 py-1 rounded-full">APPROVED</div>
                    </div>

                    {/* Leave Request Card */}
                    <div className="bg-white rounded-xl p-3.5 w-full shadow-sm relative max-w-[280px] border-l-4 border-amber-400">
                      <div className="flex justify-between items-center mb-2.5">
                        <div className="flex items-center gap-2">
                          <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Mia" alt="avatar" className="w-6 h-6 rounded-full bg-pink-50" />
                          <div>
                            <div className="text-[10px] font-bold text-slate-800">Weekend Leave</div>
                            <div className="text-[8px] text-slate-400">Rahul Sharma • Room 204</div>
                          </div>
                        </div>
                        <div className="bg-amber-100 text-amber-700 text-[8px] font-bold px-1.5 py-0.5 rounded-md">Pending</div>
                      </div>
                      <div className="flex gap-2">
                        <button className="flex-1 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 rounded-lg text-center text-[9px] font-bold text-slate-600 transition-colors">Reject</button>
                        <button className="flex-1 py-1.5 bg-orange-600 hover:bg-orange-700 rounded-lg text-center text-[9px] font-bold text-white shadow-sm shadow-orange-600/30 transition-all active:scale-95">Approve</button>
                      </div>
                    </div>

                    {/* Visitor Pass Card */}
                    <div className="bg-white rounded-xl p-3.5 w-full shadow-sm relative max-w-[280px] border-l-4 border-emerald-500">
                      <div className="flex justify-between items-center mb-2.5">
                        <div className="flex items-center gap-2">
                          <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Amit" alt="avatar" className="w-6 h-6 rounded-full bg-emerald-50" />
                          <div>
                            <div className="text-[10px] font-bold text-slate-800">Visitor Pass</div>
                            <div className="text-[8px] text-slate-400">Amit Kumar (Father) • 2 Hrs</div>
                          </div>
                        </div>
                        <div className="bg-emerald-100 text-emerald-700 text-[8px] font-bold px-1.5 py-0.5 rounded-md">Approved</div>
                      </div>
                      <div className="flex items-center justify-between bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-100">
                        <div className="flex items-center gap-1.5">
                          <QrCode className="w-3 h-3 text-orange-600" />
                          <span className="text-[8px] font-semibold text-slate-600">Gate Entry: 9:30 AM</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="text-[8px] font-bold text-emerald-600">Live</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 4: Electricity Management */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col-reverse md:flex-col gap-6 transition-transform hover:-translate-y-1 duration-300">
                  {/* Text */}
                  <div>
                    <h3 className="text-xl font-display font-semibold text-[#ea580c] mb-3">Utilities & Petty Cash</h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      Track operational expenses with precision. Manage utility bills, electricity metering, and maintain detailed petty cash logs to eliminate financial leakages.
                    </p>
                  </div>
                  {/* Illustration */}
                  <div className="w-full bg-orange-50/50 rounded-2xl pt-6 pb-0 px-6 relative flex flex-col items-center justify-end min-h-[220px] overflow-hidden">
                    <div className="absolute top-4 w-[75%] h-12 bg-white/40 rounded-t-xl"></div>
                    <div className="bg-white rounded-t-xl w-full shadow-sm overflow-hidden z-10 max-w-[280px]">
                      <div className="p-4 relative">
                        <div className="flex justify-between items-start mb-3">
                          <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center">
                            <Zap className="w-3.5 h-3.5 text-orange-600" />
                          </div>
                          <div className="bg-green-100 text-green-600 text-[9px] font-bold px-2 py-0.5 rounded-full">Bill generated</div>
                        </div>
                        <div className="text-[9px] text-slate-400 mb-1">Number of tenants</div>
                        <div className="flex justify-between items-end">
                          <div className="text-lg font-bold text-slate-900">02</div>
                          <div className="bg-slate-50 border border-slate-100 text-slate-500 text-[10px] font-bold px-2.5 py-1 rounded-md">G-001</div>
                        </div>
                        <div className="mt-4">
                          <div className="flex justify-between items-center mb-1">
                            <div className="text-[8px] font-bold text-slate-400">MAY USAGE</div>
                            <div className="text-[8px] font-bold text-orange-600">184 kWh</div>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full w-[84%] bg-orange-500 rounded-full"></div>
                          </div>
                        </div>
                      </div>
                      <div className="bg-[#EFF6FF] px-3 py-2 flex justify-between items-center">
                        <div className="flex items-center gap-1 text-[8px] text-blue-600 font-bold">
                          <Zap className="w-2.5 h-2.5 fill-current" />
                          Electricity bill for May 01 - May 31, 24
                        </div>
                        <button className="bg-orange-500 text-white text-[9px] font-bold px-3 py-1 rounded-full hover:bg-orange-600 transition-colors">
                          Pay Now
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 7: Rent & Invoicing */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col-reverse md:flex-col gap-6 transition-transform hover:-translate-y-1 duration-300">
                  {/* Text */}
                  <div>
                    <h3 className="text-xl font-display font-semibold text-[#ea580c] mb-3">Ledger & Overdues</h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      Automate cash collection and ledgers. Easily track overdue payments, apply late penalties, and maintain transparent financial records for every tenant.
                    </p>
                  </div>
                  {/* Illustration */}
                  <div className="w-full bg-orange-50/50 rounded-2xl p-6 relative flex flex-col items-center justify-center min-h-[220px]">
                    <div className="bg-white rounded-xl p-4 w-full max-w-[260px] shadow-sm relative">
                       <div className="flex items-center justify-between mb-4">
                         <div className="flex items-center gap-2">
                           <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center">
                             <IndianRupee className="w-3.5 h-3.5 text-green-600" />
                           </div>
                           <div>
                             <div className="text-[10px] font-bold text-slate-400">Total Collection</div>
                             <div className="text-sm font-bold text-slate-800">₹ 2,45,000</div>
                           </div>
                         </div>
                         <div className="text-[9px] text-green-600 font-bold bg-green-50 px-2 py-1 rounded">
                           85% Collected
                         </div>
                       </div>
                       <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-4">
                         <div className="h-full w-[85%] bg-green-500 rounded-full"></div>
                       </div>
                       
                       <div className="space-y-3">
                         {/* Tenant 1 */}
                         <div className="flex items-center justify-between border-t border-slate-50 pt-3">
                           <div className="flex items-center gap-2">
                             <div className="w-5 h-5 rounded-full bg-orange-100 flex items-center justify-center text-[8px] font-bold text-orange-600">RK</div>
                             <div>
                               <div className="text-[10px] font-bold text-slate-700">Rahul Kumar</div>
                               <div className="text-[8px] text-slate-400">Room 101</div>
                             </div>
                           </div>
                           <div className="text-right">
                             <div className="text-[10px] font-bold text-slate-700">₹ 8,500</div>
                             <div className="text-[8px] text-green-500 font-bold">Paid</div>
                           </div>
                         </div>
                         {/* Tenant 2 */}
                         <div className="flex items-center justify-between border-t border-slate-50 pt-2">
                           <div className="flex items-center gap-2">
                             <div className="w-5 h-5 rounded-full bg-orange-100 flex items-center justify-center text-[8px] font-bold text-orange-600">AK</div>
                             <div>
                               <div className="text-[10px] font-bold text-slate-700">Amit Kumar</div>
                               <div className="text-[8px] text-slate-400">Room 205</div>
                             </div>
                           </div>
                           <div className="text-right">
                             <div className="text-[10px] font-bold text-slate-700">₹ 8,500</div>
                             <div className="text-[8px] text-orange-500 font-bold">Pending</div>
                           </div>
                         </div>
                       </div>
                       <button className="w-full mt-4 bg-orange-50 text-orange-600 text-[10px] font-bold py-1.5 rounded-lg flex items-center justify-center gap-1 hover:bg-orange-100 transition-colors">
                         Send Reminders
                       </button>
                    </div>
                  </div>
                </div>

                {/* Card 8: Staff & Payroll */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col-reverse md:flex-col gap-6 transition-transform hover:-translate-y-1 duration-300">
                  {/* Text */}
                  <div>
                    <h3 className="text-xl font-display font-semibold text-[#ea580c] mb-3">Staff Directory & Salary</h3>
                    <p className="text-slate-500 leading-relaxed text-sm">
                      Manage your hostel staff effortlessly. Track daily attendance, monitor staff flow, and automate salary calculations from a secure, centralized directory.
                    </p>
                  </div>
                  {/* Illustration */}
                  <div className="w-full bg-orange-50/50 rounded-2xl p-6 relative flex flex-col items-center justify-center min-h-[220px]">
                    <div className="bg-white rounded-xl p-4 w-full shadow-sm relative max-w-[260px]">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                           <Users className="w-3.5 h-3.5 text-orange-600" />
                           Active Staff
                        </h4>
                        <div className="bg-[#FEF08A] text-[#854D0E] text-[8px] font-bold px-2 py-0.5 rounded">3 On Duty</div>
                      </div>
                      <div className="space-y-3">
                        {/* Staff 1 */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Ramu" alt="avatar" className="w-6 h-6 rounded-full bg-slate-100" />
                            <div>
                              <div className="text-[10px] font-bold text-slate-700">Ramesh</div>
                              <div className="text-[8px] text-slate-400">Security Guard</div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end">
                             <div className="flex items-center gap-1 text-[8px] text-green-600 font-bold">
                               <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div> Clocked in
                             </div>
                             <div className="text-[7px] text-slate-400">08:00 AM</div>
                          </div>
                        </div>
                        {/* Staff 2 */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Sita" alt="avatar" className="w-6 h-6 rounded-full bg-slate-100" />
                            <div>
                              <div className="text-[10px] font-bold text-slate-700">Sita Devi</div>
                              <div className="text-[8px] text-slate-400">Housekeeping</div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end">
                             <div className="flex items-center gap-1 text-[8px] text-slate-400 font-bold">
                               <div className="w-1.5 h-1.5 bg-slate-300 rounded-full"></div> Offline
                             </div>
                             <div className="text-[7px] text-slate-400">Ended 05:00 PM</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </section>

        {/* THE AAVASTAY ADVANTAGE SECTION */}
        <section className="py-16 lg:py-24 bg-gradient-to-b from-slate-50/60 via-orange-50/20 to-white relative overflow-hidden">
          {/* Subtle background glow blobs */}
          <div className="absolute top-1/3 -left-32 w-80 h-80 bg-orange-200/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-10 -right-32 w-80 h-80 bg-indigo-200/20 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            {/* Section Header */}
            <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold text-slate-900 tracking-tight mb-4">
                Our Powerful <span className="relative inline-block text-orange-500">
                  Internal System
                  <svg className="absolute -bottom-2 left-0 w-full h-2 text-orange-500/30" viewBox="0 0 200 8" fill="none" preserveAspectRatio="none">
                    <path d="M2 6 C 60 1, 140 1, 198 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </span>
              </h2>
              <p className="text-base sm:text-lg text-slate-600 font-body leading-relaxed">
                Experience the beautifully designed internal ecosystem that makes your hostel stay completely seamless, digital, and connected.
              </p>
            </div>

            {/* 6 Feature Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">

              {/* Card 1: Automated Push Alerts */}
              <div className="group relative overflow-hidden bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgba(249,115,22,0.12)] border border-slate-100/90 hover:border-orange-200 transition-all duration-300 transform hover:-translate-y-1.5 text-center flex flex-col items-center">
                <div className="w-20 h-20 rounded-2xl bg-white border border-slate-100/80 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 relative shadow-sm">
                  {/* Custom SVG Icon - Notification Bell */}
                  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-14 h-14">
                    {/* Glow rings */}
                    <circle cx="32" cy="34" r="21" fill="#FEF08A" opacity="0.5"/>
                    <circle cx="32" cy="34" r="13.5" fill="#FED7AA" opacity="0.4"/>
                    {/* Bell body */}
                    <path d="M32 16.5C25.6 16.5 20.5 21.6 20.5 28V34.2C20.5 35.6 19.6 36.9 18.2 37.4C16.8 38 16.6 39.3 16.6 40.7C16.6 42.6 18.1 44 19.6 44H44.4C45.9 44 47.4 42.6 47.4 40.7C47.4 39.3 47.2 38 45.8 37.4C44.4 36.9 43.5 35.6 43.5 34.2V28C43.5 21.6 38.4 16.5 32 16.5Z" fill="#1E293B"/>
                    {/* Bell accent rim */}
                    <path d="M21.7 42.4H42.3" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round"/>
                    {/* Clapper */}
                    <path d="M29 47.4C29 49.8 30.4 51.4 32 51.4C33.6 51.4 35 49.8 35 47.4H29Z" fill="#F97316"/>
                    {/* Notification dot */}
                    <circle cx="44.6" cy="20.4" r="4.8" fill="#F97316"/>
                    <circle cx="44.6" cy="20.4" r="8.4" stroke="#F97316" strokeOpacity="0.35" strokeWidth="1.6"/>
                    {/* Sound waves */}
                    <path d="M49.8 27.2C52.9 29.6 54.8 32.6 54.8 35.5" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round"/>
                    <path d="M54.5 21.5C56.6 24.5 57.8 28 57.8 32" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" opacity="0.6"/>
                  </svg>
                </div>
                <h3 className="text-xl font-display font-bold text-slate-900 mb-3 group-hover:text-orange-600 transition-colors">
                  Automated Push Alerts
                </h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Send instant notifications and SMS reminders for rent dues, events, or critical updates to keep everyone informed automatically.
                </p>
              </div>

              {/* Card 2: Room & Asset Inventory */}
              <div className="group relative overflow-hidden bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgba(249,115,22,0.12)] border border-slate-100/90 hover:border-orange-200 transition-all duration-300 transform hover:-translate-y-1.5 text-center flex flex-col items-center">
                <div className="w-20 h-20 rounded-2xl bg-white border border-slate-100/80 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 relative shadow-sm">
                  {/* Custom SVG Icon - Room & Bed Inventory */}
                  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-14 h-14">
                    {/* Glow */}
                    <rect x="10" y="10" width="44" height="44" rx="10" fill="#FEF08A" opacity="0.5"/>
                    <rect x="10" y="10" width="44" height="44" rx="10" fill="#FED7AA" opacity="0.35"/>
                    {/* Bed frame (side view) */}
                    <path d="M9 40.5H55" stroke="#1E293B" strokeWidth="4" strokeLinecap="round"/>
                    {/* Bed legs */}
                    <rect x="14" y="42.5" width="3.5" height="8" rx="1.5" fill="#1E293B"/>
                    <rect x="46.5" y="42.5" width="3.5" height="8" rx="1.5" fill="#1E293B"/>
                    {/* Mattress */}
                    <rect x="11" y="32" width="42" height="10" rx="3" fill="#334155"/>
                    {/* Pillow */}
                    <rect x="15" y="23" width="14" height="8" rx="3.5" fill="#F97316"/>
                    {/* Blanket */}
                    <path d="M30 23H47C49.2 23 51 24.8 51 27V31H30V23Z" fill="#F59E0B"/>
                    {/* Blanket fold detail */}
                    <path d="M35 27V30.5M40 27V30.5M45 27V30.5" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round"/>
                    {/* Headboard */}
                    <rect x="13" y="16" width="4" height="24" rx="2" fill="#1E293B"/>
                    {/* Occupancy check badge */}
                    <circle cx="49.5" cy="17.5" r="6.5" fill="#10B981" stroke="white" strokeWidth="2"/>
                    <path d="M46.6 17.5L48.6 19.5L52.2 15.6" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <h3 className="text-xl font-display font-bold text-slate-900 mb-3 group-hover:text-orange-600 transition-colors">
                  Room & Asset Inventory
                </h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Effortlessly manage bed allocations, track room shifting, and monitor hostel assets like furniture in real-time.
                </p>
              </div>

              {/* Card 3: One-Tap Payments */}
              <div className="group relative overflow-hidden bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgba(249,115,22,0.12)] border border-slate-100/90 hover:border-orange-200 transition-all duration-300 transform hover:-translate-y-1.5 text-center flex flex-col items-center">
                <div className="w-20 h-20 rounded-2xl bg-white border border-slate-100/80 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 relative shadow-sm">
                  {/* Custom SVG Icon - One-Tap Payments */}
                  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-14 h-14">
                    {/* Glow */}
                    <circle cx="32" cy="32" r="22" fill="#FEF08A" opacity="0.5"/>
                    <circle cx="32" cy="32" r="14" fill="#FED7AA" opacity="0.35"/>
                    {/* Phone body */}
                    <rect x="26" y="9" width="12" height="42" rx="5" fill="#1E293B"/>
                    {/* Phone screen */}
                    <rect x="28.2" y="12.5" width="7.6" height="31" rx="2.5" fill="#334155"/>
                    {/* Status bar dot */}
                    <circle cx="32" cy="15" r="1.2" fill="#F59E0B"/>
                    {/* Success check on screen */}
                    <circle cx="32" cy="25.5" r="5" fill="#10B981"/>
                    <path d="M29.6 25.5L31.2 27.1L34.4 23.9" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    {/* Card rows */}
                    <rect x="29.8" y="33" width="4.5" height="2.2" rx="1.1" fill="#F97316"/>
                    <rect x="29.8" y="37" width="3.2" height="2.2" rx="1.1" fill="#FDE047"/>
                    {/* Home button */}
                    <rect x="30.2" y="45.5" width="3.6" height="1" rx="0.5" fill="#475569"/>
                    {/* Floating Rupee coin */}
                    <circle cx="17" cy="20" r="6.5" fill="#F59E0B" stroke="#FDE047" strokeWidth="2"/>
                    <path d="M17 16.8V23.2" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round"/>
                    <path d="M14.8 18.2H19.2" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round"/>
                    <path d="M14.8 21H19.2" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round"/>
                    {/* Floating card */}
                    <rect x="40" y="42" width="15" height="10" rx="2.5" fill="#1E293B" transform="rotate(-8 47 47)"/>
                    <rect x="42" y="44.5" width="6" height="4.5" rx="1" fill="#F97316" transform="rotate(-8 47 47)"/>
                  </svg>
                </div>
                <h3 className="text-xl font-display font-bold text-slate-900 mb-3 group-hover:text-orange-600 transition-colors">
                  One-Tap Payments
                </h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Pay your rent, mess bills, and security deposits securely through our integrated digital payment gateway.
                </p>
              </div>

              {/* Card 4: Community Connect */}
              <div className="group relative overflow-hidden bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgba(249,115,22,0.12)] border border-slate-100/90 hover:border-orange-200 transition-all duration-300 transform hover:-translate-y-1.5 text-center flex flex-col items-center">
                <div className="w-20 h-20 rounded-2xl bg-white border border-slate-100/80 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 relative shadow-sm">
                  {/* Custom SVG Icon - Community Connect */}
                  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-14 h-14">
                    {/* Glow */}
                    <circle cx="32" cy="33" r="23" fill="#FEF08A" opacity="0.5"/>
                    {/* Back person (left) */}
                    <circle cx="17" cy="25" r="7" fill="#334155"/>
                    <path d="M6 48C6 36.9 10.9 32 17 32C23.1 32 28 36.9 28 48V50H6V48Z" fill="#334155"/>
                    {/* Back person (right) */}
                    <circle cx="47" cy="25" r="7" fill="#334155"/>
                    <path d="M36 48C36 36.9 40.9 32 47 32C53.1 32 58 36.9 58 48V50H36V48Z" fill="#334155"/>
                    {/* Front person */}
                    <circle cx="32" cy="30" r="9" fill="#F97316"/>
                    <path d="M19 50C19 38.5 24.8 33.5 32 33.5C39.2 33.5 45 38.5 45 50V55H19V50Z" fill="#1E293B"/>
                    {/* Beaming smile dots + sparkle */}
                    <path d="M28.4 31.5C29.2 32.3 30.2 32.3 31 31.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round"/>
                    <path d="M33 31.5C33.8 32.3 34.8 32.3 35.6 31.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round"/>
                    {/* Heart */}
                    <path d="M51.5 9.5C51.5 6.9 49.4 6.5 49 6.5C48.2 6.5 46.5 6.6 46.5 8.2C46.5 6.6 44.8 6.5 44 6.5C43.6 6.5 42.5 6.9 42.5 8.8C42.5 10.3 46.5 12 46.5 12C46.5 12 51.5 10.4 51.5 9.5Z" fill="#F97316" transform="rotate(8 47 9)"/>
                  </svg>
                </div>
                <h3 className="text-xl font-display font-bold text-slate-900 mb-3 group-hover:text-orange-600 transition-colors">
                  Community Connect
                </h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Stay updated with hostel notices, upcoming events, and connect seamlessly with your fellow residents.
                </p>
              </div>

              {/* Card 5: Smart Gatepass */}
              <div className="group relative overflow-hidden bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgba(249,115,22,0.12)] border border-slate-100/90 hover:border-orange-200 transition-all duration-300 transform hover:-translate-y-1.5 text-center flex flex-col items-center">
                <div className="w-20 h-20 rounded-2xl bg-white border border-slate-100/80 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 relative shadow-sm">
{/* Custom SVG Icon - Smart Gatepass */}
                  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-14 h-14">
                    {/* Glow */}
                    <circle cx="32" cy="33" r="22" fill="#FEF08A" opacity="0.5"/>
                    {/* Gatepass card */}
                    <rect x="16" y="12" width="32" height="40" rx="6" fill="#1E293B" transform="rotate(-5 32 32)"/>
                    {/* Screen */}
                    <rect x="19.5" y="16" width="25" height="32" rx="3.5" fill="#334155" transform="rotate(-5 32 32)"/>
                    {/* QR code */}
                    <g transform="rotate(-5 32 32)">
                      <rect x="22.5" y="19" width="6" height="6" rx="1" fill="#F97316"/>
                      <rect x="32" y="19" width="6" height="6" rx="1" fill="#F97316"/>
                      <rect x="22.5" y="29" width="6" height="6" rx="1" fill="#F97316"/>
                      <rect x="32" y="29" width="3" height="3" rx="0.8" fill="#F59E0B"/>
                      <rect x="37" y="29" width="3" height="3" rx="0.8" fill="#F59E0B"/>
                      <rect x="22.5" y="38" width="3" height="3" rx="0.8" fill="#F59E0B"/>
                      <rect x="27" y="38" width="3" height="3" rx="0.8" fill="#F59E0B"/>
                      <rect x="32" y="38" width="6" height="3" rx="0.8" fill="#F97316"/>
                    </g>
                    {/* Scan line */}
                    <path d="M19 27H45" stroke="#F59E0B" strokeWidth="1.4" strokeDasharray="3 2.5" transform="rotate(-5 32 32)" opacity="0.8"/>
                    {/* Passed stamp badge */}
                    <circle cx="50" cy="50" r="7" fill="#10B981" stroke="white" strokeWidth="2"/>
                    <path d="M46.8 50L48.9 52.1L53 47.8" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <h3 className="text-xl font-display font-bold text-slate-900 mb-3 group-hover:text-orange-600 transition-colors">
                  Smart Gatepass
                </h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Generate digital gatepasses for late entries or leaves, directly linked to our automated security system.
                </p>
              </div>

              {/* Card 6: Centralized Dashboard */}
              <div className="group relative overflow-hidden bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgba(249,115,22,0.12)] border border-slate-100/90 hover:border-orange-200 transition-all duration-300 transform hover:-translate-y-1.5 text-center flex flex-col items-center">
                <div className="w-20 h-20 rounded-2xl bg-white border border-slate-100/80 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 relative shadow-sm">
{/* Custom SVG Icon - Centralized Dashboard */}
                  <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-14 h-14">
                    {/* Glow */}
                    <rect x="8" y="8" width="48" height="48" rx="10" fill="#FEF08A" opacity="0.45"/>
                    {/* Monitor body */}
                    <rect x="10" y="14" width="44" height="30" rx="4" fill="#1E293B"/>
                    {/* Screen */}
                    <rect x="13" y="17" width="38" height="24" rx="2.5" fill="#334155"/>
                    {/* Chart bars */}
                    <rect x="18" y="32" width="6" height="6" rx="1.5" fill="#F97316"/>
                    <rect x="28" y="27" width="6" height="11" rx="1.5" fill="#F59E0B"/>
                    <rect x="38" y="23" width="6" height="15" rx="1.5" fill="#10B981"/>
                    {/* Trend line */}
                    <path d="M16 35.5L24 33L33 29.5L42 25.5" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="42" cy="25.5" r="2" fill="#FDE047"/>
                    {/* Screen shine */}
                    <path d="M14 17.5L19.5 14.5" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round"/>
                    {/* Stand */}
                    <rect x="28" y="44" width="8" height="4" fill="#1E2937"/>
                    <rect x="24" y="48" width="16" height="3" rx="1.5" fill="#1E2937"/>
                  </svg>
                </div>
                <h3 className="text-xl font-display font-bold text-slate-900 mb-3 group-hover:text-orange-600 transition-colors">
                  Centralized Dashboard
                </h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Access all your stay-related information, digital receipts, and documents in one beautifully organized place.
                </p>
              </div>

            </div>
          </div>
        </section>

        
{/* DOWNLOAD APP BANNER CARD */}
        <section className="py-8 sm:py-10 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div 
              className="relative overflow-hidden rounded-3xl sm:rounded-[2rem] border border-orange-200/70 shadow-[0_16px_40px_rgba(249,115,22,0.12)] p-5 sm:p-8 lg:p-10"
              style={{ background: 'linear-gradient(135deg, #FFF9F5 0%, #FFF3EA 45%, #FFE9DA 100%)' }}
            >
              {/* Soft Glows */}
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-orange-300/25 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-16 w-64 h-64 bg-amber-200/30 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10">

                {/* Top Row: Logo Left, Rating Badge Right */}
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <img src="/assets/logo.svg" alt="Aavastay" className="h-6 sm:h-8" />
                    <span className="text-base sm:text-xl font-black text-slate-900 tracking-tight">Aavastay</span>
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-orange-200/70 shadow-sm">
                    <svg className="w-3.5 h-3.5 fill-amber-400 text-amber-400" viewBox="0 0 24 24">
                      <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
                    </svg>
                    <span className="text-[11px] font-bold text-slate-800">
                      4.9 <span className="text-slate-400 font-medium">· 2,000+ reviews</span>
                    </span>
                  </div>
                </div>

                {/* Main Content: Left Text + Right Device Mockup */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-center mt-5 sm:mt-7">

                  {/* Left: Text Content */}
                  <div className="text-center lg:text-left space-y-3 sm:space-y-4 w-full">

                    {/* Badge */}
                    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-orange-300/60 bg-white/80 backdrop-blur-sm shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                      <span className="text-[10px] sm:text-[11px] font-bold text-orange-600 uppercase tracking-wider">All platforms. One experience.</span>
                    </div>

                    {/* Main Heading */}
                    <h2 className="text-3xl sm:text-4xl font-black text-slate-900 leading-[1.05] font-display tracking-tight">
                      Aavastay <span className="relative inline-block text-orange-500">
                        App
                        <svg className="absolute -bottom-1.5 left-0 w-full h-1.5 text-orange-500/30" viewBox="0 0 60 6" fill="none" preserveAspectRatio="none">
                          <path d="M2 4.5 C 20 1, 40 1, 58 4.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        </svg>
                      </span>
                    </h2>

                    {/* Description */}
                    <p className="text-sm text-slate-600 font-medium leading-relaxed max-w-md mx-auto lg:mx-0">
                      Handle rent, gatepasses, leaves and messaging from one beautiful app — on every device your team uses.
                    </p>

                    {/* CTA + Platform Row */}
                    <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                      <button className="group bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-[0_8px_18px_rgba(249,115,22,0.3)] flex items-center justify-center gap-2 transition-all duration-300 active:scale-95 cursor-pointer w-full sm:w-auto">
                        <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                          <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10"/>
                            <polyline points="12,6 12,12 16,14"/>
                          </svg>
                        </div>
                        <span className="tracking-wide">COMING SOON</span>
                      </button>

                      {/* Platform Icons */}
                      <div className="flex items-center justify-center divide-x divide-orange-200/70 rounded-xl bg-white/90 border border-orange-100 shadow-sm">
                        {/* iOS */}
                        <div className="flex items-center gap-2 px-3 py-2">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                          </svg>
                          <div className="text-left">
                            <div className="text-[11px] font-black text-slate-900 leading-none">iOS</div>
                            <div className="text-[8px] text-slate-500 font-medium mt-0.5">iPhone & iPad</div>
                          </div>
                        </div>
                        {/* Android */}
                        <div className="flex items-center gap-2 px-3 py-2">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92z"/>
                            <path fill="#34A853" d="M14.5 12.7l2.3 2.3-10.9 6.3 8.6-8.6z"/>
                            <path fill="#FBBC05" d="M16.8 9.5l2.3 2.3-2.3 2.3-2.9-2.3 2.9-2.3z"/>
                            <path fill="#EA4335" d="M5.9 3.5l10.9 6.3-2.3 2.3-8.6-8.6z"/>
                          </svg>
                          <div className="text-left">
                            <div className="text-[11px] font-black text-slate-900 leading-none">Android</div>
                            <div className="text-[8px] text-slate-500 font-medium mt-0.5">Phones & Tablets</div>
                          </div>
                        </div>
                        {/* Web App */}
                        <div className="flex items-center gap-2 px-3 py-2">
                          <svg className="w-3.5 h-3.5 text-slate-800" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10"/>
                            <line x1="2" y1="12" x2="22" y2="12"/>
                            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                          </svg>
                          <div className="text-left">
                            <div className="text-[11px] font-black text-slate-900 leading-none">Web App</div>
                            <div className="text-[8px] text-slate-500 font-medium mt-0.5">Access Anywhere</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Device Mockup */}
                  <div className="relative flex items-end justify-center w-full min-h-[150px] sm:min-h-[190px] lg:min-h-[220px]">
                    {/* Decorative Glow Disc */}
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[70%] aspect-square bg-gradient-to-br from-orange-400/25 via-orange-300/15 to-amber-200/25 rounded-full blur-xl pointer-events-none" />
                    {/* Ground Shadow for depth */}
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[45%] h-3 bg-orange-500/15 rounded-full blur-md pointer-events-none" />

                    <img 
                      src="/playstoremockup.png" 
                      alt="Aavastay App on Laptop and Mobile Devices" 
                      className="relative w-full max-w-[200px] sm:max-w-[260px] lg:max-w-[340px] h-auto max-h-[150px] sm:max-h-[200px] lg:max-h-[250px] object-contain drop-shadow-[0_20px_30px_rgba(249,115,22,0.25)]"
                    />

                    {/* Chip: Rating */}
                    <div className="absolute top-0 left-0 sm:top-4 sm:left-2 bg-white rounded-xl shadow-[0_8px_20px_rgba(249,115,22,0.15)] border border-orange-100 px-2.5 py-1.5 flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center border border-orange-100 shrink-0">
                        <svg className="w-3 h-3 fill-amber-400 text-amber-400" viewBox="0 0 24 24">
                          <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-[10px] font-black text-slate-900 leading-none">4.9 Rating</div>
                        <div className="text-[8px] text-slate-400 font-medium mt-0.5 leading-none">2,000+ reviews</div>
                      </div>
                    </div>

                    {/* Chip: Live Alerts */}
                    <div className="absolute bottom-0 right-0 sm:bottom-4 sm:right-2 bg-white rounded-xl shadow-[0_8px_20px_rgba(249,115,22,0.15)] border border-orange-100 px-2.5 py-1.5 flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-orange-500/30">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/>
                        </svg>
                      </div>
                      <div>
                        <div className="text-[10px] font-black text-slate-900 leading-none">Live Alerts</div>
                        <div className="text-[8px] text-slate-400 font-medium mt-0.5 leading-none">Instant updates</div>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Bottom Feature Strip */}
                <div className="mt-5 sm:mt-6 grid grid-cols-2 lg:grid-cols-5 gap-2.5 bg-white/95 backdrop-blur-md rounded-2xl p-3 sm:p-3.5 border border-orange-100/80 shadow-[0_4px_12px_rgba(0,0,0,0.04)]">

                  {/* Unified Platform */}
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center shrink-0 border border-orange-100">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                        <polyline points="2 17 12 22 22 17"/>
                        <polyline points="2 12 12 22 12"/>
                      </svg>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-900 leading-tight">Unified Platform</div>
                      <div className="text-[9px] text-slate-500 font-medium leading-tight">Seamless experience</div>
                    </div>
                  </div>

                  {/* Secure & Reliable */}
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center shrink-0 border border-orange-100">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                      </svg>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-900 leading-tight">Secure & Reliable</div>
                      <div className="text-[9px] text-slate-500 font-medium leading-tight">Data always safe</div>
                    </div>
                  </div>

                  {/* Real-time Updates */}
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center shrink-0 border border-orange-100">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/>
                      </svg>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-900 leading-tight">Real-time Updates</div>
                      <div className="text-[9px] text-slate-500 font-medium leading-tight">Stay updated on go</div>
                    </div>
                  </div>

                  {/* For Everyone */}
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center shrink-0 border border-orange-100">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                        <circle cx="9" cy="7" r="4"/>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                      </svg>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-900 leading-tight">For Everyone</div>
                      <div className="text-[9px] text-slate-500 font-medium leading-tight">Staff & Tenants</div>
                    </div>
                  </div>

                  {/* Cloud Download Box */}
                  <div className="col-span-2 lg:col-span-1 flex items-center justify-center lg:justify-start gap-2 pt-2.5 lg:pt-0 border-t border-slate-100 lg:border-t-0 lg:pl-3.5 lg:border-l">
                    <div className="relative shrink-0 flex items-center justify-center w-8 h-6.5">
                      <svg className="w-8 h-6.5 text-orange-400" viewBox="0 0 64 48" fill="none">
                        <path d="M18 38 C10 38 4 32 4 24 C4 17 9 11 16 10 C19 4 26 0 34 0 C43 0 50 6 52 14 C58 15 62 20 62 26 C62 33 56 38 48 38 Z" fill="#E2E8F0" opacity="0.6"/>
                        <path d="M16 36 C9 36 4 31 4 24 C4 18 8 13 14 12 C17 6 24 2 31 2 C39 2 46 7 48 14 C54 15 58 20 58 25 C58 31 53 36 46 36 Z" fill="#F8FAFC"/>
                        <path d="M26 20 L32 26 L38 20 M32 10 L32 26" stroke="#F97316" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M22 32 H42" stroke="#F97316" strokeWidth="3" strokeLinecap="round"/>
                      </svg>
                    </div>
                    <div>
                      <div className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight">Everything,</div>
                      <div className="text-[10px] sm:text-xs font-bold text-orange-500 leading-tight">anytime, anywhere.</div>
                    </div>
                  </div>

                </div>

              </div>
            </div>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  )
}