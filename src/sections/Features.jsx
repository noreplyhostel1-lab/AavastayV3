import { Users, FileText, Wrench, Wallet, Calendar, FolderLock, ArrowRight, Check, Sparkles, MessageCircle } from 'lucide-react'

// Custom Mini-UI Components for "Human" feel
const RoleVisual = () => (
  <div className="absolute -right-4 -bottom-4 bg-white p-3 rounded-tl-2xl rounded-br-2xl shadow-sm border border-slate-100 flex items-center gap-3 w-48 z-10">
    <div className="flex -space-x-3">
      <div className="w-8 h-8 rounded-full bg-blue-100 border-2 border-white flex items-center justify-center text-xs font-bold text-blue-600">A</div>
      <div className="w-8 h-8 rounded-full bg-pink-100 border-2 border-white flex items-center justify-center text-xs font-bold text-pink-600">W</div>
      <div className="w-8 h-8 rounded-full bg-emerald-100 border-2 border-white flex items-center justify-center text-xs font-bold text-emerald-600">S</div>
    </div>
    <div className="text-xs font-medium text-slate-600">3 Access Levels</div>
  </div>
)

const VisitorVisual = () => (
  <div className="absolute right-4 top-4 bg-white/90 backdrop-blur-sm p-2 rounded-lg shadow-sm border border-slate-100 w-32">
    <div className="flex items-center gap-2 mb-2">
      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
      <div className="text-[10px] font-bold text-slate-400">GATE PASS</div>
    </div>
    <div className="h-1.5 w-20 bg-slate-100 rounded-full mb-1"></div>
    <div className="h-1.5 w-12 bg-slate-100 rounded-full"></div>
  </div>
)

const FinanceVisual = () => (
  <div className="absolute -right-2 -bottom-2 bg-gradient-to-br from-white to-slate-50 p-4 rounded-tl-2xl shadow-sm border border-slate-100 w-40">
    <div className="flex justify-between items-end mb-2">
      <div className="text-[10px] text-slate-400">Total Spent</div>
      <div className="text-sm font-bold text-slate-800">₹12,450</div>
    </div>
    <div className="flex gap-1 h-8 items-end">
      <div className="w-3 bg-blue-100 h-4 rounded-t-sm"></div>
      <div className="w-3 bg-blue-200 h-6 rounded-t-sm"></div>
      <div className="w-3 bg-blue-500 h-8 rounded-t-sm"></div>
      <div className="w-3 bg-blue-300 h-5 rounded-t-sm"></div>
    </div>
  </div>
)

const MaintenanceVisual = () => (
  <div className="absolute -right-4 -bottom-4 bg-white p-4 rounded-tl-2xl shadow-lg border border-slate-100 w-48 z-10">
    <div className="flex items-center gap-2 mb-3">
      <div className="w-6 h-6 bg-[#25D366] rounded-full flex items-center justify-center">
        <MessageCircle className="w-3.5 h-3.5 text-white" />
      </div>
      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">WhatsApp • Now</div>
    </div>
    <div className="bg-slate-50 p-2.5 rounded-lg rounded-tl-none text-[10px] text-slate-600 leading-snug">
      <span className="font-bold text-slate-900">Hi Rahul,</span> your complaint regarding <span className="text-orange-600 font-medium">Fan Repair</span> has been resolved! ✅
    </div>
  </div>
)

