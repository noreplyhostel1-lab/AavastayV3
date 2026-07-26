/**
 * Sanitizes input fields based on field name
 */
export function sanitizePreBookingInput(name, value) {
    if (name === 'prebookerMobile' || name === 'tenantMobile') {
        return value.replace(/\D/g, '').slice(0, 10);
    }
    if (name === 'prebookerName' || name === 'tenantName') {
        return value.replace(/[^a-zA-Z\s]/g, '');
    }
    if (name === 'amount') {
        return Number(value) < 0 ? '0' : value;
    }
    return value;
}

/**
 * Validates pre-booking form payload
 */
export function validatePreBookingForm({ selectedHostel, selectedFloor, selectedRoom, formData }) {
    if (!selectedHostel || !selectedFloor || !selectedRoom) {
        return { isValid: false, message: "Please select a specific hostel, floor, and room." };
    }
    if (formData.prebookerMobile.length !== 10) {
        return { isValid: false, message: "Pre-booker mobile number must be exactly 10 digits." };
    }
    if (formData.tenantMobile.length !== 10) {
        return { isValid: false, message: "Tenant mobile number must be exactly 10 digits." };
    }
    if (Number(formData.amount) <= 0) {
        return { isValid: false, message: "Pre-booking amount must be greater than 0." };
    }
    if (new Date(formData.shiftDate) < new Date(formData.visitDate)) {
        return { isValid: false, message: "Shift date cannot be earlier than the visit date." };
    }

    return { isValid: true, message: "" };
}
