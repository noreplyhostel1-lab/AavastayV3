// Standard predefined agreement configuration settings
export const DEFAULT_PREDEFINED_CONFIG = {
    validity_months: '11 Months',
    notice_period_days: '30 Days prior written notice',
    jurisdiction_city: 'Local City Court Jurisdiction',
    signatory_name: 'Property Warden / Manager'
};

// Standard simplified clauses for hostel rent agreement in Hinglish (including Auto-Linked points)
export const DEFAULT_CLAUSES = [
    {
        id: 'clause-validity',
        title: 'Agreement Validity & Lock-In Duration (Samay Seema)',
        autoLink: 'validity_months',
        isActive: true,
        content: 'Ye stay agreement check-in ki tarikh se 11 Months ke lock-in period ke liye valid aur binding rahega. Agar resident lock-in period pura hone se pehle room khali karta hai (early termination), toh security deposit wapas nahi milega (forfeiture ho jayega).'
    },
    {
        id: 'clause-1',
        title: 'Rent Payment & Due Date Rules (Kiraya Bhugtan)',
        isActive: true,
        content: 'Har mahine ka room rent aur mess fee strictly mahine ki 5 tarikh ya usse pehle pay karna compulsory hai. Agar payment time pe nahi hoti hai, toh property fee rules ke hisab se daily late fee/penalty charge ki jayegi.'
    },
    {
        id: 'clause-2',
        title: 'Security Deposit & Refund Policy (Deposit Wapsi)',
        isActive: true,
        content: 'Check-in se pehle 1 mahine ke rent ke barabar refundable security deposit jama karna compulsory hai. Room vacating ke baad 15 working days ke andar deposit refund kar diya jayega, jisme se koi bhi unpaid dues ya property damage ka deduction kaat liya jayega.'
    },
    {
        id: 'clause-3',
        title: 'Gate Timings & Night Curfew (Raat Ka Samay)',
        isActive: true,
        content: 'Sabhi residents ko raat 10:30 PM se pehle hostel premises me enter karna zaroori hai. Late entry ya raat me hostel se bahar stay karne ke liye warden/management se pehle se digital pass lena strictly compulsory hai.'
    },
    {
        id: 'clause-4',
        title: 'Visitor & Guest Regulations (Mehmaan Ke Niyam)',
        isActive: true,
        content: 'Bahar ke visitors, friends ya family members ko sirf subah 9:00 AM se shaam 7:00 PM ke beech ground-floor reception/lounge area me hi milne ki permission hai. Kisi bhi visitor ka residential rooms ya floors pe jaana strictly allowed nahi hai.'
    },
    {
        id: 'clause-notice',
        title: 'Notice Period for Vacating (Room Khali Khali Karna)',
        autoLink: 'notice_period_days',
        isActive: true,
        content: 'Room khali karne ya stay terminate karne se pehle resident ko kam se kam 30 Days prior written notice management ko dena mandatory hai. Agar bina proper notice period diye room khali kiya jata hai, toh security deposit se rent deduct kar liya jayega.'
    },
    {
        id: 'clause-6',
        title: 'Property Damage & Room Maintenance (Saman Ki Suraksha)',
        isActive: true,
        content: 'Resident apne room me diye gaye sabhi furniture, electrical fittings, aur keys ke liye responsible honge. Kisi bhi laparwahi (negligence) se tut-phut ya damage hone par repair ka kharcha seedha resident ke bill me add kiya jayega.'
    },
    {
        id: 'clause-7',
        title: 'Prohibited Substances & Discipline (Anushasan)',
        isActive: true,
        content: 'Hostel premises ke andar alcohol (sharab), smoking, vaping, ya kisi bhi illegal substance ka rakhna ya consume karna strictly forbidden hai. Aisa paye jaane par turant expulsion (nikal diya jayega) aur security deposit zapt kar liya jayega.'
    },
    {
        id: 'clause-jurisdiction',
        title: 'Legal Dispute & Court Jurisdiction (Kanooni Kshetra)',
        autoLink: 'jurisdiction_city',
        isActive: true,
        content: 'Is agreement se juda koi bhi legal dispute ya claim applicable laws ke under solve hoga, aur sabhi kanooni mamle Local City Court Jurisdiction ke courts ke exclusive jurisdiction me aayenge.'
    }
];
