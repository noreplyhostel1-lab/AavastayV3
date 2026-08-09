import { useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

/* ============================================================
   CUSTOM SVG ICON SET — hand-drawn, stroke based, no deps
   ============================================================ */
const ic = {
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  fill: 'none',
};

const Svg = ({ children, className }) => (
  <svg viewBox="0 0 24 24" className={className} style={ic} aria-hidden="true">
    {children}
  </svg>
);

const IconZap = ({ className }) => (
  <Svg className={className}>
    <path d="M13 2 4.7 13.4h6.4L10 22l8.3-11.4h-6.4Z" />
  </Svg>
);

const IconHeartHome = ({ className }) => (
  <Svg className={className}>
    <path d="M4 10.6 12 4.2l8 6.4" />
    <path d="M6 9.8V20h12V9.8" />
    <path d="M12 13c1.3-2 4.2-.8 3.4 1.6-.8 2.4-3 3.4-3.4 3.4-.4 0-2.6-1-3.4-3.4C7.8 12.2 10.7 11 12 13Z" />
  </Svg>
);

const IconQrcode = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.4" />
    <rect x="14" y="3.5" width="6.5" height="6.5" rx="1.4" />
    <rect x="3.5" y="14" width="6.5" height="6.5" rx="1.4" />
    <rect x="14.2" y="14.2" width="2.7" height="2.7" rx="0.7" />
    <rect x="17.8" y="14.2" width="2.7" height="2.7" rx="0.7" />
    <rect x="14.2" y="17.8" width="2.7" height="2.7" rx="0.7" />
    <rect x="17.8" y="17.8" width="2.7" height="2.7" rx="0.7" />
    <rect x="11" y="11" width="2" height="2" rx="0.5" />
  </svg>
);

const IconShield = ({ className }) => (
  <Svg className={className}>
    <path d="M12 3.4 19 6v4.6c0 4.3-2.7 7.6-7 9.8-4.3-2.2-7-5.5-7-9.8V6Z" />
    <path d="m8.8 11.6 2.3 2.3 4-4.3" />
  </Svg>
);

const IconBanknote = ({ className }) => (
  <Svg className={className}>
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <circle cx="11.4" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <path d="M7.2 9.6h2.4M7.2 14.4h4.2" />
    <circle cx="16" cy="9.3" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="16" cy="14.7" r="0.9" fill="currentColor" stroke="none" />
  </Svg>
);

const IconChat = ({ className }) => (
  <Svg className={className}>
    <path d="M12 3.6a8.4 8.4 0 0 0-8.4 8.4c0 1.6.4 3 1.1 4.3L3.8 20.3l4.2-1.1c1.2.7 2.6 1 4 1a8.4 8.4 0 0 0 0-16.8Z" />
    <circle cx="8.7" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="15.3" cy="12" r="1" fill="currentColor" stroke="none" />
  </Svg>
);

const IconBell = ({ className }) => (
  <Svg className={className}>
    <path d="M18 8.7a6 6 0 1 0-12 0c0 6.2-1.7 7.3-1.7 7.3h15.4s-1.7-1.1-1.7-7.3" />
    <path d="M10.3 19.4a1.9 1.9 0 0 0 3.4 0" />
  </Svg>
);

const IconPin = ({ className }) => (
  <Svg className={className}>
    <path d="M12 21.5S5.4 15.4 5.4 9.9a6.6 6.6 0 0 1 13.2 0c0 5.5-6.6 11.6-6.6 11.6Z" />
    <circle cx="12" cy="9.9" r="2.4" fill="currentColor" stroke="none" />
  </Svg>
);

const IconCoffee = ({ className }) => (
  <Svg className={className}>
    <path d="M4.5 9.5h12v3.4a4.6 4.6 0 0 1-4.6 4.6H9.1a4.6 4.6 0 0 1-4.6-4.6Z" />
    <path d="M16.5 10.2h1.3a2.7 2.7 0 0 1 0 5.4h-1.6" />
    <path d="M7.4 3.4c-1 .8-1 2.2 0 3M10.7 3.4c-1 .8-1 2.2 0 3M14 3.4c-1 .8-1 2.2 0 3" />
  </Svg>
);

