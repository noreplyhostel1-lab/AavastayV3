export default function CTA() {
  return (
    <section id="contact" className="relative bg-gradient-to-b from-white to-slate-50 py-20 md:py-28 overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-orange-400/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl"></div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-cinematic-lg border border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">

            {/* Left Content */}
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-100 to-red-100 border border-orange-200 text-orange-700 px-4 py-2 text-sm font-bold shadow-sm mb-6">
                <MessageCircle className="w-4 h-4" />
                <span className="font-accent tracking-wide">GET IN TOUCH</span>
              </div>

              <h2 className="font-display text-4xl md:text-5xl font-black text-slate-900 mb-6">
                Ready to{' '}
                <span className="text-gradient-orange text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-red-600">
                  modernize
                </span>
                {' '}your hostel?
              </h2>

              <p className="font-body text-lg text-slate-600 leading-relaxed mb-8">
                Share your details and we'll reach out with a personalized demo tailored to your hostel's needs.
              </p>

              {/* Benefits List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Benefit icon={<Zap />}>Fast onboarding</Benefit>
                <Benefit icon={<Shield />}>Secure storage</Benefit>
                <Benefit icon={<BarChart />}>Clear reports</Benefit>
                <Benefit icon={<Smartphone />}>Mobile-friendly</Benefit>
              </div>

              {/* Trust Indicators */}
              <div className="mt-8 pt-8 border-t border-slate-200">
                <div className="flex items-center gap-6 flex-wrap">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Check className="w-5 h-5 text-emerald-600" />
                    <span className="text-sm font-medium">Free trial available</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Check className="w-5 h-5 text-emerald-600" />
                    <span className="text-sm font-medium">No credit card required</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Check className="w-5 h-5 text-emerald-600" />
                    <span className="text-sm font-medium">24/7 support</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Form */}
            <div className="relative">
              {/* Decorative gradient background */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl blur-xl opacity-50"></div>

              <form className="relative bg-gradient-to-br from-slate-50 to-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-md">
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 font-body text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 font-body text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 font-body text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
                      placeholder="john@example.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-2">
                      Tell us about your hostel
                    </label>
                    <textarea
                      rows={4}
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 font-body text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all resize-none"
                      placeholder="Number of beds, current challenges, etc."
                    />
                  </div>

                  <button
                    type="button"
                    className="group relative w-full inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-orange-600 to-red-600 text-white px-6 py-4 text-lg font-bold overflow-hidden transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-xl hover:shadow-orange-500/50"
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      Send Message
                      <Send className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-orange-700 to-red-700 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  </button>

                  <p className="text-xs text-center text-slate-500 mt-4">
                    🔒 Your information is secure. This is a UI demo (no backend connected yet).
                  </p>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Benefit({ icon, children }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-md flex-shrink-0">
        <div className="text-white w-5 h-5">
          {icon}
        </div>
      </div>
      <span className="font-body text-slate-700 font-medium">{children}</span>
    </div>
  )
}

// Icon Components
function MessageCircle({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  )
}

function Zap() {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  )
}

function Shield() {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  )
}

function BarChart() {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  )
}

function Smartphone() {
  return (
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
  )
}

function Check({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  )
}

function Send({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
  )
}
