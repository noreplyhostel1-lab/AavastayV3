import { useState, useEffect, useMemo, useRef, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Menu, Home, MapPin, LayoutDashboard,
  LogOut, LogIn, UserPlus, ChevronRight,
  Shield, User, Mail, Sparkles, Smartphone, Building2
} from 'lucide-react'
import LogoSection from './LogoSection'
import RegistrationRoleModal from './RegistrationRoleModal'
import { useAuthNavbar } from '@/utils/navbar'



export default function Navbar({
  onNearMe, onClearNearMe, isNearMeActive, isNearMeLoading,
  locationName,
  onGlobalSearch,
  globalSearchQuery,
  searchResults,
  showNearMe = true,
  showSearch = true,
  hideProfile = false
}) {
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false)
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1024)

  const { isLoggedIn, dashboardRoute, loading: authLoading } = useAuthNavbar()
  const navigate = useNavigate()

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const isDesktop = windowWidth >= 1024
  const isTablet = windowWidth >= 768 && windowWidth < 1024
  const isMobile = windowWidth < 768
  const isXS = windowWidth < 380

  // Local state for debounced searching
  const [localSearchQuery, setLocalSearchQuery] = useState(globalSearchQuery || '')

  // Sync local query if global query is cleared from outside
  useEffect(() => {
    if (globalSearchQuery === '' && localSearchQuery !== '') {
      setLocalSearchQuery('')
    }
  }, [globalSearchQuery])

  // Instant Global Search Update
  useEffect(() => {
    if (!isSearchOpen) return
    if (onGlobalSearch) onGlobalSearch(localSearchQuery)
  }, [localSearchQuery, isSearchOpen])

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close search on Escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsSearchOpen(false)
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [])

  const handleGlobalSearchSubmit = (e) => {
    if (e) e.preventDefault()
    if (!localSearchQuery?.trim()) return

    setIsSearchOpen(false)
    // Navigate to city properties page which handles area-based filtering
    navigate(`/city/${encodeURIComponent(localSearchQuery.trim())}`)
  }

  return (
    <>
      <header className={`fixed top-0 left-0 right-0 w-screen z-[9999] transition-all duration-500 overflow-x-hidden overflow-y-visible ${isScrolled ? 'py-2 sm:py-3 bg-white/95 backdrop-blur-md shadow-2xl shadow-orange-600/5 border-b border-slate-200/50' : 'py-2 sm:py-3 lg:py-4 bg-white/80 backdrop-blur-md border-b border-slate-200/50 shadow-sm'
        }`}>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Logo Section - Responsive sizes */}
          <LogoSection
            size="md"
            showTagline={false}
            onLogoClick={() => navigate('/')}
            extraContent={
              false && showNearMe && (
                <div className="flex items-center gap-2 mt-1">
                  {!isNearMeActive ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); onNearMe(); }}
                      disabled={isNearMeLoading}
                      className="flex items-center gap-1 px-1.5 py-0.5 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-lg text-[10px] sm:text-[11px] max-sm:text-[8px] font-black uppercase tracking-widest transition-all border border-orange-200/50 active:scale-95 group/nearme"
                    >
                      <span className={`material-symbols-outlined text-[14px] max-sm:text-[10px] ${isNearMeLoading ? 'animate-spin' : 'group-hover/nearme:rotate-12 transition-transform'}`}>
                        {isNearMeLoading ? 'sync' : 'near_me'}
                      </span>
                      {isNearMeLoading ? 'Finding...' : 'Near Me'}
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 sm:gap-1.5 px-1.5 py-0.5 sm:px-2.5 sm:py-1 bg-orange-600 text-white rounded-lg text-[8px] sm:text-[10px] font-black uppercase tracking-widest shadow-lg shadow-orange-600/20 animate-fadeInScale">
                      <span className="material-symbols-outlined text-[10px] sm:text-[14px]">my_location</span>
                      <span className="truncate max-w-[50px] sm:max-w-[80px]">{locationName || 'Active'}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); onClearNearMe(); }}
                        className="ml-0.5 hover:bg-white/20 rounded-full w-3 h-3 sm:w-4 sm:h-4 flex items-center justify-center transition-all bg-white/10"
                      >
                        <span className="material-symbols-outlined text-[10px] sm:text-[12px] font-bold">close</span>
                      </button>
                    </div>
                  )}
                </div>
              )
            }
          />


          {/* Desktop Navigation */}

          <nav className="hidden lg:flex items-center gap-8 xl:gap-12 bg-white/50 backdrop-blur-md px-6 xl:px-10 py-3 xl:py-4 rounded-full border border-white/20 shadow-sm">
            <Link
              to="/"
              className="text-[11px] sm:text-[12px] lg:text-[13px] font-black uppercase tracking-widest text-slate-500 hover:text-orange-600 transition-all duration-300 relative group"
            >
              Home
              <span className="absolute -bottom-1.5 left-0 w-0 h-1 bg-orange-600 rounded-full transition-all duration-500 group-hover:w-full" />
            </Link>
            <Link
              to="/features"
              className="text-[11px] sm:text-[12px] lg:text-[13px] font-black uppercase tracking-widest text-slate-500 hover:text-orange-600 transition-all duration-300 relative group"
            >
              Features
              <span className="absolute -bottom-1.5 left-0 w-0 h-1 bg-orange-600 rounded-full transition-all duration-500 group-hover:w-full" />
            </Link>
            <Link
              to="/for-owners"
              className="text-[11px] sm:text-[12px] lg:text-[13px] font-black uppercase tracking-widest text-slate-500 hover:text-orange-600 transition-all duration-300 relative group"
            >
              For Owners
              <span className="absolute -bottom-1.5 left-0 w-0 h-1 bg-orange-600 rounded-full transition-all duration-500 group-hover:w-full" />
            </Link>
            <Link
              to="/student-experience"
              className="text-[11px] sm:text-[12px] lg:text-[13px] font-black uppercase tracking-widest text-slate-500 hover:text-orange-600 transition-all duration-300 relative group"
            >
              Student Experience
              <span className="absolute -bottom-1.5 left-0 w-0 h-1 bg-orange-600 rounded-full transition-all duration-500 group-hover:w-full" />
            </Link>
          </nav>

          {/* Action Area */}
          <div className="flex items-center gap-3 sm:gap-5">
            {/* {showSearch && (
              <div className="hidden md:flex items-center bg-white rounded-full shadow-xl shadow-black/[0.03] border border-slate-200 max-sm:scale-90 shadow-none border-none">
                {globalSearchQuery && (
                  <div className="flex items-center gap-2 pl-4 pr-2 py-2.5 md:py-3 animate-fadeInScale">
                    <span className="text-xs md:text-sm font-bold text-slate-700 max-w-[100px] md:max-w-[140px] truncate">{globalSearchQuery}</span>
                    <button
                      onClick={() => onGlobalSearch('')}
                      className="w-5 h-5 rounded-full bg-slate-100 hover:bg-orange-100 text-slate-500 hover:text-orange-600 flex items-center justify-center transition-all active:scale-95"
                    >
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  </div>
                )}

                <button
                  onClick={() => setIsSearchOpen(true)}
                  className={`w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-orange-600 text-white hover:bg-orange-700 transition-all active:scale-95 ${globalSearchQuery ? 'rounded-full m-1' : 'rounded-full'
                    }`}
                >
                  <span className="material-symbols-outlined text-[18px] md:text-[20px]">search</span>
                </button>
              </div>
            )} */}

            <div className="hidden lg:flex items-center gap-3">
              {authLoading ? (
                <div className="w-24 h-10 bg-slate-100 animate-pulse rounded-xl" />
              ) : isLoggedIn ? (
                <button
                  className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 via-orange-600 to-orange-500 bg-size-200 bg-pos-0 hover:bg-pos-100 text-white text-sm font-bold shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-600/40 transition-all duration-300 active:scale-95 relative cursor-pointer"
                  onClick={() => navigate(dashboardRoute)}
                  style={{ backgroundSize: '200% 100%' }}
                >
                  <LayoutDashboard size={18} />
                  Dashboard
                </button>
              ) : (
                <>
                  <button
                    className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-700 text-sm font-bold border-2 border-slate-200 hover:border-orange-500 hover:text-orange-600 hover:bg-orange-50/50 transition-all duration-300 active:scale-95 shadow-sm hover:shadow-md relative cursor-pointer"
                    onClick={() => navigate('/login')}
                  >
                    <span className="material-symbols-outlined text-[18px]">login</span>
                    Login
                  </button>
                  <button
                    className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 via-orange-600 to-orange-500 bg-size-200 bg-pos-0 hover:bg-pos-100 text-white text-sm font-bold shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-600/40 transition-all duration-300 active:scale-95 relative cursor-pointer"
                    onClick={() => setIsRoleModalOpen(true)}
                    style={{ backgroundSize: '200% 100%' }}
                  >
                    <span className="material-symbols-outlined text-[18px]">person_add</span>
                    Register
                  </button>
                </>
              )}
            </div>

            {/* Mobile Actions Area */}
            <div className="flex lg:hidden items-center gap-1 sm:gap-2">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-900 hover:text-orange-600 transition-all duration-300 active:scale-90"
                aria-label="Toggle mobile menu"
              >
                <span className="material-symbols-outlined text-[22px] font-bold">menu</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Sidebar Overlay - Ultra Optimized */}
        {createPortal(
          <AnimatePresence mode="wait">
            {mobileMenuOpen && (
              <div className="fixed inset-0 z-[2147483647] lg:hidden">
                {/* Backdrop - Optimized */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15, ease: 'linear' }}
                  onClick={() => setMobileMenuOpen(false)}
                  className="absolute inset-0 bg-slate-900/60"
                  style={{ backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)' }}
                />

                {/* Sidebar Panel - GPU Accelerated */}
                <motion.div
                  initial={{ x: '100%', opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: '100%', opacity: 0 }}
                  transition={{
                    duration: 0.18,
                    ease: [0.25, 0.1, 0.25, 1], // Custom cubic-bezier for smooth feel
                  }}
                  className={`absolute top-0 right-0 h-[100dvh] bg-white shadow-[-10px_0_30px_rgba(0,0,0,0.1)] flex flex-col items-stretch overflow-hidden ${isXS ? 'w-[85%]' : 'w-[60%] sm:w-[40%]'}`}
                  style={{
                    willChange: 'transform, opacity',
                    transform: 'translateZ(0)', // Force GPU acceleration
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden'
                  }}
                >
                  {/* Header */}
                  <div className={`flex items-center justify-between border-b border-slate-100 bg-slate-50/50 ${isXS ? 'p-3' : 'p-5'}`}>
                    <div className={`${isXS ? 'scale-[0.75]' : 'scale-90'} origin-left`}>
                      <LogoSection />
                    </div>
                    <button
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-center rounded-xl text-slate-500 hover:text-orange-600 transition-all hover:rotate-90 active:scale-90 ${isXS ? 'w-8 h-8' : 'w-9 h-9'}`}
                    >
                      <X size={isXS ? 18 : 20} alt="Close" />
                    </button>
                  </div>

                  {/* Content Area - Optimized Scrolling */}
                  <div
                    className="flex-1 overflow-y-auto py-6 px-4 space-y-8"
                    style={{
                      WebkitOverflowScrolling: 'touch',
                      overscrollBehavior: 'contain'
                    }}
                  >


                    {/* Nav links grouped */}
                    <div className="space-y-7">
                      <div>
                        <h4 className={`px-4 font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2 ${isXS ? 'text-[9px] mb-2' : 'text-[10px] mb-4'}`}>
                          <Sparkles size={isXS ? 10 : 12} className="text-orange-500 fill-orange-500/20" /> Navigation
                        </h4>
                        <nav className="flex flex-col gap-1.5">
                          <Link
                            to="/"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-4 py-3 rounded-2xl text-[11px] font-black text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-all group active:scale-[0.97]"
                          >
                            <div className="flex items-center gap-3.5">
                              <Home size={18} strokeWidth={2.5} />
                              <span>Home</span>
                            </div>
                            <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                          </Link>
                          <Link
                            to="/features"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-4 py-3 rounded-2xl text-[11px] font-black text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-all group active:scale-[0.97]"
                          >
                            <div className="flex items-center gap-3.5">
                              <Sparkles size={18} strokeWidth={2.5} />
                              <span>Features</span>
                            </div>
                            <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                          </Link>
                          <Link
                            to="/for-owners"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-4 py-3 rounded-2xl text-[11px] font-black text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-all group active:scale-[0.97]"
                          >
                            <div className="flex items-center gap-3.5">
                              <Building2 size={18} strokeWidth={2.5} />
                              <span>For Owners</span>
                            </div>
                            <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                          </Link>
                          <Link
                            to="/student-experience"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-4 py-3 rounded-2xl text-[11px] font-black text-slate-600 hover:text-orange-600 hover:bg-orange-50 transition-all group active:scale-[0.97]"
                          >
                            <div className="flex items-center gap-3.5">
                              <User size={18} strokeWidth={2.5} />
                              <span>Student Experience</span>
                            </div>
                            <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                          </Link>
                        </nav>
                      </div>


                    </div>
                  </div>

                  {/* Footer fixed section */}
                  <div className="p-4 sm:p-6 border-t border-slate-100 bg-white shadow-[0_-10px_30px_rgba(0,0,0,0.02)]">
                    {authLoading ? (
                      <div className="w-full h-12 bg-slate-100 animate-pulse rounded-2xl" />
                    ) : isLoggedIn ? (
                      <button
                        onClick={() => navigate(dashboardRoute)}
                        className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[11px] font-black py-4 rounded-2xl hover:brightness-110 transition-all uppercase tracking-[0.1em] shadow-xl shadow-orange-500/30 active:scale-[0.98] cursor-pointer"
                      >
                        <LayoutDashboard size={18} strokeWidth={2.5} fill="white" />
                        Dashboard
                      </button>
                    ) : (
                      <div className="flex flex-col gap-3">
                        <button
                          onClick={() => { setMobileMenuOpen(false); navigate('/login'); }}
                          className="w-full flex items-center justify-center gap-3 bg-white border-2 border-slate-200 text-slate-700 text-[11px] font-black py-4 rounded-2xl hover:bg-slate-50 hover:border-orange-500 hover:text-orange-600 transition-all uppercase tracking-[0.1em] active:scale-[0.98] cursor-pointer shadow-sm"
                        >
                          <span className="material-symbols-outlined text-[18px]">login</span>
                          Login
                        </button>
                        <button
                          onClick={() => { setMobileMenuOpen(false); setIsRoleModalOpen(true); }}
                          className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[11px] font-black py-4 rounded-2xl hover:brightness-110 transition-all uppercase tracking-[0.1em] shadow-xl shadow-orange-500/30 active:scale-[0.98] cursor-pointer"
                        >
                          <Sparkles size={18} strokeWidth={2.5} fill="white" />
                          Get Started
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence >,
          document.body
        )
        }      </header >

      {/* Global Search Overlay with Real-Time Results */}
      {
        isSearchOpen && (
          <div
            onClick={() => setIsSearchOpen(false)}
            className="fixed inset-0 z-[10003] flex flex-col items-center pt-10 px-4 sm:pt-8 max-sm:pt-0 max-sm:px-0 overflow-hidden"
          >
            {/* Backdrop with Dissolve/Fade Effect */}
            <div
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl animate-fadeIn transition-all duration-700"
              onClick={() => setIsSearchOpen(false)}
            />

            {/* Search Container */}
            <div className="relative w-full max-w-4xl z-10 flex flex-col max-h-[90vh] max-sm:max-h-full max-sm:h-full">
              {/* Search Bar */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white/90 backdrop-blur-2xl rounded-[2rem] max-sm:rounded-t-none max-sm:rounded-b-[2rem] p-2 max-sm:p-1.5 max-sm:pb-3 shadow-[0_30px_100px_-20px_rgba(0,0,0,0.3)] border border-white/20 mb-6 max-sm:mb-0 w-full"
              >
                <div className="flex items-center gap-1 sm:gap-2 bg-white p-1 sm:p-2 rounded-full border border-slate-100 group transition-all focus-within:ring-4 focus-within:ring-orange-600/10 focus-within:border-orange-600/30">
                  <input
                    autoFocus
                    type="text"
                    placeholder="Search city name..."
                    className="flex-1 bg-transparent border-none outline-none text-slate-900 font-bold text-xs sm:text-base placeholder:text-slate-400 placeholder:font-semibold pl-2 sm:pl-4"
                    value={localSearchQuery}
                    onInput={(e) => setLocalSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleGlobalSearchSubmit(e)}
                  />

                  {localSearchQuery && (
                    <div className="flex items-center gap-2 mr-2">
                      <button
                        onClick={() => { setLocalSearchQuery(''); onGlobalSearch(''); }}
                        className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-orange-100 hover:text-orange-600 transition-all"
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    </div>
                  )}

                  <button
                    onClick={handleGlobalSearchSubmit}
                    className="w-8 h-8 sm:w-10 sm:h-10 bg-slate-900 text-white rounded-full flex items-center justify-center hover:bg-orange-600 transition-all shadow-lg active:scale-95 shrink-0"
                  >
                    <span className="material-symbols-outlined text-[16px] sm:text-[20px]">search</span>
                  </button>
                </div>
              </div>

              {/* Real-Time Search Results & Suggestions */}
              {localSearchQuery.trim() && (
                <div
                  onClick={(e) => { if (e.target === e.currentTarget) setIsSearchOpen(false); }}
                  className="bg-white/95 backdrop-blur-2xl rounded-[2rem] max-sm:rounded-none p-6 max-sm:p-4 shadow-2xl border border-white/20 overflow-y-auto flex-1 animate-fadeInScale custom-scrollbar"
                >
                  {/* Database Hostel Results */}
                  <div className="flex-1" onClick={(e) => e.stopPropagation()}>
                    {searchResults && searchResults.length > 0 ? (
                      <>
                        <div className="flex items-center justify-between mb-4 sm:mb-6">
                          <h3 className="text-lg sm:text-2xl font-[1000] text-slate-900">
                            Found <span className="text-orange-600">{searchResults.length}</span> {searchResults.length === 1 ? 'property' : 'properties'}
                          </h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {searchResults.slice(0, 6).map((hostel) => {
                            // Safely extract first rent value - handle nested objects
                            let displayRent = 'N/A'

                            if (hostel.rents && typeof hostel.rents === 'object') {
                              const rentValues = Object.values(hostel.rents)
                              if (rentValues.length > 0) {
                                const firstRent = rentValues[0]
                                // If it's a nested object, get its first value
                                if (typeof firstRent === 'object' && firstRent !== null) {
                                  const nestedValues = Object.values(firstRent)
                                  displayRent = nestedValues.length > 0 ? String(nestedValues[0]) : 'N/A'
                                } else {
                                  displayRent = String(firstRent)
                                }
                              }
                            }

                            return (
                              <div key={hostel.hostel_id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer group">
                                {/* Image */}
                                <div className="relative h-36 sm:h-48 bg-slate-100 overflow-hidden">
                                  {hostel.cover_image_path ? (
                                    <img
                                      src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/hostel-images/${hostel.cover_image_path}`}
                                      alt={hostel.name}
                                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <span className="material-symbols-outlined text-slate-300 text-5xl">apartment</span>
                                    </div>
                                  )}
                                </div>

                                {/* Details */}
                                <div className="p-3 sm:p-4">
                                  <h4 className="font-[1000] text-sm sm:text-lg text-slate-900 mb-1 sm:mb-2 line-clamp-1">{hostel.name}</h4>
                                  <p className="text-[11px] sm:text-sm text-slate-500 font-semibold mb-2 sm:mb-3 line-clamp-1 flex items-center gap-1">
                                    <span className="material-symbols-outlined text-[14px] sm:text-[16px]">location_on</span>
                                    {hostel.address}
                                  </p>
                                  <div className="flex items-center justify-between">
                                    <div className="text-orange-600 font-black text-base sm:text-lg">
                                      ₹{displayRent}
                                      <span className="text-[10px] sm:text-xs text-slate-400 font-semibold">/month</span>
                                    </div>
                                    <button
                                      onClick={() => {
                                        setIsSearchOpen(false)
                                        navigate(`/hostel/${hostel.hostel_id}`)
                                      }}
                                      className="px-4 py-2 bg-orange-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-slate-900 transition-all"
                                    >
                                      View
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>

                        {/* See More Link */}
                        {searchResults.length > 6 && (
                          <div className="mt-6 pt-6 border-t border-slate-200">
                            <button
                              onClick={handleGlobalSearchSubmit}
                              className="w-full py-4 bg-gradient-to-r from-orange-50 to-orange-100 hover:from-orange-100 hover:to-orange-200 rounded-2xl transition-all group"
                            >
                              <div className="flex items-center justify-center gap-2">
                                <span className="text-slate-700 font-bold text-base">
                                  See all <span className="text-orange-600 font-black">{searchResults.length}</span> properties in
                                </span>
                                <span className="text-orange-600 font-black text-base">"{globalSearchQuery}"</span>
                                <span className="material-symbols-outlined text-orange-600 group-hover:translate-x-1 transition-transform">
                                  arrow_forward
                                </span>
                              </div>
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-center py-16">
                        <div className="w-20 h-20 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-6">
                          <span className="material-symbols-outlined text-4xl">search_off</span>
                        </div>
                        <h3 className="text-2xl font-[1000] text-slate-900 mb-3">No properties found</h3>
                        <p className="text-slate-500 font-semibold">
                          Try searching for a different city or location
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      }

      <RegistrationRoleModal isOpen={isRoleModalOpen} onClose={() => setIsRoleModalOpen(false)} />
    </>
  )
}
