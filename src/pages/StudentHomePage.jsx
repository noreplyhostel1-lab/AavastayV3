import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { motion, AnimatePresence, useScroll, useSpring, useTransform } from 'framer-motion'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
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
import TabletStackedCards from '../components/TabletStackedCards'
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

// Scroll-stopping 3D Hostel Building component loading user GLB
const ScrollStopping3DBuilding = () => {
  const containerRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth || 600;
    const height = containerRef.current.clientHeight || 600;

    // Three.js Scene Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);

    // Group for building assembly
    const buildingGroup = new THREE.Group();
    scene.add(buildingGroup);

    // Soft shadow plane to blend with the 2D background image floor
    const shadowGeo = new THREE.PlaneGeometry(12, 12);
    const shadowMat = new THREE.ShadowMaterial({
      opacity: 0.15,
      transparent: true,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.5;
    shadowPlane.receiveShadow = true;
    buildingGroup.add(shadowPlane);

    // Lighting Setup - Tuned for a bright, light theme
    const ambientLight = new THREE.AmbientLight(0xffffff, 2.5);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 2.8);
    dirLight1.position.set(7, 12, 7);
    dirLight1.castShadow = true;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xe0f2fe, 1.8);
    dirLight2.position.set(-7, 5, -5);
    scene.add(dirLight2);

    const subtleOrangeLight = new THREE.PointLight(0xff6b00, 1.5, 12);
    subtleOrangeLight.position.set(0, -0.5, 3.5);
    scene.add(subtleOrangeLight);

    camera.position.set(5.2, 3.3, 7.4);
    camera.lookAt(0, 0.1, 0);

    // Load custom GLB model
    const loader = new GLTFLoader();
    loader.load(
      '/sample_2026-07-30T155332.238.glb',
      (gltf) => {
        setIsLoading(false);
        const model = gltf.scene;

        // Auto-center and auto-scale model to fit container prominently
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.y -= center.y;
        model.position.z -= center.z;

        const maxDim = Math.max(size.x, size.y, size.z);
        const isMobile = window.innerWidth < 768;
        const baseScale = isMobile ? 3.6 : 3.7; // Prominent, larger 3D model size on mobile
        const scale = baseScale / (maxDim || 1);
        model.scale.set(scale, scale, scale);

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            
            // Lighten the material finishes
            if (child.material) {
              if (child.material.color) {
                // Blend original color with white to make it lighter
                child.material.color.lerp(new THREE.Color(0xffffff), 0.35);
              }
              // Reduce metalness to prevent dark reflections in bright light
              if (child.material.metalness !== undefined) {
                child.material.metalness = Math.min(child.material.metalness, 0.3);
              }
            }
          }
        });

        buildingGroup.add(model);
      },
      undefined,
      (error) => {
        console.error('GLB model load error:', error);
        setIsLoading(false);
      }
    );

    // Animation Loop
    let animId;
    const startTime = performance.now();

    // Front view orientation
    buildingGroup.rotation.y = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsedTime = (performance.now() - startTime) * 0.001;

      // Very subtle, slow 3D rotation & floating lift
      buildingGroup.rotation.y = elapsedTime * 0.08;
      buildingGroup.position.y = Math.sin(elapsedTime * 1.5) * 0.08;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[420px] sm:h-[440px] md:h-[450px] lg:h-[660px] flex items-center justify-center">
      {/* Loading overlay spinner */}
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-md rounded-3xl z-20 space-y-3">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-orange-200 tracking-wider uppercase">Loading 3D Campus...</span>
        </div>
      )}

      {/* ThreeJS WebGL Canvas Container */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing relative z-10" />

    </div>
  );
};