const IconGhost = ({ className }) => (
  <Svg className={className}>
    <path d="M4.8 11a7.2 7.2 0 0 1 14.4 0v8l-4.2-2.4-4.2 2.4-3-2.4-4.6 2.4Z" />
    <circle cx="9.4" cy="10.6" r="1" fill="currentColor" stroke="none" />
    <circle cx="14.6" cy="10.6" r="1" fill="currentColor" stroke="none" />
    <path d="M9.6 14.6c.9.8 4 .8 4.9 0" />
  </Svg>
);

const IconCheckCircle = ({ className }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12.2 2.7 2.7 5.4-5.9" />
  </Svg>
);

const IconStar = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12 2.6 14.4 9l6.8.2-5.4 4 1.9 6.5-5.7-3.9-5.7 3.9 1.9-6.5-5.4-4 6.8-.2Z" />
  </svg>
);

const IconMail = ({ className }) => (
  <Svg className={className}>
    <rect x="3" y="5" width="18" height="14" rx="2.2" />
    <path d="m3.5 7 8.5 6 8.5-6" />
  </Svg>
);

const IconPhone = ({ className }) => (
  <Svg className={className}>
    <path d="M21.5 16.4v2.4a2 2 0 0 1-2.2 2 19.5 19.5 0 0 1-8.5-3.1 19.4 19.4 0 0 1-6-6A19.5 19.5 0 0 1 1.7 3.2 2 2 0 0 1 3.7 1h2.4a2 2 0 0 1 2 1.7c.2 1 .5 2 .8 2.9a2 2 0 0 1-.4 2.1L7.3 9a15.9 15.9 0 0 0 6.2 6.2l1.3-1.2a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.8a2 2 0 0 1 1.7 2Z" />
  </Svg>
);

const IconPlanet = ({ className }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="8.6" />
    <ellipse cx="12" cy="12" rx="4.6" ry="8.4" transform="rotate(-24 12 12)" />
  </Svg>
);

/* ============================================================
   CONTENT
   ============================================================ */
const statsBand = [
  { icon: <IconPin />, number: '90+', label: 'PGs running on Aavastay' },
  { icon: <IconQrcode />, number: '15k+', label: 'residents on the platform' },
  { icon: <IconBell />, number: '24/7', label: 'support that actually replies' },
  { icon: <IconZap />, number: '1', label: 'job — keep hostel life sane' },
];

const builds = [
  {
    icon: <IconHeartHome />,
    tag: 'FOR THE RESIDENT',
    title: 'Find a stay. Keep the people.',
    points: [
      'Verified listings with real photos — no 2012 album, promise.',
      'Book, pay, and get your door QR in minutes.',
      'Mess menu, laundry, complaints — all in one app, one tab.',
    ],
  },
  {
    icon: <IconBanknote />,
    tag: 'FOR THE OWNER & WARDEN',
    title: 'Software in the back office. Peace at the front.',
    points: [
      'Rent bills generated on auto-pilot, collected on time.',
      'QR gates that kill proxy entries and paper registers.',
      'One dashboard for rooms, staff, food, and finance.',
    ],
  },
];

const capabilities = [
  'Monthly rent billing with late-fee autopilot',
  'QR gate entry — every check-in timestamped',
  'Leave & visitor requests that flow to parents',
  'Live attendance and capacity when anyone asks',
  'Mess menu, utilities reading, room repairs log',
  'Complaint desk with clear "who owns it" tags',
  'Income, expense, and salary basics for owners',
  'Announcements that push, not get lost in chat',
];

const beliefs = [
  {
    icon: <IconHeartHome />,
    title: 'People > paper',
    line: 'Rules are fine. Registers that eat weekends are not.',
  },
  {
    icon: <IconBanknote />,
    title: 'No hidden fees',
    line: 'The amount you see is the amount you pay. Period.',
  },
  {
    icon: <IconShield />,
    title: 'We own mistakes',
    line: 'We break things too. Then we fix them and tell you.',
  },
  {
    icon: <IconCoffee />,
    title: 'Humans reply',
    line: 'Real people, same-day answers, zero bot purgatory.',
  },
  {
    icon: <IconGhost />,
    title: 'Belonging beats beds',
    line: 'A hostel is where you stay; feeling at home is the win.',
  },
];

