import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, Zap, Database, Lock, 
  Clock, Users, FileText, CreditCard, Key,
  Wrench, Utensils, Check
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

export default function FeaturesPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 flex flex-col">
      <Seo
        title="Features | AI Student Hostel Management Software & Verified PG Finder"
        description="Explore features of AavaStay - AI-powered private student hostel accommodation software. Includes automated rent billing, AI hostel booking system, QR gate security, and verified PG finder tools."
        keywords="student hostel management software features, verified PG finder tools, AI hostel booking system features, AavaStay features"
        canonicalPath="/features"
      />
      <Navbar />

      <main className="flex-1 pt-32 pb-24">
        {/* Header */}
        <section className="max-w-7xl mx-auto px-6 mb-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-100 text-orange-700 font-bold text-sm mb-6 border border-orange-200"
          >
            <Zap size={16} />
            Built for Real Operations
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl font-[1000] text-slate-900 tracking-tight mb-6 leading-tight"
          >
            Simple, practical tools for <br/>
            <span className="text-orange-600">PG & Hostel Management</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-slate-600 font-medium max-w-3xl mx-auto leading-relaxed"
          >
            No complicated jargon or messy paperwork. Aavastay gives hostel owners, wardens, and students a clean system to manage daily rent collections, maintenance fixes, and staff records.
          </motion.p>
        </section>

        {/* Main Feature Cards */}
        <section className="max-w-7xl mx-auto px-6 mb-24">
          <div className="mb-10 border-b border-slate-200 pb-5">
            <h2 className="text-2xl md:text-3xl font-[1000] text-slate-900 tracking-tight">Core Features</h2>
            <p className="text-slate-500 mt-1 font-medium text-sm">Everything you need to keep your property running smoothly every day.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Card 1 */}
            <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm hover:border-orange-300 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-5 border border-orange-100">
                <CreditCard size={22} strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Rent & Dues Tracking</h3>
              <p className="text-slate-600 font-medium leading-relaxed text-sm mb-4">
                Clear records for every tenant. Automatically calculate monthly rent, track pending dues, send payment reminders, and record cash or UPI payments with receipts.
              </p>
              <ul className="text-xs font-semibold text-slate-600 space-y-2">
                <li className="flex gap-2 items-center"><CheckIcon /> Instant digital payment logs</li>
                <li className="flex gap-2 items-center"><CheckIcon /> Overdue rent alerts & history</li>
              </ul>
            </div>

            {/* Card 2 */}
            <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm hover:border-orange-300 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-5 border border-orange-100">
                <Users size={22} strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Tenant Profiles & KYC</h3>
              <p className="text-slate-600 font-medium leading-relaxed text-sm mb-4">
                Keep all tenant details organized in one place. Store ID proofs, parent contact numbers, room numbers, and agreement start/expiry dates securely.
              </p>
              <ul className="text-xs font-semibold text-slate-600 space-y-2">
                <li className="flex gap-2 items-center"><CheckIcon /> Room & bed allocation history</li>
                <li className="flex gap-2 items-center"><CheckIcon /> Quick search by name or room</li>
              </ul>
            </div>

            {/* Card 3 */}
            <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm hover:border-orange-300 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-5 border border-orange-100">
                <Wrench size={22} strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Maintenance Complaints</h3>
              <p className="text-slate-600 font-medium leading-relaxed text-sm mb-4">
                Students can lodge complaints for electrical, plumbing, or room repairs. Wardens get notified immediately and mark tickets resolved when fixed.
              </p>
              <ul className="text-xs font-semibold text-slate-600 space-y-2">
                <li className="flex gap-2 items-center"><CheckIcon /> Categorized issue tickets</li>
                <li className="flex gap-2 items-center"><CheckIcon /> Real-time status updates</li>
              </ul>
            </div>

            {/* Card 4 */}
            <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm hover:border-orange-300 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-5 border border-orange-100">
                <Database size={22} strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Staff & Petty Cash Ledger</h3>
              <p className="text-slate-600 font-medium leading-relaxed text-sm mb-4">
                Manage staff salaries, track advance payouts, and log daily hostel expenses like repair items or cleaning supplies without losing track of cash flow.
              </p>
              <ul className="text-xs font-semibold text-slate-600 space-y-2">
                <li className="flex gap-2 items-center"><CheckIcon /> Staff salary & advance tracker</li>
                <li className="flex gap-2 items-center"><CheckIcon /> Petty cash approval workflow</li>
              </ul>
            </div>

            {/* Card 5 */}
            <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm hover:border-orange-300 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-5 border border-orange-100">
                <Utensils size={22} strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Mess Menu & Feedback</h3>
              <p className="text-slate-600 font-medium leading-relaxed text-sm mb-4">
                Publish weekly breakfast, lunch, and dinner menus. Students check what is being served each day and submit meal feedback to maintain food quality.
              </p>
              <ul className="text-xs font-semibold text-slate-600 space-y-2">
                <li className="flex gap-2 items-center"><CheckIcon /> Weekly menu updates</li>
                <li className="flex gap-2 items-center"><CheckIcon /> Student rating & feedback</li>
              </ul>
            </div>

            {/* Card 6 */}
            <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm hover:border-orange-300 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-5 border border-orange-100">
                <Key size={22} strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Gate Pass & Leave Requests</h3>
              <p className="text-slate-600 font-medium leading-relaxed text-sm mb-4">
                Students apply for night-out or home leave passes through their phone. Wardens review and approve passes with clear timestamps for security guards.
              </p>
              <ul className="text-xs font-semibold text-slate-600 space-y-2">
                <li className="flex gap-2 items-center"><CheckIcon /> Digital QR leave pass</li>
                <li className="flex gap-2 items-center"><CheckIcon /> Warden approval panel</li>
              </ul>
            </div>

          </div>
        </section>

        {/* Security & Reliability Section (Solid clean dark section) */}
        <section className="max-w-7xl mx-auto px-6">
          <div className="bg-slate-900 rounded-3xl p-8 md:p-14 text-white">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 text-orange-400 font-bold text-xs mb-6 border border-slate-700">
                <Lock size={14} />
                Data Security
              </div>
              <h2 className="text-2xl md:text-4xl font-[1000] tracking-tight mb-4 leading-tight">
                Your data stays private and safe.
              </h2>
              <p className="text-slate-300 font-medium text-sm md:text-base mb-8 leading-relaxed">
                We take tenant privacy and financial record safety seriously. Your data is isolated per owner and protected with strict access controls.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-slate-800">
                <div>
                  <div className="text-orange-500 font-bold text-base mb-1">Row-Level Isolation</div>
                  <div className="text-slate-400 text-xs leading-normal">Each hostel's data is strictly visible only to authorized accounts.</div>
                </div>
                <div>
                  <div className="text-orange-500 font-bold text-base mb-1">Encrypted Storage</div>
                  <div className="text-slate-400 text-xs leading-normal">Secure database encryption for sensitive payment and user records.</div>
                </div>
                <div>
                  <div className="text-orange-500 font-bold text-base mb-1">Clear Audit Logs</div>
                  <div className="text-slate-400 text-xs leading-normal">Track every staff cash entry and rent approval for complete clarity.</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function CheckIcon() {
  return (
    <div className="w-4 h-4 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
      <Check size={10} className="text-orange-600" strokeWidth={3} />
    </div>
  );
}
