import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Building2, TrendingUp, BarChart3, Users, 
  CheckCircle2, ArrowRight, ShieldAlert, 
  Wallet, PieChart 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

export default function ForOwnersPage() {
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 flex flex-col">
      <Seo
        title="For Property Owners | AI Private Hostel & PG Management Software"
        description="Grow revenue and simplify operations with AavaStay - the AI-powered private student hostel accommodation software for PG & hostel owners. List verified PGs and automate property management."
        keywords="hostel owner software, PG management software, private hostel listing, student hostel management software, AavaStay for owners"
        canonicalPath="/for-owners"
      />
      <Navbar />

      <main className="flex-1 pt-32 pb-24">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 mb-20 lg:flex items-center gap-12">
          <div className="lg:w-1/2">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-100 text-orange-700 font-bold text-sm mb-6 border border-orange-200"
            >
              <Building2 size={16} />
              PG & Hostel Owners
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl md:text-5xl font-[1000] text-slate-900 tracking-tight mb-6 leading-tight"
            >
              Manage your properties <br/>
              with <span className="text-orange-600">total clarity.</span>
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-base md:text-lg text-slate-600 font-medium mb-8 leading-relaxed"
            >
              Running a PG or hostel shouldn't mean endless WhatsApp messages, misplaced cash notes, and confusion over rent dues. Aavastay brings your rent records, staff advances, and maintenance requests into one clean dashboard.
            </motion.p>
            
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-4"
            >
              <button 
                onClick={() => navigate('/register')}
                className="px-6 py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl shadow-sm transition-all active:scale-95 flex items-center gap-2"
              >
                Register Your Property <ArrowRight size={18} />
              </button>
            </motion.div>
          </div>
          
          <div className="lg:w-1/2 mt-12 lg:mt-0">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div className="bg-orange-50 p-5 rounded-xl border border-orange-100 flex flex-col gap-2">
                  <TrendingUp className="text-orange-600" size={24} />
                  <h3 className="font-[1000] text-slate-900 text-2xl">Rent Tracking</h3>
                  <p className="text-slate-600 font-semibold text-xs">Know exactly who has paid and who is pending.</p>
                </div>
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 flex flex-col gap-2">
                  <ShieldAlert className="text-slate-700" size={24} />
                  <h3 className="font-[1000] text-slate-900 text-2xl">Cash Logs</h3>
                  <p className="text-slate-600 font-semibold text-xs">Warden cash collections recorded instantly.</p>
                </div>
              </div>
              <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 text-white flex flex-col gap-3">
                <BarChart3 className="text-orange-500" size={26} />
                <h3 className="font-[1000] text-xl text-white">Daily Operational Overview</h3>
                <p className="text-slate-300 font-medium text-xs leading-relaxed">
                  Monitor vacant beds, view monthly expense breakdowns, approve petty cash expenses, and manage staff salaries across all your properties.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Challenges & Solutions */}
        <section className="py-20 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            <div className="mb-14">
              <h2 className="text-2xl md:text-3xl font-[1000] text-slate-900 tracking-tight mb-2">Common PG Management Challenges</h2>
              <p className="text-slate-600 font-medium text-base">Here is how Aavastay helps you solve daily operational headaches.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Box 1 */}
              <div className="bg-slate-50 p-7 rounded-2xl border border-slate-200 flex flex-col gap-4">
                <div className="w-12 h-12 bg-white border border-slate-200 rounded-xl flex items-center justify-center">
                  <Wallet className="text-orange-600" size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Rent & Cash Discrepancies</h3>
                <p className="text-slate-600 font-medium text-xs leading-relaxed">
                  <span className="font-bold text-slate-800">The Problem:</span> When tenants pay cash to wardens or managers, records get delayed or forgotten.<br/><br/>
                  <span className="font-bold text-orange-600">How Aavastay Helps:</span> Every cash payment requires immediate logging. Receipts generate digitally and tenant ledgers update in real time.
                </p>
              </div>

              {/* Box 2 */}
              <div className="bg-slate-50 p-7 rounded-2xl border border-slate-200 flex flex-col gap-4">
                <div className="w-12 h-12 bg-white border border-slate-200 rounded-xl flex items-center justify-center">
                  <Users className="text-orange-600" size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Staff Advances & Expense Logs</h3>
                <p className="text-slate-600 font-medium text-xs leading-relaxed">
                  <span className="font-bold text-slate-800">The Problem:</span> Staff salary advances, plumber payouts, and daily market expenses get mixed up.<br/><br/>
                  <span className="font-bold text-orange-600">How Aavastay Helps:</span> Deduct salary advances cleanly at month-end and review daily petty cash bills before approving them.
                </p>
              </div>

              {/* Box 3 */}
              <div className="bg-slate-50 p-7 rounded-2xl border border-slate-200 flex flex-col gap-4">
                <div className="w-12 h-12 bg-white border border-slate-200 rounded-xl flex items-center justify-center">
                  <PieChart className="text-orange-600" size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Managing Multiple Buildings</h3>
                <p className="text-slate-600 font-medium text-xs leading-relaxed">
                  <span className="font-bold text-slate-800">The Problem:</span> Visiting multiple hostels to check bed occupancy and complaints wastes hours.<br/><br/>
                  <span className="font-bold text-orange-600">How Aavastay Helps:</span> Switch between your hostels in one click. View bed availability, active complaints, and monthly collections together.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="bg-slate-900 py-20 text-white">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-[1000] tracking-tight mb-4 text-white">Practical Benefits for Property Owners</h2>
                <p className="text-slate-400 font-medium text-sm md:text-base leading-relaxed mb-6">
                  Aavastay is built to keep your operations organized so you spend less time answering basic queries and more time managing your business.
                </p>
                <ul className="space-y-4">
                  <li className="flex gap-3 items-start">
                    <CheckCircle2 className="text-orange-500 shrink-0 mt-0.5" size={18} />
                    <div>
                      <strong className="block text-white text-sm font-bold">Clear Monthly Statements</strong>
                      <span className="text-slate-400 text-xs">Instantly see total revenue collected versus expenses incurred each month.</span>
                    </div>
                  </li>
                  <li className="flex gap-3 items-start">
                    <CheckCircle2 className="text-orange-500 shrink-0 mt-0.5" size={18} />
                    <div>
                      <strong className="block text-white text-sm font-bold">Faster Tenant Onboarding</strong>
                      <span className="text-slate-400 text-xs">Record tenant details, upload ID proof, and assign rooms without physical register entries.</span>
                    </div>
                  </li>
                  <li className="flex gap-3 items-start">
                    <CheckCircle2 className="text-orange-500 shrink-0 mt-0.5" size={18} />
                    <div>
                      <strong className="block text-white text-sm font-bold">Warden & Staff Accountability</strong>
                      <span className="text-slate-400 text-xs">Assign clear roles to wardens and monitor how quickly tenant complaints get resolved.</span>
                    </div>
                  </li>
                </ul>
              </div>
              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 text-center">
                <h3 className="text-xl font-bold mb-2 text-white">Get Started with Aavastay</h3>
                <p className="text-slate-400 text-xs mb-6">Register your property today and experience organized hostel management.</p>
                <button 
                  onClick={() => navigate('/register')}
                  className="w-full py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl transition-all shadow-sm"
                >
                  Create Owner Account
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