const marqueeItems = [
  'RENT AUTO-CLEARED',
  'QR GATE SECURITY',
  'LIVE CAPACITY',
  'ZERO PAPER REGISTERS',
  'MESS MENU ALERTS',
  '15K+ RESIDENTS',
  'NO BROKER EVER',
  '24/7 HUMAN SUPPORT',
];

/* ============================================================
   PAGE
   ============================================================ */
export default function AboutUs() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <style>{`
        @keyframes avs-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .avs-marquee-track {
          animation: avs-marquee 26s linear infinite;
          will-change: transform;
        }
      `}</style>

      <Seo
        title="About Aavastay — the hostel OS from Chhattisgarh"
        description="Aavastay is a small team from Chhattisgarh building hostel management software that clears dues, runs QR gates, and keeps hostel life sane — for students, wardens, and owners."
        keywords="about Aavastay, hostel management software, PG finder, verified hostel, Aavastay"
        canonicalPath="/aboutus"
      />

      <div className="min-h-screen bg-white text-slate-900 font-body overflow-x-clip">
        <Navbar />

        {/* ================= HERO ================= */}
        <header className="relative bg-white pt-28 sm:pt-32 lg:pt-36 pb-14 sm:pb-16 lg:pb-24">
          {/* soft backdrop shapes */}
          <div className="absolute top-24 right-[-60px] sm:right-[-20px] w-40 h-40 lg:w-56 lg:h-56 rounded-full border-2 border-orange-100 pointer-events-none" aria-hidden="true" />
          <div className="absolute top-40 left-[-40px] w-24 h-24 rounded-full bg-orange-50 pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-8 left-[12%] hidden lg:block w-10 h-10 text-orange-200 pointer-events-none" aria-hidden="true">
            <IconStar />
          </div>

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-12 lg:gap-16 items-center">
            {/* copy */}
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border-2 border-orange-600 text-orange-700 bg-white px-4 py-1.5 text-[11px] sm:text-xs font-black uppercase tracking-[0.2em]">
                <IconPin className="w-3.5 h-3.5" />
                Est. Chhattisgarh — serving India
              </p>

              <h1 className="mt-6 font-[1000] text-slate-900 uppercase tracking-tight leading-[0.95]">
                <span className="block text-[2.4rem] sm:text-6xl lg:text-7xl">About us,</span>
                <span className="relative inline-block text-[2.1rem] sm:text-5xl lg:text-6xl text-orange-600">
                  the honest version.
                  <svg className="absolute -bottom-2 left-0 w-full h-3 text-orange-500" viewBox="0 0 220 14" fill="none" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M3 10 C 40 3, 60 13, 90 8 S 150 3, 217 7" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>

              <p className="mt-7 text-slate-600 text-base sm:text-lg lg:text-xl leading-relaxed max-w-xl">
                Aavastay is a small team that got tired of watching hostels run on
                registers, cash, and one worried warden. So we built one system that
                collects rent, runs QR gates, tracks <em className="not-italic font-black text-slate-900">who's actually home</em>,
                and keeps the mess, complaints, and guests in one spot.
              </p>

              <p className="mt-5 text-slate-500 font-semibold text-sm sm:text-base max-w-xl">
                No fluff. No "enterprise-grade nothing". Just tools your day-to-day
                will actually thank you for.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#story"
                  className="inline-flex items-center gap-2 rounded-2xl bg-orange-600 px-6 py-3.5 text-sm sm:text-base font-black uppercase tracking-wider text-white transition-transform hover:-translate-y-0.5 active:scale-95"
                >
                  Read the story
                  <svg viewBox="0 0 24 24" className="w-4 h-4" style={ic} aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </a>
                <span className="rounded-2xl border-2 border-slate-900 bg-amber-300 px-5 py-3 text-sm font-black uppercase tracking-wider text-slate-900">
                  Zero brokers were harmed
                </span>
              </div>
            </div>

            {/* sticker collage */}
            <div className="relative hidden lg:flex items-center justify-center min-h-[420px]" aria-hidden="true">
              <div className="absolute w-56 h-56 rounded-3xl bg-orange-500 rotate-6" />
              <div className="absolute w-56 h-56 rounded-3xl bg-slate-900 -rotate-3 translate-x-6 translate-y-4 shadow-[10px_10px_0_0_#ffedd5]" />
              <div className="relative w-56 h-56 rounded-3xl bg-white border-[3px] border-slate-900 shadow-[12px_12px_0_0_#f97316] flex flex-col items-center justify-center gap-4 -rotate-2">
                <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-orange-600 text-white">
                  <IconQrcode className="w-7 h-7" />
                </div>
                <p className="text-center font-black text-slate-900 uppercase text-sm leading-snug">
                  7-second
                  <br />
                  entry, no
                  <br />
                  register
                </p>
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <IconStar key={i} className="w-3.5 h-3.5 text-orange-500" />
                  ))}
                </div>
              </div>

              <div className="absolute top-2 left-4 flex items-center gap-2 rounded-full bg-white border-2 border-slate-900 px-4 py-2 text-xs font-black uppercase tracking-wide rotate-[-6deg]">
                <IconBanknote className="w-4 h-4 text-orange-600" />
                dues? cleared
              </div>
              <div className="absolute bottom-6 right-0 flex items-center gap-2 rounded-full bg-amber-300 border-2 border-slate-900 px-4 py-2 text-xs font-black uppercase tracking-wide rotate-3">
                <IconZap className="w-4 h-4 text-slate-900" />
                no broker, no drama
              </div>
            </div>
          </div>

          {/* ================= MARQUEE ================= */}
          <div className="relative mt-14 -rotate-1 w-[102%] -ml-[1%] bg-orange-600 py-3 sm:py-3.5 overflow-hidden border-y-[3px] border-slate-900">
            <div className="flex w-max avs-marquee-track">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center shrink-0">
                  {marqueeItems.map((item) => (
                    <span key={`${dup}-${item}`} className="flex items-center gap-6 px-6 text-white font-black uppercase tracking-widest text-xs sm:text-sm">
                      {item}
                      <IconStar className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </header>

        {/* ================= STATS BAND ================= */}
        <section className="bg-slate-900 py-14 sm:py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {statsBand.map((stat, i) => (
              <div key={i} className="rounded-2xl bg-slate-800 border border-slate-700 p-5 sm:p-6 flex flex-col gap-3 hover:-translate-y-1 transition-transform">
                <div className="w-11 h-11 rounded-xl bg-orange-500 text-white flex items-center justify-center">
                  {stat.icon}
                </div>
                <p className="text-3xl sm:text-4xl lg:text-5xl font-[1000] text-white tracking-tight">{stat.number}</p>
                <p className="text-slate-300 text-xs sm:text-sm font-semibold leading-snug max-w-[9ch] sm:max-w-none">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ================= STORY ================= */}
        <section id="story" className="bg-orange-50 py-20 sm:py-24 lg:py-32">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-10 lg:gap-20 items-start">
            {/* pull quote */}
            <div className="lg:sticky lg:top-28">
              <div className="rounded-3xl bg-white border-[3px] border-slate-900 p-6 sm:p-8 shadow-[8px_8px_0_0_#f97316]">
                <IconStar className="w-8 h-8 text-orange-500 mb-4" />
                <p className="text-xl sm:text-2xl lg:text-[1.7rem] font-[900] leading-snug text-slate-900">
                  "Every hostel has a story. We built the software that lets it run
                  without a drama chapter."
                </p>
                <p className="mt-5 text-sm font-black uppercase tracking-widest text-slate-500">
                  — the founding group text
                </p>
              </div>
              <p className="mt-6 text-sm font-black uppercase tracking-[0.25em] text-slate-400">
                Chhattisgarh &rarr; every PG in India
              </p>
            </div>

            {/* story copy */}
            <div className="space-y-6 text-slate-700 leading-relaxed text-base sm:text-lg">
              <p>
                We are not a flashy Silicon Valley thing. We are a small team that kept
                watching the same loop — a warden chasing rent on a loop, a parent
                checking on their kid through 4 group chats, an owner squinting at a
                register to know if the hostel is even full.
              </p>
              <p>
                So we started building. Aavastay began as a fix for one problem and
                grew into one system that everyone actually uses: rent cleared on time,
                gates opening on QR, attendance proving who is in today.
              </p>
              <p>
                Every feature on this page came from a real conversation with a student
                at 11 PM or an owner after a bad week. If it hasn't been complained by
                a real person, we haven't shipped it.
              </p>

              <div className="rounded-2xl border-l-4 border-orange-600 bg-white p-5 sm:p-6 shadow-sm">
                <p className="font-semibold text-slate-900">
                  "We didn't build this to impress investors. We built it so a warden
                  can sleep through the night and a parent knows their kid walked in
                  safe."
                </p>
              </div>

              <p className="text-sm sm:text-base text-slate-500 font-semibold">
                That's the whole pitch. The rest is just software.
              </p>
            </div>
          </div>
        </section>

        {/* ================= WHAT WE BUILD ================= */}
        <section className="bg-white py-20 lg:py-28">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-orange-100 text-orange-700 px-4 py-1.5 text-xs font-black uppercase tracking-[0.2em]">
                What we actually build
              </p>
              <h2 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-[1000] tracking-tight text-slate-900">
                One logbook for the whole hostel show.
              </h2>
              <p className="mt-4 text-slate-600 text-base sm:text-lg leading-relaxed">
                Two sides of the same tool. Students live easier, owners & wardens
                run calmer.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
              {builds.map((b, i) => (
                <div key={i} className={`rounded-3xl bg-orange-50 border-2 border-orange-900/15 p-6 sm:p-8 hover:shadow-[8px_8px_0_0_#f97316] transition-all ${i === 0 ? '' : 'md:-translate-y-4'}`}>
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-2xl bg-orange-600 text-white flex items-center justify-center">
                      {b.icon}
                    </div>
                    <span className="rounded-full border-2 border-orange-900/80 bg-white px-3.5 py-1 text-[10px] sm:text-xs font-black uppercase tracking-widest text-slate-900">
                      {b.tag}
                    </span>
                  </div>
                  <h3 className="mt-6 text-xl sm:text-2xl font-[900] text-slate-900 leading-snug">{b.title}</h3>
                  <ul className="mt-5 space-y-3.5">
                    {b.points.map((point, j) => (
                      <li key={j} className="flex items-start gap-3 text-slate-700 text-sm sm:text-base leading-relaxed">
                        <IconCheckCircle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* capability checklist */}
            <div className="mt-12 rounded-3xl border-[3px] border-slate-900 bg-white p-6 sm:p-10 shadow-[10px_10px_0_0_#fed7aa]">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                <h3 className="text-lg sm:text-2xl font-[900] text-slate-900">The whole "it can do what?" list</h3>
                <span className="rounded-full bg-slate-900 text-white px-4 py-1.5 text-[11px] sm:text-xs font-black uppercase tracking-widest">
                  for students, wardens, owners
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4">
                {capabilities.map((cap, i) => (
                  <div key={i} className="flex items-start gap-3 text-sm sm:text-base text-slate-700 leading-snug">
                    <IconCheckCircle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                    {cap}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================= VALUES ================= */}
        <section className="bg-slate-900 py-20 lg:py-28">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto text-center">
              <p className="inline-flex items-center gap-2 rounded-full bg-orange-500 text-white px-4 py-1.5 text-xs font-black uppercase tracking-[0.2em]">
                <IconZap className="w-3.5 h-3.5" />
                The stuff we refuse to mess up
              </p>
              <h2 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-[1000] tracking-tight text-white">
                Five rules. Non-negotiable.
              </h2>
            </div>

            <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-9">
              {beliefs.map((b, i) => (
                <div
                  key={i}
                  className={`rounded-3xl bg-white border-[3px] border-slate-900 p-6 sm:p-7 shadow-[8px_8px_0_0_#f97316] transition-transform hover:-translate-y-1.5 ${i % 2 === 0 ? 'rotate-[-1.2deg] lg:rotate-[-1.2deg]' : 'rotate-[1.2deg]'}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 rounded-xl bg-orange-500 text-white flex items-center justify-center">
                      {b.icon}
                    </div>
                    <span className="text-slate-300 font-black text-sm">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 text-lg sm:text-xl font-[900] text-slate-900">{b.title}</h3>
                  <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">{b.line}</p>
                </div>
              ))}

              {/* filler card for odd count */}
              <div className="hidden lg:flex flex-col justify-center rounded-3xl border-[3px] border-dashed border-slate-600 bg-slate-800/60 p-7 items-center text-center gap-3">
                <IconGhost className="w-10 h-10 text-orange-400" />
                <p className="text-slate-300 font-bold text-lg leading-snug">
                  Rule 6? We're still learning those. Come build it with us.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= QUOTE BAND ================= */}
        <section className="bg-orange-600 py-16 sm:py-20 lg:py-24">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <IconStar className="w-10 h-10 mx-auto mb-6 text-amber-300" />
            <p className="text-white text-2xl sm:text-3xl lg:text-[2.6rem] font-[1000] leading-[1.15] tracking-tight">
              "We started at the salary of a student's hostel fee — and we still
              price like the student. Software should be rent-friendly, or it's
              just noise."
            </p>
            <p className="mt-6 text-orange-100 text-sm font-black uppercase tracking-[0.3em]">
              — the whole Aavastay gang, small and loud
            </p>
          </div>
        </section>

        {/* ================= CONTACT CTA ================= */}
        <section className="bg-white py-20 lg:py-28">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-orange-100 text-orange-700 px-4 py-1.5 text-xs font-black uppercase tracking-[0.2em]">
                <IconChat className="w-3.5 h-3.5" />
                Say hi — humans on duty
              </p>
              <h2 className="mt-5 text-3xl sm:text-4xl font-[1000] tracking-tight text-slate-900 leading-[1.05]">
                Got a hostel horror story?<br />
                <span className="text-orange-600">It becomes our next feature.</span>
              </h2>
              <p className="mt-4 text-slate-600 text-base sm:text-lg leading-relaxed max-w-lg">
                Questions, ideas, or a warden who needs rescuing — write in. We read
                everything, and reply like humans.
              </p>

              <div className="mt-8 space-y-3.5">
                {[
                  { icon: <IconMail />, label: 'Write', value: 'hello@aavastay.com', href: 'mailto:hello@aavastay.com' },
                  { icon: <IconPhone />, label: 'Call / WhatsApp', value: '+91 94071 75982', href: 'tel:+919407175982' },
                  { icon: <IconPlanet />, label: 'Website', value: 'www.aavastay.com', href: 'https://www.aavastay.com' },
                ].map((c, i) => (
                  <a
                    key={i}
                    href={c.href}
                    className="flex items-center gap-4 rounded-2xl border-2 border-slate-900 bg-white p-4 pr-6 shadow-[6px_6px_0_0_#ffedd5] transition-all hover:-translate-y-0.5"
                  >
                    <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-orange-600 text-white shrink-0">
                      {c.icon}
                    </span>
                    <span>
                      <span className="block text-[11px] font-black uppercase tracking-widest text-slate-400">{c.label}</span>
                      <span className="block font-black text-slate-900 text-sm sm:text-base">{c.value}</span>
                    </span>
                  </a>
                ))}
              </div>
            </div>

            {/* sign-off card */}
            <div className="rounded-3xl border-[3px] border-slate-900 bg-orange-50 p-8 sm:p-12 shadow-[14px_14px_0_0_#f97316] relative">
              <div className="absolute -top-5 -right-5 w-14 h-14 rounded-2xl bg-amber-300 border-[3px] border-slate-900 shadow-[6px_6px_0_0_#ffffff] hidden sm:flex items-center justify-center rotate-6">
                <IconQrcode className="w-7 h-7 text-slate-900" />
              </div>
              <IconGhost className="w-12 h-12 text-orange-600 mb-6" />
              <p className="text-2xl sm:text-3xl font-[1000] tracking-tight text-slate-900 leading-snug">
                "Thanks for reading till the end. Now go tell your warden — dusk it,
                dusk it done."
              </p>
              <p className="mt-6 text-slate-600 font-semibold">
                Your friends at Aavastay. Small team, big Monday energy.
              </p>
              <div className="mt-8 pt-6 border-t-2 border-slate-900/10 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-500">
                <IconStar className="w-4 h-4 text-orange-500" />
                chhattisgarh → india → your hostel
              </div>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    </>
  );
}