export default function Features() {
  return (
    <section id="features" className="relative py-24 bg-slate-50 overflow-hidden">
      {/* Glassmorphic Background Blobs */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-purple-200/30 rounded-full blur-[120px] mix-blend-multiply opacity-70 animate-float" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-blue-200/30 rounded-full blur-[120px] mix-blend-multiply opacity-70 animate-float delay-700" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/50 border border-white/60 text-indigo-600 px-4 py-1.5 text-sm font-bold shadow-sm backdrop-blur-md mb-6 hover:scale-105 transition-transform">
            <Sparkles className="w-4 h-4" />
            <span className="tracking-wide text-xs uppercase">Power Packed</span>
          </div>

          <h2 className="font-display text-4xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight">
            Not just features.{' '}
            <span className="text-secondary-500 bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-purple-600">
              Superpowers.
            </span>
          </h2>
          <p className="font-body text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            We've redesigned every hostel workflow to be invisible. It just works, so you can focus on your community.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-24">

          {/* Card 1: Roles (Large) */}
          <div className="group relative md:col-span-2 bg-white/60 backdrop-blur-xl border border-white/50 rounded-3xl p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-500 overflow-hidden">
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-6 text-blue-600 group-hover:scale-110 transition-transform duration-500">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="font-display text-2xl font-bold text-slate-900 mb-3">Role-based Dashboards</h3>
              <p className="font-body text-slate-600 max-w-md">Separate, dedicated interfaces for Admin, Wardens, and Students. Everyone sees exactly what they need.</p>
            </div>
            <RoleVisual />
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/0 via-blue-50/0 to-blue-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </div>

          {/* Card 2: Visitor (Small) */}
          <div className="group relative bg-white/60 backdrop-blur-xl border border-white/50 rounded-3xl p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-500 overflow-hidden">
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-6 text-emerald-600 group-hover:scale-110 transition-transform duration-500">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 mb-2">Gate Logic</h3>
              <p className="font-body text-sm text-slate-600">Digital passes & approvals.</p>
            </div>
            <VisitorVisual />
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/0 via-emerald-50/0 to-emerald-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </div>

          {/* Card 3: Complaints (Small) */}
          <div className="group relative bg-white/60 backdrop-blur-xl border border-white/50 rounded-3xl p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-500 overflow-hidden">
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center mb-6 text-orange-600 group-hover:scale-110 transition-transform duration-500">
                <Wrench className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 mb-2">Resolutions</h3>
              <p className="font-body text-sm text-slate-600">Track maintenance issues.</p>
            </div>
            <MaintenanceVisual />
            <div className="absolute inset-0 bg-gradient-to-br from-orange-50/0 via-orange-50/0 to-orange-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </div>

          {/* Card 4: Finance (Large) */}
          <div className="group relative md:col-span-2 bg-white/60 backdrop-blur-xl border border-white/50 rounded-3xl p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-500 overflow-hidden">
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center mb-6 text-indigo-600 group-hover:scale-110 transition-transform duration-500">
                <Wallet className="w-6 h-6" />
              </div>
              <h3 className="font-display text-2xl font-bold text-slate-900 mb-3">One-Click Accounting</h3>
              <p className="font-body text-slate-600 max-w-md">Manage petty cash, attach receipts visually, and generate monthly expense reports in seconds.</p>
            </div>
            <FinanceVisual />
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/0 via-indigo-50/0 to-indigo-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </div>

          {/* Card 5: Attendance (Small - shifted for visual balance) */}
          <div className="group relative bg-white/60 backdrop-blur-xl border border-white/50 rounded-3xl p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-500 overflow-hidden">
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-pink-50 flex items-center justify-center mb-6 text-pink-600 group-hover:scale-110 transition-transform duration-500">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 mb-2">Smart Logs</h3>
              <p className="font-body text-sm text-slate-600">Automated daily attendance.</p>
            </div>
            <div className="absolute inset-0 bg-gradient-to-br from-pink-50/0 via-pink-50/0 to-pink-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </div>

          {/* Card 6: Files (Large - shifted) */}
          <div className="group relative md:col-span-2 bg-white/60 backdrop-blur-xl border border-white/50 rounded-3xl p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-500 overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-6">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600 shrink-0 group-hover:scale-110 transition-transform duration-500">
                <FolderLock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-bold text-slate-900 mb-2">High-Grade Document Vault</h3>
                <p className="font-body text-slate-600">Securely store student IDs, staff contracts, and legal documents.</p>
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-br from-purple-50/0 via-purple-50/0 to-purple-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </div>

        </div>

        {/* Glassmorphic Pricing CTA */}
        <div id="pricing" className="relative group rounded-3xl overflow-hidden p-[1px] bg-gradient-to-br from-slate-200 to-slate-100 hover:from-orange-200 hover:to-orange-100 transition-colors duration-500">
          <div className="relative bg-white/80 backdrop-blur-xl rounded-[23px] p-8 md:p-12 overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-100/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-orange-200/50 transition-colors duration-500" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div>
                <h3 className="font-display text-3xl font-black text-slate-900 mb-4">Transparent Pricing</h3>
                <p className="font-body text-lg text-slate-600 mb-6">No hidden fees. Just clean tools for clean hostels.</p>
                <div className="flex flex-wrap gap-4 text-sm font-medium text-slate-500">
                  <span className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500" /> Free Trial</span>
                  <span className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500" /> Cancel Anytime</span>
                </div>
              </div>
              <div className="flex gap-4">
                <a href="#contact" className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-colors shadow-lg hover:shadow-slate-900/20">
                  Get Started <ArrowRight className="w-4 h-4 ml-2" />
                </a>
                <a href="#pricing" className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors">
                  View Plans
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
