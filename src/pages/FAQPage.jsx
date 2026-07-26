import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { HelpCircle, ChevronDown, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';

const faqs = [
  {
    category: "Software Capabilities & Setup",
    questions: [
      {
        q: "What exactly does Aavastay do for my hostel?",
        a: "Aavastay is a complete end-to-end ERP (Enterprise Resource Planning) system designed specifically for modern hostel owners. It digitizes everything: from lead management and digital rent agreements to rent collection, student attendance via QR codes, mess menu management, and maintenance ticketing. It replaces spreadsheets and paperwork with a single, automated dashboard."
      },
      {
        q: "How long does it take to onboard my hostel, and can I import existing data?",
        a: "Setup is incredibly fast. Most hostels are fully onboarded within 24-48 hours. Currently, we do not support importing data via CSV templates to ensure strict data integrity. Instead, our dedicated onboarding team works closely with you to manually set up your initial bed inventory, student records, and digital rent agreements perfectly from day one."
      },
      {
        q: "Do I need to buy any special hardware for the security/attendance features?",
        a: "You have two flexible options! Option 1: We provide a dedicated, purpose-built physical scanning device for just ₹2,500. Option 2: Zero hardware cost! If you have a spare or old Android mobile phone, you can simply mount it and use our app to turn it into a dedicated QR display and scanning kiosk at your gate."
      },
      {
        q: "What if my staff is not very tech-savvy?",
        a: "The warden and security dashboards are designed with extreme simplicity in mind. They feature large buttons, color-coded statuses, and intuitive workflows. We also provide on-site or remote training sessions for your entire staff during the onboarding phase."
      }
    ]
  },
  {
    category: "Finance & Rent Collection",
    questions: [
      {
        q: "How does the software handle partial payments and late fees?",
        a: "Aavastay automatically tracks pending balances. If a student pays partially, the system keeps the ledger open and automatically calculates dynamic late fees based on the rules you configure (e.g., flat fee per day after the 5th of the month)."
      },
      {
        q: "Can I record offline cash or UPI payments made directly to the warden?",
        a: "Absolutely. Wardens have a 'Petty Cash / Offline Payment' module where they can manually log cash, bank transfers, or direct UPI payments. The system generates an instant digital receipt for the student and updates the central ledger for your reconciliation."
      },
      {
        q: "Do you take a commission on the rent payments processed through Aavastay?",
        a: "No. All payments are routed directly to your configured bank account via standard payment gateways (like Razorpay). You only pay the standard gateway processing fees; Aavastay does not take any cut of your rent revenue."
      },
      {
        q: "How does the system manage security deposits and refunds at checkout?",
        a: "When a student vacates, Aavastay triggers a 'Checkout Pipeline'. It automatically deducts any unpaid rent, pending late fees, or damages logged by the warden from the security deposit, and calculates the exact final refund amount."
      }
    ]
  },
  {
    category: "Security & Daily Operations",
    questions: [
      {
        q: "What happens if a student's phone dies and they can't show their QR code?",
        a: "Wardens and guards have a 'Manual Override' feature. They can simply search the student's name or room number in their security dashboard and manually log their entry or exit with a single tap."
      },
      {
        q: "Can I manage multiple hostel branches from a single account?",
        a: "Yes! Aavastay is built for scale. You can add multiple properties under a single administrator account. You can view aggregated revenue analytics for your entire portfolio or drill down into the operations of a specific branch."
      },
      {
        q: "How do visitor passes work for parents or guests?",
        a: "Students request a visitor pass through their app. The warden receives a notification to approve or deny the request. If approved, the system generates a temporary QR code for the guest, which the security guard scans upon their arrival, logging their exact entry and exit times."
      },
      {
        q: "Can I restrict what my wardens and guards can see?",
        a: "Yes, Aavastay features strict Role-Based Access Control (RBAC). A security guard can only see the QR scanner and visitor logs. A warden can manage daily operations but cannot see your overall financial analytics or change global pricing settings."
      }
    ]
  },
  {
    category: "Legal & Compliance",
    questions: [
      {
        q: "Are the digital rent agreements legally binding?",
        a: "Yes. The digital rent agreements generated through Aavastay comply with the Information Technology Act, 2000 for electronic signatures. We capture IP addresses, timestamps, and OTP verifications to ensure complete legal validity, eliminating the need for paper agreements."
      },
      {
        q: "How secure is my student and financial data?",
        a: "We use enterprise-grade encryption (AES-256) for all data at rest and TLS 1.3 for data in transit. Your data is hosted on highly secure cloud infrastructure (AWS/Google Cloud) with automated daily backups. We are fully compliant with Indian data privacy regulations."
      }
    ]
  },
  {
    category: "Pricing & Subscriptions",
    questions: [
      {
        q: "How does the pricing model work?",
        a: "We charge a flat monthly or annual subscription based on your total bed capacity. There are no hidden fees, no onboarding charges, and no per-transaction cuts on your rent."
      },
      {
        q: "Can I request custom features for my specific hostel needs?",
        a: "Absolutely! While Aavastay is incredibly comprehensive out-of-the-box, we understand that large enterprise hostels have unique workflows. Enterprise subscribers can request custom module development or integrations with their existing accounting software."
      }
    ]
  }
];

const FAQItem = ({ faq, index }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
    >
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-50 transition-colors"
      >
        <span className="text-lg font-bold text-slate-800 pr-8">{faq.q}</span>
        <div className={`w-10 h-10 shrink-0 rounded-full bg-slate-100 flex items-center justify-center transition-transform duration-300 ${isOpen ? 'rotate-180 bg-orange-100 text-orange-600' : 'text-slate-500'}`}>
          <ChevronDown className="w-5 h-5" />
        </div>
      </button>
      <div 
        className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96' : 'max-h-0'}`}
      >
        <div className="p-6 pt-0 text-slate-600 leading-relaxed border-t border-slate-100 mt-2">
          {faq.a}
        </div>
      </div>
    </motion.div>
  );
};

