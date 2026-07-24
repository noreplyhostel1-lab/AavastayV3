import { useCallback, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { motion } from 'framer-motion'
import { ChevronRight, ArrowRight, ShieldCheck, MapPin, Building2, Home } from 'lucide-react'

export default function NotFound() {
  const [globalSearchQuery, setGlobalSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const navigate = useNavigate()

  const handleGlobalSearch = useCallback((results) => {
    setSearchResults(results)
  }, [])

  return (
    <div className="font-body text-slate-900 min-h-screen selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden flex flex-col bg-slate-50">

      <Navbar
        onGlobalSearch={handleGlobalSearch}
        globalSearchQuery={globalSearchQuery}
        searchResults={searchResults}
        showNearMe={false}
        showSearch={false}
      />

      <main className="flex-1 relative overflow-hidden flex flex-col justify-center py-20 pb-0">
        <div className="absolute inset-0 pointer-events-none">
          {/* Animated Mesh Gradients */}
          <div className="absolute -top-[20%] -left-[10%] w-[70vw] h-[70vw] rounded-full bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.06)_0,transparent_60%)] animate-float" />
          <div className="absolute top-[30%] -right-[20%] w-[60vw] h-[60vw] rounded-full bg-[radial-gradient(circle_at_center,rgba(15,23,42,0.04)_0,transparent_60%)] animate-slow-float sm:delay-700" />
          <div className="absolute bottom-0 left-[20%] w-[100vw] h-[40vw] rounded-t-[100%] bg-gradient-to-t from-orange-50 to-transparent" />
        </div>

        <section className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-12 mb-16">
          <div className="flex flex-col items-center text-center">

            {/* 404 Typography */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex items-center justify-center mb-8"
            >
              <h1 className="text-[8rem] sm:text-[12rem] lg:text-[16rem] font-[1000] text-slate-900 leading-none tracking-tighter drop-shadow-sm flex items-center">
                <span>4</span>
                <div className="relative mx-2 sm:mx-6 flex items-center justify-center w-[6rem] h-[6rem] sm:w-[9rem] sm:h-[9rem] lg:w-[13rem] lg:h-[13rem] bg-gradient-to-tr from-orange-600 to-amber-500 rounded-full shadow-2xl shadow-orange-500/40">
                  <motion.div
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <MapPin className="w-12 h-12 sm:w-20 sm:h-20 lg:w-32 lg:h-32 text-white fill-white/20" />
                  </motion.div>
                </div>
                <span>4</span>
              </h1>
            </motion.div>

            {/* Copy Context */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="max-w-2xl mx-auto space-y-6"
            >
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-[900] text-slate-900 tracking-tight">
                Lost in the hallways?
              </h2>
              <p className="text-lg sm:text-xl text-slate-600 font-medium">
                The room you're looking for seems to be missing. Let AavaStay guide you back to premium, verified properties.
              </p>
            </motion.div>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto"
            >
              <button
                onClick={() => navigate('/')}
                className="w-full sm:w-auto px-8 py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-full font-bold text-lg transition-all shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 active:scale-95 translate-y-0 hover:-translate-y-1"
              >
                <Home className="w-5 h-5" />
                Back to Home
              </button>
              <button
                onClick={() => navigate('/pricing')}
                className="w-full sm:w-auto px-8 py-4 bg-white border border-slate-200 text-slate-700 hover:text-orange-600 hover:border-orange-200 rounded-full font-bold text-lg transition-all flex items-center justify-center gap-2 shadow-sm focus:ring-4 focus:ring-slate-100 active:scale-95 translate-y-0 hover:-translate-y-1"
              >
                Explore Plans
                <ArrowRight className="w-5 h-5" />
              </button>
            </motion.div>

          </div>
        </section>

        {/* Product Showcase Cards */}
        <section className="relative z-10 w-full bg-white border-t border-slate-100 py-16 lg:py-24 mt-auto">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">

            <div className="text-center mb-12">
              <span className="text-xs font-black text-orange-600 tracking-[0.2em] uppercase">Built for Modern Living</span>
              <h3 className="text-2xl sm:text-3xl font-[900] text-slate-900 mt-2">Why students & owners choose AavaStay</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-10">

              <motion.div
                whileHover={{ y: -5 }}
                className="bg-slate-50 border border-slate-200 rounded-3xl p-8 hover:shadow-xl transition-all duration-300 group overflow-hidden relative"
              >
                <div className="w-14 h-14 bg-white border border-slate-100 shadow-sm rounded-2xl flex items-center justify-center mb-6">
                  <Building2 className="w-7 h-7 text-orange-600" />
                </div>
                <h4 className="text-xl font-bold text-slate-900 mb-3">Premium Properties</h4>
                <p className="text-slate-600 font-medium leading-relaxed">
                  Discover a curated collection of verified hostels with top-tier amenities, structured pricing, and detailed floor plans.
                </p>
                <div className="absolute right-0 bottom-0 text-[10rem] text-slate-900/5 group-hover:-rotate-12 transition-transform duration-500 pointer-events-none translate-x-8 translate-y-12">
                  <Building2 />
                </div>
              </motion.div>

              <motion.div
                whileHover={{ y: -5 }}
                className="bg-slate-50 border border-slate-200 rounded-3xl p-8 hover:shadow-xl transition-all duration-300 group overflow-hidden relative"
              >
                <div className="w-14 h-14 bg-white border border-slate-100 shadow-sm rounded-2xl flex items-center justify-center mb-6">
                  <ShieldCheck className="w-7 h-7 text-emerald-500" />
                </div>
                <h4 className="text-xl font-bold text-slate-900 mb-3">Ironclad Security</h4>
                <p className="text-slate-600 font-medium leading-relaxed">
                  Smart entry logs, digital approvals, and live attendance tracking ensure total safety for students and peace of mind for parents.
                </p>
                <div className="absolute right-0 bottom-0 text-[10rem] text-slate-900/5 group-hover:rotate-12 transition-transform duration-500 pointer-events-none translate-x-8 translate-y-12">
                  <ShieldCheck />
                </div>
              </motion.div>

              <motion.div
                whileHover={{ y: -5 }}
                className="bg-orange-50 border border-orange-100 rounded-3xl p-8 hover:shadow-xl hover:shadow-orange-100 transition-all duration-300 group overflow-hidden relative"
              >
                <div className="w-14 h-14 bg-white border border-orange-100 shadow-sm rounded-2xl flex items-center justify-center mb-6">
                  <MapPin className="w-7 h-7 text-orange-600" />
                </div>
                <h4 className="text-xl font-bold text-slate-900 mb-3">Seamless Experience</h4>
                <p className="text-slate-600 font-medium leading-relaxed">
                  From virtual property tours to single-click rent agreements and frictionless payments, manage everything from one app.
                </p>

                <div className="mt-8 pt-6 border-t border-orange-200/50 flex items-center justify-between">
                  <span className="text-sm font-bold text-orange-700">Explore app</span>
                  <button onClick={() => navigate('/register')} className="w-10 h-10 rounded-full bg-orange-600 text-white flex items-center justify-center hover:scale-110 transition-transform">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>

            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