export default function StudentHomePage() {
  const heroSectionRef = useRef(null)
  const tourSectionRef = useRef(null)
  const navigate = useNavigate()

  // Ultra-smooth Hero Scroll Parallax Animations
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start']
  })

  const heroTextY = useTransform(heroScrollProgress, [0, 1], [0, -80])
  const heroTextOpacity = useTransform(heroScrollProgress, [0, 0.7], [1, 0])
  const hero3DScale = useTransform(heroScrollProgress, [0, 1], [1, 0.88])
  const hero3DY = useTransform(heroScrollProgress, [0, 1], [0, 60])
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
        {/* ULTRA-PREMIUM SLEEK HERO SECTION CENTERED ON 3D MODEL */}
        <section ref={heroSectionRef} className="relative pt-20 pb-6 md:pt-20 md:pb-6 lg:pt-28 lg:pb-16 overflow-clip bg-white min-h-[50vh] md:min-h-[45vh] lg:min-h-[75vh] flex items-center justify-center">
          {/* Responsive Background Images with Parallax Scale */}
          <motion.picture style={{ scale: bgScale }} className="absolute inset-0 z-0 pointer-events-none origin-center">
            <source media="(min-width: 1024px)" srcSet="/assets/desktophero.webp" />
            <source media="(min-width: 768px)" srcSet="/assets/tablethero.webp" />
            <img 
              src="/assets/mobilehero.webp" 
              alt="Aavastay Background" 
              className="w-full h-full object-cover object-center md:object-[center_35%]" 
              loading="lazy" 
            />
          </motion.picture>

          {/* 2-Column Split Hero Container */}
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-6 lg:gap-12 items-center min-h-[45vh] lg:min-h-[70vh] py-4 md:py-4 lg:py-12">
            
            {/* Left Column: Headline & Action Content */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              style={{ y: heroTextY, opacity: heroTextOpacity }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="flex flex-col items-start text-left space-y-6 max-w-xl mx-auto md:mx-0 z-20 order-2 md:order-1"
            >
              {/* Title - Enterprise Hierarchy with Massive Keyword Emphasis */}
              <h1 className="font-[1000] text-slate-900 tracking-tight leading-[0.98] uppercase">
                <span className="text-xs sm:text-sm font-black tracking-[0.25em] text-orange-600 block mb-2">
                  NEXT-GEN ACCOMMODATION OS
                </span>
                <span className="text-2xl sm:text-3xl lg:text-4xl text-slate-800 block font-extrabold mb-1">
                  INTELLIGENT
                </span>
                <span className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl text-orange-600 block font-[1000] tracking-tighter leading-[0.92] mt-1">
                  HOSTEL MANAGEMENT
                </span>
                <span className="text-xl sm:text-2xl lg:text-3xl text-slate-900 block font-black tracking-wide mt-2">
                  SOFTWARE & RESIDENCES
                </span>
              </h1>

              {/* Description - Software Focus */}
              <p className="text-sm sm:text-base lg:text-lg text-slate-600 font-semibold leading-relaxed max-w-lg">
                Automate monthly rent collection, digital QR gate security, room allocations, and student experience with India’s most powerful hostel operating system.
              </p>

              {/* Single Primary CTA Button */}
              <div className="pt-2">
                <button 
                  onClick={() => document.getElementById('tour')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-8 py-4 rounded-2xl bg-orange-600 hover:bg-slate-900 text-white font-black text-xs sm:text-sm uppercase tracking-widest transition-all duration-300 shadow-xl shadow-orange-600/30 active:scale-95 flex items-center gap-3 cursor-pointer group"
                >
                  <span>EXPLORE PLATFORM DEMO</span>
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </div>

              {/* Enterprise Trust Highlights */}
              <div className="pt-6 border-t border-slate-200/80 w-full flex flex-wrap items-center gap-6 text-xs font-black uppercase tracking-wider text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-orange-600" />
                  <span>AUTOMATED RENT BILLING</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 size={16} className="text-orange-600" />
                  <span>QR GATE SECURITY</span>
                </div>
              </div>
            </motion.div>

            {/* Right Column: 3D Building Showcase */}
            <motion.div
              initial={{ opacity: 0, x: 30, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              style={{ scale: hero3DScale, y: hero3DY }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
              className="w-full relative flex items-center justify-center order-1 md:order-2"
            >
              <ScrollStopping3DBuilding />
            </motion.div>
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

            {/* Row 6: Digital Rent Agreements */}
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
              onClick={() => {}}
              className="inline-flex items-center justify-center px-10 py-5 rounded-full bg-slate-900 text-white font-medium hover:bg-slate-800 transition-colors duration-200 shadow-[0_8px_30px_rgb(0,0,0,0.12)]"
            >
              Get Started for Free
            </button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}