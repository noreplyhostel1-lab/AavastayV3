import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Navbar from '../components/Navbar'

const VIDEO_URL = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260713_234424_b1332b69-2e69-4302-8dbc-40f86846afbd.mp4'

export default function NotFound() {
  const textRef = useRef(null)
  const [scaleY, setScaleY] = useState(1)

  // Dynamic Y-scale: 404 text stretches to roughly fill the viewport height
  useEffect(() => {
    const measure = () => {
      if (!textRef.current) return
      const h = textRef.current.offsetHeight
      if (h > 0) setScaleY((window.innerHeight / h) * 1.4)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // Document title
  useEffect(() => {
    document.title = '404 - Page Not Found'
  }, [])

  return (
    <div
      className="w-full h-screen overflow-hidden flex flex-col relative"
      style={{ background: 'linear-gradient(180deg, #FF8233 0%, #FDAC55 100%)' }}
    >

      {/* Background layer: giant "404" + oval, masked to fade at the bottom */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none opacity-80"
        style={{
          maskImage: 'linear-gradient(to bottom, black 40%, transparent 95%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 40%, transparent 95%)',
        }}
      >
        <div className="w-full h-full flex items-center justify-center pt-[8vh]">
          <h1
            ref={textRef}
            className="text-white font-black leading-none tracking-tighter whitespace-nowrap select-none"
            style={{
              fontSize: 'clamp(200px, 48vw, 800px)',
              transform: `scale(1.15, ${scaleY})`,
              transformOrigin: 'center',
            }}
          >
            404
          </h1>
          <div
            className="absolute rounded-full h-[22vh] sm:h-[26vh] md:h-[50vh] bg-white"
            style={{
              width: 'clamp(120px, 20vw, 400px)',
              transform: `scaleY(${scaleY})`,
              transformOrigin: 'center',
            }}
          />
        </div>
      </div>

      {/* ===== Original redesigned navbar ===== */}
      <Navbar showNearMe={false} showSearch={false} />

      {/* ===== Center video ===== */}
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        style={{ marginTop: 'calc(-6vh - 40px)' }}
      >
        <div className="w-[120vw] h-[85vh] sm:w-[70vw] sm:h-[70vh] md:w-[62vw] md:h-[78vh]">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-contain pointer-events-none mix-blend-darken"
            src={VIDEO_URL}
          />
        </div>
      </div>

      {/* ===== Bottom content ===== */}
      <div className="relative z-30 mt-auto pb-8 sm:pb-16 flex flex-col items-center text-center px-4">
        <h1 className="text-white text-lg sm:text-xl md:text-2xl font-medium mb-3 sm:mb-4">
          Oops, something went wrong!
        </h1>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 sm:px-8 sm:py-4 rounded-full text-white font-semibold text-sm sm:text-base hover:scale-105 hover:shadow-lg transition-all"
          style={{ backgroundColor: '#F16524' }}
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          Back to Home
        </Link>
      </div>
    </div>
  )
}