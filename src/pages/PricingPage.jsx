import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Check, X, Sparkles, Building2, Crown, Leaf } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

const PricingPage = () => {
  const [isAnnual, setIsAnnual] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const plans = [
    {
      name: 'Aarambh',
      icon: <Leaf className="w-6 h-6 text-green-600" />,
      description: 'The perfect beginning for a single very small hostel.',
      capacity: '1 Hostel / 20 Students',
      monthlyPrice: 0,
      annualPrice: 0,
      popular: false,
      features: [
        'Add Students & Basic Details',
        'Basic Attendance',
        'Add Staff (No Manage Access)',
        '1 Announcement per day',
        'Basic Overdue Rent Tracking',
        'View Left Students/Staff Data',
      ],
      notIncluded: [
        'QR Check-in/Out',
        'Finance Ledger & Petty Cash',
        'Online Rent Collection',
        'Pre-Booking',
        'Digital Agreements & Aadhaar',
        'Rent Reminders',
      ]
    },
    {
      name: 'Pragati',
      icon: <Building2 className="w-6 h-6 text-orange-600" />,
      description: 'Perfect for small, single-location PG accommodations.',
      capacity: '1 Hostel / 59 Beds',
      monthlyPrice: 2499,
      annualPrice: 1999,
      popular: false,
      features: [
        'Digital Rent Agreements',
        'QR Based Check-in/out',
        'Student App Access',
        'Manage Staff & Room Changes',
        'Unlimited Announcements',
        'Leave & Complaints Management',
        'Basic Finance Ledger & Mess Menu',
      ],
      notIncluded: [
        'Warden App Access',
        'Aadhaar Verification',
        'Online Rent Collection',
        'Visitor Pass System',
        'Rent Reminders',
        'Petty Cash Management',
        'Custom RBAC Roles',
      ]
    },
    {
      name: 'Unnati',
      icon: <Sparkles className="w-6 h-6 text-orange-600" />,
      description: 'Everything you need to automate a growing hostel business.',
      capacity: '1 Hostel / 149 Beds',
      monthlyPrice: 3499,
      annualPrice: 2999,
      popular: true,
      features: [
        'Everything in Pragati',
        'Dedicated Warden & Student App',
        'Full-fledged Finance Ledger',
        'Online Rent Collection',
        'Aadhaar Verification',
        'Visitor Pass Management',
        'Rent Reminders & Petty Cash',
        'Priority Email Support',
      ],
      notIncluded: [
        'Call Support',
        'Custom API Integration',
      ]
    },
    {
      name: 'Samriddhi',
      icon: <Crown className="w-6 h-6 text-orange-600" />,
      description: 'Built for large-scale operators with multiple branches.',
      capacity: 'Unlimited beds',
      monthlyPrice: 'Custom',
      annualPrice: 'Custom',
      popular: false,
      features: [
        'Everything in Unnati',
        'Multi-Branch Management',
        'Strict RBAC for Staff',
        'Custom Accounting API',
        'Dedicated Onboarding Manager',
        '24/7 Phone Support',
      ],
      notIncluded: []
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-orange-200">
      <Seo
        title="Pricing Plans | AI Student Hostel Software & Verified PG Finder"
        description="Affordable pricing plans for AavaStay - AI-powered private student hostel accommodation software. Transparent pricing for verified PG finder tools and hostel management software."
        keywords="student hostel software pricing, PG room management fees, AI hostel booking system cost, AavaStay pricing"
        canonicalPath="/pricing"
      />
      <Navbar showSearch={false} />
      
      {/* Hero Section */}
      <div className="pt-32 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-6">
            Simple, transparent pricing.
          </h1>
          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto mb-10">
            No hidden fees. No commission on your rent. Just a flat rate based on your hostel's capacity.
          </p>

          {/* Billing Toggle */}
          <div className="flex items-center justify-center gap-4 mb-16">
            <span className={`text-sm font-bold transition-colors ${!isAnnual ? 'text-slate-900' : 'text-slate-500'}`}>Monthly</span>
            <button 
              onClick={() => setIsAnnual(!isAnnual)}
              className="w-16 h-8 bg-orange-600 rounded-full p-1 relative transition-colors shadow-inner"
            >
              <div 
                className={`w-6 h-6 bg-white rounded-full shadow-sm transition-transform duration-300 ${isAnnual ? 'translate-x-8' : 'translate-x-0'}`}
              />
            </button>
            <div className="flex items-center gap-2">
              <span className={`text-sm font-bold transition-colors ${isAnnual ? 'text-slate-900' : 'text-slate-500'}`}>Annually</span>
              <span className="px-2 py-0.5 bg-orange-100 text-orange-600 text-[10px] font-black uppercase tracking-widest rounded-full">Save 20%</span>
            </div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          {plans.map((plan, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`bg-white rounded-3xl p-8 relative ${plan.popular ? 'shadow-2xl shadow-orange-500/10 border-2 border-orange-500' : 'shadow-lg shadow-slate-200/50 border border-slate-200'}`}
            >
              {plan.popular && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-1 bg-orange-500 text-white text-xs font-black uppercase tracking-widest rounded-full shadow-lg">
                  Most Popular
                </div>
              )}
              
              <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center mb-6">
                {plan.icon}
              </div>
              
              <h3 className="text-2xl font-bold text-slate-900 mb-2">{plan.name}</h3>
              <p className="text-slate-500 text-sm mb-6 h-10">{plan.description}</p>
              <div className="inline-block px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg mb-6">
                {plan.capacity}
              </div>
              
              <div className="mb-8">
                {typeof plan.monthlyPrice === 'number' ? (
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-slate-900">₹{isAnnual ? plan.annualPrice : plan.monthlyPrice}</span>
                    <span className="text-slate-500 font-medium">/month</span>
                  </div>
                ) : (
                  <div className="text-4xl font-black text-slate-900">Custom</div>
                )}
                
                {typeof plan.monthlyPrice === 'number' && (
                  <div className="mt-2 space-y-1">
                    {isAnnual && (
                      <p className="text-sm text-emerald-600 font-bold">Billed ₹{plan.annualPrice * 12} yearly</p>
                    )}
                    {plan.name !== 'Aarambh' && (
                      <div className="pt-2">
                        <p className="text-xs text-slate-500 font-medium leading-relaxed">
                          Want to manage multiple hostels?
                          <br />
                          <span className="text-orange-600 font-bold">
                            Add from dashboard for +₹{isAnnual ? plan.annualPrice : plan.monthlyPrice}/mo per branch
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              <button className={`w-full py-4 rounded-xl font-bold transition-all active:scale-95 mb-8 ${plan.popular ? 'bg-orange-600 text-white hover:bg-orange-700 shadow-lg shadow-orange-600/30' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}`}>
                {plan.name === 'Enterprise' ? 'Contact Sales' : 'Get Started'}
              </button>
              
              <div className="space-y-4">
                <p className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">What's included</p>
                {plan.features.map((feature, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="mt-0.5"><Check className="w-4 h-4 text-emerald-500" /></div>
                    <span className="text-sm text-slate-600 font-medium">{feature}</span>
                  </div>
                ))}
                {plan.notIncluded.map((feature, i) => (
                  <div key={`not-${i}`} className="flex items-start gap-3 opacity-50 grayscale">
                    <div className="mt-0.5"><X className="w-4 h-4 text-slate-400" /></div>
                    <span className="text-sm text-slate-500">{feature}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default PricingPage;
