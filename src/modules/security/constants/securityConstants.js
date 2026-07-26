// ============================================================
// SECURITY MODULE CONSTANTS
// ============================================================

// Standard Courier & Express Delivery Services in India
export const COURIER_COMPANIES = [
    { id: 'amazon', name: 'Amazon Logistics', logo: '📦' },
    { id: 'flipkart', name: 'Flipkart Ekart', logo: '🛍️' },
    { id: 'myntra', name: 'Myntra Express', logo: '👗' },
    { id: 'bluedart', name: 'Blue Dart', logo: '🚚' },
    { id: 'delhivery', name: 'Delhivery', logo: '🚛' },
    { id: 'dtdc', name: 'DTDC Courier', logo: '✉️' },
    { id: 'indiapost', name: 'Speed Post / India Post', logo: '📮' },
    { id: 'zomato', name: 'Zomato / Swiggy Food', logo: '🍔' },
    { id: 'zepto', name: 'Zepto / Blinkit Grocery', logo: '🛒' },
    { id: 'other', name: 'Other Express Courier', logo: '📦' }
];

// Types of Parcels & Packages
export const PARCEL_TYPES = [
    { id: 'box', label: 'Carton Box', icon: '📦' },
    { id: 'bag', label: 'Polybag / Flyer', icon: '🛍️' },
    { id: 'envelope', label: 'Envelope / Letter', icon: '✉️' },
    { id: 'food', label: 'Food / Grocery', icon: '🍱' },
    { id: 'electronics', label: 'Electronics / Gadget', icon: '💻' },
    { id: 'document', label: 'Important Documents', icon: '📄' },
    { id: 'other', label: 'Other Parcel', icon: '📦' }
];

// Visitor Entry Pass Status Presets
export const VISITOR_STATUSES = {
    INSIDE: { label: 'Inside Premises', color: 'emerald', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    EXITED: { label: 'Exited Hostels', color: 'slate', bg: 'bg-slate-100 text-slate-700 border-slate-200' },
    PENDING: { label: 'Approval Pending', color: 'amber', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
    REJECTED: { label: 'Pass Rejected', color: 'rose', bg: 'bg-rose-50 text-rose-700 border-rose-200' }
};

// Visitor Types
export const VISITOR_TYPES = [
    'Parent / Guardian',
    'Relative / Family Member',
    'Friend / Guest',
    'Vendor / Service Tech',
    'Delivery Agent',
    'Official Inspector'
];
