import { useState, useEffect, useMemo, useRef, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Menu, Home, LayoutDashboard,
  UserPlus, ChevronRight, User, Building2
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
  const location = useLocation()

  const navItems = useMemo(() => [
    { to: '/', label: 'Home' },
    { to: '/for-owners', label: 'For Owners' },
    { to: '/student-experience', label: 'Student Experience' },
    { to: '/pricing', label: 'Pricing' },
  ], [])

  const isNavActive = (path) => path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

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
      <header className={`fixed top-0 left-0 right-0 z-[9999] flex justify-center w-full transition-all duration-500 px-4 ${isScrolled ? 'pt-2 sm:pt-4' : 'pt-4 sm:pt-6'}`}>
        <div className={`w-full max-w-[1200px] flex items-center justify-between transition-all duration-500 bg-white/80 backdrop-blur-2xl border border-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.06)] rounded-[2rem] px-4 sm:px-6 ${isScrolled ? 'py-2.5 sm:py-3 shadow-[0_15px_40px_rgba(0,0,0,0.08)]' : 'py-3 sm:py-4'}`}>
          {/* Logo Section */}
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

          {/* Desktop Navigation - Minimalist Clean Links */}
          <nav className="hidden lg:flex items-center gap-8">
            {navItems.map((item) => {
              const active = isNavActive(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="relative group py-2"
                >
                  <span className={`text-[14px] font-bold tracking-tight transition-colors duration-200 ${active ? 'text-slate-900' : 'text-slate-500 group-hover:text-slate-900'}`}>
                    {item.label}
                  </span>
                  {active && (
                    <motion.div 
                      layoutId="nav-indicator"
                      className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-orange-500 rounded-full"
                    />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Action Area */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden lg:flex items-center gap-3">
              {authLoading ? (
                <div className="w-24 h-10 bg-slate-100 animate-pulse rounded-full" />
              ) : isLoggedIn ? (
                <button
                  className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-all duration-200 active:scale-[0.97] shadow-[0_8px_20px_rgba(0,0,0,0.12)] cursor-pointer"
                  onClick={() => navigate(dashboardRoute)}
                >
                  <LayoutDashboard size={16} />
                  Dashboard
                </button>
              ) : (
                <>
                  <button
                    className="flex items-center justify-center px-4 py-2.5 rounded-full text-sm font-bold text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-all duration-200 active:scale-[0.97] cursor-pointer"
                    onClick={() => navigate('/login')}
                  >
                    Log in
                  </button>
                  <button
                    className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-all duration-200 active:scale-[0.97] shadow-[0_8px_20px_rgba(0,0,0,0.12)] cursor-pointer"
                    onClick={() => setIsRoleModalOpen(true)}
                  >
                    Get Started
                  </button>
                </>
              )}
            </div>

            {/* Mobile Actions Area */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 border border-slate-200/60 text-slate-900 hover:text-orange-600 hover:border-orange-200 transition-all active:scale-90 shadow-sm relative overflow-hidden"
                aria-label="Toggle mobile menu"
              >
                <AnimatePresence mode="wait">
                  {mobileMenuOpen ? (
                    <motion.div
                      key="close"
                      initial={{ opacity: 0, rotate: -90 }}
                      animate={{ opacity: 1, rotate: 0 }}
                      exit={{ opacity: 0, rotate: 90 }}
                      transition={{ duration: 0.2 }}
                    >
                      <X size={18} />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="menu"
                      initial={{ opacity: 0, rotate: 90 }}
                      animate={{ opacity: 1, rotate: 0 }}
                      exit={{ opacity: 0, rotate: -90 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Menu size={18} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Sidebar Overlay - Ultra Optimized */}
        {createPortal(
          <AnimatePresence mode="wait">
            {mobileMenuOpen && (
              <div className="fixed inset-0 z-[9990] lg:hidden">
                {/* Backdrop - Optimized */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'linear' }}
                  onClick={() => setMobileMenuOpen(false)}
                  className="absolute inset-0 bg-slate-900/60"
                  style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
                />

                {/* Sidebar Panel - GPU Accelerated */}
                <motion.div
                  initial={{ y: '-100%', opacity: 0.5 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: '-100%', opacity: 0 }}
                  transition={{
                    duration: 0.5,
                    ease: [0.16, 1, 0.3, 1], // Very smooth easeOut Expo
                  }}
                  className="absolute top-0 left-0 w-full h-[100dvh] bg-white shadow-xl flex flex-col items-stretch overflow-hidden pt-24 sm:pt-28"
                  style={{
                    willChange: 'transform, opacity',
                    transform: 'translateZ(0)',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden'
                  }}
                >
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
                          <span className="w-1.5 h-1.5 rounded-[3px] bg-orange-500" /> Menu
                        </h4>
                        <nav className="flex flex-col gap-1.5">
                          {navItems.map((item) => {
                            const active = isNavActive(item.to)
                            const icon = item.to === '/for-owners' ? <Building2 size={18} strokeWidth={2.5} /> : item.to === '/student-experience' ? <User size={18} strokeWidth={2.5} /> : <Home size={18} strokeWidth={2.5} />
                            return (
                              <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => setMobileMenuOpen(false)}
                                className={`flex items-center justify-between px-4 py-3 rounded-xl text-[13px] font-bold transition-all group active:scale-[0.97] ${active
                                  ? 'bg-orange-50 text-orange-700 border border-orange-200/70'
                                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                }`}
                              >
                                <div className="flex items-center gap-3.5">
                                  {icon}
                                  <span>{item.label}</span>
                                </div>
                                <ChevronRight size={14} className={`transition-all ${active ? 'text-orange-500' : 'opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0'}`} />
                              </Link>
                            )
                          })}
                        </nav>
                      </div>


                    </div>
                  </div>

                  {/* Footer fixed section */}
                  <div className="p-4 sm:p-6 border-t border-slate-100 bg-white shadow-[0_-10px_30px_rgba(0,0,0,0.02)]">
                    {authLoading ? (
                      <div className="w-full h-12 bg-slate-100 animate-pulse rounded-xl" />
                    ) : isLoggedIn ? (
                      <button
                        onClick={() => navigate(dashboardRoute)}
                        className="w-full flex items-center justify-center gap-3 bg-slate-900 text-white text-[13px] font-bold py-4 rounded-xl hover:bg-slate-700 transition-all active:scale-[0.98] cursor-pointer shadow-sm"
                      >
                        <LayoutDashboard size={18} strokeWidth={2.5} />
                        Dashboard
                      </button>
                    ) : (
                      <div className="flex flex-col gap-3">
                        <button
                          onClick={() => { setMobileMenuOpen(false); navigate('/login'); }}
                          className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 text-slate-700 text-[13px] font-bold py-4 rounded-xl hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 transition-all active:scale-[0.98] cursor-pointer shadow-sm"
                        >
                          <span className="material-symbols-outlined text-[18px]">login</span>
                          Login
                        </button>
                        <button
                          onClick={() => { setMobileMenuOpen(false); setIsRoleModalOpen(true); }}
                          className="w-full flex items-center justify-center gap-3 bg-orange-600 text-white text-[13px] font-bold py-4 rounded-xl hover:bg-orange-700 transition-all active:scale-[0.98] cursor-pointer shadow-sm"
                        >
                          <UserPlus size={18} strokeWidth={2.5} />
                          Register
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
                              className="w-full py-4 bg-slate-100 hover:bg-slate-200/70 rounded-2xl transition-all group border border-slate-200/60"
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
