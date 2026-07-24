export default function About() {
  return (
    <section id="about" className="relative bg-gradient-to-b from-white via-blue-50/30 to-white py-20 md:py-28 overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-purple-400/5 rounded-full blur-3xl"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-orange-400/5 rounded-full blur-3xl"></div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-8 md:p-12 lg:p-16 shadow-cinematic-lg border border-slate-200">
          {/* Header */}
          <div className="max-w-3xl mx-auto text-center mb-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-100 to-blue-100 border border-purple-200 text-purple-700 px-4 py-2 text-sm font-bold shadow-sm mb-6">
              <Target className="w-4 h-4" />
              <span className="font-accent tracking-wide">BUILT FOR YOU</span>
            </div>

            <h2 className="font-display text-4xl md:text-5xl font-black text-slate-900 mb-6">
              Built for real{' '}
              <span className="text-gradient-orange text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-red-600">
                hostel workflows
              </span>
            </h2>

            <p className="font-body text-lg md:text-xl text-slate-600 leading-relaxed">
              Aavastay helps admins and wardens run day-to-day operations with less manual work — while giving students a clean, simple experience.
            </p>
          </div>

          {/* Benefits Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <BenefitCard
              icon={<Rocket className="w-6 h-6" />}
              title="Faster onboarding"
              desc="Get set up quickly with structured modules."
              color="blue"
            />
            <BenefitCard
              icon={<Shield className="w-6 h-6" />}
              title="Clear accountability"
              desc="Track approvals, issues, and status changes."
              color="emerald"
            />
            <BenefitCard
              icon={<Lock className="w-6 h-6" />}
              title="Secure documents"
              desc="Keep staff and student files organized."
              color="purple"
            />
          </div>

          {/* Stats Section */}
          <div className="mt-12 pt-12 border-t border-slate-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <StatItem number="500+" label="Beds Managed" />
              <StatItem number="99.9%" label="Uptime SLA" />
              <StatItem number="24/7" label="Support" />
              <StatItem number="50+" label="Happy Hostels" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function BenefitCard({ icon, title, desc, color }) {
  const colorClasses = {
    blue: {
      bg: 'from-blue-500 to-blue-600',
      light: 'bg-blue-50',
      border: 'border-blue-100'
    },
    emerald: {
      bg: 'from-emerald-500 to-emerald-600',
      light: 'bg-emerald-50',
      border: 'border-emerald-100'
    },
    purple: {
      bg: 'from-purple-500 to-purple-600',
      light: 'bg-purple-50',
      border: 'border-purple-100'
    }
  }

  const colors = colorClasses[color]

  return (
    <div className={`group rounded-2xl border ${colors.border} ${colors.light} p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1`}>
      <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${colors.bg} flex items-center justify-center shadow-md mb-4 group-hover:scale-110 transition-transform text-white`}>
        {icon}
      </div>
      <h3 className="font-display font-bold text-lg text-slate-900 mb-2">{title}</h3>
      <p className="font-body text-slate-600 text-sm leading-relaxed">{desc}</p>
    </div>
  )
}

function StatItem({ number, label }) {
  return (
    <div className="text-center">
      <div className="font-display text-3xl md:text-4xl font-black text-slate-900 mb-2">{number}</div>
      <div className="font-body text-sm text-slate-600">{label}</div>
    </div>
  )
}

// Icon Components
function Target({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function Rocket({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  )
}

function Shield({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  )
}

function Lock({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  )
}
