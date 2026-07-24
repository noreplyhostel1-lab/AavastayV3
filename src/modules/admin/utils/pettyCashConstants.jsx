import React from 'react';
import { CheckCircle2, X } from 'lucide-react';

export const formatINR = (n) => {
  const num = Number(n || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(num);
};

export const monthValueFromDate = (dateOrStr) => {
  if (!dateOrStr) return '';
  const d = new Date(dateOrStr);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export const monthNow = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const formatMonthLabel = (mVal) => {
  if (!mVal || !mVal.includes('-')) return '—';
  const [yyyy, mm] = mVal.split('-');
  const date = new Date(Number(yyyy), Number(mm) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

export const isProbablyMemo = (expense) => {
  const memoText = String(expense?.memo_html || '').trim();
  if (memoText.length > 0) return true;
  const desc = String(expense?.description || '').toLowerCase();
  if (desc.includes('cash memo') || desc.includes('memo_')) return true;
  const url = String(expense?.bill_url || '').toLowerCase();
  return url.includes('memo') || url.endsWith('.html') || url.includes('/memo_');
};

export const cardInfoContent = {
  money_sent: {
    title: "🪙 Money Sent to Wardens (कुल भेजी गई राशि)",
    iconColor: "text-orange-500",
    hinglish: {
      question: "Yeh number kya darshata hai?",
      answer: "Yeh woh total amount (paisa) hai jo aapne iss mahine ya selected time me sabhi hostel wardens ko unke daily kharche (jaise doodh, sabji, chhooti-moti repairing, safai ka saman) ke liye allocate / send kiya hai.",
      tip: "Agar kisi hostel ka budget khatam ho jata hai toh aap 'Send Monthly Cash' tab me jaakar aur paise bhej sakte hain."
    },
    hindi: {
      question: "यह राशि क्या दर्शाती है?",
      answer: "यह वह कुल धनराशि है जो आपने इस महीने या चुने गए समय में सभी हॉस्टल वॉर्डन को उनके दैनिक खर्चों (जैसे दूध, सब्जी, छोटी-मोटी मरम्मत, सफाई का सामान) के लिए आवंटित (भेजी) की है।",
      tip: "यदि किसी हॉस्टल का बजट समाप्त हो जाता है, तो आप 'Send Monthly Cash' टैब में जाकर वॉर्डन को अतिरिक्त राशि भेज सकते हैं।"
    }
  },
  approved_bills: {
    title: "✅ Approved & Paid Bills (स्वीकृत और पास किए गए बिल)",
    iconColor: "text-emerald-500",
    hinglish: {
      question: "Yeh number kya darshata hai?",
      answer: "Yeh woh total amount hai jiske bills wardens ne submit kiye the aur aapne check karke Approved / Confirm kar diye hain. Yeh paisa warden ke total balance se kat (deduct ho) chuka hai.",
      tip: "Ek baar bill approve hone ke baad hi usko sahi kharcha maana jata hai aur accounting me joda jata hai."
    },
    hindi: {
      question: "यह राशि क्या दर्शाती है?",
      answer: "यह उन सभी बिलों की कुल राशि है जिन्हें वॉर्डन ने प्रस्तुत किया था और आपने जाँच करने के बाद स्वीकृत (Approve) कर दिया है। यह पैसा वॉर्डन के उपलब्ध बैलेंस से काटा जा चुका है।",
      tip: "केवल स्वीकृत किए गए बिलों को ही वास्तविक और मान्य खर्च माना जाता है।"
    }
  },
  waiting_review: {
    title: "⏳ Pending Bills",
    iconColor: "text-amber-500",
    hinglish: {
      question: "Yeh number kya darshata hai?",
      answer: "Yeh un bills ka total amount hai jo wardens ne abhi upload kiye hain aur jo aapki confirmation (jaanch) ke liye pending hain.",
      tip: "Aap turant 'Review Expense Bills' tab me jayen, bill ki photo ya digital memo check karen aur agar sab sahi hai toh Confirm par click karen. Agar bill galat ya dhundhla hai toh Reject kar den."
    },
    hindi: {
      question: "यह राशि क्या दर्शाती है?",
      answer: "यह उन बिलों की कुल राशि है जिन्हें वॉर्डन ने अभी अपलोड किया है और जो आपकी पुष्टि (जाँच) की प्रतीक्षा कर रहे हैं।",
      tip: "कृपया तुरंत 'Review Expense Bills' टैब में जाएँ, बिल की फोटो या डिजिटल वाउचर की जाँच करें और यदि सब कुछ सही है तो Confirm पर क्लिक करें। यदि बिल गलत या अस्पष्ट है तो Reject कर दें।"
    }
  },
  current_balance: {
    title: "🛡️ Current Warden Balance (वॉर्डन के पास बचा हुआ नकद बैलेंस)",
    iconColor: "text-emerald-400",
    hinglish: {
      question: "Yeh number kya darshata hai?",
      answer: "Yeh woh bacha हुआ cash (paisa) hai jo filhal wardens ke haath me available hai kharche karne ke liye. Formula: Base Sent + Carry Forward (pichle mahine ka bacha) + Extra Added - Approved Bills = Remaining Balance.",
      tip: "Agar yeh balance bahut kam ho rha hai, toh wardens 'Extra Money Requests' bhejenge jise aapko approve karna hoga taki unka kaam na ruke."
    },
    hindi: {
      question: "यह राशि क्या दर्शाती है?",
      answer: "यह वह शेष नकद राशि (कैश) है जो वर्तमान में वॉर्डन के पास दैनिक खर्चों के लिए उपलब्ध है। सूत्र: भेजी गई मूल राशि + पिछले महीने का बचा पैसा + अतिरिक्त स्वीकृत राशि - स्वीकृत बिल = शेष उपलब्ध बैलेंस।",
      tip: "यदि यह राशि बहुत कम हो जाती है, तो वॉर्डन आपसे अतिरिक्त धनराशि का अनुरोध (Top-up Request) करेंगे जिसे आपको समय पर स्वीकृत करना होगा ताकि हॉस्टल का कार्य सुचारू रूप से चलता रहे।"
    }
  },
  hostel_budget: {
    title: "🏢 Selected Hostel Budget (चुने गए हॉस्टल का बजट)",
    iconColor: "text-blue-500",
    hinglish: {
      question: "Yeh number kya darshata hai?",
      answer: "Yeh woh balance hai jo aapne upar dropdown me select kiye gaye Hostel Property ke warden ke liye available rakha hai. Jab aap upar se hostel chunte hain, toh yeh us hostel ka in-hand balance dikhata hai.",
      tip: "Agar yeh ₹0.00 hai, toh iska matlab iss hostel me warden ke pass iss mahine koi budget nahi bacha hai ya abhi tak allot nahi hua hai."
    },
    hindi: {
      question: "यह राशि क्या दर्शाती है?",
      answer: "यह वह उपलब्ध राशि है जो ऊपर ड्रॉपडाउन में चुने गए हॉस्टल के वॉर्डन के पास वर्तमान में उपलब्ध है। जब आप हॉस्टल चुनते हैं, तो यह केवल उसी हॉस्टल का उपलब्ध बैलेंस दिखाता है।",
      tip: "यदि यह राशि ₹0.00 है, तो इसका अर्थ है कि इस हॉस्टल में वॉर्डन के पास इस महीने कोई धनराशि उपलब्ध नहीं है या अभी तक भेजी नहीं गई है।"
    }
  }
};

export const StatusBadge = ({ status }) => {
  const s = String(status || '').toLowerCase();
  switch (s) {
    case 'submitted':
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
          Pending
        </span>
      );
    case 'approved':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
          <CheckCircle2 size={14} className="text-emerald-500" />
          Approved & Paid
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50">
          <X size={14} className="text-rose-500" />
          Rejected
        </span>
      );
    case 'draft':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
          <span className="w-2 h-2 rounded-full bg-slate-500"></span>
          Draft / Saved
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
          {status || '—'}
        </span>
      );
  }
};
