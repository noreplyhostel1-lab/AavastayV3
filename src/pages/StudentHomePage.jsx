import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion'
import {
  Wallet,
  ShieldCheck,
  ClipboardList,
  Smartphone,
  ChevronRight,
  ArrowRight,
  BedDouble,
  Building2,
  FileText,
  Megaphone,
  Utensils
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import WardenOpsMockup from '../components/WardenOpsMockup'
import MobileAppleStyleScroll from '../components/MobileAppleStyleScroll'
import Seo from '../seo/Seo'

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

  // 7 evenly spaced node positions as percentages (matching each feature row center)
  const nodePercentages = [10, 23, 37, 51, 65, 79, 92];

  // Build a smooth S-curve path using percentage values mapped to a 100x100 viewBox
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
      {/* SVG Path — uses xMidYMid slice so proportions stay correct */}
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

        {/* Background track */}
        <path
          d={pathD}
          stroke="#fed7aa"
          strokeWidth="0.35"
          strokeDasharray="0.8 0.8"
          strokeLinecap="round"
          className="opacity-40"
        />

        {/* Animated foreground path */}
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

      {/* Milestone dots — positioned via percentage top, perfectly aligned to curve inflection points */}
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

      {/* Boy Image at the end of the path */}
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
        {/* Glow effect behind the boy */}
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
  const tourSectionRef = useRef(null)
  const [hostels, setHostels] = useState([])
  const [displayImagesByHostelId, setDisplayImagesByHostelId] = useState({})
  const [loading, setLoading] = useState(false) // Start with false for instant UI

  const [verifiedHostelIds, setVerifiedHostelIds] = useState([])
  const [activeTab, setActiveTab] = useState('finance')
  // Navigation
  const navigate = useNavigate()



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

    // Polling: Refresh hostels every 12 seconds
    const poller = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadHostels()
      }
    }, 12000) // 12 seconds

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
        onNearMe={() => { }}
        onClearNearMe={() => { }}
        isNearMeActive={false}
        isNearMeLoading={false}
        locationName={null}
        onGlobalSearch={handleGlobalSearch}
        globalSearchQuery={globalSearchQuery}
        searchResults={searchOnlyResults}
      />

      <main className="relative overflow-clip min-h-[50vh]">
        {/* INTERACTIVE HERO SECTION */}
        <section className="relative pt-32 pb-16 lg:pt-40 lg:pb-20 bg-slate-50 overflow-clip">
          <div className="absolute inset-0 z-0">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:32px_32px] opacity-40" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-[500px] bg-orange-500/5 blur-[100px] rounded-full pointer-events-none" />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col lg:flex-row items-center gap-12 lg:gap-16">

            {/* Left Copy */}
            <div className="flex-1 text-center lg:text-left">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 mb-6 leading-[1.1]"
              >
                AI-Powered Private Student Hostel <br className="hidden lg:block" />
                <span className="text-orange-600">Accommodation Software.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed"
              >
                AavaStay helps students find verified PGs and hostels easily. Featuring an AI hostel booking system, automated rent billing, digital QR security check-in, and real-time student hostel management software tools.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="mt-10 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start"
              >

                <button
                  onClick={() => document.getElementById('tour')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-white text-slate-700 font-medium hover:bg-slate-50 transition-colors duration-200 border border-slate-200"
                >
                  See how it works
                </button>
              </motion.div>
            </div>

            {/* Right Interactive Widget */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex-1 w-full max-w-lg lg:max-w-none relative"
            >
              <div className="bg-white rounded-2xl sm:rounded-[2rem] p-4 sm:p-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] border border-slate-100">

                {/* Tabs */}
                <div className="flex p-1 bg-slate-50 rounded-xl mb-6 sm:mb-8 border border-slate-100 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {[
                    { id: 'finance', label: 'Finance', icon: Wallet },
                    { id: 'security', label: 'Security', icon: ShieldCheck },
                    { id: 'ops', label: 'Operations', icon: ClipboardList }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 min-w-[90px] sm:min-w-[110px] flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 px-2 sm:px-4 rounded-lg text-[11px] sm:text-sm font-semibold transition-all duration-300 ${activeTab === tab.id ? 'bg-white text-orange-600 shadow-sm border border-slate-100' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Interactive Display Area */}
                <div className="relative h-[240px] sm:h-[280px] w-full bg-slate-50 rounded-2xl overflow-hidden border border-slate-100 p-4 sm:p-6 flex flex-col justify-center">
                  <AnimatePresence mode="wait">
                    {activeTab === 'finance' && (
                      <motion.div
                        key="finance"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-4 w-full max-w-xs mx-auto transform scale-90 sm:scale-100 origin-center"
                      >
                        <div className="text-center mb-4 sm:mb-6">
                          <div className="text-xs sm:text-sm font-medium text-slate-500 mb-1">Incoming Rent</div>
                          <div className="text-3xl sm:text-4xl font-bold text-slate-900">₹45,000</div>
                        </div>
                        <div className="bg-white p-3 sm:p-4 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 text-sm sm:text-base">✓</div>
                            <div>
                              <div className="font-semibold text-slate-900 text-xs sm:text-sm">Room 204 Paid</div>
                              <div className="text-[10px] sm:text-xs text-slate-500">Just now</div>
                            </div>
                          </div>
                          <div className="font-bold text-slate-900 text-sm sm:text-base">+₹15k</div>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'security' && (
                      <motion.div
                        key="security"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3 }}
                        className="flex flex-col items-center justify-center w-full transform scale-90 sm:scale-100 origin-center"
                      >
                        <div className="w-24 h-24 bg-white rounded-2xl shadow-sm border border-slate-200 p-2 mb-6 relative overflow-hidden">
                          <motion.div
                            animate={{ y: [0, 80, 0] }}
                            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                            className="absolute top-0 left-0 w-full h-1 bg-orange-500/50 shadow-[0_0_10px_rgba(249,115,22,0.8)]"
                          />
                          <div className="w-full h-full border-4 border-slate-800 rounded-lg" />
                        </div>
                        <div className="bg-white px-6 py-3 rounded-full shadow-sm border border-slate-100 flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="font-semibold text-slate-900 text-sm">Entry Logged: Amit K.</span>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'ops' && (
                      <motion.div
                        key="ops"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-4 w-full max-w-sm mx-auto transform scale-90 sm:scale-100 origin-center"
                      >
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 relative overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: "100%" }}
                            transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 2 }}
                            className="absolute bottom-0 left-0 h-1 bg-orange-500"
                          />
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-semibold text-slate-900 text-sm">AC Maintenance</span>
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-xs font-bold">In Progress</span>
                          </div>
                          <div className="text-xs text-slate-500">Assigned to Technician #4</div>
                        </div>
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 opacity-60">
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-semibold text-slate-900 text-sm">Late Pass Approval</span>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-xs font-bold">Approved</span>
                          </div>
                          <div className="text-xs text-slate-500">Room 102</div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* LINE BY LINE WALKTHROUGH WITH SCROLL-ANIMATED CONNECTING SVG PATH */}
        <section id="tour" ref={tourSectionRef} className="relative pt-12 pb-24 lg:pt-16 lg:pb-32 bg-white overflow-clip">
          {/* Scroll-Driven Connectors (SVG for Desktop, Vertical Timeline for Mobile) */}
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
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Row 2: Security (Image Left, Text Right) */}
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
                    {/* Phone Speaker Notch */}
                    <div className="w-16 h-1.5 bg-slate-200 rounded-full absolute top-3 left-1/2 -translate-x-1/2" />

                    <div className="mt-8 text-center w-full">
                      <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-3">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <div className="text-lg font-bold text-slate-900">Student Access</div>
                      <div className="text-xs font-medium text-slate-500 mt-1">Valid for 30s</div>
                    </div>

                    <div className="w-40 h-40 bg-white border-2 border-dashed border-slate-300 rounded-2xl relative flex items-center justify-center p-2 mt-2 mb-4">
                      {/* QR Code pattern */}
                      <div className="w-full h-full bg-slate-900 rounded-xl relative overflow-hidden flex items-center justify-center">
                        <div className="absolute inset-0 grid grid-cols-5 grid-rows-5 gap-1 p-2.5">
                          {[...Array(25)].map((_, i) => (
                            <div key={i} className={`bg-white rounded-sm ${[0, 4, 20, 24].includes(i) ? 'opacity-100 scale-[1.3]' : (i % 2 === 0 || i % 7 === 0 ? 'opacity-90' : 'opacity-0')}`} />
                          ))}
                        </div>
                        {/* Scanning laser */}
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

            {/* Row 3: Intelligent Inventory (Image Right, Text Left) */}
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
                    {/* Room Card Mockup */}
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

                    {/* Mini Stats Card */}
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

            {/* Row 4: Warden Operations (Image Left, Text Right) */}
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

            {/* Row 5: Student Experience (Image Right, Text Left) */}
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

            {/* Row 6: Paperless Onboarding (Image Left, Text Right) */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7 }}
              className="sticky top-[2vh] lg:static z-[16] lg:z-auto flex flex-col lg:flex-row-reverse lg:items-center gap-8 sm:gap-10 lg:gap-48 xl:gap-64 bg-white lg:bg-transparent p-6 sm:p-8 lg:p-0 rounded-[2rem] lg:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.08)] lg:shadow-none border border-slate-200 lg:border-none relative"
            >
              <div className="flex-1 space-y-5 lg:space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">Digital rent agreements</h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Eliminate paperwork entirely. Generate, send, and securely store legally binding rent agreements with integrated e-signatures. Onboarding a student now takes seconds, not hours.
                </p>
                <ul className="space-y-3 text-slate-600">
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> One-click agreement generation</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Secure digital e-signatures</li>
                  <li className="flex items-center gap-3"><div className="w-1.5 h-1.5 rounded-full bg-orange-600" /> Cloud-based secure document vault</li>
                </ul>
              </div>
              <div className="flex-1 w-full relative">
                <div className="relative min-h-[280px] sm:min-h-[320px] lg:min-h-[360px] bg-slate-50 rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center p-3 sm:p-6 border border-slate-100">
                  <div className="w-full max-w-sm">
                    <div className="bg-white p-6 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] relative overflow-hidden">
                      {/* Document Header */}
                      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="font-bold text-slate-900 text-sm">Rent Agreement</div>
                        </div>
                        <div className="px-2.5 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase tracking-wider rounded-md">Signed</div>
                      </div>
                      {/* Document Body */}
                      <div className="space-y-3 mb-6">
                        <div className="w-full h-2 bg-slate-100 rounded-full" />
                        <div className="w-5/6 h-2 bg-slate-100 rounded-full" />
                        <div className="w-4/6 h-2 bg-slate-100 rounded-full" />
                        <div className="w-full h-2 bg-slate-100 rounded-full mt-4" />
                        <div className="w-3/4 h-2 bg-slate-100 rounded-full" />
                      </div>
                      {/* E-Signature */}
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 border-dashed">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Student Signature</div>
                        <div className="font-[Caveat,cursive] text-2xl text-slate-800 -rotate-2">Rahul Sharma</div>
                        <div className="text-[10px] text-slate-400 mt-1 font-medium">Verified via OTP • Today, 10:42 AM</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Row 7: Mess Menus & Announcements (Image Right, Text Left) */}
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
                    {/* Announcement Card */}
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

                    {/* Mess Menu Card */}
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

          {/* MOBILE ONLY APPLE-STYLE DYNAMIC SCROLL */}
          <MobileAppleStyleScroll />
        </section>

        {/* CLEAN CTA */}
        <section className="py-24 md:py-32 bg-slate-50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6 leading-tight">
              Start managing your hostel better today.
            </h2>
            <p className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto font-normal">
              Join hundreds of property owners who have modernized their operations and improved their students' living experience.
            </p>
            <button
              onClick={() => { }}
              className="inline-flex items-center justify-center px-10 py-5 rounded-full bg-slate-900 text-white font-medium hover:bg-slate-800 transition-colors duration-200 shadow-[0_8px_30px_rgb(0,0,0,0.12)]"
            >
              Get Started for Free
            </button>
          </div>
        </section>
      </main>




      <Footer />
    </div >
  )
}