export default function FAQPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <Seo
        title="FAQ | AavaStay - AI Private Student Hostel Management Software"
        description="Find answers to frequently asked questions about AavaStay - the AI-powered private student hostel management software, verified PG finder, and hostel ERP system."
        canonicalPath="/faq"
        schema={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": faqs.flatMap(category =>
            category.questions.map(qna => ({
              "@type": "Question",
              "name": qna.q,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": qna.a
              }
            }))
          ).slice(0, 10) // Limit to 10 FAQs for rich results
        }}
      />
      <div className="min-h-screen bg-slate-50 font-sans selection:bg-orange-200">
        <Navbar showSearch={false} />
      
      {/* Hero Section */}
      <div className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto text-center">
          <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <HelpCircle className="w-8 h-8 text-orange-600" />
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-6">
            Frequently Asked Questions
          </h1>
          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto">
            Everything you need to know about Aavastay before bringing your hostel onto the ultimate management platform.
          </p>
        </div>
      </div>

      {/* FAQ Content */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-16">
        {faqs.map((category, catIdx) => (
          <div key={catIdx} className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <span className="w-2 h-8 bg-orange-500 rounded-full block"></span>
              {category.category}
            </h2>
            <div className="space-y-4">
              {category.questions.map((faq, idx) => (
                <FAQItem key={idx} faq={faq} index={idx} />
              ))}
            </div>
          </div>
        ))}

        {/* CTA Section */}
        <div className="mt-20 p-8 md:p-12 bg-slate-900 rounded-3xl text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500 rounded-full blur-3xl opacity-20 -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500 rounded-full blur-3xl opacity-20 -ml-20 -mb-20"></div>
          
          <h3 className="text-2xl md:text-3xl font-bold text-white mb-4 relative z-10">
            Still have questions?
          </h3>
          <p className="text-slate-300 mb-8 max-w-lg mx-auto relative z-10">
            Our enterprise onboarding team is ready to answer any specific questions you have about migrating your hostel to Aavastay.
          </p>
          <a 
            href="mailto:contact@aavastay.com"
            className="inline-flex items-center gap-2 bg-orange-600 text-white font-bold py-4 px-8 rounded-xl hover:bg-orange-500 transition-colors shadow-lg shadow-orange-600/30 relative z-10"
          >
            Contact Sales Team
          </a>
        </div>
      </div>

      <Footer />
      </div>
    </>
  );
}
