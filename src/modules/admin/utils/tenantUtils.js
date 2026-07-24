export const validateTenantStep = (currentStep, formData, additionalData) => {
    // Basic validation based on step
    if (currentStep === 0) { // Personal
        if (!formData.full_name?.trim()) return "Full Name is required.";
        if (!formData.mobile || formData.mobile.length !== 10) return "Valid 10-digit Mobile Number is required.";
        if (!formData.gender) return "Gender is required.";
        if (!formData.date_of_birth) return "Date of Birth is required.";
        if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) return "Valid Email is required.";
        if (!formData.aadhaar_number || formData.aadhaar_number.length !== 12) return "Valid 12-digit Aadhar Number is required.";
        if (!formData.permanent_address?.trim()) return "Permanent Address is required.";
    }
    if (currentStep === 1) { // Academic
        if (!formData.college_name?.trim()) return "College/Coaching Name is required.";
        if (!formData.current_year) return "Current Year is required.";
        if (!formData.course_name?.trim()) return "Course Name is required.";
        if (!formData.current_semester) return "Semester is required.";
    }
    if (currentStep === 2) { // Guardian
        if (!formData.father_name?.trim()) return "Father's Name is required.";
        if (!formData.father_mobile || formData.father_mobile.length !== 10) return "Valid 10-digit Father's Mobile is required.";
        if (!formData.mother_name?.trim()) return "Mother's Name is required.";
        if (!formData.mother_mobile || formData.mother_mobile.length !== 10) return "Valid 10-digit Mother's Mobile is required.";
        if (!formData.guardian_1_name?.trim()) return "Local Guardian 1 Name is required.";
        if (!formData.guardian_1_mobile || formData.guardian_1_mobile.length !== 10) return "Valid 10-digit Local Guardian 1 Mobile is required.";
        if (!formData.guardian_1_address?.trim()) return "Local Guardian 1 Address is required.";
    }
    if (currentStep === 3) { // Hostel
        const { selectedHostelId, selectedFloorId, selectedRoomId, shiftingDate } = additionalData;
        if (!selectedHostelId) return "Please select a hostel.";
        if (!selectedFloorId) return "Please select a floor.";
        if (!selectedRoomId) return "Please select a room and bed.";
        if (!shiftingDate) return "Shifting Date is required.";
    }
    if (currentStep === 4) { // Files
        // Note: files are not strictly enforced here for legacy manual entry, but we can enforce if we have the file data in formData
    }
    return null;
};

export const sanitizeTenantInput = (key, rawValue) => {
    let value = rawValue;
    
    // Numbers only
    if (['mobile', 'father_mobile', 'mother_mobile', 'guardian_1_mobile', 'guardian_2_mobile'].includes(key)) {
        value = value.replace(/\D/g, '').slice(0, 10);
    }
    if (key === 'aadhaar_number') {
        value = value.replace(/\D/g, '').slice(0, 12);
    }
    // Letters and spaces only
    if (['full_name', 'father_name', 'mother_name', 'guardian_1_name', 'guardian_2_name'].includes(key)) {
        value = value.replace(/[^a-zA-Z\s]/g, '');
    }

    return value;
};
