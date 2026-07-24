export default function Hero() {
  return (
    <section className="relative min-h-screen overflow-hidden bg-gradient-to-br from-white via-blue-50/30 to-orange-50/30">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-orange-400/10 rounded-full blur-3xl animate-pulse-slow delay-300"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-400/5 rounded-full blur-3xl animate-float"></div>
      </div>

      {/* Subtle Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:64px_64px]"></div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-32 pb-24 md:pt-40 md:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

          {/* Left Content */}
          <div className="text-center lg:text-left space-y-8">
            {/* Badge */}
            <div className="animate-fadeInDown">
              <span className="font-accent inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-100 to-red-100 border border-orange-200 text-orange-700 px-4 py-2 text-sm font-bold shadow-sm tracking-wide">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-600"></span>
                </span>
                NEW VERSION 3.0 — NOW LIVE
              </span>
            </div>

            {/* Main Heading */}
            <div className="animate-fadeInUp delay-100">
              <h1 className="font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight">
                <span className="block text-slate-900">
                  Revolutionize
                </span>
                <span className="block mt-2 text-gradient-orange text-transparent bg-clip-text bg-gradient-to-r from-orange-600 via-red-600 to-pink-600">
                  Hostel Ops.
                </span>
              </h1>
            </div>

            {/* Subtitle */}
            <p className="font-body text-lg md:text-xl text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed animate-fadeInUp delay-200">
              Stop juggling spreadsheets. Start building community.
              <span className="text-slate-900 font-semibold"> Manage bookings, inventory, and guests</span> in one unified, intelligent platform.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-fadeInUp delay-300">
              <a
                href="#contact"
                className="group relative inline-flex items-center justify-center rounded-full bg-gradient-to-r from-orange-600 to-red-600 text-white px-8 py-4 text-lg font-bold overflow-hidden transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-xl hover:shadow-orange-500/50"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Start Free Trial
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-orange-700 to-red-700 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </a>

              <a
                href="#watch"
                className="group inline-flex items-center justify-center rounded-full border-2 border-slate-300 bg-white text-slate-900 px-8 py-4 text-lg font-bold hover:bg-slate-50 hover:border-slate-400 transition-all duration-300 shadow-sm hover:shadow-md"
              >
                <Play className="mr-2 w-5 h-5" />
                Watch Demo
              </a>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-6 pt-8 animate-fadeInUp delay-400">
              <div className="text-center lg:text-left">
                <div className="text-3xl md:text-4xl font-black text-slate-900">99.9%</div>
                <div className="text-sm text-slate-600 mt-1">Uptime</div>
              </div>
              <div className="text-center lg:text-left">
                <div className="text-3xl md:text-4xl font-black text-slate-900">500+</div>
                <div className="text-sm text-slate-600 mt-1">Beds Managed</div>
              </div>
              <div className="text-center lg:text-left">
                <div className="text-3xl md:text-4xl font-black text-slate-900">24/7</div>
                <div className="text-sm text-slate-600 mt-1">Support</div>
              </div>
            </div>
          </div>

          {/* Right Content - Dashboard Preview */}
          <div className="relative animate-fadeInRight delay-200">
            {/* Floating Card 1 - Main Dashboard with Image */}
            <div className="relative z-10 bg-white rounded-3xl overflow-hidden shadow-cinematic-lg hover-lift border border-slate-200">
              {/* Dashboard Image */}
              <div className="relative">
                <img
                  src="/assets/hero.webp"
                  alt="Dashboard Preview"
                  className="w-full h-auto"
                />
                {/* Optional Overlay Badge */}
                <div className="absolute top-4 left-4">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/90 backdrop-blur-sm border border-slate-200 text-slate-700 px-3 py-1.5 text-xs font-bold shadow-lg">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span>Live Dashboard</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Card 2 - Mini Stats */}
            <div className="grid grid-cols-3 gap-3 mt-4 animate-fadeInUp delay-500">
              <MiniStatCard
                icon={<Zap className="text-yellow-600 w-5 h-5" />}
                label="Automation"
                value="Active"
                color="yellow"
              />
              <MiniStatCard
                icon={<Users className="text-blue-600 w-5 h-5" />}
                label="Guests"
                value="470"
                color="blue"
              />
              <MiniStatCard
                icon={<TrendingUp className="text-emerald-600 w-5 h-5" />}
                label="Revenue"
                value="+23%"
                color="emerald"
              />
            </div>

            {/* Floating Orb Decorations */}
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-gradient-to-br from-orange-400/20 to-red-400/20 rounded-full blur-2xl animate-float"></div>
            <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-2xl animate-float delay-500"></div>
          </div>
        </div>

        {/* Bottom Feature Highlight */}
        <div className="mt-20 text-center animate-fadeInUp delay-600">
          <div className="inline-flex items-center gap-3 bg-white/80 backdrop-blur-sm rounded-full px-6 py-3 text-sm text-slate-700 shadow-md border border-slate-200">
            <Spark className="text-orange-600 w-5 h-5" />
            <span className="font-semibold">Everything you need to run a modern hostel system</span>
            <a href="#features" className="text-orange-600 hover:text-orange-700 font-bold transition-colors">
              Explore Features →
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

function MiniStatCard({ icon, label, value, color }) {
  const colorClasses = {
    yellow: 'from-yellow-50 to-yellow-100 border-yellow-200',
    blue: 'from-blue-50 to-blue-100 border-blue-200',
    emerald: 'from-emerald-50 to-emerald-100 border-emerald-200'
  }

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color]} rounded-2xl p-4 border shadow-sm hover-lift`}>
      <div className="flex flex-col items-center text-center gap-2">
        {icon}
        <div className="text-xs text-slate-600 font-medium">{label}</div>
        <div className="text-lg font-black text-slate-900">{value}</div>
      </div>
    </div>
  )
}

// Icon Components
function ArrowRight({ className }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M13 6L19 12L13 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Play({ className }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M10 8L16 12L10 16V8Z" fill="currentColor" />
      <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

function Check({ className }) {
  return (
    <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Spark({ className }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L13.7 8.3L20 10L13.7 11.7L12 18L10.3 11.7L4 10L10.3 8.3L12 2Z" fill="currentColor" />
    </svg>
  )
}

function Zap({ className }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" fill="currentColor" />
    </svg>
  )
}

function Users({ className }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M17 21V19C17 17.9391 16.5786 16.9217 15.8284 16.1716C15.0783 15.4214 14.0609 15 13 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 11C11.2091 11 13 9.20914 13 7C13 4.79086 11.2091 3 9 3C6.79086 3 5 4.79086 5 7C5 9.20914 6.79086 11 9 11Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M23 21V19C22.9993 18.1137 22.7044 17.2528 22.1614 16.5523C21.6184 15.8519 20.8581 15.3516 20 15.13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 3.13C16.8604 3.35031 17.623 3.85071 18.1676 4.55232C18.7122 5.25392 19.0078 6.11683 19.0078 7.005C19.0078 7.89318 18.7122 8.75608 18.1676 9.45769C17.623 10.1593 16.8604 10.6597 16 10.88" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function TrendingUp({ className }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M23 6L13.5 15.5L8.5 10.5L1 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 6H23V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
