export const INITIAL_PREBOOKING_FORM_DATA = {
    prebookerName: '',
    prebookerMobile: '',
    email: '',
    tenantName: '',
    tenantMobile: '',
    visitDate: '',
    shiftDate: '',
    notes: '',
    amount: '',
    paymentType: 'upi',
    paymentReference: '',
};

export const PAYMENT_METHOD_OPTIONS = [
    { value: 'upi', label: 'UPI' },
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
];
