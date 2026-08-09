import { motion } from 'framer-motion'
import {
  Wallet,
  ShieldCheck,
  ClipboardList,
  Smartphone,
  BedDouble,
  Building2,
  Megaphone,
  Utensils
} from 'lucide-react'
import WardenOpsMockup from './WardenOpsMockup'

export default function TabletStackedCards() {
  const cards = [
    {
      id: 1,
      icon: <Wallet className="w-6 h-6 sm:w-7 sm:h-7 text-orange-600" />,
      title: "Automate your finances",
      desc: "Stop chasing students for rent. Aavastay automatically generates invoices, tracks late fees, and provides clear GST billing. See exactly who has paid and who hasn't at a single glance.",
      bullets: ["Automated monthly billing", "Real-time revenue analytics", "Integrated late fee tracking"],
      topOffset: "top-[6vh] sm:top-[10vh]",
      bgColor: "bg-slate-50/95",
      mockup: (
        <div className="w-full max-w-sm space-y-3 sm:space-y-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex justify-between items-center">
            <div>
              <div className="text-xs sm:text-sm font-medium text-slate-500 mb-1">Total Revenue</div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900">₹4,52,000</div>
            </div>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs sm:text-sm">+12%</div>
          </div>
          <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="text-xs sm:text-sm font-bold text-slate-900 mb-3 sm:mb-4">Recent Transactions</div>
            <div className="space-y-2.5 sm:space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex justify-between items-center">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-100" />
                    <div className="space-y-1 sm:space-y-1.5">
                      <div className="w-16 sm:w-20 h-2 bg-slate-200 rounded-full" />
                      <div className="w-10 sm:w-14 h-1.5 bg-slate-100 rounded-full" />
                    </div>
                  </div>
                  <div className="w-12 sm:w-14 h-2 bg-emerald-200 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )
    },
    {
      id: 2,
      icon: <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7 text-orange-600" />,
      title: "Ironclad security & attendance",
      desc: "Ditch the paper registers. Our dynamic QR code system logs every entry and exit with timestamp precision. You always know exactly who is inside the premises.",
      bullets: ["Rotating QR codes prevent sharing", "Live attendance dashboard", "Visitor tracking and approval"],
      topOffset: "top-[6vh] sm:top-[10vh]",
      bgColor: "bg-white/95",
      mockup: (
        <div className="w-40 h-[240px] sm:w-44 sm:h-[260px] shrink-0 bg-white rounded-[1.5rem] shadow-[0_15px_40px_rgb(0,0,0,0.08)] border-[4px] sm:border-[5px] border-slate-900 p-3 sm:p-4 relative overflow-hidden flex flex-col items-center justify-between">
          <div className="w-12 sm:w-14 h-1.5 bg-slate-200 rounded-full absolute top-2 left-1/2 -translate-x-1/2" />
          <div className="mt-4 sm:mt-6 text-center w-full">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-1.5 sm:mb-2">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="text-xs sm:text-sm font-bold text-slate-900">Student Access</div>
            <div className="text-[9px] sm:text-[10px] font-medium text-slate-500 mt-0.5">Valid for 30s</div>
          </div>
          <div className="w-28 h-28 sm:w-32 sm:h-32 bg-slate-900 rounded-xl relative overflow-hidden flex items-center justify-center p-2">
            <div className="grid grid-cols-4 grid-rows-4 gap-1 w-full h-full p-1">
              {[...Array(16)].map((_, i) => (
                <div key={i} className={`bg-white rounded-sm ${i % 2 === 0 ? 'opacity-100' : 'opacity-20'}`} />
              ))}
            </div>
          </div>
          <div className="w-full py-1.5 sm:py-2 bg-slate-50 rounded-lg text-center">
            <div className="text-[9px] sm:text-[10px] font-bold text-slate-900 tracking-wider">ID: 8492-AV</div>
          </div>
        </div>
      )
    },
    {
      id: 3,
      icon: <BedDouble className="w-6 h-6 sm:w-7 sm:h-7 text-orange-600" />,
      title: "Live capacity tracking",
      desc: "Never double-book a bed again. Our intelligent room mapping gives you a bird's-eye view of your entire property. Track vacant beds, room types, and amenities in real-time.",
      bullets: ["Visual floor plan mapping", "Granular bed-level availability", "Dynamic pricing per room type"],
      topOffset: "top-[6vh] sm:top-[10vh]",
      bgColor: "bg-slate-50/95",
      mockup: (
        <div className="w-full max-w-sm space-y-3">
          <div className="bg-white p-4 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] relative overflow-hidden">
            <div className="flex justify-between items-start mb-3">
              <div>
                <div className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider">Deluxe Suite</div>
                <div className="font-bold text-slate-900 text-sm sm:text-base">Room 302 (3-Sharing)</div>
              </div>
              <div className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] sm:text-[10px] font-bold rounded">1 Bed Left</div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-50 rounded-lg p-2 flex flex-col items-center border border-slate-100">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-slate-200 rounded mb-1" />
                <div className="text-[8px] sm:text-[9px] font-bold text-slate-400">Occupied</div>
              </div>
              <div className="bg-slate-50 rounded-lg p-2 flex flex-col items-center border border-slate-100">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-slate-200 rounded mb-1" />
                <div className="text-[8px] sm:text-[9px] font-bold text-slate-400">Occupied</div>
              </div>
              <div className="bg-orange-50 rounded-lg p-2 flex flex-col items-center border border-orange-200">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-orange-200 rounded mb-1" />
                <div className="text-[8px] sm:text-[9px] font-bold text-orange-600">Available</div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 4,
      icon: <ClipboardList className="w-6 h-6 sm:w-7 sm:h-7 text-orange-600" />,
      title: "Empower your wardens",
      desc: "Give your staff the tools they need to operate efficiently. From one-tap outpass approvals to assigning maintenance complaints, everything is handled digitally.",
      bullets: ["Digital leave/outpass requests", "Maintenance ticketing system", "Parent notification triggers"],
      topOffset: "top-[6vh] sm:top-[10vh]",
      bgColor: "bg-white/95",
      mockup: <WardenOpsMockup />
    },
    {
      id: 5,
      icon: <Smartphone className="w-6 h-6 sm:w-7 sm:h-7 text-orange-600" />,
      title: "A vibrant student community",
      desc: "Management software shouldn't just be for operators. We give students a beautiful app to interact with the hostel, order late-night food, and connect with their peers.",
      bullets: ["Anonymous confessions board", "Internal student marketplace", "Night Owl cafe ordering"],
      topOffset: "top-[6vh] sm:top-[10vh]",
      bgColor: "bg-slate-50/95",
      mockup: (
        <div className="w-40 h-[230px] sm:w-44 sm:h-[250px] shrink-0 bg-white rounded-[1.5rem] shadow-[0_15px_40px_rgb(0,0,0,0.06)] border-[4px] border-slate-900 p-3 flex flex-col relative overflow-hidden">
          <div className="text-center font-bold text-slate-900 text-xs mb-2 pb-2 border-b border-slate-100">Confessions</div>
          <div className="space-y-2.5 flex-1">
            <div className="bg-slate-100 p-2 sm:p-2.5 rounded-xl rounded-tl-none">
              <div className="w-full h-1.5 bg-slate-200 rounded-full mb-1.5" />
              <div className="w-3/4 h-1.5 bg-slate-200 rounded-full" />
            </div>
            <div className="bg-orange-100 p-2 sm:p-2.5 rounded-xl rounded-tr-none ml-auto w-4/5">
              <div className="w-full h-1.5 bg-orange-200 rounded-full mb-1.5" />
              <div className="w-1/2 h-1.5 bg-orange-200 rounded-full" />
            </div>
          </div>
        </div>
      )
    },
    {
      id: 6,
      icon: <Building2 className="w-6 h-6 sm:w-7 sm:h-7 text-orange-600" />,
      title: "One dashboard, every property",
      desc: "Run a single PG or a whole chain of hostels without juggling logins. See consolidated revenue and occupancy across every branch, then dive into any property in one click.",
      bullets: ["Unified owner dashboard for all branches", "Branch-level revenue & occupancy analytics", "Staff access permissions scoped per property"],
      topOffset: "top-[6vh] sm:top-[10vh]",
      bgColor: "bg-white/95",
      mockup: (
        <div className="w-full max-w-sm">
          <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] relative overflow-hidden">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                  <Building2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
                <div className="font-bold text-slate-900 text-xs">My Properties</div>
              </div>
              <div className="px-2 py-0.5 bg-orange-50 text-orange-600 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider rounded">3 Active</div>
            </div>
            <div className="space-y-2.5 sm:space-y-3">
              <div className="bg-slate-50 p-2.5 sm:p-3 rounded-xl border border-slate-100">
                <div className="flex justify-between items-center mb-1.5">
                  <div className="text-[10px] sm:text-xs font-bold text-slate-800">Laxmi Niwas</div>
                  <div className="text-[9px] font-bold text-emerald-600">92% occupied</div>
                </div>
                <div className="h-1 bg-slate-200 rounded-full overflow-hidden">
                  <div className="w-[92%] h-full bg-emerald-500 rounded-full" />
                </div>
              </div>
              <div className="bg-slate-50 p-2.5 sm:p-3 rounded-xl border border-slate-100">
                <div className="flex justify-between items-center mb-1.5">
                  <div className="text-[10px] sm:text-xs font-bold text-slate-800">Shri Ram PG</div>
                  <div className="text-[9px] font-bold text-orange-600">₹ 2.4L this month</div>
                </div>
                <div className="h-1 bg-slate-200 rounded-full overflow-hidden">
                  <div className="w-[64%] h-full bg-orange-500 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 7,
      icon: <Megaphone className="w-6 h-6 sm:w-7 sm:h-7 text-orange-600" />,
      title: "Keep everyone in the loop",
      desc: "Broadcast important updates instantly and keep your students informed about daily dining. No more messy WhatsApp groups or unread notice boards.",
      bullets: ["Push notification announcements", "Interactive daily mess menus", "Student voting on food items"],
      topOffset: "top-[6vh] sm:top-[10vh]",
      bgColor: "bg-slate-50/95",
      mockup: (
        <div className="w-full max-w-sm space-y-3">
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] relative overflow-hidden border-l-4 border-orange-500">
            <div className="flex gap-2.5 sm:gap-3">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                <Megaphone className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-xs mb-0.5">Water Supply Maintenance</div>
                <div className="text-[10px] sm:text-[11px] text-slate-500 leading-snug">Water supply will be disrupted tomorrow between 10 AM and 2 PM.</div>
              </div>
            </div>
          </div>
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
            <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5">
                <Utensils className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" />
                <div className="font-bold text-slate-900 text-xs">Today's Dinner</div>
              </div>
              <div className="text-[8px] sm:text-[9px] font-bold text-slate-400 uppercase">8 PM - 10 PM</div>
            </div>
            <div className="space-y-1.5 text-[11px] sm:text-xs text-slate-700">
              <div className="flex justify-between items-center"><span>Paneer Butter Masala</span><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /></div>
              <div className="flex justify-between items-center"><span>Jeera Rice & Dal</span><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /></div>
            </div>
          </div>
        </div>
      )
    }
  ]

  return (
    <div className="block lg:hidden max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-16 relative z-10 space-y-8 sm:space-y-12">
      {cards.map((card, index) => (
        <motion.div
          key={card.id}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5, delay: index * 0.04 }}
          style={{ zIndex: 10 + index }}
          className={`sticky ${card.topOffset} ${card.bgColor} backdrop-blur-2xl rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-8 md:p-10 border border-slate-200/80 shadow-[0_15px_45px_rgba(0,0,0,0.08)] flex flex-col md:flex-row items-center gap-6 sm:gap-8 transition-all duration-300`}
        >
          {/* Text Content */}
          <div className="flex-1 space-y-3 sm:space-y-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
              {card.icon}
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-tight">
              {card.title}
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed font-medium">
              {card.desc}
            </p>
            <ul className="space-y-1.5 sm:space-y-2 pt-1 sm:pt-2">
              {card.bullets.map((bullet, i) => (
                <li key={i} className="flex items-center gap-2 sm:gap-2.5 text-[11px] sm:text-xs text-slate-600 font-bold">
                  <div className="w-1.5 h-1.5 rounded-full bg-orange-600 shrink-0" />
                  {bullet}
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Mockup Preview */}
          <div className="flex-1 w-full flex items-center justify-center p-3 sm:p-4 bg-slate-100/50 rounded-2xl border border-slate-200/50">
            {card.mockup}
          </div>
        </motion.div>
      ))}
    </div>
  )
}
